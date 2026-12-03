// Layout QA: every page at 18 viewports, scrolled in steps, with automatic detectors and a full-page screenshot.
// Usage (dev server on :8081 must be running; this script only reads from it):
//   PLAYWRIGHT_BROWSERS_PATH="C:\Lucas's Jarvis\tools\playwright\browsers" node scripts/qa-layout.cjs
// Options (env): VP="390x844,844x390"  PAGES="index,team"  NOSHOT=1  CONC=3  STATES=0  OUT=proof/qa
// Writes proof/qa/<viewport>/<page>.png and proof/qa/report.json, prints a per-viewport summary.
//
// Detectors (run at every scroll step, issues de-duplicated):
//   overflow   horizontal overflow: scrollWidth > innerWidth, or text/media/controls whose box leaves the viewport
//              (ignored when an ancestor scroll container or clip legitimately holds them)
//   overlap    visible text line boxes that intersect other text or an image they are not meant to sit on
//   covered    text visible in the viewport but another element is painted on top of it (hit test)
//   clipped    text that leaves an ancestor with overflow hidden/clip
//   header     sticky/anchored content hidden under the sticky masthead
//   tap        touch viewports: buttons, links, inputs smaller than 44x44 (inline links inside running text exempt)
//   console    console errors, page errors, failed requests
const fs = require("fs");
const path = require("path");
const { chromium } = require("C:/Lucas's Jarvis/tools/playwright/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:8090/";
const OUT = path.join(__dirname, "..", process.env.OUT || "proof/qa");
const PAGES = (process.env.PAGES || "index,mission,journey,geometry,substrates,aeroponics,ai-control,nanolab,cad,drop-testing,team,gallery,sources").split(",");
const VIEWPORTS = [
  ["320x640", "phone"], ["360x780", "phone"], ["375x667", "phone"], ["390x844", "phone"], ["414x896", "phone"], ["430x932", "phone"],
  ["844x390", "phone"], ["932x430", "phone"],
  ["768x1024", "tablet"], ["820x1180", "tablet"], ["1024x768", "tablet"], ["1024x1366", "tablet"],
  ["1280x720", "desktop"], ["1366x768", "desktop"], ["1440x900", "desktop"], ["1920x1080", "desktop"], ["2560x1080", "desktop"], ["2560x1440", "desktop"]
].filter(([v]) => !process.env.VP || process.env.VP.split(",").includes(v));
const CONC = +(process.env.CONC || 3);

/* ---- whitelists. Each entry is [selector, selector-or-null, why]. A pair (text A, thing B) is allowed when A matches the
   first selector (or an ancestor does) and B matches the second (or an ancestor does), in either order. ---- */
const ALLOW_TEXT_OVER_MEDIA = [
  [".opening", null, "hero headline sits on its own full-bleed photo, with a dark gradient for contrast"],
  [".closing", null, "closing band text sits on its own darkened photo"],
  [".marks", null, "pen labels are drawn on top of the photo they annotate; that is their job"],
  [".hud", null, "scrub HUD chip is a deliberate overlay on the frame, on its own dark chip"],
  [".nl-label, .nl-tag, .nv-label, .nviewer-label", null, "3D part labels float over the canvas by design"],
  [".stage-img figcaption", null, "caption sits below the picture inside the stage, not over it (box overlap only from the padding)"],
  [".stage-top", ".stage-img", "while a chapter picture slides in or out (0.85 s clip-path wipe) the previous one briefly passes the chapter label; at rest the label row and the picture box never intersect"],
  [".lb-nav", null, "lightbox arrows are buttons laid over the photo edges, on their own dark chip"],
  [".nv-info", null, "the selected-part card is an overlay on the 3D canvas by design, on its own opaque paper background"],
  [".hot-host", null, "hotspot numbers are badges on top of the board photo"]
];
const ALLOW_TEXT_OVER_TEXT = [
  [".marks", ".marks", "pen labels in one marks overlay are placed by hand and checked against each other visually"],
  [".opening .credit", ".opening-text", "photo credit sits at the right edge of the hero; checked visually at each width"]
];

async function detectInPage(page, opts) {
  return page.evaluate((o) => {
    const W = window.innerWidth, H = window.innerHeight;
    const issues = [];
    const hdr = document.querySelector(".mast");
    const hr = hdr ? hdr.getBoundingClientRect() : { top: 0, bottom: 0, left: 0, right: 0 };
    const sig = (el) => {
      if (!el || !el.tagName) return "?";
      let s = el.tagName.toLowerCase();
      if (el.id) s += "#" + el.id;
      if (el.classList && el.classList.length && typeof el.className === "string") s += "." + [...el.classList].join(".");
      else if (el.classList && el.classList.length) s += "." + [...el.classList].join(".");
      const t = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28);
      return s + (t ? ' "' + t + '"' : "");
    };
    const visibleChain = (el) => {
      let op = 1;
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse") return false;
        op *= parseFloat(cs.opacity);
        if (op < 0.08) return false;
        const cp = cs.clipPath;
        if (cp && cp.startsWith("inset(")) {
          const v = cp.slice(6, -1).split(" ").map((x) => parseFloat(x));
          const [t, r, b, l] = v.length === 1 ? [v[0], v[0], v[0], v[0]] : v.length === 2 ? [v[0], v[1], v[0], v[1]] : v.length === 3 ? [v[0], v[1], v[2], v[1]] : v;
          const er = e.getBoundingClientRect();
          if (cp.includes("%")) { if (t + b >= 99 || l + r >= 99) return false; }
          else if (t + b >= er.height - 1 || l + r >= er.width - 1) return false;
        }
        if (e.tagName === "DETAILS" && !e.open) { const sm = e.querySelector(":scope > summary"); if (!(sm && sm.contains(el))) return false; }
      }
      return true;
    };
    const clipAncestors = (el) => {
      const out = [];
      for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        const cs = getComputedStyle(e);
        const ox = cs.overflowX, oy = cs.overflowY;
        if (ox !== "visible" || oy !== "visible") out.push({ e, ox, oy, r: e.getBoundingClientRect() });
      }
      return out;
    };
    const inHeader = (el) => hdr && hdr.contains(el);
    const isOverlay = (el) => el.closest && el.closest(".allpages-sheet, .lb, .dv, [role=dialog]");
    // text line boxes
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      if (!/\S/.test(n.nodeValue)) continue;
      const el = n.parentElement;
      if (!el || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE)$/.test(el.tagName)) continue;
      if (el.closest(".visually-hidden, .skip, [aria-hidden=true] .no-qa")) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const rs = [...rg.getClientRects()].filter((r) => r.width > 1.5 && r.height > 3);
      if (!rs.length) continue;
      // keep only those near the viewport
      const near = rs.filter((r) => r.bottom > -40 && r.top < H + 40 && r.right > -400 && r.left < W + 400);
      if (!near.length) continue;
      if (!visibleChain(el)) continue;
      const cas = clipAncestors(el);
      for (const r of near) {
        // text whose centre lies outside a scroll/clip container on an axis it clips is scrolled or cropped away, not visible
        const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
        if (cas.some((c) => (c.ox !== "visible" && (cx < c.r.left || cx > c.r.right)) || (c.oy !== "visible" && (cy < c.r.top || cy > c.r.bottom)))) continue;
        texts.push({ el, r: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } });
      }
    }
    const openDlg = document.querySelector("dialog[open]");
    if (openDlg) for (let i = texts.length - 1; i >= 0; i--) if (!openDlg.contains(texts[i].el)) texts.splice(i, 1);
    const inView = (r) => r.bottom > 0 && r.top < H && r.right > 0 && r.left < W;

    // ---- (a) overflow
    const de = document.documentElement;
    if (de.scrollWidth > W + 1) issues.push({ t: "overflow", k: "doc-scrollWidth", m: "documentElement.scrollWidth " + de.scrollWidth + " > innerWidth " + W });
    if (document.body.scrollWidth > W + 1) issues.push({ t: "overflow", k: "body-scrollWidth", m: "body.scrollWidth " + document.body.scrollWidth + " > innerWidth " + W });
    const heldByClip = (el, r) => {
      for (const c of clipAncestors(el)) {
        if (c.ox !== "visible") {
          // scroll container or clip: content past its edge is held (scrollable or intentionally cropped)
          if (c.r.right <= W + 1 && c.r.left >= -1) return true;
        }
      }
      return false;
    };
    for (const t of texts) {
      if (inHeader(t.el) && t.el.closest(".tabs-pages, .tabs-strip")) continue; // scrolls horizontally on purpose
      if ((t.r.right > W + 1.5 || t.r.left < -1.5) && inView(t.r) && !heldByClip(t.el, t.r)) {
        if (getComputedStyle(t.el).position === "fixed") continue;
        issues.push({ t: "overflow", k: "text:" + sig(t.el), m: "text box " + Math.round(t.r.left) + ".." + Math.round(t.r.right) + " outside viewport width " + W });
      }
    }
    const boxed = document.querySelectorAll("img, svg, canvas, video, table, input, select, textarea, button, iframe, figure, .tablewrap, .panel");
    boxed.forEach((el) => {
      if (el.closest("svg") && el.tagName !== "svg") return;
      if (el.closest(".visually-hidden, .skip")) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || !inView(r)) return;
      if (r.right > W + 1.5 || r.left < -1.5) {
        if (el.classList.contains("marks") || el.classList.contains("trail") || el.classList.contains("tab-ink") || el.classList.contains("hot-svg")) return; // overlays with visible overflow, text inside is checked separately
        if (!visibleChain(el)) return;
        if (heldByClip(el, r)) return;
        if (getComputedStyle(el).position === "fixed") return;
        issues.push({ t: "overflow", k: "box:" + sig(el), m: el.tagName.toLowerCase() + " box " + Math.round(r.left) + ".." + Math.round(r.right) + " outside viewport width " + W });
      }
    });

    // ---- (b) overlap of text with text / media
    const allowedPair = (list, a, b) => list.some(([sa, sb]) => {
      const m = (el, s) => el.closest && el.closest(s);
      return (m(a, sa) && (!sb || m(b, sb))) || (m(b, sa) && (!sb || m(a, sb)));
    });
    const shrink = (r) => ({ left: r.left + 1, right: r.right - 1, top: r.top + r.height * 0.18, bottom: r.bottom - r.height * 0.18 });
    const inter = (a, b) => {
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return ix > 0 && iy > 0 ? { ix, iy, area: ix * iy } : null;
    };
    const relatedTo = (el, top) => top === el || el.contains(top) || top.contains(el);
    const stickyish = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === "sticky" || p === "fixed") return true; } return false; };
    const painted = (t) => {
      const r = t.r;
      const cx = (Math.max(r.left, 0) + Math.min(r.right, W)) / 2, cy = (Math.max(r.top, 0) + Math.min(r.bottom, H)) / 2;
      if (cx < 0 || cx > W || cy < 0 || cy > H) return false;
      const top = document.elementFromPoint(cx, cy);
      if (!top) return false;
      if (getComputedStyle(t.el).pointerEvents === "none") return true;
      return relatedTo(t.el, top);
    };
    const vis = texts.filter((t) => inView(t.r) && painted(t));
    const sh = vis.map((t) => shrink(t.r));
    for (let i = 0; i < vis.length; i++) {
      for (let j = i + 1; j < vis.length; j++) {
        const a = vis[i], b = vis[j];
        if (a.el === b.el) continue;
        if (a.el.closest("svg") && a.el.closest("svg") === b.el.closest("svg") && a.el.parentElement === b.el.parentElement && a.el.tagName === "tspan") continue;
        if (inHeader(a.el) !== inHeader(b.el)) continue;
        if (!!isOverlay(a.el) !== !!isOverlay(b.el)) continue;
        const x = inter(sh[i], sh[j]);
        if (!x || x.ix < 2 || x.iy < 2) continue;
        const sm = Math.min((sh[i].right - sh[i].left) * (sh[i].bottom - sh[i].top), (sh[j].right - sh[j].left) * (sh[j].bottom - sh[j].top));
        if (x.area / sm < 0.12) continue;
        if (allowedPair(o.allowText, a.el, b.el)) continue;
        issues.push({ t: "overlap", k: "tt:" + sig(a.el) + " | " + sig(b.el), m: "text overlaps text (" + Math.round(x.ix) + "x" + Math.round(x.iy) + "px)" });
      }
    }
    const medias = [...document.querySelectorAll("img, video, canvas, svg[role=img]")].filter((m) => {
      if (m.closest("svg") && m.tagName !== "svg") return false;
      const r = m.getBoundingClientRect();
      return r.width > 8 && r.height > 8 && inView(r) && visibleChain(m);
    });
    for (const m of medias) {
      const mr = m.getBoundingClientRect();
      for (let i = 0; i < vis.length; i++) {
        const t = vis[i];
        if (m.contains(t.el)) continue;
        if (inHeader(t.el) || inHeader(m)) continue;
        if (!!isOverlay(t.el) !== !!isOverlay(m)) continue;
        { const sa = t.el.closest(".stage-img"), sm = m.closest(".stage-img"); if (sa && sm && sa !== sm) continue; } // stacked stage pictures: the lower one sits under the opaque upper one
        if (stickyish(t.el) && !stickyish(m)) continue; // pinned block (sticky stage) with the page scrolling beneath it
        const x = inter(sh[i], mr);
        if (!x || x.ix < 3 || x.iy < 3) continue;
        const tarea = (sh[i].right - sh[i].left) * (sh[i].bottom - sh[i].top);
        if (x.area / tarea < 0.15) continue;
        if (allowedPair(o.allowMedia, t.el, m)) continue;
        { // the picture must actually be what is painted at the overlap (stacked stage pictures sit under each other)
          const px = (Math.max(sh[i].left, mr.left) + Math.min(sh[i].right, mr.right)) / 2, py = (Math.max(sh[i].top, mr.top) + Math.min(sh[i].bottom, mr.bottom)) / 2;
          const hit = document.elementFromPoint(Math.min(Math.max(px, 0), W - 1), Math.min(Math.max(py, 0), H - 1));
          if (hit && !(hit === m || m.contains(hit) || relatedTo(t.el, hit))) continue;
        }
        if (t.el.closest(".opening, .closing") && (m.parentElement.matches(".opening, .closing"))) continue;
        issues.push({ t: "overlap", k: "tm:" + sig(t.el) + " | " + sig(m), m: "text over " + m.tagName.toLowerCase() + " (" + Math.round(x.ix) + "x" + Math.round(x.iy) + "px)" });
      }
    }

    // ---- covered text (hit test) and header cover
    for (const t of texts.filter((t) => inView(t.r))) {
      const r = t.r;
      const cx = (Math.max(r.left, 0) + Math.min(r.right, W)) / 2, cy = (Math.max(r.top, 0) + Math.min(r.bottom, H)) / 2;
      if (cx < 0 || cx > W || cy < 0 || cy > H) continue;
      if (Math.min(r.right, W) - Math.max(r.left, 0) < 4) continue;
      const top = document.elementFromPoint(cx, cy);
      if (!top) continue;
      if (relatedTo(t.el, top)) continue;
      if (inHeader(top)) continue;
      if (getComputedStyle(t.el).pointerEvents === "none") continue;
      // ordinary scrolling under the masthead or under another pinned block (sticky stage) is not a layout bug
      if (stickyish(top) && !stickyish(t.el)) continue;
      if (top.closest("dialog, .allpages-sheet")) continue;
      if ((t.el.closest(".tm-open-head") && top.closest(".tm-open-head")) || (t.el.closest(".tm-head") && top.closest(".tm-head"))) continue; // 0.92 / 0.8 line-height display h1 and the huge handwritten name: their em boxes reach over the label above; the glyph ink does not
      // a cover only matters when it paints something: an opaque background, an image, or its own text at that point
      { const tcs = getComputedStyle(top); const m = /rgba?\(([^)]+)\)/.exec(tcs.backgroundColor); const alpha = m ? (m[1].split(",").length > 3 ? parseFloat(m[1].split(",")[3]) : 1) : 0;
        const paints = alpha > 0.5 || (tcs.backgroundImage && tcs.backgroundImage !== "none") || /^(IMG|SVG|CANVAS|VIDEO|BUTTON|INPUT|SELECT|TABLE)$/i.test(top.tagName) || texts.some((o) => o.el === top && cx >= o.r.left && cx <= o.r.right && cy >= o.r.top && cy <= o.r.bottom);
        if (!paints) continue; }
      if (top.closest(".stage-img") && t.el.closest(".stage-img")) continue; // stacked stage pictures: the lower one is meant to be covered
      if (t.el.closest("svg") && top.closest("svg") === t.el.closest("svg")) continue;
      issues.push({ t: "covered", k: sig(t.el) + " <- " + sig(top), m: "text is under another element at (" + Math.round(cx) + "," + Math.round(cy) + ")" });
    }
    // sticky blocks stuck under the masthead
    document.querySelectorAll("*").forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.position !== "sticky" || inHeader(el)) return;
      const r = el.getBoundingClientRect();
      if (r.height < 8 || r.bottom < 0 || r.top > H) return;
      const stuck = Math.abs(r.top - parseFloat(cs.top || "0")) < 2;
      if (stuck && r.top < hr.bottom - 1 && r.top >= -1) {
        // stuck element whose top edge is under the header: its first line of content is hidden
        issues.push({ t: "header", k: "sticky:" + sig(el), m: "sticky block stuck at top " + Math.round(r.top) + " but masthead bottom is " + Math.round(hr.bottom) });
      }
    });

    // ---- (c) clipped text
    for (const t of texts) {
      if (!inView(t.r)) continue;
      for (const c of clipAncestors(t.el)) {
        const clipX = c.ox === "hidden" || c.ox === "clip", clipY = c.oy === "hidden" || c.oy === "clip";
        if (!clipX && !clipY) continue;
        if (t.el.closest("svg") && c.e.tagName === "svg") continue;
        if (c.e.matches(".visually-hidden")) continue;
        const r = c.r;
        const tol = 2.5;
        const outL = clipX && t.r.left < r.left - tol, outR = clipX && t.r.right > r.right + tol;
        const outT = clipY && t.r.top < r.top - tol, outB = clipY && t.r.bottom > r.bottom + tol;
        if (outL || outR || outT || outB) {
          issues.push({ t: "clipped", k: sig(t.el) + " in " + sig(c.e).split(" ")[0], m: "text leaves overflow:" + (clipX ? c.ox : c.oy) + " container" + (outL ? " (left)" : "") + (outR ? " (right)" : "") + (outT ? " (top)" : "") + (outB ? " (bottom)" : "") });
          break;
        }
      }
    }
    // single-line truncation checks on elements themselves
    document.querySelectorAll("button, a, h1, h2, h3, h4, p, li, span, label, summary, td, th, dt, dd, figcaption").forEach((el) => {
      const cs = getComputedStyle(el);
      if ((cs.overflowX === "hidden" || cs.overflowX === "clip") && el.scrollWidth > el.clientWidth + 3 && el.clientWidth > 0 && visibleChain(el) && inView(el.getBoundingClientRect())) {
        if (el.closest(".visually-hidden, .skip")) return;
        issues.push({ t: "clipped", k: "self:" + sig(el), m: "scrollWidth " + el.scrollWidth + " > clientWidth " + el.clientWidth + " with overflow hidden" });
      }
    });

    // ---- (e) tap targets
    if (o.touch) {
      document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [tabindex='0']").forEach((el) => {
        if (el.closest(".visually-hidden, .skip")) return;
        if (el.disabled) return;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || !inView(r)) return;
        if (r.bottom <= hr.bottom && !inHeader(el)) return; // under the masthead, not tappable
        if (!visibleChain(el)) return;
        if (getComputedStyle(el).pointerEvents === "none") return;
        if (el.tagName === "INPUT" && el.type === "range") { /* measured like the others */ }
        const cs = getComputedStyle(el);
        // inline links inside running text are exempt (WCAG 2.5.8 inline exception)
        if (el.tagName === "A" && cs.display === "inline") {
          const p = el.closest("p, li, figcaption, dd, td, th, h1, h2, h3, h4, span, div");
          if (p && p !== el) { const own = (p.textContent || "").replace(el.textContent || "", "").trim(); if (own.length > 8) return; }
        }
        if (el.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|SUMMARY|TEXTAREA)$/.test(el.tagName) && el.closest("svg") && r.width >= 44 && r.height >= 44) return;
        // a visible control may be hit through its label
        if (r.width < 43.5 || r.height < 43.5) {
          if (el.tagName === "INPUT" && el.labels && el.labels.length) {
            const lr = el.labels[0].getBoundingClientRect();
            if (lr.width >= 43.5 && lr.height >= 43.5) return;
          }
          issues.push({ t: "tap", k: sig(el), m: Math.round(r.width) + "x" + Math.round(r.height) + " px" });
        }
      });
    }
    return issues;
  }, opts);
}

async function anchorCheck(page) {
  // every in-page anchor target must land below the masthead
  return page.evaluate(async () => {
    const out = [];
    const hdr = document.querySelector(".mast");
    const hb = hdr ? hdr.getBoundingClientRect().bottom : 0;
    const ids = [...new Set([...document.querySelectorAll("main a[href*='#'], .pager a[href*='#']")].map((a) => { try { const u = new URL(a.href, location.href); return u.pathname === location.pathname ? u.hash.slice(1) : null; } catch (e) { return null; } }).filter(Boolean))];
    document.documentElement.style.scrollBehavior = "auto";
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) { out.push({ t: "header", k: "anchor-missing:" + id, m: "#" + id + " target not found" }); continue; }
      if (el.getBoundingClientRect().height === 0 && el.getClientRects().length === 0) continue; // hidden target (display:none)
      location.hash = id;
      await new Promise((r) => setTimeout(r, 60));
      const r = el.getBoundingClientRect();
      if (r.top < hb - 2 && r.bottom > hb) out.push({ t: "header", k: "anchor:" + id, m: "#" + id + " top " + Math.round(r.top) + " is under the masthead (bottom " + Math.round(hb) + ")" });
      else if (r.top < hb - 2 && r.height < 4000) out.push({ t: "header", k: "anchor:" + id, m: "#" + id + " top " + Math.round(r.top) + " is above the viewport top under the masthead" });
    }
    history.replaceState(null, "", location.pathname);
    document.documentElement.style.scrollBehavior = "";
    return out;
  });
}

// Per-page interactive states, opened and checked in addition to the plain scroll. Each returns a label or null.
const STATES = {
  async allpages(page, vpw) { // phone navigation sheet
    if (vpw > 700) return null;
    const d = await page.$(".allpages summary");
    if (!d) return null;
    await page.evaluate(() => window.scrollTo(0, 0));
    await d.click();
    await page.waitForTimeout(150);
    return "nav-sheet-open";
  },
  async lightbox(page, vpw, pageName) {
    if (pageName !== "gallery") return null;
    const b = await page.$("a[data-lb]");
    if (!b) return null;
    await b.scrollIntoViewIfNeeded();
    await b.click();
    await page.waitForTimeout(400);
    return "lightbox-open";
  },
  async drawing(page, vpw, pageName) {
    if (pageName !== "cad") return null;
    await page.evaluate(() => { const d = document.querySelector(".cad-parts details"); if (d) d.open = true; });
    const b = page.locator("a[data-open-sheet]:visible").first();
    if (!(await b.count())) return null;
    await b.scrollIntoViewIfNeeded();
    await b.click({ timeout: 5000 });
    await page.waitForTimeout(400);
    return "drawing-open";
  }
};
STATES.nviewer = async function (page, vpw, pageName) { // 3D viewer with a part selected: info card over the canvas, panel list
  if (pageName !== "nanolab") return null;
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.querySelector("#nviewer").scrollIntoView(); });
  await page.waitForTimeout(6000);
  const b = page.locator("#nviewer .pn-name:visible").first();
  if (!(await b.count())) return null;
  await b.scrollIntoViewIfNeeded();
  await b.click({ timeout: 5000 });
  await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector("#nv-stage").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  return "viewer-part-selected";
};
const CLOSERS = {
  "viewer-part-selected": async () => {}, "nav-sheet-open": async (p) => { await p.evaluate(() => { const d = document.querySelector(".allpages"); if (d) d.open = false; }); }, "lightbox-open": async (p) => { await p.keyboard.press("Escape"); await p.waitForTimeout(200); }, "drawing-open": async (p) => { await p.keyboard.press("Escape"); await p.waitForTimeout(200); } };

async function runOne(browser, vp, kind, pageName) {
  const [w, h] = vp.split("x").map(Number);
  const touch = kind !== "desktop";
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: kind === "phone", reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 160)));
  page.on("requestfailed", (r) => { const u = r.url(); if (!u.includes("fonts.g")) errs.push("requestfailed: " + u); });
  page.on("response", (r) => { if (r.status() >= 400) errs.push("http " + r.status() + ": " + r.url()); });
  const found = new Map();
  const add = (list, scrollY, state) => { for (const i of list) { const key = i.t + "|" + i.k; if (!found.has(key)) found.set(key, { ...i, y: scrollY, state: state || "" }); } };
  await page.goto(BASE + pageName + ".html", { waitUntil: "load" });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(500);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(200, Math.round(h * 0.55));
  for (let y = 0; y < total + step; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(110);
    add(await detectInPage(page, { touch, allowText: ALLOW_TEXT_OVER_TEXT, allowMedia: ALLOW_TEXT_OVER_MEDIA }), y);
    if (y > 80000) break;
  }
  add(await anchorCheck(page), 0, "anchors");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  // states
  if (process.env.STATES !== "0") {
    for (const k of Object.keys(STATES)) {
      try {
        const label = await STATES[k](page, w, pageName);
        if (label) {
          add(await detectInPage(page, { touch, allowText: ALLOW_TEXT_OVER_TEXT, allowMedia: ALLOW_TEXT_OVER_MEDIA }), await page.evaluate(() => scrollY), label);
          if (!process.env.NOSHOT) { const dir = path.join(OUT, vp); fs.mkdirSync(dir, { recursive: true }); await page.screenshot({ path: path.join(dir, pageName + "--" + label + ".png") }); }
          await CLOSERS[label](page);
        }
      } catch (e) { found.set("state|" + k, { t: "console", k: "state-" + k, m: "state " + k + " failed: " + e.message.slice(0, 120) }); }
    }
  }
  // reveal everything once more, back to top, then the full-page screenshot
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  if (!process.env.NOSHOT) {
    const dir = path.join(OUT, vp);
    fs.mkdirSync(dir, { recursive: true });
    try { await page.screenshot({ path: path.join(dir, pageName + ".png"), fullPage: true }); } catch (e) { errs.push("screenshot: " + e.message.slice(0, 100)); }
  }
  const sw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  for (const e of [...new Set(errs)]) found.set("console|" + e, { t: "console", k: e, m: e, y: 0 });
  await ctx.close();
  return { vp, page: pageName, scrollWidth: sw.sw, innerWidth: sw.iw, issues: [...found.values()] };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const jobs = [];
  for (const [vp, kind] of VIEWPORTS) for (const p of PAGES) jobs.push([vp, kind, p]);
  const results = [];
  let idx = 0;
  const worker = async () => {
    while (idx < jobs.length) {
      const [vp, kind, p] = jobs[idx++];
      try {
        const r = await runOne(browser, vp, kind, p);
        results.push(r);
        const c = {};
        r.issues.forEach((i) => (c[i.t] = (c[i.t] || 0) + 1));
        console.log((r.issues.length ? "ISSUES " : "ok     ") + vp + " " + p + (r.issues.length ? " " + JSON.stringify(c) : ""));
      } catch (e) {
        console.log("ERROR  " + vp + " " + p + " " + e.message);
        results.push({ vp, page: p, issues: [{ t: "console", k: "run", m: "run failed: " + e.message }] });
      }
    }
  };
  await Promise.all(Array.from({ length: CONC }, worker));
  await browser.close();
  results.sort((a, b) => VIEWPORTS.findIndex((v) => v[0] === a.vp) - VIEWPORTS.findIndex((v) => v[0] === b.vp) || PAGES.indexOf(a.page) - PAGES.indexOf(b.page));
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(results, null, 1));
  console.log("\n==== SUMMARY per viewport (issues by type) ====");
  let total = 0;
  for (const [vp] of VIEWPORTS) {
    const rs = results.filter((r) => r.vp === vp);
    const c = {};
    rs.forEach((r) => r.issues.forEach((i) => (c[i.t] = (c[i.t] || 0) + 1)));
    const n = Object.values(c).reduce((a, b) => a + b, 0);
    total += n;
    console.log(vp.padEnd(10), String(n).padStart(4), JSON.stringify(c));
  }
  console.log("TOTAL", total);
  process.exitCode = total ? 1 : 0;
})();

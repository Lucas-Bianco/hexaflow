// Phase 3 verification: Meet the Team, Gallery, CAD & Drawings, Mission, Sources & Credits.
// Dev server on :8081 must be running.
//   PLAYWRIGHT_BROWSERS_PATH="C:\Lucas's Jarvis\tools\playwright\browsers" node scripts/verify-phase3.cjs
const fs = require("fs");
const path = require("path");
const { chromium } = require("C:/Lucas's Jarvis/tools/playwright/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:8081/";
const PROOF = path.join(__dirname, "..", "proof");
const SRC = path.join(__dirname, "..", "src");
const pages = ["team", "gallery", "cad", "mission", "sources"];
const results = [];
const note = (ok, msg) => { results.push({ ok, msg }); console.log((ok ? "PASS " : "FAIL ") + msg); };
const eq = (a, b, msg) => note(a === b, msg + (a === b ? "" : `  (got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)})`));

async function newPage(browser, w, h, reduced, js = true) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference", javaScriptEnabled: js });
  const page = await ctx.newPage();
  page.errs = [];
  page.on("console", (m) => { if (m.type() === "error") page.errs.push("console: " + m.text()); });
  page.on("pageerror", (e) => page.errs.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => { const u = r.url(); if (!u.includes("fonts.g")) page.errs.push("requestfailed: " + u); });
  page.on("response", (r) => { if (r.status() >= 400) page.errs.push("http " + r.status() + ": " + r.url()); });
  return page;
}
async function scrollThrough(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 700) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(40); }
  await page.evaluate(() => window.scrollTo(0, 0));
}
const goto = async (page, p, hash = "") => { await page.goto(BASE + p + ".html" + hash, { waitUntil: "networkidle" }); };
const view = async (page, sel, off = 100) => { await page.evaluate(([s, o]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - o); }, [sel, off]); await page.waitForTimeout(500); };
const shot = async (page, name, opts = {}) => { await page.screenshot({ path: path.join(PROOF, name + ".png"), ...opts }); };
const txt = (page, sel) => page.$eval(sel, (e) => e.textContent.replace(/\s+/g, " ").trim());
const shortName = { team: "team", gallery: "gallery", cad: "cad", mission: "mission", sources: "sources" };

(async () => {
  const browser = await chromium.launch();

  // ------------------------------------------------------------------ every page at both widths: errors, scroll, inline styles, images
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const p of pages) {
      const page = await newPage(browser, w, h, false);
      await goto(page, p);
      await scrollThrough(page);
      await page.waitForTimeout(500);
      const over = await page.evaluate(() => { const d = document.documentElement; return { sw: d.scrollWidth, cw: d.clientWidth, bw: document.body.scrollWidth }; });
      note(over.sw <= over.cw + 1 && over.bw <= over.cw + 1, `${w}px ${p}: no horizontal scroll (${over.sw}/${over.cw})`);
      note(page.errs.length === 0, `${w}px ${p}: no console errors or failed requests` + (page.errs.length ? " -> " + page.errs.slice(0, 4).join(" | ") : ""));
      const bad = await page.evaluate(() => [...document.querySelectorAll("[style]")].map((e) => e.tagName + ":" + (e.getAttribute("style") || "").slice(0, 40)).filter((s) => !/^(path|circle|rect|g|text|line|polygon|marker|svg|meter|ellipse|tspan):/.test(s)));
      note(bad.length === 0, `${w}px ${p}: no inline style attributes in the HTML (${bad.slice(0, 3).join(", ")})`);
      const imgs = await page.evaluate(() => [...document.images].filter((i) => i.getAttribute("src") && i.complete && i.naturalWidth === 0).map((i) => i.src));
      note(imgs.length === 0, `${w}px ${p}: all images decode` + (imgs.length ? " -> " + imgs.join(", ") : ""));
      const em = await page.evaluate(() => /\u2014/.test(document.body.innerText));
      note(!em, `${w}px ${p}: no em dashes in the visible text`);
      const hh = await page.evaluate(() => document.documentElement.scrollHeight);
      await shot(page, shortName[p] + "-" + w, { fullPage: true, clip: { x: 0, y: 0, width: w, height: Math.min(hh, w === 390 ? 7500 : 6500) } });
      await page.context().close();
    }
  }

  // ------------------------------------------------------------------ TEAM
  let page = await newPage(browser, 1440, 900, false);
  await goto(page, "team");
  await page.waitForTimeout(600);
  await shot(page, "team-top-1440");
  eq(await page.$$eval(".tm-person", (e) => e.length), 5, "team: five person sections");
  eq(await page.$$eval(".who[disabled]", (e) => e.length), 5, "team: all five photo hotspots disabled while groupPos is null");
  eq(await page.$$eval(".tm-spots", (e) => e.length), 0, "team: no hotspot overlay without positions (nobody is guessed)");
  eq(await page.$$eval(".slot", (e) => e.length > 20), true, "team: every empty field shows a marked slot");
  // names sign themselves
  await view(page, "#nate", 60);
  await page.waitForTimeout(400);
  const clip0 = await page.$eval("#nate .sign", (e) => getComputedStyle(e).clipPath);
  await page.waitForTimeout(2200);
  const clip1 = await page.$eval("#nate .sign", (e) => getComputedStyle(e).clipPath);
  note(clip0 !== clip1 && (await page.$eval("#nate .sign", (e) => e.classList.contains("is-in"))), "team: Nate's name signs itself when the section arrives (clip-path animates)");
  await shot(page, "team-person-1440");
  eq(await page.$$eval("details.follow, .f-map, .f-line, .f-list", (e) => e.length), 0, "team: no Follow their work feature");
  eq((await page.content()).includes("Led by"), false, "team: no Led by credit");
  await page.context().close();
  // groupPos enabled state: simulate by serving no change; check markup path with a query is not possible, so test CSS/JS on a synthetic page
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "team");
  await page.evaluate(() => {
    const ul = document.querySelector(".tm-whoset");
    const li = ul.children[0];
    li.innerHTML = '<a class="who on" href="#aidan" data-person="aidan"><b>Aidan</b></a>';
    const svg = document.querySelector(".tm-frame");
    svg.insertAdjacentHTML("beforeend", '<svg class="tm-spots" viewBox="0 0 2000 1500"><a class="spot" href="#aidan" data-person="aidan"><circle class="hit" cx="300" cy="300" r="130"/><circle class="ring" cx="300" cy="300" r="86"/><text class="nm" x="300" y="490" text-anchor="middle">Aidan</text></a></svg>');
  });
  await page.hover(".tm-spots .hit");
  await page.waitForTimeout(300);
  eq(await page.$eval(".tm-spots .nm", (e) => getComputedStyle(e).opacity), "1", "team: an enabled hotspot shows the name on hover");
  await page.click(".tm-spots .hit");
  await page.waitForTimeout(500);
  eq(await page.evaluate(() => location.hash), "#aidan", "team: tapping a hotspot jumps to that person");
  await page.context().close();
  // phone
  page = await newPage(browser, 390, 844, false);
  await goto(page, "team");
  await view(page, "#maddie", 60); await page.waitForTimeout(2400);
  await shot(page, "team-person-390");
  await page.context().close();

  // ------------------------------------------------------------------ GALLERY
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "gallery");
  eq(await page.$$eval(".g-link", (e) => e.length), 34, "gallery: 34 readable photos (33 from v2 plus the FDR team photo; one HEIC unreadable and listed as a slot)");
  eq(await page.$$eval(".g-hole", (e) => e.length), 1, "gallery: the unreadable photo shows a marked slot, not a broken image");
  await page.click('button[data-cat="drop"]');
  eq(await page.$$eval(".g-item:not([hidden]):not(.g-hole)", (e) => e.length), 5, "gallery: Drop Test filter shows 5");
  eq(await txt(page, "[data-status]"), "Showing 5 of 34 photos (Drop Test).", "gallery: status line announces the filter");
  eq(await page.$$eval(".g-cat:not([hidden])", (e) => e.length), 1, "gallery: other categories hide");
  await page.click('button[data-cat="all"]');
  await page.click("button[data-process]");
  const nproc = await page.$$eval(".g-item:not([hidden]):not(.g-hole)", (e) => e.length);
  eq(nproc, 6, "gallery: Process filter shows the 6 working documents");
  await page.click('button[data-cat="drop"]');
  eq(await page.$$eval(".g-cat:not([hidden])", (e) => e.length), 0, "gallery: Drop Test + Process has no match");
  eq(await page.$eval("[data-empty]", (e) => !e.hidden), true, "gallery: empty state offers a reset");
  await page.click("[data-empty] [data-reset]");
  eq(await page.$$eval(".g-item:not([hidden]):not(.g-hole)", (e) => e.length), 34, "gallery: reset shows all 34 again");
  await page.click('button[data-cat="substrates"]');
  eq(await page.$$eval(".g-sub:not([hidden])", (e) => e.length), 2, "gallery: Substrates keeps both sub-groups");
  await page.click('button[data-cat="all"]');
  // lightbox
  await view(page, "#drop", 80);
  await page.click("#drop .g-link >> nth=2");
  await page.waitForTimeout(400);
  eq(await page.$eval("dialog.lb", (d) => d.open), true, "lightbox: opens on click");
  eq(await txt(page, ".lb-cap"), "Drop test, filtered dispersal", "lightbox: shows the caption");
  note((await txt(page, ".lb-side")).includes("HexaFlow team") && (await txt(page, ".lb-side")).includes("not recorded yet"), "lightbox: shows credit and date");
  eq(await txt(page, ".lb-count"), "32 of 34", "lightbox: counts within the current set");
  await shot(page, "gallery-lightbox-1440");
  await page.keyboard.press("ArrowRight");
  eq(await txt(page, ".lb-cap"), "Drop test, channels filling", "lightbox: ArrowRight goes to the next photo");
  await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft");
  eq(await txt(page, ".lb-cap"), "Water dispersal, dyed, post-drop", "lightbox: ArrowLeft goes back");
  eq(await page.$eval(".lb-flag", (e) => !e.hidden), true, "lightbox: a caption that does not match its photo is flagged for the team");
  await page.keyboard.press("End");
  eq(await txt(page, ".lb-count"), "34 of 34", "lightbox: End jumps to the last photo of the whole set");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  eq(await page.$eval("dialog.lb", (d) => d.open), false, "lightbox: Escape closes");
  eq(await page.evaluate(() => document.activeElement.classList.contains("g-link")), true, "lightbox: focus returns to the photo that opened it");
  await page.keyboard.press("Enter");
  eq(await page.$eval("dialog.lb", (d) => d.open), true, "lightbox: opens from the keyboard (Enter)");
  await page.click(".lb-x");
  eq(await page.$eval("dialog.lb", (d) => d.open), false, "lightbox: Close button closes");
  // filtered lightbox only walks the visible set
  await page.click('button[data-cat="team"]');
  await page.click(".g-cat:not([hidden]) .g-link >> nth=0");
  await page.waitForTimeout(300);
  eq(await txt(page, ".lb-count"), "1 of 3", "lightbox: with a filter on, it only walks the filtered photos");
  await page.keyboard.press("Escape");
  await page.context().close();
  page = await newPage(browser, 390, 844, false);
  await goto(page, "gallery");
  await view(page, "#drop", 60);
  await page.click("#drop .g-link >> nth=0");
  await page.waitForTimeout(400);
  await shot(page, "gallery-lightbox-390");
  const lbBox = await page.evaluate(() => { const i = document.querySelector(".lb-stage img").getBoundingClientRect(); const d = document.documentElement.clientWidth; return i.right <= d + 1 && i.left >= -1; });
  eq(lbBox, true, "lightbox 390: photo fits the screen width");
  await page.context().close();

  // ------------------------------------------------------------------ CAD
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "cad");
  eq(await page.$$eval(".dr-thumb", (e) => e.length), 14, "cad: 14 drawing sheets");
  eq(await page.$$eval("a.nf-file[href]", (e) => e.length), 35, "cad: 35 native downloads exist as links");
  eq(await page.$$eval(".nf-miss", (e) => e.length), 2, "cad: the 2 files not in the site are marked slots, not links");
  const dl = await page.$$eval("a.nf-file", (a) => a.map((x) => x.getAttribute("href")));
  let badDl = 0;
  for (const hh of dl) { const r = await page.request.get(new URL(hh, BASE).href); if (r.status() !== 200) badDl++; }
  eq(badDl, 0, "cad: every native download link returns 200");
  eq(await page.$$eval(".pv", (e) => e.length), 15, "cad: 15 previous-version families");
  eq(await page.$$eval(".pv-table tbody tr", (e) => e.length), 65, "cad: all 65 dated previous files listed");
  await page.click(".pv summary >> nth=0");
  await page.waitForTimeout(200);
  await view(page, "#previous", 80);
  await shot(page, "cad-previous-1440");
  await view(page, "#drawings", 80);
  await shot(page, "cad-drawings-1440");
  const nos = await page.$$eval(".dr-thumb", (a) => a.map((x) => x.getAttribute("data-no")));
  await page.click(".dr-thumb >> nth=3");
  await page.waitForTimeout(600);
  eq(await page.$eval("dialog.dv", (d) => d.open), true, "viewer: opens on click");
  eq((await txt(page, ".dv-title")).includes(nos[3]), true, "viewer: shows the sheet number (" + nos[3] + ")");
  eq(await txt(page, ".dv-zoom"), "100%", "viewer: starts fitted (100%)");
  const box = await page.$eval(".dv-stage", (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.mouse.move(box[0], box[1]);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -300);
  await page.waitForTimeout(200);
  const z1 = parseInt(await txt(page, ".dv-zoom"), 10);
  note(z1 > 200, "viewer: mouse wheel zooms in (" + z1 + "%)");
  const t0 = await page.$eval(".dv-stage img", (e) => e.style.transform);
  await page.mouse.down(); await page.mouse.move(box[0] - 150, box[1] - 80, { steps: 6 }); await page.mouse.up();
  const t1 = await page.$eval(".dv-stage img", (e) => e.style.transform);
  note(t0 !== t1, "viewer: dragging pans");
  await shot(page, "cad-zoom-1440");
  await page.keyboard.press("0");
  eq(await txt(page, ".dv-zoom"), "100%", "viewer: 0 refits");
  await page.keyboard.press("+");
  note(parseInt(await txt(page, ".dv-zoom"), 10) > 100, "viewer: + zooms in from the keyboard");
  await page.keyboard.press("-"); await page.keyboard.press("-");
  note(parseInt(await txt(page, ".dv-zoom"), 10) < 100, "viewer: - zooms out");
  await page.keyboard.press("0"); await page.keyboard.press("+"); await page.keyboard.press("+");
  const k0 = await page.$eval(".dv-stage img", (e) => e.style.transform);
  await page.keyboard.press("ArrowLeft");
  const k1 = await page.$eval(".dv-stage img", (e) => e.style.transform);
  note(k0 !== k1, "viewer: arrow keys pan");
  await page.keyboard.press("]");
  note((await txt(page, ".dv-title")).includes(nos[4]), "viewer: ] opens the next sheet");
  await page.keyboard.press("[");
  note((await txt(page, ".dv-title")).includes(nos[3]), "viewer: [ goes back");
  await page.keyboard.press("0");
  await page.dblclick(".dv-stage");
  note(parseInt(await txt(page, ".dv-zoom"), 10) > 150, "viewer: double-click zooms in");
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  eq(await page.$eval("dialog.dv", (d) => d.open), false, "viewer: Escape closes");
  eq(await page.evaluate(() => document.activeElement.classList.contains("dr-thumb")), true, "viewer: focus returns to the thumbnail");
  await page.context().close();
  // pinch on a touch context
  const tctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page = await tctx.newPage();
  await goto(page, "cad");
  await page.evaluate(() => document.querySelector(".dr-thumb").click());
  await page.waitForTimeout(600);
  const cdp = await tctx.newCDPSession(page);
  const sb = await page.$eval(".dv-stage", (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const tp = (x1, x2) => [{ x: sb[0] - x1, y: sb[1], id: 1 }, { x: sb[0] + x2, y: sb[1], id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp(30, 30) });
  for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp(30 + i * 12, 30 + i * 12) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(200);
  note(parseInt(await txt(page, ".dv-zoom"), 10) > 150, "viewer 390: pinch zooms (" + (await txt(page, ".dv-zoom")) + ")");
  await shot(page, "cad-zoom-390");
  await tctx.close();
  page = await newPage(browser, 390, 844, false);
  await goto(page, "cad");
  await view(page, "#native-files", 60);
  await shot(page, "cad-downloads-390");
  await page.context().close();

  // ------------------------------------------------------------------ MISSION
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "mission");
  await page.evaluate(() => document.querySelector("#boxfig").scrollIntoView({ block: "start" }));
  await page.waitForTimeout(500);
  const early = await page.$$eval("#boxfig .pin", (p) => p.filter((x) => getComputedStyle(x).opacity === "1").length);
  await shot(page, "mission-drawing-1440");
  await page.waitForTimeout(7500);
  const late = await page.$$eval("#boxfig .pin", (p) => p.filter((x) => getComputedStyle(x).opacity === "1").length);
  note(early < 9 && late === 9, `mission: the box draws itself and the 9 pen labels appear one by one (${early} then ${late})`);
  await shot(page, "mission-box-1440");
  eq(await page.$$eval(".pins li", (e) => e.length), 9, "mission: nine constraints listed in words");
  await page.context().close();
  page = await newPage(browser, 390, 844, false);
  await goto(page, "mission");
  await page.evaluate(() => document.querySelector("#boxfig").scrollIntoView({ block: "start" }));
  await page.waitForTimeout(7500);
  await shot(page, "mission-box-390");
  await page.context().close();

  // ------------------------------------------------------------------ SOURCES
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "sources");
  eq(await page.$$eval(".src-list > li", (e) => e.length), 36, "sources: all 34 v2 entries plus 2 colophon additions");
  eq(await page.$$eval(".src-pend", (e) => e.length), 22, "sources: 22 citation pending tags, one per entry without a verified url");
  eq(await page.$$eval(".src-cat", (e) => e.length), 10, "sources: all 10 v2 categories");
  eq(await page.$$eval(".src-team li", (e) => e.length), 5, "sources: all five team members");
  note(await page.evaluate(() => /NASA HUNCH/.test(document.querySelector("#nasa-hunch").innerText) && /no tracking, no cookies and no analytics/i.test(document.querySelector("#privacy").innerText)), "sources: NASA HUNCH credit and privacy note present");
  await view(page, "#privacy", 80);
  await shot(page, "sources-notes-1440");
  await page.context().close();

  // ------------------------------------------------------------------ reduced motion, no JS
  page = await newPage(browser, 1440, 900, true);
  await goto(page, "team");
  await view(page, "#sabrina", 60);
  eq(await page.$eval("#sabrina .sign", (e) => getComputedStyle(e).clipPath), "none", "reduced motion: names are shown in full at once");
  await goto(page, "mission");
  eq(await page.$$eval("#boxfig .pin", (p) => p.filter((x) => getComputedStyle(x).opacity === "1").length), 9, "reduced motion: the whole box and every label are drawn at once");
  await shot(page, "mission-reduced-motion-1440");
  await page.context().close();
  for (const p of pages) {
    const np = await newPage(browser, 1440, 900, false, false);
    await goto(np, p);
    const info = await np.evaluate(() => ({ h1: !!document.querySelector("h1"), main: document.querySelector("main").innerText.length, jsonly: [...document.querySelectorAll(".js-only")].every((e) => getComputedStyle(e).display === "none") }));
    note(info.h1 && info.main > 1500 && info.jsonly, `no JS: ${p} still has its content, js-only widgets hidden (${info.main} chars)`);
    if (p === "mission") {
      const pins = await np.$$eval("#boxfig .pin", (x) => x.filter((y) => getComputedStyle(y).opacity === "1").length);
      eq(pins, 9, "no JS: mission drawing fully visible");
    }
    if (p === "gallery") eq(await np.$$eval(".g-item:not([hidden])", (e) => e.length), 35, "no JS: gallery shows every photo (plus the unreadable slot)");
    if (p === "cad") eq(await np.$$eval(".dr-thumb[href]", (e) => e.length), 14, "no JS: drawings are plain links to the full image");
    await np.context().close();
  }

  // ------------------------------------------------------------------ no credits of any kind that rank people (removed per Lucas, 2026-11-25)
  for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith(".njk"))) {
    const t = fs.readFileSync(path.join(SRC, f), "utf8");
    eq(/\{\{\s*led\(|Led by/.test(t), false, `${f}: no led() call or "Led by" text`);
  }
  eq(fs.existsSync(path.join(SRC, "_data", "leads.js")), false, "leads.js is gone");

  // ------------------------------------------------------------------ results
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

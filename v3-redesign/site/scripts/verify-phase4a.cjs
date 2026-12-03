// Phase 4a verification: The Nanolab page (live 3D viewer, parts panel, mount tree, needs table, part cards).
// Dev server on :8081 must be running (or set BASE). Headless WebGL needs a software renderer:
//   PLAYWRIGHT_BROWSERS_PATH="C:\Lucas's Jarvis\tools\playwright\browsers" node scripts/verify-phase4a.cjs
const fs = require("fs");
const path = require("path");
const { chromium } = require("C:/Lucas's Jarvis/tools/playwright/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:8081/";
const PROOF = path.join(__dirname, "..", "proof");
const N = require("../src/_data/nanolab.js");
const require_closed = require("../src/_data/closedPose.json");
const results = [];
const note = (ok, msg) => { results.push({ ok, msg }); console.log((ok ? "PASS " : "FAIL ") + msg); };
const eq = (a, b, msg) => note(a === b, msg + (a === b ? "" : `  (got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)})`));
const ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

async function newPage(browser, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: opts.js !== false, reducedMotion: "no-preference" });
  if (opts.noGL) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; });
  const page = await ctx.newPage();
  page.errs = [];
  page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && !/GPU stall|swiftshader|WebGL/i.test(m.text()))) page.errs.push(m.type() + ": " + m.text()); });
  page.on("pageerror", (e) => page.errs.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => { if (!r.url().includes("fonts.g")) page.errs.push("requestfailed: " + r.url()); });
  page.on("response", (r) => { if (r.status() >= 400) page.errs.push("http " + r.status() + ": " + r.url()); });
  return page;
}
const shot = (page, name, el) => (el ? page.locator(el).screenshot({ path: path.join(PROOF, name + ".png") }) : page.screenshot({ path: path.join(PROOF, name + ".png") }));
const stats = (page) => page.evaluate(() => document.querySelector("#nviewer").nlViewer.stats());
const center = (page, sel) => page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center" }), sel);
async function waitReady(page) {
  await page.waitForFunction(() => ["ready", "error", "nowebgl"].includes(document.querySelector("#nviewer").dataset.state), null, { timeout: 120000 });
  await page.waitForTimeout(900);
}

(async () => {
  const browser = await chromium.launch({ args: ARGS });

  for (const [w, h, tag] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    const page = await newPage(browser, w, h);
    await page.goto(BASE + "nanolab.html", { waitUntil: "networkidle" });
    // the model must NOT load before the viewer is near (lazy)
    const early = await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => /nanolab3d|\.gltf|\.glb|\.bin/.test(r.name)).length);
    if (tag === "390") eq(early, 0, `${tag}px: three.js and the 2 MB model are not requested before the viewer scrolls near`);
    // --- intro: loads while just below the fold, waits closed, then slides open once on screen
    await page.evaluate(() => { const s = document.querySelector("#nv-stage"); window.scrollTo(0, s.getBoundingClientRect().top + scrollY - innerHeight - 150); });
    await waitReady(page);
    eq(await page.$eval("#nviewer", (e) => e.dataset.state), "ready", `${tag}px: the model loads (state ready)`);
    await page.waitForTimeout(1200);
    const c0 = await stats(page);
    eq(c0.explode, 0, `${tag}px: intro: off screen the model waits closed (explode 0)`);
    eq(await page.$eval("#nv-explode", (e) => e.value), "0", `${tag}px: intro: slider reads 0 while closed`);
    eq(N.clientJson.includes('"closedOffsets":[['), true, `${tag}px: intro: closed-pose offsets reach the page`);
    const pose = await page.evaluate(() => document.querySelector("#nviewer").nlViewer.pose());
    eq(pose.length, Object.keys(require_closed).length, `${tag}px: intro: every part in closedPose.json moves in the viewer (both side doors too)`);
    eq(new Set(pose.map((c) => c.name)).size, pose.length, `${tag}px: intro: no part is moved twice`);
    await center(page, "#nv-stage");
    await page.waitForTimeout(500);
    await shot(page, `nanolab-intro-closed-${tag}`, "#nv-stage");
    await page.waitForFunction(() => document.querySelector("#nviewer").nlViewer.stats().explode >= 0.5, null, { timeout: 20000 });
    const c1 = await stats(page);
    note(c1.extent > c0.extent * 1.15, `${tag}px: intro: on screen it slides open to the saved layout (extent ${c0.extent.toFixed(3)} -> ${c1.extent.toFixed(3)})`);
    eq(await page.$eval("#nv-explode", (e) => e.value), "50", `${tag}px: intro: slider ends at 50 (the saved CAD layout)`);
    eq(await page.$eval("#nv-explode", (e) => e.getAttribute("aria-valuetext")), "As saved in the CAD", `${tag}px: intro: slider value text says where it is`);
    let st = await stats(page);
    note(st.meshes >= 49 && st.unmapped === 0, `${tag}px: ${st.meshes} meshes, every one mapped to a listed part (unmapped ${st.unmapped})`);
    eq(st.visible, st.meshes, `${tag}px: everything visible at the start`);
    const labelsDefault = await page.$eval("#nv-labels", (e) => e.getAttribute("aria-pressed"));
    eq(labelsDefault, tag === "390" ? "false" : "true", `${tag}px: labels default ${tag === "390" ? "off on a phone" : "on"}`);
    if (tag === "1440") {
      const nl = await page.$$eval(".nv-label[visibility=visible]", (e) => e.length);
      note(nl >= 5, `${tag}px: ${nl} labels drawn`);
    }
    await page.waitForTimeout(400);
    await shot(page, `nanolab-viewer-${tag}`, "#nviewer");

    // --- hide / show a part and a subsystem
    const shellMeshes = await page.evaluate(() => { const v = document.querySelector("#nviewer").nlViewer; return v.stats().meshes; });
    await page.click('[data-eye="nanolab-shell"]');
    let s2 = await stats(page);
    eq(s2.visible, st.meshes - 1, `${tag}px: eye on Nanolab Shell hides its mesh (${st.meshes} -> ${s2.visible})`);
    eq(await page.$eval('[data-eye="nanolab-shell"]', (e) => e.getAttribute("aria-pressed")), "false", `${tag}px: the eye shows hidden state`);
    await page.waitForTimeout(500);
    await shot(page, `nanolab-hidden-part-${tag}`, "#nviewer");
    await page.click('[data-eye="nanolab-shell"]');
    eq((await stats(page)).visible, st.meshes, `${tag}px: eye again shows it`);
    await page.click('[data-eye-group="TDC"]');
    s2 = await stats(page);
    note(s2.visible < st.meshes - 3, `${tag}px: the TDC subsystem eye hides all its parts (${st.meshes} -> ${s2.visible})`);
    await page.click("#nvp-show");
    eq((await stats(page)).visible, st.meshes, `${tag}px: Show all restores`);
    await page.click('[data-eye="hexaflow-pcb"]');
    s2 = await stats(page);
    note(s2.visible <= st.meshes - 11, `${tag}px: hiding the PCB hides its ${st.meshes - s2.visible} components too`);
    await page.click("#nvp-show");

    // --- isolate from the panel, info card, clear
    await page.click('[data-pick="water-injection"]');
    s2 = await stats(page);
    eq(s2.visible, 1, `${tag}px: click a part isolates it (1 mesh visible)`);
    eq(await page.$eval(".nv-info", (e) => !e.hidden), true, `${tag}px: info card shows`);
    await page.waitForTimeout(600);
    await shot(page, `nanolab-isolate-${tag}`, "#nviewer");
    await page.click("#nv-reset");
    st = await stats(page);
    eq(st.visible, st.meshes, `${tag}px: Reset brings everything back`);

    // --- click in the 3D view picks a part
    await center(page, "#nv-stage");
    await page.waitForTimeout(300);
    const box = await (await page.$("#nv-stage")).boundingBox();
    let picked = null;
    for (let fy = 0.3; fy < 0.85 && !picked; fy += 0.1) for (let fx = 0.3; fx < 0.85 && !picked; fx += 0.1) {
      await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
      await page.waitForTimeout(80);
      const s3 = await stats(page);
      if (s3.visible < s3.meshes) picked = s3;
    }
    note(!!picked, `${tag}px: clicking the model in 3D isolates the part under the pointer`);
    await page.click("#nv-reset");

    // --- explode
    const e0 = (await stats(page)).extent;
    await page.$eval("#nv-explode", (el) => { el.value = 100; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForTimeout(300);
    const e1 = (await stats(page)).extent;
    note(e1 > e0 * 1.35, `${tag}px: explode slider pulls it apart (extent ${e0.toFixed(2)} -> ${e1.toFixed(2)})`);
    await page.waitForTimeout(400);
    await shot(page, `nanolab-explode-${tag}`, "#nv-stage");
    await page.click("#nv-reset");
    eq(await page.$eval("#nv-explode", (e) => e.value), "50", `${tag}px: Reset puts the slider back to the saved layout`);

    // --- labels toggle, isolate toggle, fullscreen
    const lab0 = await page.$eval(".nv-labels", (e) => e.classList.contains("is-off"));
    await page.click("#nv-labels");
    eq(await page.$eval(".nv-labels", (e) => e.classList.contains("is-off")), !lab0, `${tag}px: Labels button toggles the labels`);
    await page.click("#nv-isolate");
    await page.click('[data-pick="tdc-assembly-v2"]');
    s2 = await stats(page);
    note(s2.ghost > 0 && s2.visible === s2.meshes, `${tag}px: with Isolate off, a click ghosts the rest (${s2.ghost} ghosted) instead of hiding`);
    await page.click("#nv-isolate");
    await page.click("#nv-reset");
    await page.click("#nv-full");
    await page.waitForTimeout(500);
    const fs1 = await page.evaluate(() => !!document.fullscreenElement || document.querySelector("#nviewer").classList.contains("is-expanded"));
    note(fs1, `${tag}px: Fullscreen enters (API or the fixed fallback)`);
    if (tag === "1440") await shot(page, "nanolab-fullscreen-1440");
    await page.click("#nv-full");
    await page.waitForTimeout(300);

    // --- tree
    await center(page, "#mounts");
    await page.waitForTimeout(300);
    await page.click('#nl-tree [data-tree="tdc-assembly-v2"]');
    await page.waitForTimeout(500);
    const marks = await page.evaluate(() => ({ self: document.querySelectorAll(".tn.is-self").length, att: document.querySelectorAll(".tn.is-attached").length, dim: document.querySelectorAll(".tn.is-dim").length }));
    note(marks.self === 1 && marks.att >= 5 && marks.dim >= 5, `${tag}px: tree click marks 1 part, ${marks.att} attached, ${marks.dim} dimmed`);
    s2 = await stats(page);
    note(s2.ghost > 0 && s2.lit > 0, `${tag}px: the 3D model highlights the same (${s2.lit} lit, ${s2.ghost} ghosted)`);
    await center(page, "#nl-tree");
    await shot(page, `nanolab-tree-${tag}`, "#mounts");
    await page.click('#nl-tree .tn-fast >> nth=0');
    const status = await page.$eval("#tr-status", (e) => e.textContent);
    note(/M3 heat-set insert/.test(status) && /to confirm/.test(status), `${tag}px: the M3 heat-set insert node explains itself (${status.slice(0, 70)}...)`);
    await page.click("#tr-clear");
    eq(await page.$$eval(".tn.is-dim", (e) => e.length), 0, `${tag}px: Clear highlight removes the dimming`);
    eq(await page.$$eval(".tn .chip", (e) => e.length) >= 3, true, `${tag}px: relationships read between the lines carry a "to confirm" chip`);
    await page.click("#tr-close");
    const closed = await page.$$eval(".tn.is-closed", (e) => e.length);
    note(closed > 3, `${tag}px: Collapse all collapses (${closed} closed)`);
    await page.click("#tr-open");

    // --- needs table and filters
    await center(page, "#needs");
    const rowsAll = await page.$$eval("#nd-table tbody tr", (e) => e.length);
    eq(rowsAll, N.needs.length, `${tag}px: needs table lists all ${N.needs.length} rows`);
    const counts = {};
    for (const f of ["water", "pcb", "pi", "all"]) {
      await page.click(`[data-filter="${f}"]`);
      counts[f] = await page.$$eval("#nd-table tbody tr:not(.is-off)", (e) => e.length);
    }
    eq(counts.water, N.needs.filter((n) => n.tags.includes("water")).length, `${tag}px: water path filter (${counts.water} rows)`);
    eq(counts.pcb, N.needs.filter((n) => n.tags.includes("pcb")).length, `${tag}px: powered by the PCB filter (${counts.pcb} rows)`);
    eq(counts.pi, N.needs.filter((n) => n.tags.includes("pi")).length, `${tag}px: data to the Pi filter (${counts.pi} rows)`);
    eq(counts.all, N.needs.length, `${tag}px: All parts restores`);
    await page.click('[data-filter="water"]');
    await center(page, "#needs");
    await shot(page, `nanolab-needs-${tag}`, "#needs");
    await page.click("#nd-show");
    await page.waitForTimeout(900);
    s2 = await stats(page);
    note(s2.lit > 0 && s2.ghost > 0, `${tag}px: "Show these on the model" lights the water-path parts in 3D (${s2.lit} lit)`);
    await shot(page, `nanolab-needs-model-${tag}`, "#nviewer");
    await page.click("#nv-reset");
    await page.click('[data-filter="all"]');

    // --- every part
    await center(page, "#parts");
    const cards = await page.$$eval(".pc", (e) => e.length);
    eq(cards, N.cards, `${tag}px: ${N.cards} spec cards`);
    const deadLinks = await page.$$eval('a[href^="#part-"]', (as) => as.map((a) => a.getAttribute("href")).filter((h) => !document.querySelector(h)));
    eq(deadLinks.length, 0, `${tag}px: every link to a spec card has a card (${[...new Set(deadLinks)].join(", ") || "none dead"})`);
    const blurbs = await page.$$eval(".pc .pc-desc", (e) => e.filter((x) => /^(On this board|In the CAD this connector)/.test(x.textContent)).length);
    eq(blurbs, 2, `${tag}px: the PCB and USB-B cards carry their sub-part blurb`);
    await page.evaluate(() => { const s = document.querySelector(".rs-snap"); if (s) s.closest(".pc").scrollIntoView({ block: "center" }); });
    await page.waitForFunction(() => document.querySelectorAll(".rs-snap:not([hidden])").length >= 1, null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const snaps = await page.$$eval(".rs-snap:not([hidden])", (e) => e.filter((i) => i.src.startsWith("data:image")).length);
    const snapWanted = N.parts.some((p) => !p.folded && !p.render.turntable && !p.render.hero && p.hasMesh);
    note(!snapWanted || snaps >= 1, `${tag}px: live snapshots appear in the remaining render slots (${snaps} so far, the rest as they scroll near)`);
    const spins = await page.$$eval(".rs-stage.turntable", (e) => e.length);
    eq(spins, N.parts.filter((p) => !p.folded && p.render.turntable).length, `${tag}px: every part with 36 frames on disk gets a turntable`);
    for (const y of [0, 1, 2, 3]) { await page.evaluate((k) => window.scrollBy(0, k * 700), y ? 1 : 0); await page.waitForTimeout(700); }
    await center(page, "#parts");
    const pb = await page.evaluate(() => { const r = document.querySelector("#parts").getBoundingClientRect(); return { x: 0, y: r.top + scrollY, w: document.documentElement.clientWidth }; });
    await page.screenshot({ path: path.join(PROOF, `nanolab-parts-${tag}.png`), fullPage: true, clip: { x: 0, y: pb.y, width: pb.w, height: tag === "390" ? 2600 : 2300 } });
    await page.click('[data-psub="Water"]');
    const wcards = await page.$$eval(".pc:not(.is-off)", (e) => e.length);
    eq(wcards, N.parts.filter((p) => !p.folded && p.subsystem === "Water").length, `${tag}px: subsystem filter on the cards (${wcards} Water)`);
    await page.click('[data-psub="all"]');
    const slotText = await page.$$eval(".rs-note", (e) => e.length);
    eq(slotText, N.parts.filter((p) => !p.folded && !p.render.turntable && !p.render.hero).length, `${tag}px: only cards without renders keep the "Studio render coming" slot`);
    const loaded = await page.evaluate(async () => { const st = document.querySelector(".rs-stage.turntable"); st.scrollIntoView(); const im = st.querySelector("img"); im.loading = "eager"; await im.decode().catch(() => {}); return im.naturalWidth; });
    eq(loaded, 1200, `${tag}px: the first turntable frame loads (1200 px wide)`);
    await page.click('.pc[data-part="plant-clip-v2"] [data-show3d]');
    await page.waitForTimeout(1200);
    eq((await stats(page)).visible, 1, `${tag}px: a card's "Show in 3D" isolates that part`);
    await page.click("#nv-reset");

    // --- page-wide checks (after the viewer ran)
    await page.evaluate(() => window.scrollTo(0, 0));
    const over = await page.evaluate(() => { const d = document.documentElement; return { sw: d.scrollWidth, cw: d.clientWidth, bw: document.body.scrollWidth }; });
    note(over.sw <= over.cw + 1 && over.bw <= over.cw + 1, `${tag}px: no horizontal scroll (${over.sw}/${over.cw})`);
    // pen marks (existing site code) set SVG drawing attributes as style on <path>; everything else must have none
    const bad = await page.evaluate(() => [...document.querySelectorAll("[style]")].filter((e) => (e.getAttribute("style") || "").trim() && !/^(path|circle|rect|g|text|line|polygon|ellipse|tspan|svg)$/i.test(e.tagName)).map((e) => e.tagName + ":" + e.getAttribute("style").slice(0, 40)));
    note(bad.length === 0, `${tag}px: no inline style attributes outside the existing SVG pen marks (${bad.slice(0, 3).join(", ")})`);
    note(page.errs.length === 0, `${tag}px: no console errors, warnings or failed requests` + (page.errs.length ? " -> " + page.errs.slice(0, 5).join(" | ") : ""));
    await page.context().close();
  }

  // --- no WebGL: static image and message, the rest works
  {
    const page = await newPage(browser, 1440, 900, { noGL: true });
    await page.goto(BASE + "nanolab.html", { waitUntil: "networkidle" });
    await center(page, "#nv-stage");
    await waitReady(page);
    eq(await page.$eval("#nviewer", (e) => e.dataset.state), "nowebgl", "no WebGL: state nowebgl");
    note(await page.$eval(".nv-fallback", (e) => e.getBoundingClientRect().width > 300 && getComputedStyle(e).display !== "none"), "no WebGL: the static CAD image is shown");
    note(/cannot run WebGL/.test(await page.$eval(".nv-msg", (e) => e.textContent)), "no WebGL: a plain message explains it");
    note(await page.$eval("#nv-explode", (e) => e.disabled), "no WebGL: 3D controls stay disabled");
    await page.click('#nl-tree [data-tree="water-injection"]');
    eq(await page.$$eval(".tn.is-self", (e) => e.length), 1, "no WebGL: the tree still works");
    await page.click('[data-filter="pi"]');
    eq(await page.$$eval("#nd-table tbody tr:not(.is-off)", (e) => e.length), N.needs.filter((n) => n.tags.includes("pi")).length, "no WebGL: the needs filters still work");
    await shot(page, "nanolab-nowebgl-1440", "#nviewer");
    const errs = page.errs.filter((e) => !/WebGL|context/i.test(e));
    note(errs.length === 0, "no WebGL: no console errors" + (errs.length ? " -> " + errs.join(" | ") : ""));
    await page.context().close();
  }

  // --- no JavaScript: image, tree, table, cards all in the HTML
  {
    const page = await newPage(browser, 1440, 900, { js: false });
    await page.goto(BASE + "nanolab.html", { waitUntil: "load" });
    note(await page.$eval(".nv-fallback", (e) => e.getBoundingClientRect().width > 300), "no JS: the static image shows");
    eq(await page.$$eval(".nv-panel, .nv-controls, .nv-status", (e) => e.filter((x) => getComputedStyle(x).display !== "none").length), 0, "no JS: the 3D controls are hidden");
    eq(await page.$$eval("#nl-tree .tn", (e) => e.length), N.total, "no JS: the whole mount tree is in the HTML");
    eq(await page.$$eval("#nd-table tbody tr", (e) => e.length), N.needs.length, "no JS: the needs table is in the HTML");
    eq(await page.$$eval(".pc", (e) => e.length), N.cards, "no JS: every spec card is in the HTML");
    await page.context().close();
  }

  // --- reduced motion: the viewer still loads and works (no camera tween)
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(BASE + "nanolab.html", { waitUntil: "networkidle" });
    await center(page, "#nv-stage");
    await waitReady(page);
    eq((await stats(page)).explode, 0.5, "reduced motion: no intro slide, the model shows the saved layout straight away");
    // labels of parts inside the closed shell fade in as they slide out
    const inside = await page.evaluate(() => document.querySelector("#nviewer").nlViewer.insideLabels());
    note(inside.length >= 3 && !inside.includes("nanolab-shell") && !inside.some((i) => /door/.test(i)), `labels: ${inside.length} parts count as inside when closed (${inside.join(", ")}); shell and doors do not`);
    const shown = async (v) => {
      await page.$eval("#nv-explode", (el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, v);
      await page.waitForTimeout(500);
      return page.evaluate(() => [...document.querySelectorAll(".nv-label[visibility=visible]")].map((g) => [g.textContent, g.getAttribute("opacity")]));
    };
    const names = await page.evaluate((ids) => { const d = JSON.parse(document.querySelector("#nl-data").textContent); return ids.map((i) => d.parts[i].n); }, inside);
    const at0 = await shown(0), at20 = await shown(20), at50 = await shown(50);
    eq(at0.filter(([t]) => names.includes(t)).length, 0, "labels: closed, no label points at a part hidden inside");
    note(at0.length >= 1, `labels: closed, outside parts keep their labels (${at0.map((x) => x[0]).join(", ")})`);
    note(at20.some(([t, o]) => names.includes(t) && o && +o > 0 && +o < 1), "labels: part-way open, inside labels are fading in");
    note(at50.some(([t, o]) => names.includes(t) && o === null), "labels: at the saved layout, inside labels are fully shown");
    await page.click('[data-pick="camera-led-module"]');
    const rs = await stats(page);
    note(rs.partsVisible.includes("camera-led-module") && rs.visible < rs.meshes, "reduced motion: the viewer works (isolates the module and its mount)");
    await ctx.close();
  }

  // --- turntable (only when Phase 4b frames exist for some part)
  const withTurn = N.parts.filter((p) => p.render.turntable);
  console.log(`INFO ${withTurn.length} parts have a 36-frame turntable on disk, ${N.parts.filter((p) => p.render.hero).length} a hero render`);

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})();

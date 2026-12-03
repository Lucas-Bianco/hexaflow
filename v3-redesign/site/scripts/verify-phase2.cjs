// Phase 2 verification: the four Science pages. Dev server on :8081 must be running.
//   PLAYWRIGHT_BROWSERS_PATH="C:\Lucas's Jarvis\tools\playwright\browsers" node scripts/verify-phase2.cjs
const path = require("path");
const { chromium } = require("C:/Lucas's Jarvis/tools/playwright/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:8081/";
const PROOF = path.join(__dirname, "..", "proof");
const pages = ["geometry", "substrates", "aeroponics", "ai-control"];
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
const goto = async (page, p) => { await page.goto(BASE + p + ".html", { waitUntil: "networkidle" }); };
const view = async (page, sel, off = 100) => { await page.evaluate(([s, o]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - o); }, [sel, off]); await page.waitForTimeout(500); };
const shot = async (page, name, opts = {}) => { await page.screenshot({ path: path.join(PROOF, name + ".png"), ...opts }); };
const txt = (page, sel) => page.$eval(sel, (e) => e.textContent.replace(/\s+/g, " ").trim());
const setRange = (page, sel, v) => page.$eval(sel, (e, val) => { e.value = String(val); e.dispatchEvent(new Event("input", { bubbles: true })); }, v);

(async () => {
  const browser = await chromium.launch();

  // ------------------------------------------------------------------ every page at both widths: errors, scroll
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const p of pages) {
      const page = await newPage(browser, w, h, false);
      await goto(page, p);
      await scrollThrough(page);
      await page.waitForTimeout(300);
      const over = await page.evaluate(() => { const d = document.documentElement; return { sw: d.scrollWidth, cw: d.clientWidth, bw: document.body.scrollWidth }; });
      note(over.sw <= over.cw + 1 && over.bw <= over.cw + 1, `${w}px ${p}: no horizontal scroll (${over.sw}/${over.cw})`);
      note(page.errs.length === 0, `${w}px ${p}: no console errors or failed requests` + (page.errs.length ? " -> " + page.errs.slice(0, 4).join(" | ") : ""));
      const bad = await page.evaluate(() => [...document.querySelectorAll("[style]")].map((e) => e.tagName + ":" + (e.getAttribute("style") || "").slice(0, 40)).filter((s) => !/^(path|circle|rect|g|text|line|polygon|marker|svg|meter|ellipse):/.test(s)));
      note(bad.length === 0, `${w}px ${p}: no inline style attributes in the HTML (${bad.slice(0, 3).join(", ")})`);
      const imgs = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
      note(imgs.length === 0, `${w}px ${p}: all images decode` + (imgs.length ? " -> " + imgs.join(", ") : ""));
      if (w === 390) {
        const hh = await page.evaluate(() => document.documentElement.scrollHeight);
        await shot(page, ({ geometry: "geometry", substrates: "substrates", aeroponics: "aeroponics", "ai-control": "ai" })[p] + "-390", { fullPage: true, clip: { x: 0, y: 0, width: 390, height: Math.min(hh, 9000) } });
      }
      await page.context().close();
    }
  }

  // ------------------------------------------------------------------ GEOMETRY, 1440
  let page = await newPage(browser, 1440, 900, false);
  await goto(page, "geometry");
  await page.waitForTimeout(800);
  await shot(page, "geometry-1440");
  await view(page, "#biomimicry");
  await page.waitForTimeout(3600);
  await shot(page, "geometry-skin-1440");
  // morph
  await view(page, "#morph-h", 60);
  await page.waitForTimeout(3200);
  eq(await page.$eval(".morph-b", (e) => e.getAttribute("opacity")), "1.000", "geometry: skin-to-print slider sweeps once to the printed dome when first seen");
  await setRange(page, "#morph-r", 0);
  eq(await page.$eval(".morph-a", (e) => e.getAttribute("opacity")), "1.000", "geometry: slider back at 0 shows the skin");
  await setRange(page, "#morph-r", 50);
  note((await txt(page, ".morph-cap")).startsWith("Halfway"), "geometry: slider midpoint caption says halfway");
  await shot(page, "geometry-morph-1440");
  // explorer
  await view(page, "#explore", 110);
  await page.waitForTimeout(700);
  eq(await txt(page, "#ex-h"), "53.7 mm", "explorer: default 0.48 mm, 1 g, 30 deg -> 53.7 mm");
  await setRange(page, "#ex-w", 0.3); await page.waitForTimeout(500);
  eq(await txt(page, "#ex-h"), "85.9 mm", "explorer: 0.30 mm -> 85.9 mm");
  await setRange(page, "#ex-w", 1.0); await page.waitForTimeout(500);
  eq(await txt(page, "#ex-h"), "25.8 mm", "explorer: 1.00 mm -> 25.8 mm");
  await page.click("#ex-snap"); await page.waitForTimeout(500);
  eq(await txt(page, "#ex-w-o"), "0.48 mm (ours)", "explorer: snap button returns to the real 0.48 mm");
  await setRange(page, "#ex-g", 0.5); await page.waitForTimeout(500);
  eq(await txt(page, "#ex-h"), "107 mm", "explorer: half gravity doubles the rise (107 mm)");
  await setRange(page, "#ex-a", 0); await page.waitForTimeout(500);
  eq(await txt(page, "#ex-h"), "124 mm", "explorer: contact angle 0 at 0.5 g -> 124 mm");
  await setRange(page, "#ex-a", 30); await setRange(page, "#ex-g", 0); await page.waitForTimeout(600);
  eq(await txt(page, "#ex-h"), "no limit in the model", "explorer: 0 g shows words, not infinity");
  const w0 = await txt(page, "#ex-words");
  note(/no limit/.test(w0) && /until the channel ends/.test(w0) && !/Infinity|∞/.test(w0), "explorer: 0 g sentence says flow continues until the channel ends");
  await shot(page, "geometry-capillary-1440");
  await setRange(page, "#ex-g", 1); await page.waitForTimeout(500);
  await page.focus("#ex-w"); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(400);
  eq(await page.$eval("#ex-w", (e) => e.value), "0.49", "explorer: keyboard ArrowRight moves the width slider");
  await page.keyboard.press("ArrowLeft");
  const lab = await page.$eval("#ex-svg text.big", (e) => e.textContent);
  note(/mm/.test(lab), "explorer: pen label on the drawing reads " + lab);
  // toy
  await view(page, "#toy", 110);
  await page.waitForTimeout(500);
  const rows = await page.$$eval("#toy-table tbody tr", (trs) => trs.map((t) => [...t.querySelectorAll("th,td")].map((c) => c.textContent.trim()).join("|")));
  eq(rows.join(" / "), "Circles on a grid|1.273|0.273|21.5%|3.545|3.545 / Circles packed closest|1.103|0.103|9.3%|3.545|3.545 / Squares|1.000|0.000|0.0%|2.000|4.000 / Hexagons|1.000|0.000|0.0%|1.861|3.722", "toy: table numbers computed in the browser match the numbers in the static HTML");
  eq(await page.$$eval("#tile-hex polygon.cell", (e) => e.length > 100), true, "toy: hexagon panel drawn");
  await page.click('#toy [data-mode="walls"]');
  eq(await page.$eval("#toy", (e) => e.getAttribute("data-mode")), "walls", "toy: Show walls switches mode");
  await page.click('#toy [data-pack="close"]');
  eq(await txt(page, "#tc-note"), "gap 9.3% of the tile", "toy: closest packing shows a 9.3% gap");
  await shot(page, "geometry-toy-1440");
  await page.click('#toy [data-mode="gaps"]'); await page.click('#toy [data-pack="grid"]');
  eq(await txt(page, "#tc-note"), "gap 21.5% of the tile", "toy: grid packing shows a 21.5% gap");
  eq(/6\.9% less wall than a square/.test(await txt(page, "#toy-words")), true, "toy: sentence states 6.9% less wall than squares");
  await view(page, "#the-tdc", 100);
  await page.waitForTimeout(2500);
  await shot(page, "geometry-tdc-1440");
  await page.context().close();

  // ------------------------------------------------------------------ SUBSTRATES, 1440
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "substrates");
  await page.waitForTimeout(800);
  await shot(page, "substrates-1440");
  await view(page, "#matrix", 110);
  await page.waitForTimeout(700);
  const order = () => page.$$eval("#mx-list li", (l) => l.map((x) => x.getAttribute("data-name")));
  const scores = () => page.$$eval("#mx-list li .sc", (l) => l.map((x) => x.textContent));
  const staticCells = () => page.$$eval("#mx-table tbody tr", (trs) => trs.map((t) => [...t.querySelectorAll("td")].map((c) => c.textContent.trim()).join(",")).join(";"));
  const before = await staticCells();
  eq((await order()).join(","), "Rockwool,Clay Pebbles,Illite (Clay),Pine Bark", "matrix: team weights rank Rockwool, Clay Pebbles, Illite, Pine Bark");
  eq((await scores()).join(","), "4.33,4.00,4.00,3.67", "matrix: weighted averages at the team's weights");
  eq(await page.$eval("#mx-ours", (e) => e.classList.contains("on")), true, "matrix: 'our choice' marker shows at the team's weights");
  await page.click('[data-w="5,0,0"]'); await page.waitForTimeout(700);
  eq((await order()).join(","), "Illite (Clay),Clay Pebbles,Pine Bark,Rockwool", "matrix: microgravity only puts Illite first and Rockwool last");
  eq(await page.$eval("#mx-ours", (e) => e.classList.contains("on")), false, "matrix: 'our choice' marker hides when weights change");
  await shot(page, "substrates-matrix-1440");
  await page.click('[data-w="0,5,0"]'); await page.waitForTimeout(500);
  eq((await order())[0], "Rockwool", "matrix: containment only keeps Rockwool first");
  await page.click('[data-w="0,0,5"]'); await page.waitForTimeout(500);
  eq((await order()).join(","), "Rockwool,Clay Pebbles,Illite (Clay),Pine Bark", "matrix: growth only ranks Rockwool, Clay Pebbles, Illite, Pine Bark");
  await page.click('[data-w="1,1,1"]'); await page.waitForTimeout(500);
  await page.focus("#mx-m"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(500);
  eq(await txt(page, "#mx-m-o"), "3", "matrix: keyboard raises the microgravity weight to 3");
  eq((await scores()).join(","), "4.40,4.00,3.80,3.80", "matrix: microgravity weight 3 gives weighted averages 4.40, 4.00, 3.80, 3.80");
  eq((await order()).join(","), "Illite (Clay),Clay Pebbles,Rockwool,Pine Bark", "matrix: at microgravity weight 3 Illite leads, ties keep the team's order");
  eq(await staticCells(), before, "matrix: the team's real scores in the table never change");
  await page.click('[data-w="1,1,1"]');
  // stepper
  await view(page, "#grate", 120);
  await page.waitForTimeout(400);
  eq(await page.$$eval(".st-item", (l) => l.filter((x) => getComputedStyle(x).display !== "none").length), 1, "stepper: one attempt visible at a time");
  eq(await txt(page, "#st-count"), "Step 1 of 5: Attempt 1", "stepper: starts at attempt 1");
  await page.click("#st-next"); await page.click("#st-next");
  eq((await txt(page, ".st-item.on h3")), "Hard Cork", "stepper: third attempt is Hard Cork");
  await page.click("#st-next"); await page.click("#st-next");
  eq(await txt(page, "#st-count"), "Step 5 of 5: Final", "stepper: ends at the final grate");
  eq(await page.$eval("#st-next", (e) => e.disabled), true, "stepper: Next disabled at the end");
  await shot(page, "substrates-grate-1440");
  await page.click("#st-dots button:nth-child(2)");
  eq(await txt(page, ".st-item.on h3"), "Plexiglass Grate", "stepper: dot 2 jumps to Plexiglass Grate");
  await page.focus("#grate .st-nav button#st-next"); await page.keyboard.press("ArrowLeft");
  eq(await txt(page, "#st-count"), "Step 1 of 5: Attempt 1", "stepper: ArrowLeft goes back");
  await view(page, "#substrate-photos", 80);
  await page.waitForTimeout(1800);
  await shot(page, "substrates-photos-1440");
  await page.context().close();

  // ------------------------------------------------------------------ AEROPONICS, 1440
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "aeroponics");
  await page.waitForTimeout(800);
  await shot(page, "aeroponics-1440");
  await view(page, "#cutaway-wrap", 150);
  await page.waitForTimeout(500);
  await page.click("#cut-play");
  await page.waitForTimeout(400);
  note(/Stage 1 of 5/.test(await txt(page, "#cut-status")), "cutaway: Follow the water starts at stage 1");
  eq(await page.$eval("#cut", (e) => e.classList.contains("r1") && !e.classList.contains("r2")), true, "cutaway: only the reservoir is lit at stage 1");
  await page.waitForTimeout(1900 * 2 + 300);
  eq(await page.$eval("#cut", (e) => e.getAttribute("data-ring")), "3", "cutaway: after ~4 s the water is at the nozzle (stage 3)");
  await shot(page, "aeroponics-cutaway-mid-1440");
  await page.waitForTimeout(1900 * 2 + 400);
  note(/Stage 5 of 5/.test(await txt(page, "#cut-status")), "cutaway: reaches stage 5, the roots");
  await page.click('#stages li[data-stage="2"]');
  eq(await page.$eval("#cut", (e) => e.getAttribute("data-ring")), "2", "cutaway: clicking a stage jumps to it");
  await page.focus('#stages li[data-stage="4"]'); await page.keyboard.press("Enter");
  eq(await page.$eval("#cut", (e) => e.getAttribute("data-ring")), "4", "cutaway: keyboard Enter on a stage selects it");
  await page.click("#cut-all");
  eq(await page.$eval("#cut", (e) => ["r1", "r2", "r3", "r4", "r5"].every((c) => e.classList.contains(c))), true, "cutaway: Show all stages lights everything");
  await page.click('.cutaway-side [data-cfg-btn="long"]'); await page.waitForTimeout(300);
  eq(await page.$eval("#cut", (e) => e.getAttribute("data-cfg")), "long", "toggle: long-term mode set on the drawing");
  const vis = await page.$$eval("#cut text.cfg", (t) => t.filter((x) => getComputedStyle(x).display !== "none").map((x) => x.textContent));
  note(vis.includes("1 mL/min") && !vis.includes("100 mL/min, 5000 RPM"), "toggle: pump label now reads 1 mL/min (" + vis.join(" | ") + ")");
  eq(await page.$eval('[data-cfg-panel="drop"]', (e) => getComputedStyle(e).display), "none", "toggle: drop-test panel hidden in long-term mode");
  eq(await page.$$eval('[data-cfg-btn="long"]', (b) => b.every((x) => x.getAttribute("aria-selected") === "true")), true, "toggle: both tab rows stay in step");
  await shot(page, "aeroponics-cutaway-long-1440");
  await page.click('.cutaway-side [data-cfg-btn="drop"]');
  await view(page, "#pump-specs", 100);
  await page.waitForTimeout(500);
  await shot(page, "aeroponics-pumps-1440");
  await view(page, "#water-parts", 100);
  await page.waitForTimeout(2200);
  await shot(page, "aeroponics-parts-1440");
  await page.context().close();

  // ------------------------------------------------------------------ AI, 1440
  page = await newPage(browser, 1440, 900, false);
  await goto(page, "ai-control");
  await page.waitForTimeout(800);
  await shot(page, "ai-1440");
  await view(page, "#control-loop", 100);
  await page.waitForTimeout(500);
  await page.click("#lp-step");
  note(/stage 1 of 4/.test(await txt(page, "#lp-status")), "loop: first press shows stage 1, the camera");
  await page.click("#lp-step"); await page.click("#lp-step");
  eq(await page.$eval(".n3", (e) => e.classList.contains("cur")), true, "loop: third press lands on the decision box");
  await page.click("#lp-step");
  eq(await page.$eval(".n4", (e) => e.classList.contains("cur")), true, "loop: dry roots send the cycle to the pump");
  note(/pump runs/.test(await txt(page, "#lp-status")), "loop: status explains the pump runs");
  eq(await page.$eval(".a3", (e) => e.classList.contains("on")), true, "loop: dry arrow drawn");
  await shot(page, "ai-loop-1440");
  await page.click("#lp-step");
  note(/done/.test(await txt(page, "#lp-status")) && (await page.$eval(".a4", (e) => e.classList.contains("on"))), "loop: next press closes the loop back to the camera");
  await page.click("#lp-reset");
  await page.check('input[value="moist"]');
  for (let i = 0; i < 4; i++) await page.click("#lp-step");
  note(/moist/.test(await txt(page, "#lp-status")) && (await page.$eval(".a5", (e) => e.classList.contains("on"))), "loop: moist roots skip the pump and keep watching");
  eq(await page.$eval(".n4", (e) => e.classList.contains("on")), false, "loop: pump box never lit in the moist cycle");
  await shot(page, "ai-loop-moist-1440");
  await page.click("#lp-reset");
  eq(await page.$eval("#lp", (e) => e.classList.contains("all")), true, "loop: Reset shows the whole loop again");
  // hotspots
  await view(page, "#hotboard", 120);
  await page.waitForTimeout(600);
  eq(await page.$$eval(".hot-badge", (b) => b.length), 8, "hotspots: eight numbered badges on the board");
  await page.hover('.hot-badge[aria-label^="5:"]');
  eq(await page.$eval('#hot-list li[data-hot="5"]', (e) => e.classList.contains("on")), true, "hotspots: hover on badge 5 opens its note");
  await page.click('.hot-badge[aria-label^="7:"]');
  eq(await page.$eval('#hot-list li[data-hot="7"]', (e) => e.classList.contains("on")), true, "hotspots: click on badge 7 (Q1 BS170) opens its note");
  eq(await page.$$eval(".hot-region.on", (r) => r.length), 1, "hotspots: exactly one region outlined");
  await page.focus('.hot-badge[aria-label^="1:"]'); await page.keyboard.press("ArrowRight");
  eq(await page.evaluate(() => (document.activeElement.getAttribute("aria-label") || "").slice(0, 2)), "2:", "hotspots: arrow keys move focus between badges");
  await page.click('#hot-list li[data-hot="8"]');
  eq(await page.$$eval(".hot-badge.on", (b) => b.length), 1, "hotspots: clicking the list item also selects its badge");
  await shot(page, "ai-hotspots-1440");
  await view(page, "#vision", 100);
  await page.waitForTimeout(3000);
  await shot(page, "ai-vision-1440");
  await page.context().close();

  // ------------------------------------------------------------------ PHONE interactions (390)
  page = await newPage(browser, 390, 844, false);
  await goto(page, "geometry");
  await view(page, "#explore", 80);
  await page.waitForTimeout(600);
  await shot(page, "geometry-capillary-390");
  await view(page, "#toy", 80);
  await page.waitForTimeout(400);
  await shot(page, "geometry-toy-390");
  await goto(page, "substrates");
  await view(page, "#matrix", 80);
  await page.waitForTimeout(500);
  await page.click('[data-w="5,0,0"]'); await page.waitForTimeout(600);
  await shot(page, "substrates-matrix-390");
  await view(page, "#grate", 80);
  await shot(page, "substrates-grate-390");
  await goto(page, "aeroponics");
  await view(page, "#cutaway-wrap", 80);
  await page.waitForTimeout(500);
  await shot(page, "aeroponics-cutaway-390");
  await goto(page, "ai-control");
  await view(page, "#hotboard", 80);
  await page.waitForTimeout(500);
  await page.click('.hot-badge[aria-label^="1:"]');
  await shot(page, "ai-hotspots-390");
  await view(page, "#loop", 80);
  await page.waitForTimeout(400);
  await page.click("#lp-step");
  await shot(page, "ai-loop-390");
  note(page.errs.length === 0, "phone interactions: no console errors " + page.errs.slice(0, 3).join(" | "));
  await page.context().close();

  // ------------------------------------------------------------------ REDUCED MOTION
  page = await newPage(browser, 1440, 900, true);
  for (const p of pages) {
    await goto(page, p);
    const st = await page.evaluate(() => {
      const hidden = [...document.querySelectorAll(".marks path")].filter((x) => parseFloat(getComputedStyle(x).strokeDashoffset) > 0.5).length;
      const labels = [...document.querySelectorAll(".marks text")].filter((x) => getComputedStyle(x).opacity < 0.99).length;
      const cnt = [...document.querySelectorAll("[data-count]")].filter((x) => parseFloat(x.textContent) !== parseFloat(x.getAttribute("data-count"))).length;
      return { hidden, labels, cnt };
    });
    note(st.hidden === 0 && st.labels === 0 && st.cnt === 0, `reduced motion ${p}: marks, labels, counters finished ` + JSON.stringify(st));
  }
  await goto(page, "geometry");
  await view(page, "#morph-h", 60); await page.waitForTimeout(800);
  eq(await page.$eval(".morph-a", (e) => e.getAttribute("opacity")), "1.000", "reduced motion: skin-to-print slider does not auto-sweep");
  await view(page, "#explore", 110);
  await setRange(page, "#ex-w", 0.3);
  eq(await txt(page, "#ex-h"), "85.9 mm", "reduced motion: explorer answer instant");
  const col = await page.$eval("#ex-svg rect.col", (e) => +e.getAttribute("y"));
  note(Math.abs(col - (340 - 85.9 * 3.2)) < 2 || col <= 21, "reduced motion: water column drawn at its final height at once (y=" + col.toFixed(1) + ")");
  await goto(page, "aeroponics");
  await view(page, "#cutaway-wrap", 150); await page.waitForTimeout(800);
  eq(await page.$eval("#cut", (e) => ["r1", "r2", "r3", "r4", "r5"].every((c) => e.classList.contains(c))), true, "reduced motion: cutaway shows all stages, no automatic run");
  eq(await txt(page, "#cut-play"), "Step through", "reduced motion: button becomes manual stepping");
  await page.click("#cut-play"); await page.click("#cut-play");
  eq(await page.$eval("#cut", (e) => e.getAttribute("data-ring")), "2", "reduced motion: each press moves one stage");
  const tr = await page.evaluate(() => getComputedStyle(document.querySelector(".cut .dome-water")).transitionDuration);
  eq(tr, "0s", "reduced motion: cutaway transitions are off");
  await goto(page, "ai-control");
  await view(page, "#loop", 100);
  await page.click("#lp-step");
  const tl = await page.evaluate(() => getComputedStyle(document.querySelector(".lp .arr")).transitionDuration);
  eq(tl, "0s", "reduced motion: loop arrows appear without a draw animation");
  await goto(page, "substrates");
  await view(page, "#matrix", 110);
  await page.click('[data-w="5,0,0"]');
  eq((await page.$$eval("#mx-list li", (l) => l[0].getAttribute("data-name"))), "Illite (Clay)", "reduced motion: matrix still re-sorts, instantly");
  note(page.errs.length === 0, "reduced motion: no console errors " + page.errs.slice(0, 3).join(" | "));
  await shot(page, "geometry-reduced-motion-1440");
  await page.context().close();

  // ------------------------------------------------------------------ NO JAVASCRIPT
  page = await newPage(browser, 1440, 900, false, false);
  await goto(page, "geometry");
  eq((await page.$$eval("#toy-table tbody tr", (r) => r.length)), 4, "no JS geometry: tiling numbers are in a table");
  eq(await page.$eval(".morph-static", (e) => getComputedStyle(e).display !== "none"), true, "no JS geometry: skin and printed dome shown side by side");
  eq(await page.$eval(".morph-live", (e) => getComputedStyle(e).display), "none", "no JS geometry: slider hidden");
  note((await page.$$eval(".data", (t) => t.length)) >= 3, "no JS geometry: worked capillary values are in a table");
  await goto(page, "substrates");
  eq(await page.$eval("#mx-table", (e) => getComputedStyle(e).display !== "none"), true, "no JS substrates: the matrix is a plain table");
  eq(await page.$eval("#matrix", (e) => getComputedStyle(e).display), "none", "no JS substrates: slider widget hidden");
  eq(await page.$$eval(".st-item", (l) => l.filter((x) => getComputedStyle(x).display !== "none").length), 5, "no JS substrates: all five grate attempts listed");
  await goto(page, "aeroponics");
  eq(await page.$$eval("#stages li", (l) => l.filter((x) => getComputedStyle(x).display !== "none").length), 5, "no JS aeroponics: five stages listed");
  eq(await page.$$eval("[data-cfg-panel]", (l) => l.filter((x) => getComputedStyle(x).display !== "none").length), 2, "no JS aeroponics: both pump configurations listed");
  await goto(page, "ai-control");
  eq(await page.$$eval("#hot-list li", (l) => l.filter((x) => getComputedStyle(x).display !== "none").length), 8, "no JS AI: all eight board notes listed");
  eq(await page.$$eval("#lp-steps li", (l) => l.filter((x) => getComputedStyle(x).display !== "none").length), 4, "no JS AI: loop steps listed");
  await page.context().close();

  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fails.length}/${results.length} checks passed`);
  process.exit(fails.length ? 1 : 0);
})();

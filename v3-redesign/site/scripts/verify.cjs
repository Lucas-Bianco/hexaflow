// Playwright verification. Usage (dev server on :8081 must be running):
//   PLAYWRIGHT_BROWSERS_PATH="C:\Lucas's Jarvis\tools\playwright\browsers" node scripts/verify.cjs
const path = require("path");
const { chromium } = require("C:/Lucas's Jarvis/tools/playwright/node_modules/playwright");
const BASE = process.env.BASE || "http://localhost:8081/";
const PROOF = path.join(__dirname, "..", "proof");
const pages = ["index", "mission", "journey", "geometry", "substrates", "aeroponics", "ai-control", "nanolab", "cad", "drop-testing", "team", "gallery", "sources"];
const results = [];
const note = (ok, msg) => { results.push({ ok, msg }); console.log((ok ? "PASS " : "FAIL ") + msg); };

async function newPage(browser, w, h, reduced) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference" });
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

(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const p of pages) {
      const page = await newPage(browser, w, h, false);
      await page.goto(BASE + (p === "index" ? "index.html" : p + ".html"), { waitUntil: "networkidle" });
      await scrollThrough(page);
      await page.waitForTimeout(300);
      const over = await page.evaluate(() => { const d = document.documentElement; return { sw: d.scrollWidth, cw: d.clientWidth, bw: document.body.scrollWidth }; });
      note(over.sw <= over.cw + 1 && over.bw <= over.cw + 1, `${w}px ${p}: no horizontal scroll (scrollWidth ${over.sw} / ${over.cw})`);
      note(page.errs.length === 0, `${w}px ${p}: no console errors or failed requests` + (page.errs.length ? " -> " + page.errs.slice(0, 4).join(" | ") : ""));
      const cur = await page.evaluate(() => [...document.querySelectorAll("[aria-current='page']")].length);
      note(cur >= 1, `${w}px ${p}: aria-current page present (${cur})`);
      await page.context().close();
    }
  }

  // tab navigation, desktop
  let page = await newPage(browser, 1440, 900, false);
  await page.goto(BASE + "index.html", { waitUntil: "networkidle" });
  await page.click(".tabs-groups >> text=Science");
  await page.waitForURL("**/geometry.html");
  const rowTabs = await page.$$eval(".tabs-pages a", (a) => a.map((x) => x.textContent.trim()));
  note(JSON.stringify(rowTabs) === JSON.stringify(["Biomimicry & Geometry", "Substrates", "Aeroponics", "AI Vision & Control"]), "desktop: Science group opens its four page tabs: " + rowTabs.join(" | "));
  await page.click(".tabs-pages >> text=Aeroponics");
  await page.waitForURL("**/aeroponics.html");
  note(true, "desktop: page tab navigates to aeroponics.html");
  await page.click(".pager .next");
  await page.waitForURL("**/ai-control.html");
  note(true, "desktop: pager Next goes Aeroponics -> AI Vision & Control");
  await page.click(".pager .prev");
  await page.waitForURL("**/aeroponics.html");
  // Previous / Next chain covers all 13 pages in order
  const order = [];
  await page.goto(BASE + "index.html");
  for (let i = 0; i < 13; i++) {
    order.push(await page.evaluate(() => document.body.getAttribute("data-page")));
    const nxt = await page.$(".pager .next");
    if (!nxt) break;
    await Promise.all([page.waitForNavigation(), nxt.click()]);
  }
  note(order.join(",") === "home,mission,journey,geometry,substrates,aeroponics,ai,nanolab,cad,drop,team,gallery,sources", "pager chain visits all 13 pages in order: " + order.join(","));
  // no Led by credits on the drop-testing page
  await page.goto(BASE + "drop-testing.html");
  note((await page.$$(".led")).length === 0 && !(await page.content()).includes("Led by"), "no Led by credit on Drop Testing");
  await page.goto(BASE + "index.html");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(PROOF, "tabs-desktop.png"), clip: { x: 0, y: 0, width: 1440, height: 260 } });
  await page.goto(BASE + "drop-testing.html");
  await page.screenshot({ path: path.join(PROOF, "tabs-desktop-hardware.png"), clip: { x: 0, y: 0, width: 1440, height: 200 } });
  await page.context().close();

  // tabs, phone
  page = await newPage(browser, 390, 844, false);
  await page.goto(BASE + "drop-testing.html", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const centred = await page.evaluate(() => {
    const ul = document.querySelector(".tabs-strip ul"), a = ul.querySelector("[aria-current]");
    const r = a.getBoundingClientRect(), u = ul.getBoundingClientRect();
    return { off: Math.abs((r.left + r.width / 2) - (u.left + u.width / 2)), left: ul.scrollLeft };
  });
  note(centred.off < 12, `phone: current tab centred in strip (off by ${centred.off.toFixed(1)}px, scrollLeft ${centred.left})`);
  await page.screenshot({ path: path.join(PROOF, "tabs-phone.png"), clip: { x: 0, y: 0, width: 390, height: 140 } });
  await page.click(".allpages summary");
  await page.waitForTimeout(200);
  const sheetOpen = await page.evaluate(() => document.querySelector(".allpages").open && document.querySelectorAll(".allpages-sheet a").length);
  note(sheetOpen === 13, "phone: All pages sheet opens with 13 links (" + sheetOpen + ")");
  await page.screenshot({ path: path.join(PROOF, "tabs-phone-sheet.png") });
  await page.click(".allpages-sheet >> text=Gallery");
  await page.waitForURL("**/gallery.html");
  note(true, "phone: All pages sheet navigates to gallery.html");
  await page.context().close();

  // no-JS check: tabs and sheet exist in static HTML
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  page = await ctx.newPage();
  await page.goto(BASE + "journey.html");
  await page.click(".allpages summary");
  const open = await page.evaluate(() => document.querySelector(".allpages").open);
  const since = await page.evaluate(() => document.querySelector(".since").textContent);
  note(open && since === "since September 2025", "no JS: All pages <details> opens; static fallback text is '" + since + "'");
  await ctx.close();

  // with JS: month count
  page = await newPage(browser, 1440, 900, false);
  await page.goto(BASE + "index.html", { waitUntil: "networkidle" });
  const sinceJs = await page.evaluate(() => document.querySelector(".since").textContent);
  note(/^Since September 2025 \(\d+ months?\)$/.test(sinceJs), "JS: project length computed -> " + sinceJs);

  // proof screenshots, desktop
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(PROOF, "home-top-1440.png") });
  await page.evaluate(() => document.querySelector("#numbers").scrollIntoView());
  await page.waitForTimeout(2200);
  await page.screenshot({ path: path.join(PROOF, "home-numbers-1440.png") });
  await page.evaluate(() => { const t = document.querySelector("#cap-track"); window.scrollTo(0, t.getBoundingClientRect().top + scrollY + t.offsetHeight * 0.6); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(PROOF, "home-capillary-1440.png") });
  await page.goto(BASE + "journey.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("#ch-4").scrollIntoView());
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(PROOF, "journey-1440.png") });
  await page.evaluate(() => document.querySelector("#ch-10").scrollIntoView());
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(PROOF, "journey-glenn-1440.png") });
  await page.goto(BASE + "drop-testing.html", { waitUntil: "networkidle" });
  await page.evaluate(() => { const s = document.querySelector("#scrub"); window.scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * 0.5); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(PROOF, "drop-1440.png") });
  // run selector: Drop 2 enabled, click it
  const disabled = await page.$$eval(".runsel button", (b) => b.map((x) => x.textContent + ":" + (x.disabled ? "off" : "on")));
  note(true, "drop run tabs: " + disabled.join(", "));
  await page.click('.runsel button[data-run="second-run"]');
  await page.waitForTimeout(500);
  const src = await page.evaluate(() => document.querySelector("#frame").getAttribute("src"));
  note(/second-run\/f-\d\d\.jpg$/.test(src), "drop: Drop 2 tab swaps frames -> " + src);
  await page.context().close();

  // phone screenshots
  page = await newPage(browser, 390, 844, false);
  for (const [name, url, sel] of [["home-390", "index.html", null], ["journey-390", "journey.html", "#ch-4"], ["drop-390", "drop-testing.html", "#scrub"]]) {
    await page.goto(BASE + url, { waitUntil: "networkidle" });
    if (sel) { await page.evaluate((s) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + scrollY + (s === "#scrub" ? 900 : 0)); }, sel); }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(PROOF, name + ".png") });
  }
  await page.context().close();

  // reduced motion pass
  page = await newPage(browser, 1440, 900, true);
  for (const p of ["index", "journey", "drop-testing"]) {
    await page.goto(BASE + p + ".html", { waitUntil: "networkidle" });
    const st = await page.evaluate(() => {
      const hidden = [...document.querySelectorAll(".marks path")].filter((x) => parseFloat(getComputedStyle(x).strokeDashoffset) > 0.5).length;
      const labels = [...document.querySelectorAll(".marks text")].filter((x) => getComputedStyle(x).opacity < 0.99).length;
      const hl = [...document.querySelectorAll(".hl")].filter((x) => getComputedStyle(x).backgroundSize !== "100% 100%").length;
      const cnt = [...document.querySelectorAll("[data-count]")].filter((x) => parseFloat(x.textContent) !== parseFloat(x.getAttribute("data-count"))).length;
      const ink = [...document.querySelectorAll(".tab-ink path")].filter((x) => parseFloat(getComputedStyle(x).strokeDashoffset) > 0.01).length;
      return { hidden, labels, hl, cnt, ink };
    });
    note(st.hidden === 0 && st.labels === 0 && st.hl === 0 && st.cnt === 0 && st.ink === 0, `reduced motion ${p}: marks/labels/highlighter/counters/tab ink all in finished state ` + JSON.stringify(st));
  }
  await page.goto(BASE + "index.html", { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(PROOF, "home-reduced-motion-1440.png") });
  await page.context().close();

  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fails.length}/${results.length} checks passed`);
  process.exit(fails.length ? 1 : 0);
})();

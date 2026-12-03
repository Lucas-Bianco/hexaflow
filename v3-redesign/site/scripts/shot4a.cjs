// quick look helper for Phase 4a (not part of the verification run): node scripts/shot4a.cjs <out.png> [width] [selector] [actions...]
const { chromium } = require("C:/Lucas's Jarvis/tools/playwright/node_modules/playwright");
(async () => {
  const w = parseInt(process.argv[3] || "1440", 10);
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await (await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 } })).newPage();
  const errs = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) errs.push(m.type() + ": " + m.text()); });
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
  await page.goto("http://localhost:8081/nanolab.html", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("#nv-stage").scrollIntoView({ block: "center" }));
  await page.waitForFunction(() => ["ready", "error", "nowebgl"].includes(document.querySelector("#nviewer").dataset.state), null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  const sel = process.argv[4] || "#nviewer";
  await (await page.$(sel)).screenshot({ path: process.argv[2] });
  console.log(errs.join("\n") || "no console issues");
  await b.close();
})();

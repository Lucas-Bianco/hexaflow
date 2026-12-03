// One-time (re-runnable) parse of the CAD "Previous Versions" folder: names, sizes and dates read from FILE NAMES ONLY.
// Nothing is copied into the site. Usage:  node scripts/parse-previous-versions.mjs "<path to Previous Versions>"
// Writes src/_data/previousVersions.json
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2] || "C:/Users/Lucas/Downloads/CAD Files-20261124T235513Z-1-001/CAD Files/Previous Versions";
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const out = [];
for (const f of fs.readdirSync(dir)) {
  const full = path.join(dir, f);
  const st = fs.statSync(full);
  if (!st.isFile() || f.startsWith("~$")) continue; // skip SolidWorks lock files
  const ext = path.extname(f).slice(1).toUpperCase();
  const base = f.slice(0, f.length - ext.length - 1);
  let m, month = null, day = null, year = null, hit = "";
  if ((m = base.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})\b/i))) { month = MONTHS[m[1].toLowerCase()]; day = +m[2]; hit = m[0]; }
  else if ((m = base.match(/(?<![\d])(\d{1,2})[-.](\d{1,2})(?:[-.](\d{2}))?(?![\d])/g))) {
    for (const cand of m) {
      const mm = cand.match(/(\d{1,2})[-.](\d{1,2})(?:[-.](\d{2}))?/);
      if (+mm[1] >= 1 && +mm[1] <= 12 && +mm[2] >= 1 && +mm[2] <= 31) { month = +mm[1]; day = +mm[2]; year = mm[3] ? 2000 + +mm[3] : null; hit = cand; break; }
    }
  }
  const time = (base.match(/\b(\d{1,2}\s?(?:am|pm))\b/i) || [])[1] || null;
  // family: file name without date, time, copy suffix and the word "Update"
  let fam = base.replace(hit, " ").replace(/\b\d{1,2}\s?(am|pm)\b/gi, " ").replace(/\(\d+\)/g, " ").replace(/\b\d{3,4}\b/g, " ").replace(/\b\d{1,2}-\d{2}\b/g, " ").replace(/\bUpdate\b/gi, " ").replace(/[._\s-]+$/g, "").replace(/\s+/g, " ").trim();
  fam = fam.replace(/\d{1,2}\.\d{2}/g, " ").replace(/\s+/g, " ").trim();
  const FAM = [[/^slid(e|ing) out plate/i, "Sliding-out plates (electronics and lights)"], [/^window circle/i, "Window, circle (clay pebbles)"], [/^window/i, "Window"], [/^prelimanary enclosure/i, "Preliminary enclosure shell"], [/^base of hexagon sphere/i, "Base of hexagon sphere"], [/^substrate testing aeroponic/i, "Substrate Testing Aeroponic 5 Second Module"]];
  for (const [re, name] of FAM) if (re.test(fam)) { fam = name; break; }
  out.push({ file: f, ext, bytes: st.size, month, day, year, time: time ? time.replace(/\s/g, "").toLowerCase() : null, label: month ? `${day} ${NAMES[month]}${year ? " " + year : ""}` : null, family: fam || base, copy: /\(\d+\)/.test(base) });
}
fs.writeFileSync(new URL("../src/_data/previousVersions.json", import.meta.url), JSON.stringify({ source: "CAD Files/Previous Versions (names and sizes only, nothing copied)", count: out.length, files: out }, null, 1));
const dated = out.filter((o) => o.month);
console.log("files", out.length, "dated", dated.length);
const fams = {}; dated.forEach((o) => (fams[o.family] = (fams[o.family] || 0) + 1));
console.log(fams);
console.log("undated", out.filter((o) => !o.month).map((o) => o.file).join(" | "));

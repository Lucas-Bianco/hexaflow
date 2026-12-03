// Drop-test runs (from dropTests.json) plus availability, checked against the files on disk at build time.
// A run whose 18 frames are missing shows as a disabled "no frames yet" tab; add the files and rebuild.
const fs = require("fs");
const path = require("path");
const { runs } = require("./dropTests.json");

const short = { "dry-runs": "Dry run", "first-run": "Drop 1", "second-run": "Drop 2", "third-run-double-water": "Drop 3" };

module.exports = runs.map((r) => {
  const dir = path.join(__dirname, "..", "assets", r.dir);
  const available = r.frames.every((f) => fs.existsSync(path.join(__dirname, "..", "assets", f)));
  return {
    id: r.id,
    short: short[r.id] || r.label,
    label: r.label,
    narrative: r.narrative,
    dir: "/assets/" + r.dir + "/",
    frameCount: r.frameCount,
    isBaseline: !!r.isBaseline,
    available,
  };
});

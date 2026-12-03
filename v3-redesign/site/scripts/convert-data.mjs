// One-time converter: v2-react/src/data/*.js -> src/_data/*.json (values preserved exactly).
// Run: node scripts/convert-data.mjs   (read-only on v2-react)
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = join(here, "..", "..", "..", "v2-react", "src", "data");
const outDir = join(here, "..", "src", "_data");
const tmp = mkdtempSync(join(tmpdir(), "hexaflow-data-"));
mkdirSync(outDir, { recursive: true });

for (const name of ["team", "journey", "dropTests", "substrates", "parts", "bom", "sources"]) {
  const tmpFile = join(tmp, name + ".mjs");
  writeFileSync(tmpFile, readFileSync(join(srcDir, name + ".js"), "utf8"));
  const mod = await import(pathToFileURL(tmpFile).href);
  const keys = Object.keys(mod);
  let out;
  if (keys.length === 1 && keys[0] === name) out = mod[name];
  else if (name === "team") out = { team: mod.team, teamMeta: mod.teamMeta };
  else out = Object.fromEntries(keys.map((k) => [k, mod[k]]));
  writeFileSync(join(outDir, name + ".json"), JSON.stringify(out, null, 2) + "\n");
  console.log(name, "->", keys.join(", "));
}

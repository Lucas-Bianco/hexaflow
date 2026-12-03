// Bundles the 3D viewer (three.js from node_modules + scripts/3d/nanolab-viewer.js) into ONE ES module,
// src/assets/js/nanolab3d.js, so the site works offline with no CDN. Run by `npm run build` before Eleventy.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
await build({
  entryPoints: [path.join(here, "3d", "nanolab-viewer.js")],
  outfile: path.join(here, "..", "src", "assets", "js", "nanolab3d.js"),
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2020",
  legalComments: "none",
  logLevel: "info",
});

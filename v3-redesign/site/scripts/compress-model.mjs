// Compresses the Nanolab 3D model for the web: quantizes vertex data and applies meshopt compression.
// Reads  src/assets/models/nanolab/Nanolab_Assembly.gltf (+ its .bin files, unchanged, still read by _data/nanolab.js)
// Writes src/assets/models/nanolab/Nanolab_Assembly.min.glb (what the 3D viewer loads).
// Node names, hierarchy and transforms are kept, so part picking and the info panel still match.
// Run: node scripts/compress-model.mjs
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { reorder, quantize, unpartition } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "assets", "models", "nanolab");
const src = path.join(dir, "Nanolab_Assembly.gltf");
const out = path.join(dir, "Nanolab_Assembly.min.glb");

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const doc = await io.read(src);
const before = doc.getRoot().listNodes().map((n) => n.getName());

await doc.transform(
  unpartition(), // GLB holds one buffer: merge the 37 per-part .bin buffers
  reorder({ encoder: MeshoptEncoder }),
  // 14-bit positions: about 0.012 mm steps across the 200 mm enclosure, far below what the screen can show.
  quantize({ quantizePosition: 14, quantizeNormal: 10 }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });

const after = doc.getRoot().listNodes().map((n) => n.getName());
const missing = before.filter((n) => !after.includes(n));
if (missing.length) throw new Error("node names lost: " + missing.join(", "));

await io.write(out, doc);
const inBytes = fs.readdirSync(dir).filter((f) => f.endsWith(".bin") || f === "Nanolab_Assembly.gltf")
  .reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0);
const outBytes = fs.statSync(out).size;
console.log(`nodes kept: ${after.length}/${before.length}`);
console.log(`before ${(inBytes / 1e6).toFixed(2)} MB -> after ${(outBytes / 1e6).toFixed(2)} MB (${Math.round((1 - outBytes / inBytes) * 100)}% smaller)`);

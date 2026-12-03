// Works out where each part sits when the Nanolab is CLOSED, from the team's two SolidWorks saves:
//   open   = src/assets/models/nanolab/Nanolab_Assembly.gltf   (as saved: doors and inner parts pulled out)
//   closed = Nanolab Assembly Closed.STEP, converted to a .glb in hexaflow-render/meshes
// Both share one coordinate frame, and in both every moved part is a direct child of the root with the same
// rotation, so "closed" is a parent-space translation per part, measured between the parts' geometry centres. Writes src/_data/closedPose.json:
//   { "<open node name>": [dx, dy, dz] }  (metres, added to the open position to close it)
// The 3D viewer starts from the closed pose and slides each part out to the saved layout.
// Run: node scripts/closed-pose.mjs [path/to/nanolab-assembly-closed.glb]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const openPath = path.join(site, "src", "assets", "models", "nanolab", "Nanolab_Assembly.gltf");
const closedPath = process.argv[2] || "C:/ClaudeKnowledge/hexaflow-render/meshes/nanolab-assembly-closed.glb";
const outPath = path.join(site, "src", "_data", "closedPose.json");

function readJson(f) {
  if (f.endsWith(".gltf")) return JSON.parse(fs.readFileSync(f, "utf8"));
  const fd = fs.openSync(f, "r");
  const head = Buffer.alloc(20); fs.readSync(fd, head, 0, 20, 0);
  const len = head.readUInt32LE(12); const buf = Buffer.alloc(len); fs.readSync(fd, buf, 0, len, 20);
  fs.closeSync(fd);
  return JSON.parse(buf.toString("utf8"));
}
const open = readJson(openPath), closed = readJson(closedPath);
const kids = (g) => {
  const root = g.nodes[g.scenes[g.scene || 0].nodes.find((i) => (g.nodes[i].children || []).length > 3)];
  return root.children.map((i) => g.nodes[i]).filter((n) => n.translation);
};
const base = (name) => (name || "").replace(/-\d+$/, "").replace(/\.step$/, ".step");
const rotEq = (a, b) => { a = a || [0, 0, 0, 1]; b = b || [0, 0, 0, 1]; const d = Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]); return d > 0.9999; };

// World-space bounding-box centre of everything under a node (from the accessors' min/max, no geometry read).
// Comparing geometry, not node origins, matters: the two exporters put some parts' origins in different places.
function mat(n) {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
          2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
          2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function centre(g, n, m = mat(n), box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }) {
  if (n.mesh !== undefined) g.meshes[n.mesh].primitives.forEach((pr) => {
    const a = g.accessors[pr.attributes.POSITION];
    for (let i = 0; i < 8; i++) {
      const v = [i & 1 ? a.max[0] : a.min[0], i & 2 ? a.max[1] : a.min[1], i & 4 ? a.max[2] : a.min[2]];
      const w = [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
      w.forEach((x, k) => { box.min[k] = Math.min(box.min[k], x); box.max[k] = Math.max(box.max[k], x); });
    }
  });
  (n.children || []).forEach((c) => centre(g, g.nodes[c], mul(m, mat(g.nodes[c])), box));
  return box.min.map((v, k) => (v + box.max[k]) / 2);
}
const pool = kids(closed);
const used = new Set();
const out = {};
const report = [];
for (const n of kids(open)) {
  if (!n.name) continue;
  // pair with the closed instance of the same part (same name stem and rotation) nearest to it
  let best = null, bestD = Infinity;
  pool.forEach((c, i) => {
    if (used.has(i) || base(c.name) !== base(n.name) || !rotEq(c.rotation, n.rotation)) return;
    const d = Math.hypot(...c.translation.map((v, k) => v - n.translation[k]));
    if (d < bestD) { bestD = d; best = i; }
  });
  if (best === null) { report.push(`no closed match: ${n.name}`); continue; }
  used.add(best);
  const cc = centre(closed, pool[best]), co = centre(open, n);
  const delta = cc.map((v, k) => +(v - co[k]).toFixed(6));
  if (Math.hypot(...delta) > 1e-4) { out[n.name] = delta; report.push(`${n.name}: moves ${(Math.hypot(...delta) * 1000).toFixed(1)} mm`); }
}
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
console.log(report.join("\n"));
console.log(`${Object.keys(out).length} parts move between closed and saved; wrote ${path.relative(site, outPath)}`);

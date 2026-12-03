// CAD & Drawings data: built at build time from parts.json (v2), the files really present in src/assets/cad-files,
// the 14 drawing sheets in src/assets/images, and previousVersions.json (names and dates parsed from file names only).
const fs = require("fs");
const path = require("path");
const { parts, subsystems, model } = require("./parts.json");
const prev = require("./previousVersions.json");

const ASSETS = path.join(__dirname, "..", "assets");
const nodash = (s) => String(s).replace(/\s*—\s*/g, ", ");
const KIND = { SLDDRW: "Drawing", SLDPRT: "Part", SLDASM: "Assembly", PDF: "Schematic", KICAD_PRO: "KiCad project", DWG: "AutoCAD drawing", "3MF": "3MF print file", STEP: "STEP" };
const ext = (f) => (f.match(/\.([a-z0-9_]+)$/i) || [, "FILE"])[1].toUpperCase();
const base = (f) => f.split("/").pop();
const mb = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");

// --- engineering drawing sheets (images in src/assets/images; titles and drawing numbers read from each sheet's title block)
const sheets = [
  ["G0000", "HexaFlow V2 Assembled", "nanolab-assembly", "cad-1.jpg", 927, 716, "Nanolab Assembly.SLDDRW"],
  ["G0001", "Exterior Enclosure", "nanolab-shell", "cad-2.jpg", 926, 714, "Nanolab Shell.SLDDRW"],
  ["G0002", "TDC V2 Top", "tdc-assembly-v2", "cad-4.jpg", 936, 720, "TDC V2 Top.SLDDRW"],
  ["G0003", "TDC V2 Bottom Half", "tdc-bottom-v2", "cad-6.jpg", 940, 726, "TDC V2 Bottom.SLDDRW"],
  ["G0004", "Camera & LED Module", "camera-led-module", "cad-8.jpg", 895, 687, "Camera+LED Module.SLDDRW"],
  ["G0005", "Plant Clip 2", "plant-clip-v2", "cad-10.jpg", 915, 703, "Plant Clip V2.SLDDRW"],
  ["G0006", "Water Injector", "water-injection", "cad-12.jpg", 1026, 792, "Water Injection Nozzle.SLDDRW"],
  ["G0007", "Pump Adapter", "pump-adapter", "cad-14.jpg", 850, 654, "Pump_Adapter.SLDDRW"],
  ["G0008", "Enclosure Front Door", "front-door", "cad-16.jpg", 979, 751, "Front Door.SLDDRW"],
  ["G0009", "Exterior Enclosure Back Door", "back-door", "cad-17.jpg", 977, 753, "Back Door.SLDDRW"],
  ["G0010", "Side Enclosure Door", "side-doors", "cad-18.jpg", 1028, 792, "Side Door.SLDDRW"],
  ["G0011", "Rockwool Substrate Holder", "rockwool-cover", "cad-21.jpg", 910, 703, "Rockwool Substrate Cover.SLDDRW"],
  ["G0012", "Clay Substrate Grate", "substrate-grate", "cad-23.jpg", 962, 738, "Clay Grate Substrate Cover.SLDDRW"],
  ["G0013", "Ball + Socket Camera Holder", "ball-socket-camera-mount", "cad-25.jpg", 934, 720, "Ball + Socket Camera Holder.SLDDRW"],
];
const partById = (id) => parts.find((p) => p.id === id);
const drawings = sheets.map(([no, title, partId, img, w, h, file], i) => {
  const p = partById(partId);
  return { n: i + 1, no, title, part: p.name, partId, subsystem: p.subsystem, role: nodash(p.role), img: "/assets/images/" + img, w, h, file, fileExists: fs.existsSync(path.join(ASSETS, "cad-files", file)) };
});

// --- photos and renders of the printed parts (cad-N images that are not drawing sheets); descriptions are what the image shows
const photos = [
  ["cad-3.jpg", 946, 2048, "A tall black printed shell with slotted walls and a rectangular window, standing on a white surface."],
  ["cad-5.jpg", 1536, 2048, "The grey printed TDC module from above, a hexagonal lattice dome with four corner screws."],
  ["cad-7.jpg", 1536, 2048, "The TDC dome seated on a black open frame with shelves below."],
  ["cad-9.jpg", 2048, 1690, "A white printed plate with a small black camera board seated in a recess."],
  ["cad-11.jpg", 689, 918, "A small black curved printed clip on a white background."],
  ["cad-13.jpg", 516, 918, "A small black angled printed part on a white background."],
  ["cad-15.jpg", 1556, 1870, "A translucent printed ring on a white surface."],
  ["cad-19.jpg", 2000, 2000, "A flat black printed panel with notched ends on a white background."],
  ["cad-20.jpg", 556, 449, "A long flat black printed panel with a screw hole at each corner."],
  ["cad-22.jpg", 1536, 2048, "Top view of a cover over rockwool with a thin plant stem, inside a ring of hexagonal channels."],
  ["cad-24.jpg", 1536, 2048, "Top view of a clear cover with grate bars holding clay pebbles."],
  ["cad-26.jpg", 689, 918, "A small black printed bracket on a white background."],
].map(([f, w, h, alt], i) => ({ n: i + 1, src: "/assets/images/" + f, w, h, alt }));

// --- native downloads grouped by subsystem (v2 order). Only files that exist in src/assets/cad-files are links.
const groups = subsystems.map((s) => ({
  ...s,
  blurb: nodash(s.blurb),
  sheets: drawings.filter((d) => d.subsystem === s.id),
  items: parts
    .filter((p) => p.subsystem === s.id && p.nativeFiles && p.nativeFiles.length)
    .map((p) => ({
      id: p.id,
      name: p.name,
      files: p.nativeFiles.map((f) => {
        const abs = path.join(ASSETS, f);
        const exists = fs.existsSync(abs);
        const e = ext(f);
        return { name: base(f), href: "/assets" + f, ext: e, kind: KIND[e] || e, exists, size: exists ? mb(fs.statSync(abs).size) : null, bytes: exists ? fs.statSync(abs).size : 0 };
      }),
    })),
})).filter((g) => g.items.length);
const allFiles = groups.flatMap((g) => g.items.flatMap((i) => i.files));
const present = allFiles.filter((f) => f.exists);
const totals = { all: allFiles.length, present: present.length, missing: allFiles.length - present.length, bytes: present.reduce((a, f) => a + f.bytes, 0) };

// --- previous versions: families of dated files, ordered along the project timeline (Sep to Aug), December before January
const order = (m) => (m >= 9 ? m : m + 12);
const dated = prev.files.filter((f) => f.month).map((f) => ({ ...f, size: mb(f.bytes), key: order(f.month) * 100 + f.day }));
const famMap = new Map();
dated.forEach((f) => { if (!famMap.has(f.family)) famMap.set(f.family, []); famMap.get(f.family).push(f); });
const families = Array.from(famMap, ([name, files]) => {
  files.sort((a, b) => a.key - b.key || a.file.localeCompare(b.file));
  return { name, count: files.length, first: files[0].label, last: files[files.length - 1].label, firstKey: files[0].key, files };
}).sort((a, b) => a.firstKey - b.firstKey || a.name.localeCompare(b.name));

module.exports = {
  model, drawings, photos, groups, totals, mbTotal: mb(totals.bytes),
  schematic: { name: "C+G Module (PCB) Schematic.pdf", href: "/assets/cad-files/C+G Module (PCB) Schematic.pdf", exists: fs.existsSync(path.join(ASSETS, "cad-files", "C+G Module (PCB) Schematic.pdf")), size: mb(fs.statSync(path.join(ASSETS, "cad-files", "C+G Module (PCB) Schematic.pdf")).size) },
  noDrawing: parts.filter((p) => !p.drawingFile).map((p) => p.name),
  prev: { total: prev.count, dated: dated.length, undated: prev.count - dated.length, families, familyCount: families.length },
  parts: parts.map((p) => ({ id: p.id, name: p.name, subsystem: p.subsystem, role: nodash(p.role), description: nodash(p.description), drawing: drawings.find((d) => d.partId === p.id) || null })),
};

// The Nanolab page (Phase 4a): every part, the mount tree, what each part needs, and the glTF node map.
// Built at build time from parts.json (v2), the glTF node hierarchy, the drawing BOM (sheet G0000), the title blocks of
// the 14 drawing sheets, cad.js (downloads, drawings) and previousVersions via cad.js.
// RULE: nothing stated is guessed. (Estimated materials, from renderMaterials.json, are always labelled "estimated".) Anything that is read between the lines is marked inferred:true and shows as
// "to confirm" on the page; scripts/verify-phase4a.cjs lists them. Unstated fields stay null.
const fs = require("fs");
const path = require("path");
const P = require("./parts.json");
const cad = require("./cad.js");

const ASSETS = path.join(__dirname, "..", "assets");
const nodash = (s) => String(s).replace(/\s*—\s*/g, ", ");
// three.js GLTFLoader rewrites node names (spaces -> "_", "." and "/" removed). Matching strips both sides the same way.
const norm = (s) => String(s).replace(/\s+/g, "_").replace(/[./]+/g, "");
const gltf = JSON.parse(fs.readFileSync(path.join(ASSETS, "models", "nanolab", "Nanolab_Assembly.gltf"), "utf8"));
const ROOT = P.model.rootId;

// ---------------------------------------------------------------- parts that exist only in the glTF, the drawing BOM or the model's sub-assemblies
const FASTENERS = "Fasteners and inserts";
const BOUGHT = "Bought electronics";
const extra = [
  { id: "m3-heat-set-insert", name: "M3 heat-set insert", subsystem: FASTENERS, match: ["m3_short"], parent: ROOT, qty: 16, bomItem: 2,
    role: "Threaded inserts the door screws seat in. Sixteen of them, named m3_short in the 3D model.",
    description: "Item 2 of the drawing BOM (sheet G0000), quantity 16. The enclosure annotation says the doors are screwed into heat-set inserts, and the enclosure iterations list M3 door screws seated in M3 thread inserts. In the 3D assembly the sixteen identical brass parts are named m3_short.",
    inferredNote: "The team believes the 16 m3_short parts in the 3D model are these M3 heat-set inserts (Lucas, 2026-11-25, \"I think\"). Not yet confirmed. The total stays 16 and is not split per door." },
  { id: "m4-heat-set-insert", name: "M4 Heat Set Inserts", subsystem: FASTENERS, match: [], parent: ROOT, qty: 4, bomItem: 13,
    role: "Threaded inserts for the substrate-module screws.",
    description: "Item 13 of the drawing BOM (sheet G0000), quantity 4. The enclosure iterations list M4 x 6 mm screws with M4 thread inserts as the mount for the substrate modules. Not a separate item in the 3D assembly.",
    inferredNote: "The team believes the four M4 heat-set inserts sit in the main enclosure, the Nanolab Shell (Lucas, 2026-11-25, \"I think\"). Not yet confirmed." },
  // PCB sub-components (names from the glTF nodes under HexaFlow_PCB.step)
  { id: "pcb-board", name: "PCB board", subsystem: "Electronics", match: ["HexaFlow_PCB_PCB"], parent: "hexaflow-pcb", modelName: "HexaFlow_PCB_PCB", role: "The bare board of the HexaFlow PCB." },
  { id: "pcb-pinsocket-2x09", name: "Pin socket 2x09", subsystem: "Electronics", match: ["PinSocket_2x09"], parent: "hexaflow-pcb", modelName: "PinSocket_2x09_P2.54mm_Vertical", role: "Connector on the HexaFlow PCB." },
  { id: "pcb-pinsocket-2x20", name: "Pin socket 2x20", subsystem: "Electronics", match: ["PinSocket_2x20"], parent: "hexaflow-pcb", modelName: "PinSocket_2x20_P2.54mm_Vertical", role: "Connector on the HexaFlow PCB." },
  { id: "pcb-pinsocket-2x02", name: "Pin socket 2x02", subsystem: "Electronics", match: ["PinSocket_2x02"], parent: "hexaflow-pcb", modelName: "PinSocket_2x02_P2.54mm_Vertical", role: "Connector on the HexaFlow PCB." },
  { id: "pcb-to-92", name: "TO-92 part", subsystem: "Electronics", match: ["TO-92_Inline"], parent: "hexaflow-pcb", modelName: "TO-92_Inline", role: "The TO-92 part on the HexaFlow PCB. The parts list describes it as a sensor." },
  { id: "pcb-usb-a", name: "USB-A connector", subsystem: "Electronics", match: ["USB-A-TH_4P"], parent: "hexaflow-pcb", modelName: "USB-A-TH_4P-L14.4-W13.6-H7.0-S2.71", role: "USB-A port on the HexaFlow PCB. Five of them sit on the board in the 3D model." },
  // Bought electronics, from the BOM + Specs sheet. Not in the team's CAD, so the renders use the models named in modelNote.
  { id: "pi-zero-2w", name: "Raspberry Pi Zero 2 W", subsystem: BOUGHT, match: [], parent: ROOT,
    role: "The computer the PCB and the cameras send their data to. Bought part, listed in the BOM + Specs sheet.",
    modelNote: "Modelled from Raspberry Pi's official mechanical drawing (RP-008358-DS-1), because Raspberry Pi does not publish a 3D model of this board. The outline, holes and connector positions follow the drawing. Component heights and the fitted 40-pin header are estimated." },
  { id: "bme680", name: "BME680 environmental sensor", subsystem: BOUGHT, match: [], parent: ROOT,
    role: "Measures temperature, humidity, air pressure and gas. Bought part, listed in the BOM + Specs sheet.",
    modelNote: "Representative model: Adafruit's BME680 breakout (product 3660, Adafruit CAD library). The brand of the board the team bought is not recorded." },
  { id: "ads1115", name: "ADS1115 analog-to-digital converter", subsystem: BOUGHT, match: [], parent: ROOT,
    role: "Turns analog sensor voltages into numbers the Pi can read. Bought part, listed in the BOM + Specs sheet.",
    description: "Turns analog sensor voltages into numbers the Pi can read. Bought part, listed in the BOM + Specs sheet. The team used the ADS1115 (Lucas, 2026-11-28); the sheet's Explanation tab says ADS1015.",
    modelNote: "Representative model: Adafruit's ADS1115 breakout (product 1085, Adafruit CAD library). The brand of the board the team bought is not recorded." },
  { id: "neopixel-ring-12", name: "NeoPixel ring, 12 LEDs", subsystem: BOUGHT, match: [], parent: ROOT,
    role: "A ring of 12 addressable RGB LEDs. Bought part, listed in the BOM + Specs sheet.",
    modelNote: "Representative model: Adafruit's NeoPixel Ring, 12 LEDs (product 2643, Adafruit CAD library). The brand the team bought is not recorded." },
  { id: "neopixel-stick-8", name: "NeoPixel strip, 8 LEDs", subsystem: BOUGHT, match: [], parent: ROOT,
    role: "A strip of 8 addressable RGB LEDs. Bought part, listed in the BOM + Specs sheet.",
    modelNote: "Representative model: Adafruit's NeoPixel Stick, 8 LEDs (product 1426, Adafruit CAD library). The exact strip and brand the team bought are not recorded." },
  // USB-B connector sub-parts
  { id: "usb-b-s-th-p", name: "USB-B-S-TH_P", subsystem: "Electronics", match: ["USB-B-S-TH_P"], parent: "usb-b-camera-clip", modelName: "USB-B-S-TH_P", file: "USB-B-S-TH_P.sldprt", role: "Sub-part of the USB-B connector assembly." },
  { id: "usb-b-s-b-th-b", name: "USB-B-S-B-TH_B", subsystem: "Electronics", match: ["USB-B-S-B-TH_B"], parent: "usb-b-camera-clip", modelName: "USB-B-S-B-TH_B", file: "USB-B-S-B-TH_B.sldprt", role: "Sub-part of the USB-B connector assembly." },
  { id: "usb-b-s-th-s", name: "USB-B-S-TH_S", subsystem: "Electronics", match: ["USB-B-S-TH_S"], parent: "usb-b-camera-clip", modelName: "USB-B-S-TH_S", file: "USB-B-S-TH_S.sldprt", role: "Sub-part of the USB-B connector assembly." },
];

// ---------------------------------------------------------------- glTF node -> part
const matchers = [
  ...extra.filter((e) => e.match.length).map((e) => ({ id: e.id, m: e.match.map(norm) })),
  ...P.parts.filter((p) => p.glMatch && p.glMatch.length && p.id !== ROOT).map((p) => ({ id: p.id, m: p.glMatch.map(norm) })),
];
const own = (name) => {
  if (!name) return null;
  const n = norm(name);
  const hit = matchers.find((x) => x.m.some((s) => n.includes(s)));
  return hit ? hit.id : null;
};
const nodes = gltf.nodes;
const parentOf = {};
nodes.forEach((n, i) => (n.children || []).forEach((c) => (parentOf[c] = i)));
const meshPart = {};
nodes.forEach((n) => { const o = own(n.name); if (o && n.mesh !== undefined) meshPart[n.mesh] = o; });
const nodeOwn = nodes.map((n, i) => {
  if (i === 1 && n.name === P.model.rootName) return ROOT;
  const o = own(n.name);
  if (o) return o;
  if (!n.name && n.mesh !== undefined && meshPart[n.mesh]) return meshPart[n.mesh];
  return null;
});
const effective = (i) => { let k = i; while (k !== undefined) { if (nodeOwn[k]) return nodeOwn[k]; k = parentOf[k]; } return ROOT; };
const nodeMap = {};
nodes.forEach((n, i) => { if (n.camera === undefined) nodeMap[i] = effective(i); });

const instances = {};
const modelNames = {};
nodes.forEach((n, i) => {
  const o = nodeOwn[i];
  if (!o || o === ROOT) return;
  let up = parentOf[i], pe = null;
  while (up !== undefined) { if (nodeOwn[up]) { pe = nodeOwn[up]; break; } up = parentOf[up]; }
  if (pe === o) return; // nested node of the same part (HexaFlow_PCB inside HexaFlow_PCB.step)
  instances[o] = (instances[o] || 0) + 1;
  if (n.name) (modelNames[o] = modelNames[o] || []).push(n.name);
});
const hasMesh = new Set();
nodes.forEach((n, i) => { if (n.mesh !== undefined) hasMesh.add(effective(i)); });
const hasGeoRaw = (id, kids) => hasMesh.has(id) || (kids[id] || []).some((k) => hasGeoRaw(k, kids));

// explode units: a named part node whose nearest part ancestor is the root or the TDC group (which has no mesh of its own)
const explodeUnits = [];
nodes.forEach((n, i) => {
  const o = nodeOwn[i];
  if (!o || o === ROOT) return;
  let k = parentOf[i], pp = null;
  while (k !== undefined) { if (nodeOwn[k]) { pp = nodeOwn[k]; break; } k = parentOf[k]; }
  if (pp === ROOT || pp === null || pp === "tdc-assembly-v2") explodeUnits.push(i);
});

// closed pose: per-node parent-space offsets from the saved (open) layout to the team's closed save
// (scripts/closed-pose.mjs writes closedPose.json). The viewer starts closed and slides parts out to the saved layout.
const CLOSED = require("./closedPose.json");
const closedOffsets = nodes.map((n, i) => [i, CLOSED[n.name]]).filter((x) => x[1]);
if (closedOffsets.length !== Object.keys(CLOSED).length) throw new Error("closedPose.json names a node that is not in the glTF");
// names of the nodes the viewer moves: three.js tags instances of a shared mesh with the first node's index
// (the two side doors), so the viewer finds movers by name rather than by index alone
const nodeNames = Object.fromEntries([...new Set([...explodeUnits, ...closedOffsets.map((x) => x[0])])].map((i) => [i, nodes[i].name]));

// ---------------------------------------------------------------- materials, from the title blocks of the drawing sheets (read from the sheet images)
const SHEET_MATERIAL = {
  "nanolab-assembly": ["G0000", "PETG, PLA, Resin"], "nanolab-shell": ["G0001", "PETG"], "tdc-assembly-v2": ["G0002", "Resin (TDC V2 Top)"],
  "tdc-bottom-v2": ["G0003", "PLA"], "camera-led-module": ["G0004", "PETG"], "plant-clip-v2": ["G0005", "PLA"], "water-injection": ["G0006", "PETG"],
  "pump-adapter": ["G0007", "PETG"], "front-door": ["G0008", "PETG"], "back-door": ["G0009", "PETG"], "side-doors": ["G0010", "PETG"],
  "rockwool-cover": ["G0011", "PETG"], "substrate-grate": ["G0012", "PETG"], "ball-socket-camera-mount": ["G0013", "PETG"],
};
// Drawing BOM, sheet G0000 (HexaFlow V2 Assembled), item numbers and quantities as printed.
const drawingBom = [
  [1, "Nanolab Shell", 1, "nanolab-shell"], [2, "M3 Heat Set Inserts", 16, "m3-heat-set-insert"], [3, "Side Door", 2, "side-doors"], [4, "Back Door", 1, "back-door"],
  [5, "Front Door", 1, "front-door"], [6, "USB-B Connector", 1, "usb-b-camera-clip"], [7, "Capacitive_Soil_Moisture_Sensor", 1, "soil-moisture-sensor"],
  [8, "Camera + Anti-Glare LED module", 1, "camera-led-module"], [9, "HexaFlow_PCB", 1, "hexaflow-pcb"], [10, "TDC V2 (Top + Bottom)", 1, "tdc-assembly-v2"],
  [11, "Water Injection Nozzle", 1, "water-injection"], [12, "Plant Clip V2", 2, "plant-clip-v2"], [13, "M4 Heat Set Inserts", 4, "m4-heat-set-insert"],
  [14, "Substrate_Grate", 1, "substrate-grate"], [15, "Ball + Socket Camera Mount", 1, "ball-socket-camera-mount"],
].map(([item, name, qty, partId]) => ({ item, name, qty, partId }));
const bomQty = {}; drawingBom.forEach((b) => (bomQty[b.partId] = b.qty));
bomQty["tdc-bottom-v2"] = null;
// This version has ONE Plant Clip V2; the drawing BOM (sheet G0000) prints 2. Cards and the tree show 1, the BOM table keeps the printed 2.
const QTY_THIS_VERSION = { "plant-clip-v2": { qty: 1, printed: 2 } };
const shownQty = (id) => (QTY_THIS_VERSION[id] ? QTY_THIS_VERSION[id].qty : bomQty[id] || null);
const RM = require("./renderMaterials.json");

// ---------------------------------------------------------------- containment hierarchy (panel and eye toggles)
const base = [];
P.parts.forEach((p, i) => {
  base.push({
    id: p.id, num: i + 1, name: p.name, subsystem: p.subsystem, role: nodash(p.role), description: nodash(p.description),
    parent: p.parentAssembly, glMatch: p.glMatch, files: p.nativeFiles || [], drawingFile: p.drawingFile,
  });
});
extra.forEach((e) => base.push({ id: e.id, num: null, name: e.name, subsystem: e.subsystem, role: e.role, description: e.description || e.role, parent: e.parent, modelName: e.modelName, file: e.file, inferredNote: e.inferredNote || null, alias: e.alias || null, bomItem: e.bomItem || null, modelNote: e.modelNote || null }));
// Rockwool cover and Rockwool Window: one part (Lucas, 2026-11-28, "I think"), so both cards show the Rockwool Window renders.
const SAME_PART = "Lucas thinks the Rockwool Window CAD file is the rockwool cover (2026-11-28, \"I think\"), so both cards use the Rockwool Window renders. Not yet confirmed.";
base.forEach((p) => { if (p.id === "rockwool-cover" || p.id === "rockwool-window") p.inferredNote = SAME_PART; });
base.forEach((p) => (p.id === ROOT ? (p.parent = null) : null));
const byId = Object.fromEntries(base.map((p) => [p.id, p]));
base.forEach((p) => (p.children = []));
base.forEach((p) => { if (p.parent) byId[p.parent].children.push(p.id); });

const in3d = (id) => hasMesh.has(id) || byId[id].children.some(in3d);

// ---------------------------------------------------------------- mount tree: [child, parent, relation, stated, source, fasteners joining them]
const E = "enclosure-1.jpg annotation (the Nanolab photo with the team's notes)";
const mountEdges = [
  ["front-door", "nanolab-shell", "Screwed into the shell's heat-set inserts. The front door is tabbed for easy maintenance.", true, E + "; Journey chapter 6 (door screws M3, seated in M3 thread inserts)", ["m3-heat-set-insert"]],
  ["back-door", "nanolab-shell", "Screwed into the shell's heat-set inserts.", true, E + "; Journey chapter 6", ["m3-heat-set-insert"]],
  ["side-doors", "nanolab-shell", "Screwed into the shell's heat-set inserts. Opens onto the cable-management cavities in the hollow walls.", true, E + "; parts list (Side Door Panels)", ["m3-heat-set-insert"]],
  ["tdc-assembly-v2", "nanolab-shell", "Sits in the experiment-module slot of the sliding shelf system.", true, "Modular Slots (the experiment module slot accepts the TDC); Nanolab Shell description", []],
  ["camera-led-module", "nanolab-shell", "On the sliding shelf system, which carries the lights and cameras.", true, E + " (shelf for sensors, lights, cameras)", []],
  ["hexaflow-pcb", "nanolab-shell", "On the sliding shelf system, which carries the electronics.", true, E + " (shelf for easy switching of electronics)", []],
  ["usb-b-camera-clip", "nanolab-shell", "The USB Type B port for standard operation sits in the top of the shell.", false, "Read from the arrow in " + E + "; drawing BOM item 6, USB-B Connector", []],
  ["tdc-bottom-v2", "tdc-assembly-v2", "Lower half of the TDC.", true, "parts list (TDC Bottom V2)", []],
  ["resin-addin-tdc", "tdc-assembly-v2", "Resin insert in the TDC.", true, "parts list (Resin Addin TDC)", []],
  ["substrate-grate", "tdc-assembly-v2", "Holds the clay pebbles over the TDC.", true, "parts list (Clay Pebble Grate, part of the TDC V2 assembly)", []],
  ["plant-clip-v2", "tdc-assembly-v2", "Inserts between the hexagon gaps and clamps the stem.", true, "parts list (Plant Clip V2)", []],
  ["water-injection", "tdc-bottom-v2", "Connects to the TDC Bottom at the system base.", true, "parts list (TDC Bottom V2 connects to the water injector)", []],
  ["pump-adapter", "tdc-bottom-v2", "Slots into the pump holder on the TDC V2 Bottom.", true, "Drawing G0007, comment in the title block", []],
  ["ball-socket-camera-mount", "camera-led-module", "Adjustable ball-and-socket mount for the camera.", true, "parts list (Ball + Socket Camera Mount)", []],
  ["soil-moisture-sensor", "rockwool-cover", "Sits in the substrate through the cover opening.", true, "parts list (Capacitive Soil Moisture Sensor)", []],
];
const mountOf = {};
mountEdges.forEach(([c, p, rel, stated, src, via]) => (mountOf[c] = { parent: p, rel, stated, src, via }));
// everything else hangs from the master assembly, as parts.json states (parentAssembly)
base.forEach((p) => {
  if (p.id === ROOT || mountOf[p.id]) return;
  if (p.parent && p.parent !== ROOT && !p.id.startsWith("pcb-") && !p.id.startsWith("usb-b-s-")) {
    mountOf[p.id] = { parent: p.parent, rel: "Part of " + byId[p.parent].name + ".", stated: true, src: "parts list (parent assembly)", via: [] };
  } else if (!p.id.startsWith("pcb-") && !p.id.startsWith("usb-b-s-")) {
    mountOf[p.id] = { parent: ROOT, rel: p.subsystem === FASTENERS ? "Item of the assembly." : "Part of the Nanolab Assembly." , stated: true, src: p.subsystem === FASTENERS ? "Drawing BOM (sheet G0000)" : "parts list (parent assembly)", via: [] };
  }
});
// special notes on the fastener rows
mountOf["m3-heat-set-insert"].rel = "Item 2 of the drawing BOM, the sixteen m3_short parts of the 3D model. The door screws seat in them; the doors are the parts they join. How many sit at each door is not stated.";
mountOf["m3-heat-set-insert"].stated = false;
mountOf["m3-heat-set-insert"].src = "Drawing BOM (sheet G0000); glTF node names and materials; the team believes the m3_short parts are these inserts";
mountOf["m4-heat-set-insert"].stated = false;
mountOf["m4-heat-set-insert"].parent = "nanolab-shell";
mountOf["m4-heat-set-insert"].rel = "Item 13 of the drawing BOM. The substrate-module screws (M4 x 6 mm) seat in M4 thread inserts. The team believes the four sit in the main enclosure, the Nanolab Shell.";
mountOf["m4-heat-set-insert"].src = "Drawing BOM (sheet G0000); Enclosure iterations (Substrate modules); the team believes they sit in the shell";
// sub-components follow their containing part
const treeKids = {};
base.forEach((p) => (treeKids[p.id] = []));
base.forEach((p) => {
  if (p.id === ROOT) return;
  const m = mountOf[p.id];
  const par = m ? m.parent : p.parent;
  treeKids[par].push(p.id);
});
const order = new Map(base.map((p, i) => [p.id, i]));
Object.values(treeKids).forEach((a) => a.sort((x, y) => order.get(x) - order.get(y)));
const treeNode = (id, depth) => {
  const p = byId[id];
  const m = mountOf[id] || null;
  return {
    id, depth, name: p.name, num: p.num, qty: shownQty(id), qtyLabel: QTY_THIS_VERSION[id] ? "this version" : "BOM", subsystem: p.subsystem, hasMesh: in3d(id), inModel: instances[id] || null,
    rel: m ? m.rel : null, stated: m ? m.stated : true, src: m ? m.src : null,
    via: m ? m.via.map((v) => ({ id: v, name: byId[v].name, qty: shownQty(v) })) : [],
    kids: treeKids[id].map((k) => treeNode(k, depth + 1)),
  };
};
const mountTree = treeNode(ROOT, 0);
const mountDesc = (id) => treeKids[id].flatMap((k) => [k, ...mountDesc(k)]);
const containDesc = (id) => byId[id].children.flatMap((k) => [k, ...containDesc(k)]);
// "attached": what mounts on it (descendants), what it mounts on, the fasteners joining them, plus an alias if one is stated
const attachedOf = (id) => {
  const s = new Set(mountDesc(id));
  if (mountOf[id] && id !== ROOT) { s.add(mountOf[id].parent); mountOf[id].via.forEach((v) => s.add(v)); }
  [id, ...mountDesc(id)].forEach((x) => { (mountOf[x] ? mountOf[x].via : []).forEach((v) => s.add(v)); });
  [id, ...s].forEach((x) => { if (byId[x] && byId[x].alias) s.add(byId[x].alias); });
  s.delete(id);
  return Array.from(s);
};

// ---------------------------------------------------------------- what each part needs: ONLY statements on the site. Unstated stays empty.
// src = where the statement is made (label, page)
const S = {
  bom: ["Parts list (BOM)", "ai-control.html#sen-h"], cb: ["Carrier board, AI Vision & Control", "ai-control.html#cb-h"], loop: ["Control loop, AI Vision & Control", "ai-control.html#loop-h"],
  vis: ["Cameras, AI Vision & Control", "ai-control.html#vis-h"], mist: ["How it mists, Aeroponics", "aeroponics.html#mist-h"], pump: ["Pump specifications, Aeroponics", "aeroponics.html#pump-h"],
  wp: ["Water-subsystem parts, Aeroponics", "aeroponics.html#wp-h"], parts: ["Parts list, CAD & Drawings", "cad.html#native-files"], g7: ["Drawing G0007, CAD & Drawings", "cad.html#sheet-8"],
  mod: ["Modular enclosure (this page)", "nanolab.html#modular"], pwr: ["Design constraints (BOM)", "mission.html"], enc: ["Enclosure photo annotations (this page)", "nanolab.html#modular"],
  sub: ["Substrates", "substrates.html#cov-h"],
};
const s = (k, t) => ({ t, src: S[k][0], href: S[k][1] });
const needs = [
  // ---- parts in the CAD model
  { id: "hexaflow-pcb", partId: "hexaflow-pcb", name: "HexaFlow PCB", tags: ["pi"],
    power: [s("bom", "Part of the system powered over 5 V USB-A, 500 mA cap per NASA HUNCH."), s("cb", "Consolidates power and signal breakouts (H1: GND, 3v3, 5v, SDA, SCL).")],
    data: [s("cb", "To the Raspberry Pi over USB Type B and a standard USB port (USB1, Pi USB In)."), s("cb", "Up to 4 cameras through the on-board USB hub (USB2 to USB5)."), s("cb", "Four analog inputs (A0 to A3) through the ADS1115 ADC.")],
    water: [], other: [s("loop", "BS170 MOSFET (Q1) switches the pump and lighting loads on command from the Pi.")] },
  { id: "water-injection", partId: "water-injection", name: "Water Injector", tags: ["water"], power: [], data: [],
    water: [s("mist", "Takes water from the pump. The water path is reservoir, pump, injector nozzle, TDC channels, roots.")],
    other: [s("wp", "Its hole can be sealed during drop tests."), s("parts", "Connects to the TDC Bottom V2.")] },
  { id: "tdc-bottom-v2", partId: "tdc-bottom-v2", name: "TDC Bottom V2", tags: ["water"], power: [], data: [],
    water: [s("mist", "Carries water from the injector up the 0.51 mm hexagonal channels by capillary action, with no help from gravity.")],
    other: [s("parts", "Connects to the water injector."), s("g7", "Has the pump holder the pump adapter slots into.")] },
  { id: "tdc-assembly-v2", partId: "tdc-assembly-v2", name: "TDC Assembly V2", tags: ["water"], power: [], data: [],
    water: [s("mist", "Roots hang in air and drink straight from the channel walls.")],
    other: [s("parts", "Camera placement allows monitoring of the pump and reservoir.")] },
  { id: "resin-addin-tdc", partId: "resin-addin-tdc", name: "Resin Addin TDC", tags: ["water"], power: [], data: [],
    water: [s("parts", "Resin's polar adhesion to water drives the capillary transport; the system can retain water when inverted.")], other: [] },
  { id: "pump-adapter", partId: "pump-adapter", name: "Pump Adapter", tags: ["water"], power: [], data: [],
    water: [s("wp", "Takes either the drop-test pump (150 mL/min) or the long-term pump (1 mL/min).")],
    other: [s("g7", "Slots into the pump holder on the TDC V2 Bottom.")] },
  { id: "camera-led-module", partId: "camera-led-module", name: "Camera + LED Module", tags: [], power: [], data: [], water: [],
    other: [s("vis", "Holds the root-zone camera and LED lighting. An anti-glare strip prevents lens flare.")] },
  { id: "ball-socket-camera-mount", partId: "ball-socket-camera-mount", name: "Ball + Socket Camera Mount", tags: [], power: [], data: [], water: [],
    other: [s("parts", "Holds the camera at an adjustable angle; pairs with the Ball + Socket Camera Holder.")] },
  { id: "usb-b-camera-clip", partId: "usb-b-camera-clip", name: "USB-B Connector", tags: [], power: [], data: [], water: [],
    other: [s("vis", "Holds a USB camera that watches the pump and reservoir.")] },
  { id: "soil-moisture-sensor", partId: "soil-moisture-sensor", name: "Capacitive Soil Moisture Sensor", tags: [], power: [], data: [], water: [],
    other: [s("loop", "Fallback cross-check to the vision model."), s("parts", "Sits in the substrate through the cover opening.")] },
  { id: "rockwool-cover", partId: "rockwool-cover", name: "Rockwool Substrate Cover", tags: [], power: [], data: [], water: [],
    other: [s("sub", "Openings sized for the moisture-sensor probes.")] },
  { id: "substrate-grate", partId: "substrate-grate", name: "Clay Pebble Grate", tags: [], power: [], data: [], water: [],
    other: [s("parts", "Holds the clay pebbles; lets water and roots through.")] },
  { id: "plant-clip-v2", partId: "plant-clip-v2", name: "Plant Clip V2", tags: [], power: [], data: [], water: [], other: [s("parts", "Clamps the plant stem between the hexagon gaps.")] },
  { id: "nanolab-shell", partId: "nanolab-shell", name: "Nanolab Shell", tags: [], power: [], data: [], water: [],
    other: [s("mod", "Carries the sliding shelf for the electronics plates, lights and experiment module. Hollow side walls keep cables away from water.")] },
  { id: "front-door", partId: "front-door", name: "Front Door Panel", tags: [], power: [], data: [], water: [], other: [s("enc", "Screwed into heat-set inserts.")] },
  { id: "back-door", partId: "back-door", name: "Back Door Panel", tags: [], power: [], data: [], water: [], other: [s("enc", "Screwed into heat-set inserts.")] },
  { id: "side-doors", partId: "side-doors", name: "Side Door Panels", tags: [], power: [], data: [], water: [], other: [s("enc", "Screwed into heat-set inserts.")] },
  // ---- components with no CAD part (named in the parts list and the AI Vision & Control page)
  { id: "c-reservoir", partId: null, name: "50 mL reservoir pouch", tags: ["water"], power: [], data: [],
    water: [s("mist", "The start of the water path. Removable, friction-fit pocket that stops moisture contaminating the electronics.")], other: [] },
  { id: "c-pump-drop", partId: null, name: "Pump, drop-test (5000 RPM)", tags: ["water", "pcb"], power: [s("loop", "Switched on by the BS170 MOSFET on the PCB (Pump Out header).")], data: [],
    water: [s("mist", "Pushes water from the reservoir up the tube to the injector. 150 mL/min.")], other: [s("pump", "AI disengages during the drop window, so it pumps constantly for a set time.")] },
  { id: "c-pump-long", partId: null, name: "Pump, long-term (1 mL/min)", tags: ["water", "pcb"], power: [s("pump", "Saves 320 mA versus the drop-test pump."), s("loop", "Switched on by the BS170 MOSFET on the PCB (Pump Out header).")], data: [],
    water: [s("mist", "Pushes water from the reservoir up the tube to the injector. 1 mL/min.")], other: [s("pump", "The vision model drives it, watching root moisture.")] },
  { id: "c-pi", partId: null, name: "Raspberry Pi Zero 2W", tags: ["pi"], power: [], data: [s("cb", "Connected to the carrier board over USB Type B and a standard USB port.")], water: [],
    other: [s("vis", "Runs the AI, monitoring and UI.")] },
  { id: "c-cameras", partId: null, name: "Cameras (main optic and two extra modules)", tags: ["pi"], power: [], data: [s("cb", "Camera ports USB2 to USB5 on the board, through a 4-camera USB hub; the vision model reads moisture from the camera feed.")], water: [],
    other: [s("vis", "The root-zone camera sits in the Camera + LED Module.")] },
  { id: "c-neopixel", partId: null, name: "NeoPixel strip", tags: ["pcb"], power: [s("loop", "Lighting load switched by the BS170 MOSFET on the PCB (NeoPixel DOUT header).")], data: [], water: [],
    other: [s("bom", "Programmable-spectrum lighting for the grow channel.")] },
  { id: "c-tds", partId: null, name: "TDS sensor", tags: ["water"], power: [], data: [], water: [s("bom", "Tracks nutrient concentration in the reservoir.")], other: [s("mod", "Removed in the drop-test setup; included in the long-term setup.")] },
];
needs.forEach((n) => { n.hasStated = !!(n.power.length || n.data.length || n.water.length); });
const filters = [
  { id: "all", label: "All parts" },
  { id: "water", label: "On the water path", note: "Reservoir, pump, injector, TDC channels." },
  { id: "pcb", label: "Powered by the PCB", note: "Loads the PCB's MOSFET switches: the pump and lighting." },
  { id: "pi", label: "Data to the Pi", note: "The PCB, its cameras and the Pi itself." },
];

// ---------------------------------------------------------------- previous versions, matched to parts by name
const fam = (name) => cad.prev.families.find((f) => f.name === name);
const VERSIONS = {
  "nanolab-assembly": [["Nanolab Assembly", false]], "nanolab-shell": [["Nanolab Shell", false], ["Preliminary enclosure shell", true]],
  "water-injection": [["Water Injection", false]], "camera-led-module": [["Cam Module", true]], "rockwool-window": [["Window", true]],
};

// ---------------------------------------------------------------- renders: where Phase 4b drops the Blender output (checked on disk at build time)
const FRAMES = 36;
const VIEWS = [["exploded.webp", "Exploded"], ["angle-front.webp", "Front"], ["angle-side.webp", "Side"], ["angle-top.webp", "Top"], ["angle-back.webp", "Back"],
  ["closeup.webp", "Close-up"], ["open/hero.webp", "As saved in the CAD file, parts pulled out"]];
const renderOf = (id) => {
  const dir = path.join(ASSETS, "renders", id);
  const frames = Array.from({ length: FRAMES }, (_, i) => String(i).padStart(2, "0") + ".webp");
  return {
    base: "/assets/renders/" + id + "/",
    hero: fs.existsSync(path.join(dir, "hero.webp")),
    inAssembly: fs.existsSync(path.join(dir, "in-assembly.webp")),
    turntable: frames.every((f) => fs.existsSync(path.join(dir, "turntable", f))),
    frames: FRAMES,
    views: VIEWS.filter(([f]) => fs.existsSync(path.join(dir, f))).map(([file, label]) => ({ file, label })),
  };
};

// ---------------------------------------------------------------- downloads and drawings (only files that exist)
const filesOf = {};
cad.groups.forEach((g) => g.items.forEach((i) => (filesOf[i.id] = i.files)));
const fileObj = (name, src) => {
  const abs = path.join(ASSETS, "cad-files", name);
  const ok = fs.existsSync(abs);
  return { name, href: "/assets/cad-files/" + name, exists: ok, size: ok ? (fs.statSync(abs).size >= 1048576 ? (fs.statSync(abs).size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(fs.statSync(abs).size / 1024)) + " KB") : null };
};

// ---------------------------------------------------------------- final part list
const needsById = {};
needs.forEach((n) => { if (n.partId) needsById[n.partId] = n; });
const SUBSYSTEMS = [...P.subsystems.map((x) => ({ id: x.id, label: x.label })), { id: FASTENERS, label: FASTENERS }, { id: BOUGHT, label: BOUGHT }];
const FOLD_PARENTS = new Set(["hexaflow-pcb", "usb-b-camera-clip"]);
const parts = base.map((p) => {
  const mat = SHEET_MATERIAL[p.id] || null;
  const dr = cad.drawings.find((d) => d.partId === p.id) || null;
  let files = (filesOf[p.id] || []).filter((f) => f.exists).map((f) => ({ name: f.name, href: f.href, size: f.size, kind: f.kind }));
  if (p.id === "usb-b-camera-clip") files = files.filter((f) => /\.sldasm$/i.test(f.name));
  if (p.file) { const f = fileObj(p.file); if (f.exists) files = [{ name: f.name, href: f.href, size: f.size, kind: "Part" }]; }
  const versions = (VERSIONS[p.id] || []).map(([n, inferred]) => { const f = fam(n); return f ? { name: f.name, count: f.count, span: f.first + (f.last !== f.first ? " to " + f.last : ""), inferred } : null; }).filter(Boolean);
  const n = needsById[p.id] || null;
  const md = mountOf[p.id] || null;
  return {
    id: p.id, num: p.num, name: p.name, subsystem: p.subsystem, role: p.role, description: p.description,
    isRoot: p.id === ROOT, parent: p.parent, children: p.children, hasMesh: in3d(p.id), ownMesh: hasMesh.has(p.id), inModel: instances[p.id] || (p.id === ROOT ? 1 : 0),
    modelNames: (modelNames[p.id] || []).filter((x, i, a) => a.indexOf(x) === i),
    material: mat ? { text: mat[1], sheet: mat[0] } : null,
    materialEst: !mat && RM[p.id] ? { text: RM[p.id].material, basis: RM[p.id].basis } : null,
    renderMaterial: RM[p.id] || null,
    qty: bomQty[p.id] === undefined ? null : shownQty(p.id), qtyNote: QTY_THIS_VERSION[p.id] ? "this version; the drawing BOM lists " + QTY_THIS_VERSION[p.id].printed : null, bomItem: (drawingBom.find((b) => b.partId === p.id) || {}).item || null,
    files, drawing: dr ? { no: dr.no, n: dr.n, title: dr.title } : null,
    versions, inferredNote: p.inferredNote || null, modelNote: p.modelNote || null,
    needs: n ? { power: n.power, data: n.data, water: n.water, other: n.other } : null,
    mount: md ? { parent: md.parent, parentName: byId[md.parent].name, rel: md.rel, stated: md.stated, src: md.src, via: md.via.map((v) => byId[v].name) } : null,
    onTree: treeKids[p.id].map((k) => ({ id: k, name: byId[k].name, cardId: byId[k].parent && FOLD_PARENTS.has(byId[k].parent) ? byId[k].parent : k })),
    render: renderOf(p.id),
  };
});
// Sub-parts of the PCB and the USB-B connector get no card of their own (Lucas, 2026-11-28: "keep it into a short blurb").
// They stay in the 3D model and the tree; links to them open the parent card, and their files join the parent's downloads.
const FOLD = {
  "hexaflow-pcb": "On this board: the bare PCB, three pin sockets (2x20, 2x09 and 2x02), a TO-92 part the parts list describes as a sensor, and five USB-A ports.",
  "usb-b-camera-clip": "In the CAD this connector is three parts: USB-B-S-TH_P, USB-B-S-B-TH_B and USB-B-S-TH_S.",
};
parts.forEach((p) => {
  p.cardId = p.parent && FOLD[p.parent] ? p.parent : p.id;
  p.folded = p.cardId !== p.id;
  p.subBlurb = FOLD[p.id] || null;
});
parts.forEach((p) => {
  if (!p.folded) return;
  const host = parts.find((x) => x.id === p.cardId);
  p.files.forEach((f) => { if (!host.files.some((h) => h.href === f.href)) host.files.push(f); });
});
const partById = Object.fromEntries(parts.map((p) => [p.id, p]));

// ---------------------------------------------------------------- panel groups (eye toggles): containment hierarchy by subsystem, parts that have geometry somewhere in them
const hasGeo = in3d;
const panelNode = (id) => ({ id, name: byId[id].name, inModel: instances[id] || 0, kids: byId[id].children.filter(hasGeo).map(panelNode) });
const panel = SUBSYSTEMS.map((sx) => ({
  id: sx.id, label: sx.label,
  parts: base.filter((p) => p.id !== ROOT && p.subsystem === sx.id && hasGeo(p.id) && !(p.parent && p.parent !== ROOT && byId[p.parent].subsystem === sx.id)).map((p) => panelNode(p.id)),
})).filter((g) => g.parts.length);

// ---------------------------------------------------------------- compact data for the viewer script (embedded as JSON)
const client = {
  gltf: P.model.src,
  root: ROOT,
  nodeMap,
  explodeUnits,
  closedOffsets,
  nodeNames,
  parts: Object.fromEntries(parts.map((p) => [p.id, {
    n: p.name, card: p.cardId, s: p.subsystem, geo: p.hasMesh, own: p.ownMesh, kids: p.children, top: p.num !== null && !p.isRoot && p.hasMesh,
    guess: !!byId[p.id].inferredNote, mdesc: mountDesc(p.id), att: attachedOf(p.id), alias: byId[p.id].alias || null, role: p.role,
    nd: needsById[p.id] ? { p: needsById[p.id].power.map((x) => x.t), d: needsById[p.id].data.map((x) => x.t), w: needsById[p.id].water.map((x) => x.t), o: needsById[p.id].other.map((x) => x.t) } : null,
  }])),
};

const inferred = [
  ...mountEdges.filter((e) => !e[3]).map((e) => ({ what: byId[e[0]].name + " mounts on " + byId[e[1]].name, why: e[2] + " Source: " + e[4] })),
  { what: "The 16 m3_short parts are the M3 heat-set inserts", why: byId["m3-heat-set-insert"].inferredNote },
  { what: "The four M4 heat-set inserts sit in the Nanolab Shell", why: byId["m4-heat-set-insert"].inferredNote },
  ...Object.entries(VERSIONS).flatMap(([id, arr]) => arr.filter((a) => a[1]).map((a) => ({ what: 'Version family "' + a[0] + '" belongs to ' + byId[id].name, why: "Matched by name only, not stated." }))),
];

module.exports = {
  gltf: P.model.src, rootId: ROOT, parts, partById, panel, mountTree, bom: drawingBom, needs, filters, inferred, SUBSYSTEMS,
  documented: P.parts.length, total: parts.length, cards: parts.filter((p) => !p.folded).length, inModel: parts.filter((p) => p.hasMesh).length,
  explodeCount: explodeUnits.length, renderFrames: FRAMES,
  clientJson: JSON.stringify(client).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026"),
  nodeCount: nodes.length,
};

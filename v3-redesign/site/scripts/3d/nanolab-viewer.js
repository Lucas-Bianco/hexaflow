// HexaFlow v3: the Nanolab 3D viewer. ONE ES module (bundled with three.js into src/assets/js/nanolab3d.js).
// main.js loads it on demand (when the viewer scrolls near) and owns every piece of page UI; this file owns the scene.
//
// Mapping glTF -> parts: src/_data/nanolab.js turns every glTF node index into a part id at build time (matching the
// node names with the same normalisation GLTFLoader applies: spaces -> "_", "." and "/" removed). Here the loader's
// own parser.associations gives each Object3D its node index, so no name matching happens at run time.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"; // model is meshopt-compressed (scripts/compress-model.mjs)
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const NS = "http://www.w3.org/2000/svg";
const GHOST = 0.07;
const HL = new THREE.Color(0xe8a52e);

export async function createViewer(o) {
  const data = o.data;
  const stage = o.stage;
  const parts = data.parts;
  const parentOf = {};
  Object.keys(parts).forEach((id) => parts[id].kids.forEach((k) => (parentOf[k] = id)));
  const ancestors = (id) => { const a = []; let k = parentOf[id]; while (k) { a.push(k); k = parentOf[k]; } return a; };
  const descendants = (id) => parts[id].kids.flatMap((k) => [k, ...descendants(k)]);
  const topOf = (id) => { let k = id; while (k) { if (parts[k].top || !parentOf[k] || parentOf[k] === data.root) return k; k = parentOf[k]; } return id; };

  // ------------------------------------------------------------ renderer, scene, lights
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "nv-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Interactive 3D model of the HexaFlow nanolab. Drag to rotate, scroll or pinch to zoom, click a part to isolate it.");
  stage.insertBefore(canvas, stage.firstChild);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  const key = new THREE.DirectionalLight(0xfff3dc, 2.1);
  key.castShadow = true;
  const mapSize = o.mobile ? 1024 : 2048;
  key.shadow.mapSize.set(mapSize, mapSize);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.002;
  key.shadow.radius = 5;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55);
  scene.add(fill, fill.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a60, 0.5));
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.screenSpacePanning = true;
  controls.listenToKeyEvents(canvas);
  canvas.style.removeProperty("touch-action"); // CSS (.nv-canvas) decides: pan-y on the page, none in fullscreen
  canvas.style.removeProperty("display");

  // ------------------------------------------------------------ load
  const mgr = new THREE.LoadingManager();
  mgr.onProgress = (url, loaded, total) => { if (o.onProgress) o.onProgress(loaded / Math.max(total, 1)); };
  const gltf = await new GLTFLoader(mgr).setMeshoptDecoder(MeshoptDecoder).loadAsync(o.url);
  const model = gltf.scene;
  scene.add(model);
  model.updateMatrixWorld(true);
  const assoc = gltf.parser.associations;
  const nodeObj = new Map();
  model.traverse((ob) => { const a = assoc.get(ob); if (a && a.nodes !== undefined && !nodeObj.has(a.nodes)) nodeObj.set(a.nodes, ob); });
  // movers by name first: instances of a shared mesh all carry the first node's index in `associations`
  const mover = (idx) => {
    const nm = data.nodeNames && data.nodeNames[idx];
    return (nm && model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(nm))) || nodeObj.get(idx);
  };
  const nodeOf = (ob) => { let k = ob; while (k) { const a = assoc.get(k); if (a && a.nodes !== undefined) return a.nodes; k = k.parent; } return undefined; };

  const meshes = [];
  const byPart = {};
  model.traverse((ob) => {
    if (!ob.isMesh) return;
    const idx = nodeOf(ob);
    const part = (idx !== undefined && data.nodeMap[idx]) || data.root;
    ob.userData.part = part;
    ob.userData.orig = ob.material;
    ob.material = ob.material.clone();
    ob.userData.m = { transparent: ob.material.transparent, opacity: ob.material.opacity, depthWrite: ob.material.depthWrite, emissive: ob.material.emissive ? ob.material.emissive.clone() : null, ei: ob.material.emissiveIntensity };
    ob.userData.restW = ob.matrixWorld.clone();
    ob.castShadow = true;
    ob.receiveShadow = true;
    meshes.push(ob);
    (byPart[part] = byPart[part] || []).push(ob);
  });
  const present = new Set(Object.keys(byPart));
  const subtreeMeshes = (id) => [id, ...descendants(id)].flatMap((p) => byPart[p] || []);

  const box0 = new THREE.Box3().setFromObject(model);
  const sphere0 = box0.getBoundingSphere(new THREE.Sphere());
  const R = sphere0.radius;
  const center0 = sphere0.center.clone();

  // studio floor: only the shadow is drawn
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 14, R * 14), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(center0.x, box0.min.y - R * 0.004, center0.z);
  floor.receiveShadow = true;
  scene.add(floor);
  key.position.copy(center0).add(new THREE.Vector3(R * 1.2, R * 3.0, R * 1.7));
  key.target.position.copy(center0);
  const sc = key.shadow.camera;
  sc.left = -R * 2.2; sc.right = R * 2.2; sc.top = R * 2.2; sc.bottom = -R * 2.2; sc.near = R * 0.5; sc.far = R * 9;
  sc.updateProjectionMatrix();
  fill.position.copy(center0).add(new THREE.Vector3(-R * 2.5, R * 1.2, -R * 1.5));
  fill.target.position.copy(center0);

  const homeDir = new THREE.Vector3(0.95, 0.62, 1.15).normalize();
  const fitDist = (radius) => radius / Math.sin((camera.fov * Math.PI) / 360) * 1.12;
  function home() {
    camera.near = R * 0.02; camera.far = R * 40; camera.updateProjectionMatrix();
    controls.target.copy(center0);
    camera.position.copy(center0).addScaledVector(homeDir, fitDist(R * 0.74) / Math.min(1, camera.aspect));
    controls.minDistance = R * 0.25; controls.maxDistance = R * 8;
    controls.update();
  }
  // (home() runs after the first resize, below, so the portrait fit knows the real aspect)

  // ------------------------------------------------------------ explode
  const units = [];
  data.explodeUnits.forEach((idx) => {
    const ob = mover(idx);
    if (!ob) return;
    units.push({ ob, base: ob.position.clone() });
  });
  units.forEach((u) => { u.depth = 0; let k = u.ob.parent; while (k) { if (units.some((x) => x.ob === k)) u.depth++; k = k.parent; } });
  units.sort((a, b) => a.depth - b.depth);
  units.forEach((u) => {
    const b = new THREE.Box3().setFromObject(u.ob);
    u.center = b.getCenter(new THREE.Vector3());
    const parentUnit = units.find((x) => { let k = u.ob.parent; while (k) { if (k === x.ob) return true; k = k.parent; } return false; });
    const from = parentUnit ? parentUnit.center : center0;
    u.dir = u.center.clone().sub(from);
    if (u.dir.lengthSq() < 1e-10) u.dir.set(0, 1, 0);
    u.dir.normalize();
    u.k = parentUnit ? 0.45 : 1;
    const pq = new THREE.Quaternion(); const ps = new THREE.Vector3();
    u.ob.parent.matrixWorld.decompose(new THREE.Vector3(), pq, ps);
    u.qInv = pq.invert(); u.scl = ps;
  });
  // closed pose: parent-space offsets that slide each part from the saved layout back into the closed box
  const closers = [];
  (data.closedOffsets || []).forEach(([idx, d]) => {
    const ob = mover(idx);
    if (ob) closers.push({ ob, base: ob.position.clone(), d: new THREE.Vector3(d[0], d[1], d[2]) });
  });
  // One slider, three stops: 0 = closed, OPEN_AT = the team's saved layout, 1 = saved layout pulled further apart.
  const OPEN_AT = closers.length ? 0.5 : 0;
  let explode = OPEN_AT;
  function applyExplode() {
    const open = OPEN_AT ? Math.min(1, explode / OPEN_AT) : 1;
    const spread = Math.max(0, (explode - OPEN_AT) / (1 - OPEN_AT));
    closers.forEach((c) => c.ob.position.copy(c.base).addScaledVector(c.d, 1 - open));
    const dist = R * 1.15 * spread;
    units.forEach((u) => {
      const off = u.dir.clone().multiplyScalar(dist * u.k).applyQuaternion(u.qInv).divide(u.scl);
      const c = closers.find((x) => x.ob === u.ob);
      u.ob.position.copy(c ? c.ob.position : u.base).add(off);
    });
    model.updateMatrixWorld(true);
  }

  // ------------------------------------------------------------ visibility, ghosting, highlight
  const st = { hidden: new Set(), isolate: null, focus: null, selected: null };
  const flags = {}; // part -> {vis, ghost, hl}
  let pickables = [];
  function recompute() {
    const hiddenEff = (id) => st.hidden.has(id) || ancestors(id).some((a) => st.hidden.has(a));
    const isoSet = st.isolate ? new Set([st.isolate, ...descendants(st.isolate)]) : null;
    let focusSet = null, selfSet = null;
    if (st.focus) {
      selfSet = new Set(st.focus.self.flatMap((i) => [i, ...descendants(i)]));
      focusSet = new Set([...selfSet, ...st.focus.attached.flatMap((i) => [i, ...descendants(i)])]);
    }
    Object.keys(byPart).forEach((id) => {
      let vis = !hiddenEff(id), ghost = false, hl = 0;
      if (vis && isoSet && !isoSet.has(id)) vis = false;
      if (vis && !isoSet && focusSet) {
        if (!focusSet.has(id)) ghost = true;
        else hl = selfSet.has(id) ? 2 : 1;
      }
      if (vis && isoSet) hl = 0;
      flags[id] = { vis, ghost, hl };
    });
    pickables = [];
    meshes.forEach((m) => {
      const f = flags[m.userData.part];
      const mat = m.material, d = m.userData.m;
      m.visible = f.vis;
      m.castShadow = f.vis && !f.ghost;
      if (f.ghost) { mat.transparent = true; mat.opacity = GHOST; mat.depthWrite = false; }
      else { mat.transparent = d.transparent; mat.opacity = d.opacity; mat.depthWrite = d.depthWrite; }
      if (mat.emissive) {
        if (f.hl && !f.ghost) { mat.emissive.copy(HL); mat.emissiveIntensity = f.hl === 2 ? 0.34 : 0.14; }
        else { mat.emissive.copy(d.emissive); mat.emissiveIntensity = d.ei; }
      }
      mat.needsUpdate = true;
      if (f.vis && !f.ghost) pickables.push(m);
    });
    layoutDirty = true; dirty = true;
  }

  // ------------------------------------------------------------ labels (SVG overlay, attributes only)
  const labelHost = o.labels;
  const labelNodes = [];
  Object.keys(parts).forEach((id) => {
    const p = parts[id];
    if (!p.top || !present.has(id) && !p.kids.some((k) => present.has(k))) return;
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "nv-label");
    const r = document.createElementNS(NS, "rect");
    const t = document.createElementNS(NS, "text");
    t.textContent = p.n;
    r.setAttribute("height", "18"); r.setAttribute("y", "-13"); r.setAttribute("x", "-5");
    r.setAttribute("width", String(Math.round(p.n.length * 6.5 + 10)));
    g.append(r, t);
    labelHost.appendChild(g);
    labelNodes.push({ id, g, w: p.n.length * 6.5 + 10 });
  });
  // Labels of parts that sit inside the shell when closed fade in as those parts slide out.
  // "Inside" is measured, not listed: a moving part whose closed-pose centre lies within the shell's box.
  const inside = new Set();
  (function findInside() {
    if (!closers.length || !byPart["nanolab-shell"]) return;
    const keep = explode; explode = 0; applyExplode();
    const shellBox = new THREE.Box3();
    byPart["nanolab-shell"].forEach((m) => shellBox.expandByObject(m));
    shellBox.expandByScalar(-0.004); // 4 mm in: door panels sitting on the faces count as outside
    const moving = new Set();
    closers.forEach((c) => c.ob.traverse((x) => { if (x.isMesh) moving.add(x); }));
    labelNodes.forEach((n) => {
      const ms = subtreeMeshes(n.id).filter((m) => moving.has(m));
      if (!ms.length) return;
      // every moving piece on its own (the two side doors share a label; their joint centre is mid-box)
      const pieceIn = (m) => shellBox.containsPoint(new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()));
      if (ms.every(pieceIn)) inside.add(n.id);
    });
    explode = keep; applyExplode();
  })();
  const insideAlpha = () => {
    const open = OPEN_AT ? Math.min(1, explode / OPEN_AT) : 1;
    return Math.min(1, Math.max(0, (open - 0.25) / 0.55)); // hidden for the first quarter of the slide, full by 80%
  };
  let labelsOn = !!o.labelsOn;
  let layoutDirty = true;
  const partBox = {};
  function updateLabels() {
    if (!labelsOn) return;
    const W = stage.clientWidth, H = stage.clientHeight;
    const v = new THREE.Vector3();
    if (layoutDirty) {
      labelNodes.forEach((n) => {
        const ms = subtreeMeshes(n.id).filter((m) => m.visible);
        if (!ms.length) { partBox[n.id] = null; return; }
        const b = new THREE.Box3();
        let best = null, bv = -1;
        ms.forEach((m) => {
          b.expandByObject(m);
          const mb = new THREE.Box3().setFromObject(m), sz = mb.getSize(new THREE.Vector3());
          const vol = sz.x * sz.y * sz.z + 1e-12;
          if (vol > bv) { bv = vol; best = mb; }
        });
        partBox[n.id] = { all: b, anchor: best };
      });
      layoutDirty = false;
    }
    const fade = insideAlpha();
    const list = labelNodes.map((n) => {
      const b = partBox[n.id], f = flags[n.id];
      if (!b || (f && f.ghost)) return { n, show: false };
      const a = inside.has(n.id) ? fade : 1;
      if (a < 0.02) return { n, show: false };
      n.a = a;
      b.anchor.getCenter(v);
      const size = b.all.getSize(new THREE.Vector3()).length();
      v.project(camera);
      if (v.z > 1) return { n, show: false };
      return { n, show: true, x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, size };
    }).sort((a, b) => (b.size || 0) - (a.size || 0));
    const placed = [];
    list.forEach((it) => {
      if (!it.show) { it.n.g.setAttribute("visibility", "hidden"); return; }
      const w = it.n.w, x0 = it.x - w / 2, y0 = it.y - 13;
      const clash = placed.some((p) => x0 < p[0] + p[2] + 3 && x0 + w > p[0] - 3 && y0 < p[1] + 20 && y0 + 18 > p[1]);
      if (clash || x0 < 0 || x0 + w > W || y0 < 0 || y0 > H - 18) { it.n.g.setAttribute("visibility", "hidden"); return; }
      placed.push([x0, y0, w]);
      it.n.g.setAttribute("visibility", "visible");
      if (it.n.a < 1) it.n.g.setAttribute("opacity", it.n.a.toFixed(2)); else it.n.g.removeAttribute("opacity");
      it.n.g.setAttribute("transform", "translate(" + Math.round(it.x - w / 2 + 5) + " " + Math.round(it.y) + ")");
    });
  }

  // ------------------------------------------------------------ resize + loop
  let dirty = true, active = true, raf = 0;
  function resize() {
    const w = Math.max(stage.clientWidth, 2), h = Math.max(stage.clientHeight, 2);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    labelHost.setAttribute("viewBox", "0 0 " + w + " " + h);
    layoutDirty = true; dirty = true;
  }
  let userMoved = false;
  controls.addEventListener("start", () => { userMoved = true; });
  const ro = new ResizeObserver(() => { resize(); if (!userMoved) home(); });
  ro.observe(stage);
  resize();
  home();
  function frame() {
    raf = 0;
    if (!active) return;
    const moved = controls.update();
    if (moved || dirty) {
      renderer.render(scene, camera);
      updateLabels();
      dirty = false;
    }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf) raf = requestAnimationFrame(frame); }
  controls.addEventListener("change", () => { dirty = true; });
  start();

  // ------------------------------------------------------------ picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickAt(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.part : null;
  }
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; });
  canvas.addEventListener("pointerup", (e) => {
    if (!down || down.b !== 0) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 600;
    down = null;
    if (moved > 5 || !quick) return;
    const id = pickAt(e.clientX, e.clientY);
    if (o.onPick) o.onPick(id ? topOf(id) : null);
  });
  let hoverRaf = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || e.buttons) return;
    if (hoverRaf) return;
    const cx = e.clientX, cy = e.clientY;
    hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; canvas.classList.toggle("is-pick", !!pickAt(cx, cy)); });
  });

  // ------------------------------------------------------------ camera moves
  let tween = 0;
  function flyTo(target, dist, ms) {
    cancelAnimationFrame(tween);
    const t0 = target.clone(), dir = camera.position.clone().sub(controls.target).normalize();
    const p0 = camera.position.clone(), c0 = controls.target.clone();
    const p1 = t0.clone().addScaledVector(dir, dist);
    if (o.reduced || !ms) { controls.target.copy(t0); camera.position.copy(p1); controls.update(); dirty = true; return; }
    const s = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - s) / ms), e = k * k * (3 - 2 * k);
      controls.target.lerpVectors(c0, t0, e);
      camera.position.lerpVectors(p0, p1, e);
      controls.update(); dirty = true;
      if (k < 1) tween = requestAnimationFrame(step);
    };
    step();
  }
  function boundsOf(ids) {
    const b = new THREE.Box3();
    ids.forEach((id) => subtreeMeshes(id).forEach((m) => { if (m.visible) b.expandByObject(m); }));
    return b;
  }

  // ------------------------------------------------------------ part snapshots (a second, small renderer so the main view is never disturbed)
  let snap = null;
  function ensureSnap() {
    if (snap) return snap;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1);
    r.toneMapping = THREE.NeutralToneMapping;
    const pm = new THREE.PMREMGenerator(r);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    const sc2 = new THREE.Scene();
    sc2.environment = env; sc2.environmentIntensity = 0.85;
    const k2 = new THREE.DirectionalLight(0xfff3dc, 2.1);
    sc2.add(k2, new THREE.HemisphereLight(0xffffff, 0x8a7a60, 0.5));
    snap = { r, sc: sc2, k: k2, cam: new THREE.PerspectiveCamera(30, 1, 0.01, 100) };
    return snap;
  }
  function snapshot(id, w, h) {
    const ms = subtreeMeshes(id);
    if (!ms.length) return null;
    const s = ensureSnap();
    s.r.setSize(w, h, false);
    const g = new THREE.Group();
    ms.forEach((m) => {
      const c = new THREE.Mesh(m.geometry, m.userData.orig);
      c.matrixAutoUpdate = false;
      c.matrix.copy(m.userData.restW);
      g.add(c);
    });
    s.sc.add(g);
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g);
    const sp = b.getBoundingSphere(new THREE.Sphere());
    s.cam.aspect = w / h;
    s.cam.near = sp.radius * 0.05; s.cam.far = sp.radius * 20;
    s.cam.updateProjectionMatrix();
    const d = sp.radius / Math.sin((s.cam.fov * Math.PI) / 360) * 1.05 / Math.min(1, s.cam.aspect);
    s.cam.position.copy(sp.center).addScaledVector(homeDir, d);
    s.cam.lookAt(sp.center);
    s.k.position.copy(sp.center).add(new THREE.Vector3(sp.radius * 1.2, sp.radius * 3, sp.radius * 1.7));
    s.k.target.position.copy(sp.center);
    s.sc.add(s.k.target);
    s.r.render(s.sc, s.cam);
    const url = s.r.domElement.toDataURL("image/webp", 0.85);
    s.sc.remove(g);
    return url;
  }

  // ------------------------------------------------------------ public API
  return {
    canvas, present,
    setHidden(ids) { st.hidden = new Set(ids); recompute(); },
    setIsolate(id) { st.isolate = id; recompute(); },
    setFocus(self, attached) { st.focus = self && self.length ? { self, attached: attached || [] } : null; recompute(); },
    openAt: OPEN_AT,
    insideLabels() { return [...inside]; },
    pose() { return closers.map((c) => ({ name: c.ob.name, d: c.d.toArray(), pos: c.ob.position.toArray(), world: c.ob.getWorldPosition(new THREE.Vector3()).toArray(), parent: c.ob.parent && c.ob.parent.name })); },
    setExplode(t) { explode = t; applyExplode(); layoutDirty = true; dirty = true; },
    setLabels(on) { labelsOn = on; labelHost.classList.toggle("is-off", !on); if (on) { layoutDirty = true; dirty = true; } },
    resetView() { cancelAnimationFrame(tween); userMoved = false; home(); dirty = true; },
    focusOn(ids) {
      const b = boundsOf(ids);
      if (b.isEmpty()) return;
      const sp = b.getBoundingSphere(new THREE.Sphere());
      flyTo(sp.center, Math.max(fitDist(sp.radius * 1.15), R * 0.35), 450);
    },
    setActive(on) { active = on; if (on) { dirty = true; start(); } },
    snapshot,
    // read-only numbers for the verification script (and for debugging in the console)
    stats() {
      const b = new THREE.Box3();
      meshes.forEach((m) => { if (m.visible) b.expandByObject(m); });
      const vis = meshes.filter((m) => m.visible);
      return {
        meshes: meshes.length, visible: vis.length, ghost: vis.filter((m) => flags[m.userData.part].ghost).length,
        lit: vis.filter((m) => flags[m.userData.part].hl > 0).length, extent: b.isEmpty() ? 0 : b.getSize(new THREE.Vector3()).length(),
        partsVisible: Array.from(new Set(vis.filter((m) => !flags[m.userData.part].ghost).map((m) => m.userData.part))),
        unmapped: meshes.filter((m) => !m.userData.part || !data.parts[m.userData.part]).length, explode,
      };
    },
    render() { dirty = true; },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); if (snap) snap.r.dispose(); canvas.remove(); },
  };
}

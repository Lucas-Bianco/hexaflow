/* HexaFlow v3 (from d-journal). Vanilla JS, no libraries.
   Modules: tabs, since-counter, reveal, hand-drawn marks, counters, capillary figure (Home), chapter story (Journey), frame scrub, capillary rise,
   ladder rail (Drop Testing), Phase 2 science widgets, The Nanolab (3D viewer glue, panel, tree, needs filters, turntables), Phase 3: name signing, photo lightbox, gallery filters, drawing viewer, mission box.
   Everything finishes instantly under
   prefers-reduced-motion. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rem = function () { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; };
  var mast = qs(".mast");
  var BASE = document.body.getAttribute("data-base") || "/";

  function mk(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    for (var a in attrs) el.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(el);
    return el;
  }
  function seeded(seed) {
    var s = (seed % 2147483646) + 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function onFrame(fn) {
    var ticking = false;
    return function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; fn(); });
    };
  }

  /* ---------------------------------------------------------------- tabs: centre the current tab in the phone strip; close the All pages sheet */
  var strip = qs(".tabs-strip ul");
  if (strip) {
    var curTab = qs("[aria-current]", strip);
    if (curTab) {
      var centre = function () {
        if (!strip.offsetParent) return;
        strip.scrollLeft = curTab.offsetLeft - (strip.clientWidth - curTab.offsetWidth) / 2;
      };
      centre();
      window.addEventListener("load", centre);
      window.addEventListener("resize", centre);
    }
  }
  var pages = qs(".allpages");
  if (pages) {
    document.addEventListener("click", function (e) { if (pages.open && !pages.contains(e.target)) pages.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") pages.open = false; });
  }

  /* ---------------------------------------------------------------- project length, computed so it never goes stale */
  qsa("[data-since]").forEach(function (el) {
    var p = el.getAttribute("data-since").split("-"), now = new Date();
    var months = (now.getFullYear() - parseInt(p[0], 10)) * 12 + (now.getMonth() + 1 - parseInt(p[1], 10));
    if (months > 0) el.textContent = el.textContent + " (" + months + (months === 1 ? " month" : " months") + ")";
  });
  qsa("[data-months]").forEach(function (el) {
    var p = (el.getAttribute("data-months") || "2025-09").split("-"), now = new Date();
    var months = (now.getFullYear() - parseInt(p[0], 10)) * 12 + (now.getMonth() + 1 - parseInt(p[1], 10));
    if (months > 0) el.textContent = String(months);
  });

  /* ---------------------------------------------------------------- reveal: highlighter + photo develop */
  var revealEls = qsa(".hl, .dev");
  if (reduce || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); revealIO.unobserve(en.target); }
      });
    }, { threshold: 0.35, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------------------------------------------------------------- hand-drawn marks */
  function circlePath(cx, cy, rx, ry, rand) {
    var n = 70, a0 = -Math.PI * 0.8 + rand() * 0.7, turn = Math.PI * 2 * 1.13;
    var p1 = rand() * 6, p2 = rand() * 6, d = "";
    for (var i = 0; i <= n; i++) {
      var t = i / n, th = a0 + turn * t;
      var r = 1 + 0.035 * Math.sin(2 * th + p1) + 0.025 * Math.sin(3 * th + p2) + 0.08 * t;
      d += (i ? "L" : "M") + (cx + rx * r * Math.cos(th)).toFixed(1) + " " + (cy + ry * r * Math.sin(th)).toFixed(1) + " ";
    }
    return d;
  }
  function underlinePath(x1, x2, y, rand) {
    var len = Math.abs(x2 - x1), steps = Math.max(8, Math.round(len / 9)), ph = rand() * 6, d = "";
    var tilt = (rand() - 0.5) * 3;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      d += (i ? "L" : "M") + (x1 + (x2 - x1) * t).toFixed(1) + " " + (y + tilt * t + 1.5 * Math.sin(i * 0.9 + ph)).toFixed(1) + " ";
    }
    var back = x2 - (x2 - x1) * 0.55;
    d += "L" + (x2 - (x2 - x1) * 0.04).toFixed(1) + " " + (y + 5 + tilt).toFixed(1) + " L" + back.toFixed(1) + " " + (y + 4 + tilt * 0.6).toFixed(1);
    return d;
  }
  function arrowParts(x1, y1, x2, y2, bend, rand) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var cx = (x1 + x2) / 2 - (dy / len) * bend * len, cy = (y1 + y2) / 2 + (dx / len) * bend * len;
    var d = "", n = 30, px = x2, py = y2, tx = 0, ty = 0;
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      var x = u * u * x1 + 2 * u * t * cx + t * t * x2 + (rand() - 0.5) * 0.9;
      var y = u * u * y1 + 2 * u * t * cy + t * t * y2 + (rand() - 0.5) * 0.9;
      d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1) + " ";
    }
    tx = x2 - cx; ty = y2 - cy;
    var ang = Math.atan2(ty, tx), hl = 15, a1 = ang + Math.PI - 0.5, a2 = ang + Math.PI + 0.5;
    var head = "M" + (px + hl * Math.cos(a1)).toFixed(1) + " " + (py + hl * Math.sin(a1)).toFixed(1) +
      " L" + px.toFixed(1) + " " + py.toFixed(1) + " L" + (px + hl * Math.cos(a2)).toFixed(1) + " " + (py + hl * Math.sin(a2)).toFixed(1);
    return [d, head];
  }

  function buildMarks(host) {
    var spec;
    try { spec = JSON.parse(host.getAttribute("data-marks")); } catch (e) { return; }
    var W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    var old = qs(":scope > svg.marks", host);
    if (old) old.remove();
    var photo = host.hasAttribute("data-photo");
    var svg = mk("svg", { "class": "marks" + (photo ? " on-photo" : ""), viewBox: "0 0 " + W + " " + H, "aria-hidden": "true", focusable: "false" });
    host.appendChild(svg);
    var rand = seeded(parseInt(host.getAttribute("data-seed") || "7", 10));
    var fs = Math.max(19, Math.min(30, W / 18));
    var drawn = !!host._drawn || reduce;
    var parts = [], labels = [], clock = 0;
    var X = function (v) { return v / 100 * W; };
    var Y = function (v, dy) { return v / 100 * H + (dy || 0); };

    spec.forEach(function (m) {
      clock += (m.wait || 0);
      var ds = [];
      if (m.t === "circle") ds = [circlePath(X(m.x), Y(m.y), X(m.rx), Y(m.ry) - Y(0), rand)];
      else if (m.t === "underline") ds = [underlinePath(X(m.x1), X(m.x2), Y(m.y, m.dy), rand)];
      else if (m.t === "arrow") ds = arrowParts(X(m.x1), Y(m.y1), X(m.x2), Y(m.y2), m.bend == null ? 0.12 : m.bend, rand);
      else if (m.t === "label") {
        var tx = mk("text", { x: X(m.x), y: Y(m.y), "text-anchor": m.a || "start", "font-size": fs }, svg);
        String(m.text).split("\n").forEach(function (ln, i) {
          var ts = mk("tspan", { x: X(m.x), dy: i ? fs * 0.95 : 0 }, tx);
          ts.textContent = ln;
        });
        labels.push({ el: tx, at: clock });
        return;
      }
      ds.forEach(function (d) {
        if (photo) { var h = mk("path", { d: d, "class": "halo" }, svg); parts.push({ el: h, at: clock }); }
        var p = mk("path", { d: d }, svg);
        parts.push({ el: p, at: clock });
        var L = p.getTotalLength();
        var dur = clamp(L / 380, 0.3, 1.5);
        parts[parts.length - 1].len = L; parts[parts.length - 1].dur = dur;
        if (photo) { parts[parts.length - 2].len = L; parts[parts.length - 2].dur = dur; }
        clock += dur + 0.06;
      });
    });

    parts.forEach(function (p) {
      p.el.style.strokeDasharray = p.len + " " + (p.len + 2);
      p.el.style.strokeDashoffset = drawn ? 0 : p.len + 1;
      p.el.style.transitionDuration = p.dur + "s";
      p.el.style.transitionDelay = p.at + "s";
    });
    labels.forEach(function (l) {
      l.el.style.transitionDelay = (l.at + 0.05) + "s";
      if (drawn) l.el.classList.add("is-in");
    });
    host._parts = parts; host._labels = labels;
  }

  function drawMarks(host) {
    if (host._drawn) return;
    host._drawn = true;
    if (!host._parts) buildMarks(host);
    var svg = qs(":scope > svg.marks", host);
    if (svg) svg.getBoundingClientRect(); // commit start state
    (host._parts || []).forEach(function (p) { p.el.style.strokeDashoffset = 0; });
    (host._labels || []).forEach(function (l) { l.el.classList.add("is-in"); });
  }

  var markHosts = qsa(".marked[data-marks]");
  markHosts.forEach(buildMarks);
  if ("ResizeObserver" in window) {
    var rt;
    var ro = new ResizeObserver(function () {
      clearTimeout(rt);
      rt = setTimeout(function () { markHosts.forEach(buildMarks); }, 120);
    });
    markHosts.forEach(function (h) { ro.observe(h); });
  }
  if (reduce || !("IntersectionObserver" in window)) {
    markHosts.forEach(function (h) { h._drawn = true; });
  } else {
    var markIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { drawMarks(en.target); markIO.unobserve(en.target); }
      });
    }, { threshold: 0.3, rootMargin: "0px 0px -8% 0px" });
    markHosts.forEach(function (h) { if (!h.hasAttribute("data-manual")) markIO.observe(h); });
  }

  /* ---------------------------------------------------------------- counters (once) */
  var counters = qsa("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dp = parseInt(el.getAttribute("data-dp") || "0", 10);
    var dur = 1500, t0 = null;
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var k = clamp((ts - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * e).toFixed(dp);
      if (k < 1) requestAnimationFrame(step); else el.textContent = target.toFixed(dp);
    };
    requestAnimationFrame(step);
    // Backstop: if animation frames are paused (background tab), still land on the real value.
    setTimeout(function () { el.textContent = target.toFixed(dp); }, dur + 300);
  }
  if (!reduce && "IntersectionObserver" in window) {
    var cIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); cIO.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) {
      el.textContent = (0).toFixed(parseInt(el.getAttribute("data-dp") || "0", 10));
      cIO.observe(el);
    });
  }

  /* ---------------------------------------------------------------- wavy meniscus helper */
  function wavePath(x0, x1, yTop, period, amp, phase, base, close) {
    var d = "";
    for (var x = x0; x <= x1; x += 3) {
      var f = (1 - Math.cos(2 * Math.PI * (x - x0) / period)) / 2;
      var y = yTop - amp * f + 1.1 * Math.sin(x * 0.07 + phase);
      d += (x === x0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1) + " ";
    }
    if (close) d += "L" + x1 + " " + base + " L" + x0 + " " + base + " Z";
    return d;
  }

  /* progress of a tall track through the viewport (0 when top reaches sticky line, 1 when its end does) */
  function trackProgress(track, offsetPx) {
    var r = track.getBoundingClientRect();
    var total = r.height - (window.innerHeight - offsetPx);
    return clamp((offsetPx - r.top) / total, 0, 1);
  }

  /* ---------------------------------------------------------------- Home: capillary channel figure */
  var cap = qs("#cap");
  if (cap) {
    var R = 26, Wd = Math.sqrt(3) * R, ROWS = 10, COLS = 7;
    var padL = 134, padR = 92, padTop = 24, reservoirH = 44;
    var gridW = COLS * Wd + Wd / 2, gridH = (ROWS - 1) * 1.5 * R + 2 * R;
    var vbW = Math.round(gridW + padL + padR), vbH = Math.round(padTop + gridH + reservoirH + 30);
    cap.setAttribute("viewBox", "0 0 " + vbW + " " + vbH);
    var gridBottom = padTop + gridH, gridTop = padTop;
    var seen = {}, edges = [], cells = [];
    for (var r = 0; r < ROWS; r++) {
      var nCols = (r % 2 === 0) ? COLS : COLS - 1;
      for (var c = 0; c < nCols; c++) {
        var cx = padL + Wd / 2 + c * Wd + (r % 2 === 0 ? 0 : Wd / 2);
        var cy = padTop + R + r * 1.5 * R;
        var pts = [];
        for (var k = 0; k < 6; k++) {
          var ang = (Math.PI / 180) * (30 + 60 * k);
          pts.push([cx + R * Math.cos(ang), cy + R * Math.sin(ang)]);
        }
        cells.push(pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "));
        for (var k2 = 0; k2 < 6; k2++) {
          var p = pts[k2], q = pts[(k2 + 1) % 6];
          var key = [p, q].map(function (v) { return v[0].toFixed(1) + "," + v[1].toFixed(1); }).sort().join("|");
          if (!seen[key]) { seen[key] = 1; edges.push([p, q]); }
        }
      }
    }
    var defs = mk("defs", {}, cap);
    var clip = mk("clipPath", { id: "wclip" }, defs);
    var clipPath = mk("path", { d: "M0 0" }, clip);
    var gInk = mk("g", {}, cap);
    var gWater = mk("g", { "clip-path": "url(#wclip)" }, cap);
    cells.forEach(function (pts) { mk("polygon", { points: pts, "class": "water-fill" }, gWater); });
    var items = edges.map(function (e) {
      var mid = (e[0][1] + e[1][1]) / 2;
      var order = clamp((gridBottom - mid) / gridH, 0, 1);
      var attrs = { x1: e[0][0], y1: e[0][1], x2: e[1][0], y2: e[1][1], pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1, "class": "ink" };
      var l1 = mk("line", attrs, gInk);
      mk("line", { x1: e[0][0], y1: e[0][1], x2: e[1][0], y2: e[1][1], "class": "water-edge" }, gWater);
      return { el: l1, order: order };
    });
    var resY = gridBottom + 12, resX = padL - 6, resW = gridW + 12, resHt = reservoirH - 10;
    var resD = "M" + resX + " " + resY + " h" + resW + " v" + resHt + " h-" + resW + " z";
    var resInk = mk("path", { d: resD, pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1, "class": "ink" }, cap);
    mk("path", { d: resD, "class": "water-edge" }, gWater);
    var resLabel = mk("text", { x: resX + 8, y: resY + resHt + 15 }, cap); resLabel.textContent = "water supply";
    var surface = mk("path", { d: "M0 0", "class": "surface" }, cap);

    var rx0 = padL + gridW + 14;
    mk("path", { d: "M" + rx0 + " " + (gridTop + gridH * 0.25) + " h26", "class": "lead" }, cap);
    var t1 = mk("text", { x: rx0, y: gridTop + gridH * 0.25 - 6 }, cap); t1.textContent = "w = 0.51 mm";
    var t2 = mk("text", { x: rx0, y: gridTop + gridH * 0.25 + 15 }, cap); t2.textContent = "(0.020 in)";
    mk("path", { d: "M" + rx0 + " " + (gridTop + gridH * 0.72) + " h26", "class": "lead" }, cap);
    var t3 = mk("text", { x: rx0, y: gridTop + gridH * 0.72 - 6 }, cap); t3.textContent = "10.12 mL";
    var t4 = mk("text", { x: rx0, y: gridTop + gridH * 0.72 + 15 }, cap); t4.textContent = "saturated";
    var tag = mk("text", { x: padL - 20, y: 0, "text-anchor": "end", "class": "big" }, cap); tag.textContent = "water front";
    var tagLine = mk("path", { d: "M0 0", "class": "lead" }, cap);

    var capNotes = qsa(".cap-notes li");
    var roDraw = qs("#ro-draw"), roWater = qs("#ro-water"), capTrack = qs("#cap-track");
    var renderCap = function (prog) {
      items.forEach(function (it) {
        var ep = clamp((prog * 1.6 - it.order * 0.55) / 0.45, 0, 1);
        it.el.setAttribute("stroke-dashoffset", (1 - ep).toFixed(3));
      });
      resInk.setAttribute("stroke-dashoffset", (1 - clamp(prog * 6, 0, 1)).toFixed(3));
      var w = clamp((prog - 0.2) / 0.78, 0, 1);
      var supplyTop = resY + 6;
      var yTop = supplyTop - w * (supplyTop - (gridTop - 3));
      var amp = 5.2 * (1 - 0.25 * w);
      clipPath.setAttribute("d", wavePath(padL - 8, padL - 8 + resW, yTop, Wd, amp, prog * 14, vbH, true));
      var showWater = prog > 0.12;
      gWater.style.opacity = showWater ? clamp((prog - 0.12) / 0.06, 0, 1) : 0;
      surface.setAttribute("d", wavePath(padL - 8, padL - 8 + resW, yTop, Wd, amp, prog * 14, vbH, false));
      surface.style.opacity = (showWater && w < 1) ? 1 : 0;
      var tagOn = w > 0.02 && w < 0.98;
      tag.setAttribute("y", (yTop + 8).toFixed(1));
      tag.style.opacity = tagOn ? 1 : 0;
      tagLine.setAttribute("d", "M" + (padL - 16) + " " + (yTop + 2).toFixed(1) + " l10 0");
      tagLine.style.opacity = tagOn ? 1 : 0;
      capNotes.forEach(function (li) { li.classList.toggle("on", prog >= parseFloat(li.getAttribute("data-at"))); });
      if (roDraw) roDraw.textContent = Math.round(clamp(prog / 0.62, 0, 1) * 100) + "%";
      if (roWater) roWater.textContent = Math.round(w * 100) + "%";
    };
    var capScroll = onFrame(function () { renderCap(trackProgress(capTrack, mastPx())); });
    if (reduce) renderCap(1);
    else { window.addEventListener("scroll", capScroll, { passive: true }); window.addEventListener("resize", capScroll); capScroll(); }
  }
  function mastPx() { return (mast ? mast.offsetHeight : 52) + 12; }

  /* ---------------------------------------------------------------- generic hand-drawn trail (margin line) */
  function Trail(svg, host, markers) {
    var self = { len: 0, L: 1, circles: [], ink: null };
    var X = function (y) { return 16 + 4.5 * Math.sin(y / 61) + 2 * Math.sin(y / 23 + 1); };
    self.build = function () {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var H = host.offsetHeight, d = "";
      for (var y = 0; y <= H; y += 14) d += (y ? "L" : "M") + X(y).toFixed(1) + " " + y + " ";
      svg.setAttribute("viewBox", "0 0 34 " + H);
      mk("path", { d: d, "class": "faint" }, svg);
      self.ink = mk("path", { d: d }, svg);
      self.L = self.ink.getTotalLength();
      self.ink.style.strokeDasharray = self.L + " " + (self.L + 2);
      self.ink.style.strokeDashoffset = self.L;
      self.H = H;
      self.circles = markers.map(function (m) {
        var y = m.offsetTop + 14;
        return { y: y, el: mk("circle", { cx: X(y).toFixed(1), cy: y, r: 6 }, svg) };
      });
    };
    self.update = function (yPos) {
      var k = clamp(yPos / self.H, 0, 1);
      self.ink.style.strokeDashoffset = reduce ? 0 : self.L * (1 - k);
      self.circles.forEach(function (c) { c.el.classList.toggle("is-reached", reduce || yPos >= c.y); });
    };
    self.build();
    return self;
  }

  /* ---------------------------------------------------------------- Journey: chapter story */
  var steps = qsa(".step");
  var imgs = qsa(".stage-img");
  if (steps.length && imgs.length) {
    var stepsHost = qs(".steps");
    var trail = Trail(qs(".trail", stepsHost), stepsHost, steps);
    var cur = -1, offT;
    var countEl = qs("#stage-count"), dateEl = qs("#stage-date");
    var activate = function (i) {
      if (i === cur) return;
      var up = i < cur;
      cur = i;
      imgs.forEach(function (im, k) {
        if (k !== i && im.classList.contains("on")) { im.classList.remove("on"); im.classList.add("under"); }
      });
      [i, i + 1].forEach(function (k) { var im = imgs[k] && qs("img", imgs[k]); if (im) im.loading = "eager"; }); /* lazy images in a hidden stage never start loading */
      var el = imgs[i];
      el.classList.remove("under", "on");
      el.classList.add("snap");
      el.classList.toggle("from-up", up);
      void el.offsetWidth;
      el.classList.remove("snap");
      el.classList.add("on");
      var mkd = qs(".marked[data-marks]", el);
      if (mkd) setTimeout(function () { drawMarks(mkd); }, reduce ? 0 : 500);
      clearTimeout(offT);
      offT = setTimeout(function () { imgs.forEach(function (im, k) { if (k !== cur) im.classList.remove("under"); }); }, 950);
      if (countEl) countEl.textContent = String(i + 1).padStart(2, "0");
      if (dateEl) dateEl.textContent = steps[i].getAttribute("data-date") || "";
    };
    var lineFrac = function () { return window.innerWidth <= 960 ? 0.78 : 0.5; };
    var storyScroll = onFrame(function () {
      var line = window.innerHeight * lineFrac();
      var best = 0;
      steps.forEach(function (s, k) { if (s.getBoundingClientRect().top <= line) best = k; });
      activate(best);
      trail.update(line - stepsHost.getBoundingClientRect().top);
    });
    window.addEventListener("scroll", storyScroll, { passive: true });
    window.addEventListener("resize", function () { trail.build(); storyScroll(); });
    window.addEventListener("load", function () { trail.build(); storyScroll(); });
    storyScroll();
  }

  /* ---------------------------------------------------------------- Drop Testing: ladder rail */
  var ladder = qs(".ladder");
  if (ladder) {
    var lsteps = qsa("li:not(.rail-li)", ladder);
    var lsvg = qs(".rail", ladder);
    var lt = Trail(lsvg, ladder, lsteps);
    var ladderScroll = onFrame(function () { lt.update(window.innerHeight * 0.6 - ladder.getBoundingClientRect().top); });
    window.addEventListener("scroll", ladderScroll, { passive: true });
    window.addEventListener("resize", function () { lt.build(); ladderScroll(); });
    window.addEventListener("load", function () { lt.build(); ladderScroll(); });
    ladderScroll();
  }

  /* ---------------------------------------------------------------- Drop Testing: frame scrub */
  var scrub = qs("#scrub");
  if (scrub) {
    var N = 18, WINDOW_S = 2.2;
    var dirs = {}, runLabel = {}, runNarr = {}, firstRun = "";
    qsa(".runsel button", scrub).forEach(function (btn) {
      var id = btn.getAttribute("data-run");
      dirs[id] = btn.getAttribute("data-dir");
      runLabel[id] = btn.getAttribute("data-label");
      runNarr[id] = btn.getAttribute("data-narr");
      if (!btn.disabled && btn.getAttribute("aria-pressed") === "true") firstRun = id;
    });
    var run = firstRun, cache = {}, shown = -1, shownRun = "";
    var frameImg = qs("#frame"), markBox = qs("#frame-marks");
    var beats = qsa(".beat", scrub), runName = qs("#run-name"), runNarrEl = qs("#run-narr");
    var buttons = qsa(".runsel button:not([disabled])", scrub);
    var hudRun = qs("#hud-run"), hudFrame = qs("#hud-frame"), hudT = qs("#hud-t");
    var rulerLine = qs("#ruler-line"), head = qs("#playhead");
    var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
    var src = function (r, i) { return dirs[r] + "f-" + pad2(i + 1) + ".jpg"; };
    var preload = function (r) {
      if (cache[r]) return;
      cache[r] = [];
      for (var i = 0; i < N; i++) { var im = new Image(); im.src = src(r, i); cache[r].push(im); }
    };
    Object.keys(dirs).forEach(function (r) { var bt = qs('.runsel button[data-run="' + r + '"]', scrub); if (bt && !bt.disabled && r === run) preload(r); });

    /* ruler: 0 to 2.2 s, a tick every 0.1 s, one dot per frame (nominal positions) */
    var dots = [];
    for (var ti = 0; ti <= 22; ti++) {
      var tk = document.createElement("i");
      tk.className = "tick" + (ti % 5 === 0 || ti === 22 ? " major" : "");
      tk.style.left = (ti / 22 * 100) + "%";
      rulerLine.appendChild(tk);
      if (ti % 5 === 0 || ti === 22) {
        var lb = document.createElement("span");
        lb.className = "tick-l" + (ti === 0 ? " first" : ti === 22 ? " last" : (ti === 5 || ti === 15 || ti === 20) ? " minor" : ""); lb.textContent = (ti / 10).toFixed(1) + " s";
        lb.style.left = (ti / 22 * 100) + "%";
        rulerLine.appendChild(lb);
      }
    }
    for (var fi = 0; fi < N; fi++) {
      var dt = document.createElement("i");
      dt.className = "fdot"; dt.style.left = (fi / (N - 1) * 100) + "%";
      rulerLine.appendChild(dt); dots.push(dt);
    }
    var fw = qs(".frame-wrap"), viewBox = qs(".scrub-view");
    var fit = function () {
      var cs = getComputedStyle(viewBox), padX = parseFloat(cs.paddingLeft) * 2, padY = parseFloat(cs.paddingTop) * 2;
      var w = viewBox.clientWidth - padX, h = viewBox.clientHeight - padY;
      var bw = Math.max(120, Math.min(w, h * 4 / 3, 960));
      fw.style.width = bw + "px"; fw.style.height = (bw * 3 / 4) + "px";
    };
    window.addEventListener("resize", fit); fit();
    var beatFor = function (i) { return i <= 3 ? 0 : i <= 8 ? 1 : i <= 13 ? 2 : 3; };
    var renderScrub = function () {
      var rect = scrub.getBoundingClientRect();
      var total = scrub.offsetHeight - window.innerHeight;
      var p = clamp(-rect.top / total, 0, 1);
      var i = Math.min(N - 1, Math.floor(p * N));
      if (i !== shown || run !== shownRun) {
        frameImg.src = src(run, i);
        frameImg.alt = runLabel[run] + ", frame " + (i + 1) + " of " + N + ", from the NASA Glenn 2.2-Second Drop Tower footage";
        var t = i / (N - 1) * WINDOW_S;
        hudRun.textContent = runLabel[run];
        hudFrame.textContent = pad2(i + 1) + " / " + N;
        hudT.textContent = t.toFixed(2) + " s";
        head.style.left = (t / WINDOW_S * 100) + "%";
        dots.forEach(function (d, k) { d.classList.toggle("past", k <= i); });
        var b = beatFor(i);
        beats.forEach(function (el, k) { el.classList.toggle("on", k === b); });
        if (i >= 7 && markBox) drawMarks(markBox);
        shown = i; shownRun = run;
      }
    };
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        run = btn.getAttribute("data-run");
        preload(run);
        buttons.forEach(function (o) { o.setAttribute("aria-pressed", o === btn ? "true" : "false"); });
        runName.textContent = runLabel[run];
        runNarrEl.textContent = runNarr[run];
        renderScrub();
      });
    });
    var scrubScroll = onFrame(renderScrub);
    window.addEventListener("scroll", scrubScroll, { passive: true });
    window.addEventListener("resize", scrubScroll);
    renderScrub();
  }

  /* ---------------------------------------------------------------- Drop Testing: capillary rise (scroll-synced) */
  var rise = qs("#rise");
  if (rise) {
    var MAXR = 14.7, Y0 = 262, PXMM = 16, TX0 = 96, TX1 = 144;
    var rWater = qs("#rise-water"), rSurf = qs("#rise-surface"), rLab = qs("#rise-label"), rVal = qs("#rise-val");
    var rGrid = qs("#rise-grid");
    var renderRise = function (p) {
      var mmv = p * MAXR, y = Y0 - mmv * PXMM, ph = p * 10;
      var wob = 1.2 * Math.sin(ph);
      var d = "M" + TX0 + " " + (Y0 + 8) + " L" + TX0 + " " + (y - 4).toFixed(1) +
        " Q" + ((TX0 + TX1) / 2 + wob).toFixed(1) + " " + (y + 4).toFixed(1) + " " + TX1 + " " + (y - 4).toFixed(1) + " L" + TX1 + " " + (Y0 + 8) + " Z";
      rWater.setAttribute("d", d);
      rSurf.setAttribute("d", "M" + TX0 + " " + (y - 4).toFixed(1) + " Q" + ((TX0 + TX1) / 2 + wob).toFixed(1) + " " + (y + 4).toFixed(1) + " " + TX1 + " " + (y - 4).toFixed(1));
      rLab.setAttribute("y", (y + 5).toFixed(1));
      rLab.textContent = mmv.toFixed(1) + " mm";
      rVal.textContent = mmv.toFixed(1);
    };
    var riseScroll = onFrame(function () {
      var r = rGrid.getBoundingClientRect();
      var p = clamp((window.innerHeight * 0.7 - r.top) / (r.height * 0.8), 0, 1);
      renderRise(p);
    });
    if (reduce) renderRise(1);
    else { window.addEventListener("scroll", riseScroll, { passive: true }); window.addEventListener("resize", riseScroll); riseScroll(); }
  }
  /* ================================================================ Phase 2: Science pages */
  var fmt = function (v, dp) { return Number(v).toFixed(dp); };
  /* ease a number toward a target; instant under reduced motion */
  function tweenValue(holder, key, to, ms, onStep) {
    var from = holder[key];
    if (holder._raf) cancelAnimationFrame(holder._raf);
    if (reduce || Math.abs(to - from) < 1e-9) { holder[key] = to; onStep(to); return; }
    var t0 = null;
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var k = clamp((ts - t0) / ms, 0, 1), e = 1 - Math.pow(1 - k, 3);
      holder[key] = from + (to - from) * e;
      onStep(holder[key]);
      if (k < 1) holder._raf = requestAnimationFrame(step);
    };
    holder._raf = requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------------- Geometry: skin to printed dome slider */
  qsa("[data-morph]").forEach(function (root) {
    var range = qs("input[type=range]", root), a = qs(".morph-a", root), b = qs(".morph-b", root), cap = qs(".morph-cap", root);
    if (!range || !a || !b) return;
    var set = function (v) {
      var k = v / 100;
      a.setAttribute("opacity", (1 - k).toFixed(3));
      b.setAttribute("opacity", k.toFixed(3));
      var label = k < 0.34 ? "Skin micrograph, from the skin morphology study." : k > 0.66 ? "CAD render of the hexagonal capillary dome on a square plate." : "Halfway: skin and dome overlaid.";
      cap.textContent = label;
      range.setAttribute("aria-valuetext", label);
    };
    range.addEventListener("input", function () { set(parseFloat(range.value)); });
    set(parseFloat(range.value));
    /* one gentle sweep the first time it is seen, so the idea shows itself; skipped under reduced motion */
    if (!reduce && "IntersectionObserver" in window) {
      var played = false;
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || played) return;
        played = true; io.disconnect();
        var h = { v: 0 };
        setTimeout(function () {
          if (parseFloat(range.value) !== 0) return;
          tweenValue(h, "v", 100, 1800, function (v) { range.value = Math.round(v); set(v); });
        }, 500);
      }, { threshold: 0.7 });
      io.observe(root);
    }
  });

  /* ---------------------------------------------------------------- Geometry: capillary rise explorer (Jurin's law, textbook model) */
  var ex = qs("[data-explore]");
  if (ex) {
    var GAMMA = 0.0728, RHO = 998, G0 = 9.81, WIN = 100 /* mm shown */, PX = 3.2, Y0 = 340, CX = 140;
    var svg = qs("#ex-svg"), inW = qs("#ex-w"), inG = qs("#ex-g"), inA = qs("#ex-a");
    var oW = qs("#ex-w-o"), oG = qs("#ex-g-o"), oA = qs("#ex-a-o"), rH = qs("#ex-h"), rR = qs("#ex-r"), rG = qs("#ex-gv"), words = qs("#ex-words");
    var snap = qs("#ex-snap"), to0 = qs("#ex-g0");
    var ghostW = 0.51 * 60;
    var gGhost = mk("g", {}, svg), gTicks = mk("g", {}, svg);
    mk("rect", { x: 14, y: Y0, width: 292, height: 54, "class": "pool" }, svg);
    var col = mk("rect", { "class": "col", x: 0, y: Y0, width: 10, height: 0 }, svg);
    var men = mk("path", { "class": "men", d: "M0 0" }, svg);
    var wl = mk("path", { "class": "wall", d: "M0 0" }, svg), wr = mk("path", { "class": "wall", d: "M0 0" }, svg);
    var lab = mk("text", { x: 196, y: 0, "class": "big" }, svg);
    var lab2 = mk("text", { x: 196, y: 0, "class": "small" }, svg);
    var lead = mk("path", { "class": "lead", d: "M0 0" }, svg);
    mk("path", { d: "M14 " + Y0 + " H306", "class": "tk" }, svg);
    mk("path", { d: "M60 20 H280", "class": "ghost" }, svg);
    var tTop = mk("text", { x: 48, y: 24, "text-anchor": "end" }, svg); tTop.textContent = "100 mm";
    gGhost.appendChild(mk("path", { "class": "ghost", d: "M" + (CX - ghostW / 2) + " " + Y0 + " V20 M" + (CX + ghostW / 2) + " " + Y0 + " V20" }));
    var tGhost = mk("text", { x: CX - ghostW / 2 - 4, y: 14, "text-anchor": "end" }, svg); tGhost.textContent = "ours";
    for (var mmk = 0; mmk <= 100; mmk += 10) {
      var yy = Y0 - mmk * PX;
      mk("path", { d: "M52 " + yy + " h" + (mmk % 20 === 0 ? 10 : 6), "class": "tk" }, gTicks);
      if (mmk % 20 === 0 && mmk > 0 && mmk < 100) { var tt = mk("text", { x: 48, y: yy + 4, "text-anchor": "end" }, gTicks); tt.textContent = mmk + " mm"; }
    }
    var state = { h: 0 };
    var heightMm = function (wmm, g, deg) {
      if (g <= 0) return Infinity;
      return 2 * GAMMA * Math.cos(deg * Math.PI / 180) / (RHO * g * G0 * (wmm / 2000)) * 1000;
    };
    var nice = function (mmv) { return mmv >= 1000 ? fmt(mmv / 1000, mmv >= 10000 ? 0 : 1) + " m" : mmv >= 100 ? fmt(mmv, 0) + " mm" : fmt(mmv, 1) + " mm"; };
    var drawCol = function (hmm, wmm, deg, g) {
      var pw = wmm * 60, x1 = CX - pw / 2, x2 = CX + pw / 2;
      var top = Y0 - clamp(hmm, 0, WIN) * PX;
      wl.setAttribute("d", "M" + x1 + " " + (Y0 + 40) + " V20");
      wr.setAttribute("d", "M" + x2 + " " + (Y0 + 40) + " V20");
      col.setAttribute("x", x1); col.setAttribute("width", pw);
      col.setAttribute("y", top); col.setAttribute("height", Y0 + 40 - top);
      var dip = 4 + 6 * Math.cos(deg * Math.PI / 180);
      men.setAttribute("d", "M" + x1 + " " + (top - dip * 0.35) + " Q" + CX + " " + (top + dip) + " " + x2 + " " + (top - dip * 0.35));
      var full = hmm >= WIN;
      var ly = clamp(top + 10, 40, Y0 - 24);
      lab.setAttribute("y", ly);
      lab2.setAttribute("y", ly + 22);
      lab.textContent = g <= 0 ? "no limit" : full ? "off the top" : fmt(hmm, 1) + " mm";
      lab2.textContent = g <= 0 ? "(in the model)" : full ? "keeps climbing" : "";
      lead.setAttribute("d", "M" + (x2 + 6) + " " + (top + 2) + " H190");
    };
    var render = function (animate) {
      var w = parseFloat(inW.value), g = parseFloat(inG.value), deg = parseFloat(inA.value);
      var hmm = heightMm(w, g, deg);
      var target = isFinite(hmm) ? hmm : WIN * 10;
      oW.textContent = fmt(w, 2) + " mm" + (Math.abs(w - 0.51) < 0.005 ? " (ours)" : "");
      oG.textContent = fmt(g, 2) + " g";
      oA.textContent = deg + "°";
      rR.textContent = fmt(w / 2, 3) + " mm";
      rG.textContent = fmt(g * G0, 2) + " m/s²";
      if (g <= 0) {
        rH.textContent = "no limit in the model";
        words.textContent = "At 0 g the formula has no gravity term to hold the water back, so the model predicts no limit: capillary flow carries on until the channel ends. Read that as the formula running out of things to say about height, with the channel itself becoming the limit.";
      } else {
        rH.textContent = nice(hmm);
        words.textContent = (g >= 0.995 ? "At 1 g" : "At " + fmt(g, 2) + " g") + " with these settings the formula gives a rise of " + nice(hmm) + (hmm > WIN ? ", more than the 100 mm drawn here." : ".") + (g < 0.2 ? " Less gravity pulls back less, so the column stands higher." : "");
      }
      tweenValue(state, "h", target, animate ? 380 : 1, function (v) { drawCol(v, w, deg, g); });
    };
    [inW, inG, inA].forEach(function (i) { i.addEventListener("input", function () { render(true); }); });
    snap.addEventListener("click", function () { inW.value = "0.51"; render(true); });
    to0.addEventListener("click", function () { inG.value = "0"; render(true); });
    render(false);
  }

  /* ---------------------------------------------------------------- Geometry: why hexagons toy (same area, three shapes) */
  var toy = qs("[data-toy]");
  if (toy) {
    var A = 484, SQ = 22, W = 240, H = 180;
    var panelC = qs("#tile-circle"), panelS = qs("#tile-square"), panelH = qs("#tile-hex");
    var tNote = qs("#tc-note"), tWords = qs("#toy-words"), rows = qsa("#toy-table tbody tr");
    var pack = "grid";
    var rC = 1 / Math.sqrt(Math.PI), hexA = Math.sqrt(2 / (3 * Math.sqrt(3)));
    var S = {
      cgrid: { tile: 4 * rC * rC, outline: 2 * Math.PI * rC, wall: 2 * Math.PI * rC },
      cclose: { tile: 2 * Math.sqrt(3) * rC * rC, outline: 2 * Math.PI * rC, wall: 2 * Math.PI * rC },
      sq: { tile: 1, outline: 4, wall: 2 },
      hex: { tile: 1, outline: 6 * hexA, wall: 3 * hexA }
    };
    /* fill the table from the same formulas, so page and tool cannot disagree */
    var order = ["cgrid", "cclose", "sq", "hex"];
    rows.forEach(function (tr, i) {
      var s = S[order[i]], c = qsa("td", tr);
      c[0].textContent = fmt(s.tile, 3);
      c[1].textContent = fmt(s.tile - 1, 3);
      c[2].textContent = fmt((s.tile - 1) / s.tile * 100, 1) + "%";
      c[3].textContent = fmt(s.wall, 3);
      c[4].textContent = fmt(s.outline, 3);
    });
    var hexVsSq = (1 - S.hex.wall / S.sq.wall) * 100, hexVsCirc = (1 - S.hex.wall / S.cgrid.wall) * 100;
    tWords.textContent = "A hexagon needs " + fmt(hexVsSq, 1) + "% less wall than a square of the same area, and " + fmt(hexVsCirc, 1) + "% less than a circle, because neighbouring hexagons share every wall. A circle has the shortest outline of the three, but circles cannot share walls and they leave gaps.";
    var clipId = 0;
    var base = function (svg) {
      svg.textContent = "";
      var id = "tclip" + (clipId++);
      var d = mk("defs", {}, svg), cp = mk("clipPath", { id: id }, d);
      mk("rect", { width: W, height: H }, cp);
      var g = mk("g", { "clip-path": "url(#" + id + ")" }, svg);
      mk("rect", { "class": "gapbg", width: W, height: H }, g);
      return g;
    };
    var drawSquares = function () {
      var g = base(panelS);
      for (var y = 0; y < H; y += SQ) for (var x = 0; x < W; x += SQ) mk("rect", { x: x, y: y, width: SQ, height: SQ, "class": "cell" }, g);
    };
    var drawHex = function () {
      var g = base(panelH), a = Math.sqrt(2 * A / (3 * Math.sqrt(3))), w = Math.sqrt(3) * a, row = 1.5 * a;
      for (var r = -1; r * row < H + a; r++) for (var c = -1; c * w < W + w; c++) {
        var cx = c * w + (r % 2 ? w / 2 : 0), cy = r * row, pts = [];
        for (var k = 0; k < 6; k++) { var ang = Math.PI / 180 * (30 + 60 * k); pts.push((cx + a * Math.cos(ang)).toFixed(2) + "," + (cy + a * Math.sin(ang)).toFixed(2)); }
        mk("polygon", { points: pts.join(" "), "class": "cell" }, g);
      }
    };
    var drawCircles = function () {
      var g = base(panelC), r = Math.sqrt(A / Math.PI);
      if (pack === "grid") {
        for (var y = r; y < H + r; y += 2 * r) for (var x = r; x < W + r; x += 2 * r) mk("circle", { cx: x, cy: y, r: r, "class": "cell circ" }, g);
        tNote.textContent = "gap " + fmt((S.cgrid.tile - 1) / S.cgrid.tile * 100, 1) + "% of the tile";
      } else {
        var rowH = Math.sqrt(3) * r, i = 0;
        for (var yy = r; yy < H + r; yy += rowH, i++) for (var xx = r + (i % 2 ? r : 0); xx < W + r; xx += 2 * r) mk("circle", { cx: xx, cy: yy, r: r, "class": "cell circ" }, g);
        tNote.textContent = "gap " + fmt((S.cclose.tile - 1) / S.cclose.tile * 100, 1) + "% of the tile";
      }
    };
    var hot = function () { rows.forEach(function (tr, i) { tr.classList.toggle("hot", i === (pack === "grid" ? 0 : 1)); }); };
    drawSquares(); drawHex(); drawCircles(); hot();
    toy.setAttribute("data-mode", "gaps");
    qsa("[data-mode]", toy).forEach(function (btn) {
      btn.addEventListener("click", function () {
        toy.setAttribute("data-mode", btn.getAttribute("data-mode"));
        qsa("[data-mode]", toy).forEach(function (o) { o.setAttribute("aria-pressed", o === btn ? "true" : "false"); });
      });
    });
    qsa("[data-pack]", toy).forEach(function (btn) {
      btn.addEventListener("click", function () {
        pack = btn.getAttribute("data-pack");
        qsa("[data-pack]", toy).forEach(function (o) { o.setAttribute("aria-pressed", o === btn ? "true" : "false"); });
        drawCircles(); hot();
      });
    });
  }

  /* ---------------------------------------------------------------- Substrates: decision matrix with weight sliders */
  var mxRoot = qs("[data-matrix]");
  if (mxRoot) {
    var mxRows = qsa("#mx-table tbody tr").map(function (tr, i) {
      return { name: tr.getAttribute("data-name"), m: +tr.getAttribute("data-m"), c: +tr.getAttribute("data-c"), g: +tr.getAttribute("data-g"), dec: tr.getAttribute("data-dec"), team: i };
    });
    var ins = { m: qs("#mx-m"), c: qs("#mx-c"), g: qs("#mx-g") };
    var outs = { m: qs("#mx-m-o"), c: qs("#mx-c-o"), g: qs("#mx-g-o") };
    var list = qs("#mx-list"), mxWords = qs("#mx-words"), ours = qs("#mx-ours");
    var presets = qsa("[data-w]", mxRoot);
    var items = {};
    mxRows.forEach(function (r) {
      var li = document.createElement("li");
      li.setAttribute("data-name", r.name);
      var rk = document.createElement("span"); rk.className = "rk";
      var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = r.name + " ";
      var chip = document.createElement("span"); chip.className = "chip" + (r.dec === "Chosen" ? " ok" : ""); chip.textContent = "Team: " + r.dec.toLowerCase(); nm.appendChild(chip);
      var sc = document.createElement("span"); sc.className = "sc";
      var bar = document.createElement("meter"); bar.className = "bar"; bar.min = 0; bar.max = 5; bar.setAttribute("aria-label", r.name + " weighted score out of 5");
      var parts = document.createElement("span"); parts.className = "parts"; parts.textContent = "Microgravity " + r.m + " · Containment " + r.c + " · Growth " + r.g + " (your scores, 1 to 5)";
      parts.textContent = "Team scores: microgravity " + r.m + ", containment " + r.c + ", growth " + r.g;
      li.appendChild(rk); li.appendChild(nm); li.appendChild(sc); li.appendChild(bar); li.appendChild(parts);
      items[r.name] = { li: li, rk: rk, sc: sc, bar: bar, row: r };
    });
    var order0 = null;
    var rankNow = function (w) {
      var sum = w.m + w.c + w.g;
      var scored = mxRows.map(function (r) { return { r: r, v: sum ? (w.m * r.m + w.c * r.c + w.g * r.g) / sum : (r.m + r.c + r.g) / 3 }; });
      scored.sort(function (a, b) { return (b.v - a.v) || (a.r.team - b.r.team); });
      return { scored: scored, sum: sum };
    };
    var render = function (animate) {
      var w = { m: +ins.m.value, c: +ins.c.value, g: +ins.g.value };
      outs.m.textContent = w.m; outs.c.textContent = w.c; outs.g.textContent = w.g;
      var res = rankNow(w);
      var firstRects = {};
      if (animate && !reduce) Object.keys(items).forEach(function (k) { if (items[k].li.parentNode) firstRects[k] = items[k].li.getBoundingClientRect().top; });
      res.scored.forEach(function (o, i) {
        var it = items[o.r.name];
        it.rk.textContent = i + 1;
        it.sc.textContent = o.v.toFixed(2);
        it.bar.value = o.v;
        it.bar.setAttribute("aria-valuetext", o.v.toFixed(2) + " out of 5");
        list.appendChild(it.li);
      });
      if (animate && !reduce) {
        Object.keys(items).forEach(function (k) {
          var it = items[k];
          if (firstRects[k] === undefined) return;
          var dy = firstRects[k] - it.li.getBoundingClientRect().top;
          if (Math.abs(dy) > 1 && it.li.animate) it.li.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)" });
        });
      }
      var isOurs = w.m === 1 && w.c === 1 && w.g === 1;
      ours.classList.toggle("on", isOurs);
      presets.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-w") === [w.m, w.c, w.g].join(",") ? "true" : "false")); });
      var top = res.scored[0].r;
      if (!res.sum) mxWords.textContent = "All three weights are zero, so nothing separates the substrates. Raise at least one slider. Scores shown are plain averages.";
      else if (isOurs) mxWords.textContent = "These are the team’s own weights: all three criteria count the same. Rockwool comes first with 13 points, Clay Pebbles and Illite tie on 12, Pine Bark has 11. The team chose Rockwool and Clay Pebbles.";
      else if (top.name === "Rockwool") mxWords.textContent = "With these weights Rockwool still ranks first, as it does in the team’s matrix. The scores themselves have not moved.";
      else mxWords.textContent = "With these weights " + top.name + " ranks first. The team’s decision does not change: it chose Rockwool and Clay Pebbles, and rejected Illite and Pine Bark on engineering grounds (see Rejected below). The sliders show how much the ranking depends on what you value.";
    };
    Object.keys(ins).forEach(function (k) { ins[k].addEventListener("input", function () { render(true); }); });
    presets.forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-w").split(",");
        ins.m.value = v[0]; ins.c.value = v[1]; ins.g.value = v[2];
        render(true);
      });
    });
    render(false);
  }

  /* ---------------------------------------------------------------- Substrates: grate attempts stepper */
  var stepper = qs("[data-stepper]");
  if (stepper) {
    var stItems = qsa(".st-item", stepper), cur = 0;
    var dots = qs("#st-dots"), count = qs("#st-count"), prev = qs("#st-prev"), next = qs("#st-next");
    var dotBtns = stItems.map(function (it, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Attempt " + (i + 1) + (i === stItems.length - 1 ? ", the final grate" : ""));
      b.addEventListener("click", function () { go(i); });
      dots.appendChild(b);
      return b;
    });
    var go = function (i) {
      cur = clamp(i, 0, stItems.length - 1);
      stItems.forEach(function (it, k) { it.classList.toggle("on", k === cur); });
      dotBtns.forEach(function (b, k) { b.setAttribute("aria-current", k === cur ? "true" : "false"); });
      var lab = qs(".stamp", stItems[cur]).textContent;
      count.textContent = "Step " + (cur + 1) + " of " + stItems.length + ": " + lab;
      prev.disabled = cur === 0; next.disabled = cur === stItems.length - 1;
    };
    prev.addEventListener("click", function () { go(cur - 1); });
    next.addEventListener("click", function () { go(cur + 1); });
    stepper.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { go(cur + 1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { go(cur - 1); e.preventDefault(); }
    });
    go(0);
  }

  /* ---------------------------------------------------------------- Aeroponics: water-path cutaway + pump configuration toggle */
  var cutWrap = qs("[data-cutaway]");
  if (cutWrap) {
    var cut = qs("#cut"), stLis = qsa("#stages li"), playBtn = qs("#cut-play"), allBtn = qs("#cut-all"), cutStatus = qs("#cut-status");
    var cfgPanels = qs("#cfg-panels"), cfgBtns = qsa("[data-cfg-btn]");
    var cutTimer = null, cutStage = 0;
    var stageNames = ["Reservoir", "Pump active", "Injector nozzle", "TDC capillary channels", "Root zone misted"];
    var stopTimer = function () { if (cutTimer) { clearInterval(cutTimer); cutTimer = null; } };
    var setStage = function (n) {
      cutStage = n;
      for (var i = 1; i <= 5; i++) cut.classList.toggle("r" + i, i <= n);
      cut.setAttribute("data-ring", String(n));
      stLis.forEach(function (li, k) { li.classList.toggle("on", k + 1 === n); if (k + 1 === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
      cutStatus.textContent = "Stage " + n + " of 5: " + stageNames[n - 1] + ".";
    };
    var showAll = function () {
      stopTimer(); cutStage = 0;
      for (var i = 1; i <= 5; i++) cut.classList.add("r" + i);
      cut.removeAttribute("data-ring");
      stLis.forEach(function (li) { li.classList.remove("on"); li.removeAttribute("aria-current"); });
      cutStatus.textContent = "Showing all five stages.";
      playBtn.textContent = reduce ? "Step through" : "Follow the water";
    };
    var follow = function () {
      stopTimer();
      setStage(1);
      if (reduce) { playBtn.textContent = "Next stage"; return; }
      cutTimer = setInterval(function () {
        if (cutStage >= 5) { stopTimer(); cutStatus.textContent = "Water has reached the roots. Stage 5 of 5: " + stageNames[4] + "."; return; }
        setStage(cutStage + 1);
      }, 1900);
    };
    playBtn.addEventListener("click", function () {
      if (reduce && cutStage >= 1 && cutStage < 5) { setStage(cutStage + 1); if (cutStage === 5) playBtn.textContent = "Step through"; return; }
      follow();
    });
    allBtn.addEventListener("click", showAll);
    stLis.forEach(function (li, k) {
      li.tabIndex = 0;
      var pick = function () { stopTimer(); setStage(k + 1); };
      li.addEventListener("click", pick);
      li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    });
    showAll();
    /* one automatic run the first time the cutaway is on screen (not under reduced motion) */
    if (!reduce && "IntersectionObserver" in window) {
      var cutIO = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        cutIO.disconnect();
        follow();
      }, { threshold: 0.65 });
      cutIO.observe(cut);
    }
    /* configuration toggle: both tab rows stay in step */
    var setCfg = function (v) {
      cut.setAttribute("data-cfg", v);
      if (cfgPanels) cfgPanels.setAttribute("data-active", v);
      cfgBtns.forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-cfg-btn") === v ? "true" : "false"); });
    };
    cfgBtns.forEach(function (b) { b.addEventListener("click", function () { setCfg(b.getAttribute("data-cfg-btn")); }); });
    qsa("[role=tablist]").forEach(function (tl) {
      tl.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var tabs = qsa("[role=tab]", tl), i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        var n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); n.click(); e.preventDefault();
      });
    });
    setCfg("drop");
  }

  /* ---------------------------------------------------------------- AI: carrier board hotspots */
  var hotBoard = qs("[data-hotboard]");
  if (hotBoard) {
    var hostEl = qs(".hot-host", hotBoard), hotItems = qsa("#hot-list li", hotBoard);
    var hsvg = mk("svg", { "class": "hot-svg", viewBox: "0 0 460 433", role: "group", "aria-label": "Numbered hotspots on the board layout" }, hostEl);
    var regs = [], badges = [], hotCur = -1;
    var hotSet = function (i, focus) {
      hotCur = i;
      hotItems.forEach(function (li, k) { li.classList.toggle("on", k === i); });
      regs.forEach(function (r, k) { r.classList.toggle("on", k === i); });
      badges.forEach(function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      if (focus && badges[i]) badges[i].focus();
    };
    hotItems.forEach(function (li, i) {
      var n = li.getAttribute("data-hot");
      var reg = mk("rect", { "class": "hot-region", x: li.getAttribute("data-x"), y: li.getAttribute("data-y"), width: li.getAttribute("data-w"), height: li.getAttribute("data-h"), rx: 3 }, hsvg);
      regs.push(reg);
    });
    hotItems.forEach(function (li, i) {
      var n = li.getAttribute("data-hot"), title = qs("h4", li).textContent;
      var g = mk("g", { "class": "hot-badge", tabindex: "0", role: "button", "aria-pressed": "false", "aria-label": n + ": " + title }, hsvg);
      mk("circle", { "class": "hit", cx: li.getAttribute("data-ax"), cy: li.getAttribute("data-ay"), r: 22 }, g);
      mk("circle", { "class": "dot", cx: li.getAttribute("data-ax"), cy: li.getAttribute("data-ay"), r: 13 }, g);
      var t = mk("text", { x: li.getAttribute("data-ax"), y: +li.getAttribute("data-ay") + 5, "text-anchor": "middle" }, g);
      t.textContent = n;
      badges.push(g);
      g.addEventListener("click", function () { hotSet(i); });
      g.addEventListener("mouseenter", function () { hotSet(i); });
      g.addEventListener("focus", function () { hotSet(i); });
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hotSet(i); }
        else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); hotSet((i + 1) % badges.length, true); }
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); hotSet((i + badges.length - 1) % badges.length, true); }
      });
      li.addEventListener("click", function () { hotSet(i); });
      li.addEventListener("mouseenter", function () { hotSet(i); });
    });
    hotSet(0);
  }

  /* ---------------------------------------------------------------- AI: control loop, one cycle per button press */
  var loopRoot = qs("[data-loop]");
  if (loopRoot) {
    var lp = qs("#lp"), nodes = qsa(".node", lp), arrs = qsa(".arr", lp), labs = { l3: qs(".l3", lp), l4: qs(".l4", lp), l5: qs(".l5", lp) };
    var lpSteps = qsa("#lp-steps li"), lpStatus = qs("#lp-status"), lpCycle = qs("#lp-cycle"), stepBtn = qs("#lp-step"), resetBtn = qs("#lp-reset");
    var pos = 0, cycle = 1, branch = "dry";
    var node = function (n) { return qs(".n" + n, lp); };
    var arr = function (n) { return qs(".a" + n, lp); };
    var clearAll = function () {
      lp.classList.remove("all");
      nodes.forEach(function (g) { g.classList.remove("on", "cur"); });
      arrs.forEach(function (a) { a.classList.remove("on"); });
      Object.keys(labs).forEach(function (k) { labs[k].classList.remove("on"); });
    };
    var cur = function (n) { nodes.forEach(function (g) { g.classList.remove("cur"); }); node(n).classList.add("cur"); node(n).classList.add("on"); };
    var mark = function (listIdx) { lpSteps.forEach(function (li, k) { li.classList.toggle("on", k === listIdx); }); };
    var say = function (t) { lpStatus.textContent = t; };
    var showWhole = function () {
      pos = 0; cycle = 1;
      lp.classList.add("all");
      nodes.forEach(function (g) { g.classList.add("on"); g.classList.remove("cur"); });
      arrs.forEach(function (a) { a.classList.add("on"); });
      mark(-1);
      lpCycle.textContent = "one cycle";
      say("Showing the whole loop.");
      stepBtn.textContent = "Step through the loop";
    };
    var go = function () {
      if (pos === 0 || lp.classList.contains("all")) { clearAll(); pos = 1; cycle = 1; }
      else if (pos === 5) { clearAll(); cycle += 1; pos = 2; arr(1).classList.add("on"); node(1).classList.add("on"); }
      else pos += 1;
      if (pos === 1) { cur(1); mark(0); say("Cycle " + cycle + ", stage 1 of 4, sense: the camera images the roots."); }
      else if (pos === 2) { arr(1).classList.add("on"); cur(2); mark(1); say("Cycle " + cycle + ", stage 2 of 4, sense: the vision model checks moisture."); }
      else if (pos === 3) { arr(2).classList.add("on"); cur(3); mark(2); say("Cycle " + cycle + ", stage 3 of 4, decide: are the roots below the threshold?"); }
      else if (pos === 4) {
        branch = (qs("input[name=lp-read]:checked") || { value: "dry" }).value;
        if (branch === "dry") { arr(3).classList.add("on"); labs.l3.classList.add("on"); cur(4); mark(3); say("Cycle " + cycle + ", stage 4 of 4, actuate: roots read dry, so the pump runs and the model checks hydration before it stops."); }
        else { arr(5).classList.add("on"); labs.l5.classList.add("on"); cur(1); mark(2); say("Cycle " + cycle + ", stage 4 of 4: roots read moist, so no water. The model keeps watching."); pos = 5; }
      } else if (pos === 5) {
        if (branch === "dry") { arr(4).classList.add("on"); labs.l4.classList.add("on"); }
        cur(1); mark(0); say("Cycle " + cycle + " done. The loop restarts: the camera looks again.");
        lpCycle.textContent = "cycle " + cycle + " done";
      }
      if (pos !== 5 || branch === "moist") lpCycle.textContent = "cycle " + cycle;
      stepBtn.textContent = pos === 5 ? "Run another cycle" : "Next step";
    };
    stepBtn.addEventListener("click", go);
    resetBtn.addEventListener("click", showWhole);
    showWhole();
  }

  /*@@PHASE2-END@@*/

  /* ================================================================ Phase 3: team, gallery, CAD, mission */

  /* ---------------------------------------------------------------- Meet the Team: names sign themselves, photo hotspots */
  var signs = qsa(".sign");
  if (signs.length) {
    if (reduce || !("IntersectionObserver" in window)) {
      signs.forEach(function (s) { s.classList.add("is-in"); });
    } else {
      // observe the heading, not the clipped span: IntersectionObserver honours the span's own clip-path
      var signIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { var s = qs(".sign", en.target); if (s) s.classList.add("is-in"); signIO.unobserve(en.target); }
        });
      }, { threshold: 0.5 });
      signs.forEach(function (s) { signIO.observe(s.closest(".tm-sign") || s.parentNode); });
    }
  }
  qsa(".who.on, .spot").forEach(function (el) {
    var id = el.getAttribute("data-person");
    var spot = qs('.spot[data-person="' + id + '"]');
    if (!spot) return;
    var on = function () { spot.classList.add("is-on"); }, off = function () { spot.classList.remove("is-on"); };
    el.addEventListener("mouseenter", on); el.addEventListener("mouseleave", off);
    el.addEventListener("focus", on); el.addEventListener("blur", off);
  });

  /* ---------------------------------------------------------------- shared dialog helpers (gallery lightbox + drawing viewer) */
  var canDialog = typeof HTMLDialogElement === "function";
  function h(tag, cls, text, parent) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    if (parent) parent.appendChild(el);
    return el;
  }
  function btn(label, cls, aria, parent) {
    var b = h("button", cls, label, parent);
    b.type = "button";
    if (aria) b.setAttribute("aria-label", aria);
    return b;
  }
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };

  /* ---------------------------------------------------------------- photo lightbox: keyboard friendly, caption, credit, date */
  var lbLinks = qsa("a[data-lb]");
  if (lbLinks.length && canDialog) {
    var lb = h("dialog", "lb");
    lb.setAttribute("aria-label", "Photo viewer");
    var lbIn = h("div", "lb-in", null, lb);
    var stage = h("div", "lb-stage", null, lbIn);
    var prevB = btn("←", "lb-nav lb-prev", "Previous photo", stage);
    var lbImg = h("img", "", null, stage);
    var nextB = btn("→", "lb-nav lb-next", "Next photo", stage);
    var side = h("aside", "lb-side", null, lbIn);
    var top = h("div", "lb-top", null, side);
    var countEl = h("span", "lb-count", "", top);
    var closeB = btn("Close", "lb-x", "Close the viewer", top);
    var figEl = h("p", "lb-fig", "", side);
    var capEl = h("p", "lb-cap", "", side);
    var credEl = h("p", "lb-meta", "", side);
    var dateEl = h("p", "lb-meta", "", side);
    var procEl = h("p", "lb-meta", "", side);
    var flagEl = h("div", "lb-flag", "", side);
    h("p", "lb-keys", "Left and right arrow keys move between photos. Home and End jump to the first and last. Escape closes.", side);
    document.body.appendChild(lb);

    var cur = [], idx = 0;
    var group = function (a) { return a.getAttribute("data-lb"); };
    var visibleOf = function (g) { return qsa('a[data-lb="' + g + '"]').filter(function (a) { return !a.closest("[hidden]"); }); };
    var preload = function (a) { if (a) { var im = new Image(); im.src = a.href; } };
    var show = function (i) {
      idx = clamp(i, 0, cur.length - 1);
      var a = cur[idx];
      lbImg.src = a.href;
      lbImg.alt = a.getAttribute("data-alt") || a.getAttribute("data-caption") || "";
      countEl.textContent = (idx + 1) + " of " + cur.length;
      figEl.textContent = "Fig. " + pad(parseInt(a.getAttribute("data-fig"), 10) || idx + 1);
      capEl.textContent = a.getAttribute("data-caption") || "";
      credEl.textContent = "";
      h("b", "", "Credit", credEl); credEl.appendChild(document.createTextNode(a.getAttribute("data-credit") || "HexaFlow team"));
      dateEl.textContent = "";
      h("b", "", "Date", dateEl); dateEl.appendChild(document.createTextNode(a.getAttribute("data-date") || "not recorded yet"));
      var pk = a.getAttribute("data-process-kind");
      procEl.hidden = !pk; procEl.textContent = "";
      if (pk) { h("b", "", "Process", procEl); procEl.appendChild(document.createTextNode(pk)); }
      var ck = a.getAttribute("data-check");
      flagEl.hidden = !ck; flagEl.textContent = "";
      if (ck) { h("b", "", "Caption to check", flagEl); flagEl.appendChild(document.createTextNode(ck)); }
      prevB.disabled = idx === 0; nextB.disabled = idx === cur.length - 1;
      preload(cur[idx + 1]); preload(cur[idx - 1]);
    };
    var openLb = function (a) {
      cur = visibleOf(group(a));
      var i = cur.indexOf(a);
      show(i < 0 ? 0 : i);
      document.documentElement.classList.add("lb-open");
      if (!lb.open) lb.showModal();
      closeB.focus();
    };
    lbLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault(); openLb(a);
      });
    });
    prevB.addEventListener("click", function () { show(idx - 1); });
    nextB.addEventListener("click", function () { show(idx + 1); });
    closeB.addEventListener("click", function () { lb.close(); });
    stage.addEventListener("click", function (e) { if (e.target === stage) lb.close(); });
    lb.addEventListener("close", function () { document.documentElement.classList.remove("lb-open"); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
      else if (e.key === "Home") { e.preventDefault(); show(0); }
      else if (e.key === "End") { e.preventDefault(); show(cur.length - 1); }
    });
  }

  /* ---------------------------------------------------------------- gallery filters: category, process, month */
  var gRoot = qs("#gallery-root");
  if (gRoot) {
    var gItems = qsa(".g-item", gRoot), gCats = qsa(".g-cat", gRoot);
    var gState = { cat: "all", process: false, month: "all" };
    var gStatus = qs("[data-status]", gRoot), gEmpty = qs("[data-empty]", gRoot);
    var catBtns = qsa("button[data-cat]", gRoot), procBtn = qs("button[data-process]", gRoot), monthSel = qs("select[data-month]", gRoot);
    var total = gItems.filter(function (li) { return !li.classList.contains("g-hole"); }).length;
    var applyFilters = function () {
      var shown = 0;
      gItems.forEach(function (li) {
        var ok = (gState.cat === "all" || li.getAttribute("data-cat") === gState.cat) &&
          (!gState.process || li.hasAttribute("data-process")) &&
          (gState.month === "all" || li.getAttribute("data-month") === gState.month);
        li.hidden = !ok;
        if (ok && !li.classList.contains("g-hole")) shown++;
      });
      gCats.forEach(function (sec) {
        var any = qsa(".g-item", sec).some(function (li) { return !li.hidden; });
        sec.hidden = !any;
        qsa(".g-sub", sec).forEach(function (sub) {
          var ul = sub.nextElementSibling;
          sub.hidden = !(ul && qsa(".g-item", ul).some(function (li) { return !li.hidden; }));
        });
      });
      catBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cat") === gState.cat)); });
      if (procBtn) procBtn.setAttribute("aria-pressed", String(gState.process));
      var bits = [];
      if (gState.cat !== "all") { var cb = qs('button[data-cat="' + gState.cat + '"]', gRoot); bits.push(cb ? cb.firstChild.textContent.trim() : gState.cat); }
      if (gState.process) bits.push("process");
      if (gState.month !== "all") bits.push(gState.month);
      if (gStatus) gStatus.textContent = shown === total && !bits.length ? "Showing all " + total + " photos." : "Showing " + shown + " of " + total + " photos" + (bits.length ? " (" + bits.join(", ") + ")." : ".");
      if (gEmpty) gEmpty.hidden = shown !== 0;
    };
    catBtns.forEach(function (b) { b.addEventListener("click", function () { gState.cat = b.getAttribute("data-cat"); applyFilters(); }); });
    if (procBtn) procBtn.addEventListener("click", function () { gState.process = !gState.process; applyFilters(); });
    if (monthSel) monthSel.addEventListener("change", function () { gState.month = monthSel.value; applyFilters(); });
    qsa("[data-reset]", gRoot).forEach(function (b) {
      b.addEventListener("click", function () { gState = { cat: "all", process: false, month: "all" }; if (monthSel) monthSel.value = "all"; applyFilters(); });
    });
    // arrive from a category link such as gallery.html#drop: pre-select it
    var hashCat = (location.hash || "").slice(1);
    if (hashCat && qs('button[data-cat="' + hashCat + '"]', gRoot)) { gState.cat = hashCat; applyFilters(); }
  }

  /* ---------------------------------------------------------------- engineering drawing viewer: wheel and pinch zoom, drag pan, keyboard */
  var dvLinks = qsa("a[data-dv]");
  if (dvLinks.length && canDialog) {
    var dv = h("dialog", "dv");
    dv.setAttribute("aria-label", "Drawing viewer");
    var bar = h("div", "dv-bar", null, dv);
    var ttl = h("div", "dv-title", null, bar);
    var ttlSm = h("small", "", "", ttl), ttlTx = h("span", "", "", ttl);
    var bPrev = btn("Prev", "dv-btn", "Previous drawing", bar);
    var bNext = btn("Next", "dv-btn", "Next drawing", bar);
    var bOut = btn("−", "dv-btn", "Zoom out", bar);
    var zoomEl = h("span", "dv-zoom", "100%", bar);
    zoomEl.setAttribute("aria-live", "off");
    var bIn = btn("+", "dv-btn", "Zoom in", bar);
    var bFit = btn("Fit", "dv-btn", "Fit the sheet to the window", bar);
    var b100 = btn("Actual size", "dv-btn", "Show at actual pixel size", bar);
    var bClose = btn("Close", "dv-btn", "Close the viewer", bar);
    var dvStage = h("div", "dv-stage", null, dv);
    dvStage.tabIndex = 0;
    dvStage.setAttribute("role", "application");
    dvStage.setAttribute("aria-label", "Drawing. Plus and minus zoom, arrow keys pan, 0 fits the sheet, bracket keys change sheet.");
    var dvImg = h("img", "", null, dvStage);
    var foot = h("div", "dv-foot", null, dv);
    h("span", "", "Wheel or pinch to zoom. Drag to pan. Double-click to zoom in or fit. Keys: + − 0 1 arrows [ ] Esc.", foot);
    var srcLink = h("a", "", "", foot);
    document.body.appendChild(dv);

    var dvCur = 0, S = 1, fit = 1, tx = 0, ty = 0, NW = 1, NH = 1, MAXZ = 6;
    var ptrs = {}, pinch = null;
    var sw = function () { return dvStage.clientWidth; }, sh = function () { return dvStage.clientHeight; };
    var clampPan = function () {
      var w = NW * S, hh = NH * S;
      tx = w <= sw() ? (sw() - w) / 2 : clamp(tx, sw() - w, 0);
      ty = hh <= sh() ? (sh() - hh) / 2 : clamp(ty, sh() - hh, 0);
    };
    var paint = function () {
      clampPan();
      dvImg.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + S + ")";
      zoomEl.textContent = Math.round(S / fit * 100) + "%";
    };
    var computeFit = function () { fit = Math.min(sw() / NW, sh() / NH) * 0.96; if (!isFinite(fit) || fit <= 0) fit = 1; };
    var fitView = function () { computeFit(); S = fit; tx = ty = 0; paint(); };
    var zoomAt = function (px, py, k) {
      var ns = clamp(S * k, fit * 0.5, fit * MAXZ);
      var r = ns / S;
      tx = px - (px - tx) * r; ty = py - (py - ty) * r; S = ns; paint();
    };
    var center = function () { return [sw() / 2, sh() / 2]; };
    var openDv = function (n) {
      dvCur = clamp(n, 0, dvLinks.length - 1);
      var a = dvLinks[dvCur];
      NW = parseInt(a.getAttribute("data-w"), 10) || 1000; NH = parseInt(a.getAttribute("data-h"), 10) || 700;
      ttlSm.textContent = a.getAttribute("data-no") + " · " + (dvCur + 1) + " of " + dvLinks.length;
      ttlTx.textContent = a.getAttribute("data-title") + ", " + a.getAttribute("data-part");
      dvImg.width = NW; dvImg.height = NH;
      dvImg.alt = a.querySelector("img").alt;
      dvImg.src = a.href;
      srcLink.textContent = "Source file: " + a.getAttribute("data-file");
      srcLink.href = BASE + "assets/cad-files/" + encodeURIComponent(a.getAttribute("data-file"));
      srcLink.setAttribute("download", "");
      bPrev.disabled = dvCur === 0; bNext.disabled = dvCur === dvLinks.length - 1;
      if (!dv.open) { document.documentElement.classList.add("lb-open"); dv.showModal(); }
      fitView();
      dvStage.focus();
    };
    dvLinks.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault(); openDv(i);
      });
    });
    qsa("[data-open-sheet]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); openDv(parseInt(a.getAttribute("data-open-sheet"), 10) - 1); });
    });
    dvImg.addEventListener("load", function () { fitView(); });
    bPrev.addEventListener("click", function () { openDv(dvCur - 1); });
    bNext.addEventListener("click", function () { openDv(dvCur + 1); });
    bIn.addEventListener("click", function () { var c = center(); zoomAt(c[0], c[1], 1.4); });
    bOut.addEventListener("click", function () { var c = center(); zoomAt(c[0], c[1], 1 / 1.4); });
    bFit.addEventListener("click", fitView);
    b100.addEventListener("click", function () { var c = center(); zoomAt(c[0], c[1], 1 / S); });
    bClose.addEventListener("click", function () { dv.close(); });
    dv.addEventListener("close", function () { document.documentElement.classList.remove("lb-open"); ptrs = {}; pinch = null; });
    window.addEventListener("resize", function () { if (dv.open) { var atFit = Math.abs(S - fit) < 1e-6; computeFit(); if (atFit) S = fit; paint(); } });
    dvStage.addEventListener("wheel", function (e) {
      e.preventDefault();
      var r = dvStage.getBoundingClientRect();
      var k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
      zoomAt(e.clientX - r.left, e.clientY - r.top, k);
    }, { passive: false });
    dvStage.addEventListener("dblclick", function (e) {
      var r = dvStage.getBoundingClientRect();
      if (S > fit * 1.05) fitView(); else zoomAt(e.clientX - r.left, e.clientY - r.top, 2.6);
    });
    var dist = function () { var k = Object.keys(ptrs); var a = ptrs[k[0]], b = ptrs[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); };
    var mid = function () { var k = Object.keys(ptrs); var a = ptrs[k[0]], b = ptrs[k[1]]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
    dvStage.addEventListener("pointerdown", function (e) {
      dvStage.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      dvStage.classList.add("grabbing");
      if (Object.keys(ptrs).length === 2) pinch = { d: dist(), m: mid() };
    });
    dvStage.addEventListener("pointermove", function (e) {
      var p = ptrs[e.pointerId];
      if (!p) return;
      var n = Object.keys(ptrs).length;
      if (n === 1) { tx += e.clientX - p.x; ty += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; paint(); }
      else if (n === 2 && pinch) {
        p.x = e.clientX; p.y = e.clientY;
        var d = dist(), m = mid(), r = dvStage.getBoundingClientRect();
        tx += m[0] - pinch.m[0]; ty += m[1] - pinch.m[1];
        zoomAt(m[0] - r.left, m[1] - r.top, d / pinch.d);
        pinch = { d: d, m: m };
      }
    });
    var endPtr = function (e) {
      delete ptrs[e.pointerId];
      if (Object.keys(ptrs).length < 2) pinch = null;
      if (!Object.keys(ptrs).length) dvStage.classList.remove("grabbing");
    };
    dvStage.addEventListener("pointerup", endPtr);
    dvStage.addEventListener("pointercancel", endPtr);
    dv.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 200 : 60, c = center();
      if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt(c[0], c[1], 1.25); }
      else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomAt(c[0], c[1], 1 / 1.25); }
      else if (e.key === "0") { e.preventDefault(); fitView(); }
      else if (e.key === "1") { e.preventDefault(); b100.click(); }
      else if (e.key === "[" || e.key === "PageUp") { e.preventDefault(); if (dvCur > 0) openDv(dvCur - 1); }
      else if (e.key === "]" || e.key === "PageDown") { e.preventDefault(); if (dvCur < dvLinks.length - 1) openDv(dvCur + 1); }
      else if (document.activeElement === dvStage) {
        if (e.key === "ArrowLeft") { e.preventDefault(); tx += step; paint(); }
        else if (e.key === "ArrowRight") { e.preventDefault(); tx -= step; paint(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); ty += step; paint(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); ty -= step; paint(); }
      }
    });
  }

  /* ---------------------------------------------------------------- Mission: the box draws itself once */
  var boxFig = qs("#boxfig");
  if (boxFig) {
    if (reduce || !("IntersectionObserver" in window)) boxFig.classList.add("is-drawn");
    else {
      var boxIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { boxFig.classList.add("is-drawn"); boxIO.disconnect(); }
        });
      }, { threshold: 0.35 });
      boxIO.observe(boxFig);
    }
  }

  /* ---------------------------------------------------------------- The Nanolab (Phase 4a): live 3D viewer glue, parts panel, mount tree, needs filters, part cards, turntables.
     The scene itself lives in assets/js/nanolab3d.js (one ES module with three.js, loaded only when the viewer scrolls near). */
  var nv = qs("#nviewer");
  if (nv) (function () {
    var D = JSON.parse(qs("#nl-data").textContent);
    var P = D.parts, ROOT = D.root;
    var parentOf = {};
    Object.keys(P).forEach(function (id) { P[id].kids.forEach(function (k) { parentOf[k] = id; }); });
    var ancestors = function (id) { var a = [], k = parentOf[id]; while (k) { a.push(k); k = parentOf[k]; } return a; };
    var descend = function (id) { var out = []; P[id].kids.forEach(function (k) { out.push(k); out = out.concat(descend(k)); }); return out; };
    var phone = window.matchMedia("(max-width: 700px)").matches;
    var stage = qs("#nv-stage"), msg = qs(".nv-msg", nv), bar = qs(".nv-bar", nv), loadBtn = qs(".nv-load", nv), info = qs(".nv-info", nv), labelsSvg = qs(".nv-labels", nv);
    var bExplode = qs("#nv-explode"), bLabels = qs("#nv-labels"), bIso = qs("#nv-isolate"), bFull = qs("#nv-full"), bReset = qs("#nv-reset");
    var S = { viewer: null, hidden: {}, isolateOn: true, sel: null, tree: null, labels: !phone, wanted: null };
    var loadP = null;

    /* ---- helpers: eye state */
    var hiddenEff = function (id) { return !!S.hidden[id] || ancestors(id).some(function (a) { return S.hidden[a]; }); };
    var eyes = qsa("[data-eye]", nv), groupEyes = qsa("[data-eye-group]", nv);
    var groupIds = function (g) { return qsa('[data-group="' + g + '"] .pn-list > .pn-item', nv).map(function (li) { return li.getAttribute("data-part"); }); };
    function paintEyes() {
      eyes.forEach(function (b) {
        var id = b.getAttribute("data-eye"), off = hiddenEff(id);
        var mixed = !off && descend(id).some(function (d) { return S.hidden[d]; });
        b.setAttribute("aria-pressed", off ? "false" : "true");
        b.setAttribute("aria-label", (off ? "Show " : "Hide ") + P[id].n);
        if (mixed) b.setAttribute("data-mixed", ""); else b.removeAttribute("data-mixed");
        b.closest(".pn-item").classList.toggle("is-off", off);
      });
      groupEyes.forEach(function (b) {
        var ids = groupIds(b.getAttribute("data-eye-group"));
        var n = ids.filter(hiddenEff).length, label = qs("h4", b.parentNode).textContent;
        b.setAttribute("aria-pressed", n === ids.length ? "false" : "true");
        b.setAttribute("aria-label", (n === ids.length ? "Show all " : "Hide all ") + label + " parts");
        if (n > 0 && n < ids.length) b.setAttribute("data-mixed", ""); else b.removeAttribute("data-mixed");
      });
      qsa(".pn-item", nv).forEach(function (li) { li.classList.toggle("is-sel", S.sel === li.getAttribute("data-part")); });
    }
    function pushHidden() { paintEyes(); if (S.viewer) S.viewer.setHidden(Object.keys(S.hidden)); }
    function showPart(id) {
      var chain = ancestors(id).reverse();
      chain.forEach(function (a, i) {
        if (!S.hidden[a]) return;
        delete S.hidden[a];
        var next = chain[i + 1] || id;
        P[a].kids.forEach(function (k) { if (k !== next) S.hidden[k] = true; });
      });
      delete S.hidden[id];
      descend(id).forEach(function (d) { delete S.hidden[d]; });
    }
    eyes.forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-eye");
        if (hiddenEff(id)) showPart(id); else S.hidden[id] = true;
        pushHidden();
      });
    });
    groupEyes.forEach(function (b) {
      b.addEventListener("click", function () {
        var ids = groupIds(b.getAttribute("data-eye-group"));
        var allVisible = ids.every(function (i) { return !hiddenEff(i); });
        ids.forEach(function (i) { if (allVisible) S.hidden[i] = true; else showPart(i); });
        pushHidden();
      });
    });
    qs("#nvp-show").addEventListener("click", function () { S.hidden = {}; pushHidden(); });
    qs("#nvp-hide").addEventListener("click", function () { groupEyes.forEach(function (b) { groupIds(b.getAttribute("data-eye-group")).forEach(function (i) { S.hidden[i] = true; }); }); pushHidden(); });

    /* ---- info card for the selected part */
    function showInfo(id) {
      info.textContent = "";
      if (!id) { info.hidden = true; return; }
      var p = P[id];
      var add = function (tag, cls, text, parent) { var e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; (parent || info).appendChild(e); return e; };
      add("p", "mono", p.s);
      add("h4", "", p.n);
      add("p", "", p.role);
      if (p.nd) {
        var ul = add("ul", "", "");
        [["Power", p.nd.p], ["Data", p.nd.d], ["Water", p.nd.w], ["Other", p.nd.o]].forEach(function (r) {
          if (!r[1].length) return;
          var li = add("li", "", "", ul); add("b", "", r[0], li); li.appendChild(document.createTextNode(r[1].join(" ")));
        });
      }
      var a = add("a", "", "Open the spec card");
      a.href = "#part-" + (p.card || id);
      info.hidden = false;
    }

    /* ---- selection (click in 3D, panel name, card button) and tree highlight */
    var treeEl = qs("#nl-tree"), treeStatus = qs("#tr-status"), trClear = qs("#tr-clear"), trSee = qs("#tr-see");
    var nodes = qsa(".tn", treeEl);
    function treeMark(id, attached) {
      var att = {}; (attached || []).forEach(function (a) { att[a] = 1; });
      nodes.forEach(function (n) {
        var nid = n.getAttribute("data-node");
        n.classList.toggle("is-self", nid === id);
        n.classList.toggle("is-attached", !!att[nid]);
        n.classList.toggle("is-dim", !!id && attached !== null && nid !== id && !att[nid] && nid !== ROOT);
      });
      if (id) openTo(id);
    }
    function openTo(id) {
      var n = qs("#tn-" + id, treeEl); if (!n) return;
      var k = n.parentNode;
      while (k && k !== treeEl) { if (k.classList && k.classList.contains("tn")) { k.classList.remove("is-closed"); syncTog(k); } k = k.parentNode; }
    }
    function clearAll() {
      S.sel = null; S.tree = null;
      if (S.viewer) { S.viewer.setIsolate(null); S.viewer.setFocus(null); }
      showInfo(null); treeMark(null, null); paintEyes();
      treeStatus.textContent = ""; trClear.hidden = true; trSee.hidden = true;
      qsa("#nd-table tr.is-hit").forEach(function (r) { r.classList.remove("is-hit"); });
    }
    function selectPart(id, fly) {
      if (!id) { clearAll(); return; }
      S.tree = null; trClear.hidden = true; trSee.hidden = true; treeStatus.textContent = "";
      showPart(id); S.sel = id;
      if (S.viewer) {
        S.viewer.setHidden(Object.keys(S.hidden));
        if (S.isolateOn) { S.viewer.setFocus(null); S.viewer.setIsolate(id); } else { S.viewer.setIsolate(null); S.viewer.setFocus([id], []); }
        if (fly) S.viewer.focusOn([id]);
      } else S.wanted = id;
      showInfo(id); treeMark(id, null); paintEyes();
    }
    function treeSelect(id) {
      if (S.tree === id || id === ROOT) { clearAll(); return; }
      S.tree = id; S.sel = null; showInfo(null);
      var att = P[id].att;
      treeMark(id, att);
      var meshAtt = att.filter(function (a) { return P[a] && P[a].geo; });
      var own = P[id].geo;
      var alias = P[id].alias;
      if (S.viewer) { S.viewer.setIsolate(null); S.viewer.setFocus(own ? [id] : [], att); }
      else S.wanted = null;
      var t = P[id].n + (att.length ? " and " + att.length + " attached" : "");
      if (!own && alias) t = P[id].n + " is not a separate item in the 3D model. The " + P[alias].n + " lit up match its count (to confirm).";
      else if (!own && !meshAtt.length) t += ". Not in the 3D model.";
      if (P[id].guess) t += " (to confirm: the team believes this)";
      treeStatus.textContent = (own || alias ? "Highlighted: " : "Marked: ") + t + ".";
      trClear.hidden = false; trSee.hidden = false;
      paintEyes();
      if (!S.viewer) ensureViewer();
    }
    qsa("[data-tree]").forEach(function (b) { b.addEventListener("click", function () { treeSelect(b.getAttribute("data-tree")); }); });
    qsa("[data-pick]", nv).forEach(function (b) {
      b.addEventListener("click", function () { var id = b.getAttribute("data-pick"); if (S.sel === id) clearAll(); else selectPart(id, true); });
    });
    trClear.addEventListener("click", clearAll);

    /* ---- tree: expand and collapse */
    function syncTog(n) {
      var t = qs(".tn-tog", n); if (!t) return;
      var closed = n.classList.contains("is-closed");
      t.textContent = closed ? "+" : "−";
      t.setAttribute("aria-expanded", closed ? "false" : "true");
      t.setAttribute("aria-label", (closed ? "Expand " : "Collapse ") + qs(".tn-t", n).textContent);
    }
    nodes.forEach(function (n) {
      var kids = qs(":scope > .tn-kids", n);
      if (!kids) return;
      var t = document.createElement("button");
      t.type = "button"; t.className = "tn-tog";
      qs(".tn-row", n).insertBefore(t, qs(".tn-row", n).firstChild);
      var id = n.getAttribute("data-node");
      if (id === "hexaflow-pcb" || id === "usb-b-camera-clip") n.classList.add("is-closed");
      syncTog(n);
      t.addEventListener("click", function () { n.classList.toggle("is-closed"); syncTog(n); });
    });
    qs("#tr-open").addEventListener("click", function () { nodes.forEach(function (n) { n.classList.remove("is-closed"); syncTog(n); }); });
    qs("#tr-close").addEventListener("click", function () { nodes.forEach(function (n) { if (n.getAttribute("data-node") !== ROOT && qs(":scope > .tn-kids", n)) n.classList.add("is-closed"); syncTog(n); }); });

    /* ---- needs filters */
    var ndRows = qsa("#nd-table tbody tr"), ndNote = qs("#nd-note"), ndShow = qs("#nd-show");
    var notes = { all: "", water: "Reservoir, pump, injector, TDC channels. The pump and reservoir have no CAD part.", pcb: "The pump and the lighting, which the PCB's BS170 MOSFET switches.", pi: "The PCB, the cameras that plug into it, and the Pi itself." };
    var ndFilter = "all";
    qsa("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        ndFilter = b.getAttribute("data-filter");
        qsa("[data-filter]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        var shown = 0;
        ndRows.forEach(function (r) {
          var on = ndFilter === "all" || (r.getAttribute("data-tags") || "").split(" ").indexOf(ndFilter) > -1;
          r.classList.toggle("is-off", !on); r.classList.remove("is-hit"); if (on) shown++;
        });
        ndNote.textContent = ndFilter === "all" ? "" : shown + " of " + ndRows.length + " rows. " + notes[ndFilter];
        ndShow.hidden = ndFilter === "all";
      });
    });
    ndShow.addEventListener("click", function () {
      var ids = [];
      ndRows.forEach(function (r) {
        var hit = !r.classList.contains("is-off") && r.getAttribute("data-part");
        r.classList.toggle("is-hit", !!hit);
        if (hit && P[r.getAttribute("data-part")] && P[r.getAttribute("data-part")].geo) ids.push(r.getAttribute("data-part"));
      });
      S.sel = null; S.tree = null; showInfo(null); treeMark(null, null);
      ids.forEach(function (i) { showPart(i); });
      ensureViewer().then(function (v) { if (!v) return; v.setHidden(Object.keys(S.hidden)); v.setIsolate(null); v.setFocus(ids, []); v.focusOn(ids); trClear.hidden = false; paintEyes(); });
      treeStatus.textContent = "";
      qs("#viewer").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    });

    /* ---- part cards */
    qsa("[data-psub]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-psub");
        qsa("[data-psub]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        qsa(".pc").forEach(function (c) { c.classList.toggle("is-off", f !== "all" && c.getAttribute("data-sub") !== f); });
        queueSnaps();
      });
    });
    qsa("[data-show3d]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-show3d");
        ensureViewer().then(function (v) { if (!v) return; selectPart(id, true); });
        qs("#viewer").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      });
    });
    qsa("[data-gotree]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var id = a.getAttribute("data-gotree");
        openTo(id);
        var n = qs("#tn-" + id, treeEl);
        if (n) n.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
        if (S.tree !== id) treeSelect(id);
      });
    });
    qsa('a[href^="#part-"]').forEach(function (a) {
      a.addEventListener("click", function () {
        var c = qs(a.getAttribute("href"));
        if (c && c.classList.contains("is-off")) { var all = qs('[data-psub="all"]'); if (all) all.click(); }
      });
    });

    /* ---- 3D: load on demand, controls */
    var enable = function (on) { [bExplode, bLabels, bIso, bFull, bReset].forEach(function (b) { b.disabled = !on; }); };
    function setMsg(text, showBar, showBtn) {
      msg.textContent = text; bar.hidden = !showBar; loadBtn.hidden = !showBtn;
    }
    function hasGL() {
      try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
    }
    function ensureViewer() {
      if (loadP) return loadP;
      if (!hasGL()) {
        nv.setAttribute("data-state", "nowebgl");
        setMsg("This browser cannot run WebGL, so the live 3D model is off. The photo shows the same assembly. The tree, the needs table and every part card below still work.", false, false);
        loadP = Promise.resolve(null);
        return loadP;
      }
      nv.setAttribute("data-state", "loading");
      setMsg("Loading the 3D model (about 2 MB)…", true, false);
      bar.value = 2;
      loadP = import(nv.getAttribute("data-mod")).then(function (mod) {
        return mod.createViewer({
          stage: stage, labels: labelsSvg, data: D, url: nv.getAttribute("data-gltf"), mobile: phone, reduced: reduce, labelsOn: S.labels,
          onProgress: function (f) { bar.value = Math.max(2, Math.round(f * 100)); },
          onPick: function (id) { if (id) { if (S.sel === id) clearAll(); else selectPart(id, false); } else clearAll(); }
        });
      }).then(function (v) {
        S.viewer = v; nv.nlViewer = v;
        nv.setAttribute("data-state", "ready");
        enable(true);
        v.setLabels(S.labels); bLabels.setAttribute("aria-pressed", S.labels ? "true" : "false");
        v.setHidden(Object.keys(S.hidden));
        if (S.wanted) { selectPart(S.wanted, true); S.wanted = null; }
        else if (S.tree) { var id = S.tree; S.tree = null; treeSelect(id); }
        watchActive(); queueSnaps(); introExplode(v);
        return v;
      }).catch(function (err) {
        if (window.console) console.warn("Nanolab 3D failed:", err);
        nv.setAttribute("data-state", "error");
        setMsg("The 3D model could not load, so the photo stands in. Everything else on this page still works.", false, true);
        loadBtn.textContent = "Try again";
        loadP = null;
        return null;
      });
      return loadP;
    }
    loadBtn.addEventListener("click", function () { ensureViewer(); });
    var slow = false;
    try { var cn = navigator.connection; slow = !!(cn && (cn.saveData || /(^|-)2g|3g/.test(cn.effectiveType || ""))); } catch (e) { slow = false; }
    if (slow) { setMsg("The 3D model is about 2 MB and your connection looks slow or in data-saver mode, so it waits for you.", false, true); loadBtn.textContent = "Load the 3D model (2 MB)"; }
    if ("IntersectionObserver" in window) {
      var near = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting && !slow) { ensureViewer(); near.disconnect(); } });
      }, { rootMargin: "500px 0px" });
      near.observe(stage);
      var near2 = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting && !slow) { ensureViewer(); near2.disconnect(); } });
      }, { rootMargin: "300px 0px" });
      qsa(".rs-snap").slice(0, 1).forEach(function (im) { near2.observe(im.closest(".pc")); });
    } else if (!slow) ensureViewer();
    else { loadBtn.hidden = false; }
    /* First view: the model sits closed, then slides open to the team's saved layout once it is well on screen.
       Reduced motion (or a browser without IntersectionObserver) just shows the saved layout. */
    var intro = { raf: 0, done: false };
    function exText() {
      var x = +bExplode.value, o = S.viewer ? Math.round((S.viewer.openAt || 0) * 100) : 0;
      bExplode.setAttribute("aria-valuetext", x === 0 ? "Closed" : x === o ? "As saved in the CAD" : x < o ? "Opening, " + x + "%" : "Pulled apart, " + x + "%");
    }
    function setEx(v, t) { bExplode.value = Math.round(t * 100); v.setExplode(t); exText(); }
    function introExplode(v) {
      var target = v.openAt || 0;
      if (!target || reduce || !("IntersectionObserver" in window)) { setEx(v, target); intro.done = true; return; }
      setEx(v, 0);
      var io = new IntersectionObserver(function (es) {
        if (!es.some(function (en) { return en.isIntersecting; }) || intro.done) return;
        io.disconnect();
        var t0 = null, ms = 1900, delay = 350;
        var step = function (ts) {
          if (intro.done) return;
          if (t0 === null) t0 = ts;
          var k = clamp((ts - t0 - delay) / ms, 0, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          setEx(v, target * e);
          if (k < 1) intro.raf = requestAnimationFrame(step); else intro.done = true;
        };
        intro.raf = requestAnimationFrame(step);
      }, { threshold: 0.55 });
      io.observe(stage);
    }
    function stopIntro() { intro.done = true; if (intro.raf) cancelAnimationFrame(intro.raf); }

    function watchActive() {
      if (!("IntersectionObserver" in window)) return;
      new IntersectionObserver(function (es) { es.forEach(function (en) { S.viewer.setActive(en.isIntersecting); }); }, { rootMargin: "100px 0px" }).observe(stage);
    }

    bExplode.addEventListener("input", function () { stopIntro(); if (S.viewer) S.viewer.setExplode(bExplode.value / 100); exText(); });
    bLabels.addEventListener("click", function () { S.labels = !S.labels; bLabels.setAttribute("aria-pressed", S.labels ? "true" : "false"); if (S.viewer) S.viewer.setLabels(S.labels); });
    bIso.addEventListener("click", function () {
      S.isolateOn = !S.isolateOn; bIso.setAttribute("aria-pressed", S.isolateOn ? "true" : "false");
      if (S.sel) selectPart(S.sel, false);
    });
    bReset.addEventListener("click", function () {
      stopIntro(); S.hidden = {};
      clearAll(); pushHidden();
      if (S.viewer) { setEx(S.viewer, S.viewer.openAt || 0); S.viewer.resetView(); } else bExplode.value = 0;
    });
    function setFull(on) {
      bFull.setAttribute("aria-pressed", on ? "true" : "false");
      bFull.textContent = on ? "Exit fullscreen" : "Fullscreen";
    }
    bFull.addEventListener("click", function () {
      if (nv.requestFullscreen) {
        if (document.fullscreenElement) document.exitFullscreen(); else nv.requestFullscreen().catch(function () { nv.classList.toggle("is-expanded"); setFull(nv.classList.contains("is-expanded")); });
      } else { nv.classList.toggle("is-expanded"); setFull(nv.classList.contains("is-expanded")); }
    });
    document.addEventListener("fullscreenchange", function () { setFull(document.fullscreenElement === nv); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nv.classList.contains("is-expanded")) { nv.classList.remove("is-expanded"); setFull(false); } });

    /* ---- live snapshots in the render slots (until the studio renders arrive) */
    var snapQueue = [], snapBusy = false, snapSeen = {};
    function queueSnaps() {
      if (!S.viewer) return;
      qsa(".rs-snap").forEach(function (im) {
        var card = im.closest(".pc"), id = card.getAttribute("data-part");
        if (snapSeen[id] || card.classList.contains("is-off")) return;
        if (!("IntersectionObserver" in window)) { snapQueue.push(im); snapSeen[id] = 1; return; }
        snapSeen[id] = 1;
        var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { snapQueue.push(im); io.disconnect(); runSnaps(); } }); }, { rootMargin: "300px 0px" });
        io.observe(card);
      });
      runSnaps();
    }
    function runSnaps() {
      if (snapBusy || !snapQueue.length || !S.viewer) return;
      snapBusy = true;
      var im = snapQueue.shift(), id = im.closest(".pc").getAttribute("data-part");
      try { var url = S.viewer.snapshot(id, 480, 360); if (url) { im.src = url; im.alt = P[id].n + ", live snapshot from the 3D model"; im.hidden = false; } } catch (e) { if (window.console) console.warn("snapshot", id, e); }
      setTimeout(function () { snapBusy = false; runSnaps(); }, 40);
    }

    paintEyes();
  })();

  /* ---------------------------------------------------------------- turntables: drag to rotate 36 studio-render frames (Phase 4b drops the files; the page lights up on rebuild) */
  qsa(".turntable").forEach(function (t) {
    var img = qs("img", t), base = t.getAttribute("data-base"), n = parseInt(t.getAttribute("data-frames"), 10) || 36;
    var cur = 0, loaded = false, sx = 0, s0 = 0, drag = false;
    var frame = function (i) { return base + (i < 10 ? "0" : "") + i + ".webp"; };
    var preload = function () { if (loaded) return; loaded = true; for (var i = 1; i < n; i++) { var im = new Image(); im.src = frame(i); } };
    var set = function (i) {
      cur = ((i % n) + n) % n;
      img.src = frame(cur);
      t.setAttribute("aria-valuenow", String(cur));
      img.alt = img.alt.replace(/frame \d+ of/, "frame " + (cur + 1) + " of");
    };
    t.addEventListener("pointerenter", preload);
    t.addEventListener("focus", preload);
    t.addEventListener("pointerdown", function (e) { preload(); drag = true; sx = e.clientX; s0 = cur; t.setPointerCapture(e.pointerId); });
    t.addEventListener("pointermove", function (e) { if (!drag) return; var step = Math.max(6, t.clientWidth / (n * 1.4)); set(s0 - Math.round((e.clientX - sx) / step)); });
    var up = function () { drag = false; };
    t.addEventListener("pointerup", up); t.addEventListener("pointercancel", up);
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); set(cur + 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); set(cur - 1); }
    });
  });

  /*@@PHASE3-END@@*/

})();

/* Design Journey: Glenn run videos switch between frame-by-frame and real speed (2026-12-03). */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".jr-video video").forEach(function (v) {
    if (reduce) { v.removeAttribute("autoplay"); v.pause(); v.controls = true; }
  });
  document.querySelectorAll("[data-run]").forEach(function (fig) {
    var v = fig.querySelector("video"), btn = fig.querySelector(".jr-toggle");
    if (!v || !btn) return;
    btn.addEventListener("click", function () {
      var real = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(real));
      btn.textContent = real ? "Frame by frame" : "Real speed";
      var k = real ? "real" : "slow";
      v.innerHTML = "";
      [["Webm", "video/webm"], ["Mp4", "video/mp4"]].forEach(function (p) {
        var el = document.createElement("source"); el.src = v.dataset[k + p[0]]; el.type = p[1]; v.appendChild(el);
      });
      v.load(); if (!reduce) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
    });
  });
})();

/* Home hero drop video: no autoplay for reduced-motion visitors, the poster frame stays (2026-12-03). */
(function () {
  var v = document.querySelector(".hero-video");
  if (v && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.removeAttribute("autoplay"); v.pause(); }
})();

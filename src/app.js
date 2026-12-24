(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "House lights" : "Lights down"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("mirrorball-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["ba", "#balls"], ["si", "#sizes"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* the room: a hung ball, one lamp, and a wall. Every spot is a tile smeared by a picture of the lamp. */
  var mb = $("mb");
  if (mb) {
    var hero = mb.closest(".hero"), cv = $("mb-c"), cx = cv.getContext("2d"), wall = $("mb-w"), motor = $("mb-m"), grip = $("mb-g");
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var W = 0, H = 0, D = 1, R = 100, X = 0, Y = 0, turn = .4, speed = 0, on = !calm, lamp = "round", drag = null, last = 0, seen = true, sprites = [], tiles = [], TW = 0;
    var GEL = ["#fff1d6", "#ffe9c2", "#fff1d6", "#ffb84d", "#ff7d9b", "#7fe3d2"];
    /* tiles laid the way a maker lays them: level rows, fewer in each row toward the poles */
    (function () {
      var rows = 25, a = Math.PI / rows, k = 0;
      for (var i = 0; i < rows; i++) {
        var la = -Math.PI / 2 + (i + .5) * a, n = Math.max(3, Math.round(2 * Math.PI * Math.cos(la) / a)), off = i * 1.7;
        for (var j = 0; j < n; j++) { k = (k * 16807 + 11) % 2147483647; tiles.push({la: la, lo: off + j / n * 2 * Math.PI, h: a / 2 * .9, w: Math.PI / n * .9, y: Math.sin(la), c: Math.cos(la), g: GEL[(i * 7 + j * 5 + (j >> 2)) % GEL.length], q: (k % 100) / 100, d: k}); }
      }
    })();
    function shape(c, r) { /* the lamp's picture, upside down as a pinhole would throw it */
      c.beginPath();
      if (lamp === "round") c.arc(0, 0, r, 0, 7);
      else if (lamp === "eclipse") { c.arc(0, 0, r, .925, 5.358); c.arc(r * .55, 0, r * .8, 4.777, 1.506, true); }
      else for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r * 1.2; c.lineTo(q * Math.cos(a), q * Math.sin(a)); }
      c.closePath(); c.fill();
    }
    function press() { /* one sprite per gel: the lamp's picture stamped across the whole face of the tile */
      var f = +wall.value / 100, base = Math.max(9, Math.min(W, 1500) * .0125), tile = base * (1.15 - f * 1.03), pic = base * (.2 + f * 1.02), S = Math.ceil((tile + pic * 1.3) * 2 * 1.15 * D), N = 14, fill = {round: 3.14, eclipse: 1.5, star: 1.76}[lamp];
      sprites = {}; TW = S / D;
      GEL.forEach(function (col) {
        if (sprites[col]) return; var s = document.createElement("canvas"); s.width = s.height = S; var c = s.getContext("2d"); c.scale(D, D); c.fillStyle = "#fff"; c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, 1.5 / (N * N * Math.min(1, fill * pic * pic / (4 * tile * tile))));
        for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) { c.save(); c.translate(TW / 2 + ((i + .5) / N * 2 - 1) * tile, TW / 2 + ((j + .5) / N * 2 - 1) * tile); shape(c, pic); c.restore(); }
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-in"; c.fillStyle = col; c.fillRect(0, 0, S, S); /* the gel */
        sprites[col] = s;
      });
    }
    function size() {
      var b = hero.getBoundingClientRect(), g = grip.getBoundingClientRect(); W = b.width; H = b.height; D = Math.min(window.devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D;
      R = g.width / 2; X = g.left - b.left + R; Y = g.top - b.top + R; press(); draw();
    }
    var L = (function () { var v = [.62, .42, -.66], m = Math.hypot(v[0], v[1], v[2]); return v.map(function (q) { return q / m; }); })(); /* the way the light travels: from upper left, near you, into the ball */
    function draw() {
      var c = cx, i, t; c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H);
      var words = W > 760 ? W * .5 : 0, Z = Math.min(W * .34, 460);
      c.globalCompositeOperation = "lighter";
      for (i = 0; i < tiles.length; i++) {
        t = tiles[i]; var lo = t.lo + turn, nx = t.c * Math.sin(lo), ny = t.y, nz = t.c * Math.cos(lo), dot = L[0] * nx + L[1] * ny + L[2] * nz;
        if (dot >= -.2) continue; /* the lamp can't reach this tile */
        var rx = L[0] - 2 * dot * nx, ry = L[1] - 2 * dot * ny, rz = L[2] - 2 * dot * nz;
        if (rz > -.16) continue; /* not headed for the back wall */
        var px = X + rx / -rz * Z, py = Y + ry / -rz * Z; if (px < -60 || px > W + 60 || py < -60 || py > H + 60) continue;
        var st = Math.min(2.6, 1 / -rz), an = Math.atan2(ry, rx), a = Math.min(1, .5 + -dot * .8) * Math.max(.3, 1 - (st - 1) * .3);
        if (px < words) a *= .2 + .3 * Math.max(0, (px - words * .75) / (words * .25)); else if (!words && py > Y + R * 2) { a *= .55 - (py - Y - R * 2) / (R * 2.6); if (a <= .02) continue; } /* on a phone, leave the reading alone */
        c.globalAlpha = a; c.save(); c.translate(px, py); c.rotate(an); c.scale(st, 1); c.rotate(-an); c.drawImage(sprites[t.g], -TW / 2, -TW / 2, TW, TW); c.restore();
      }
      /* the ball */ var best = 0, bx = 0, by = 0;
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      c.strokeStyle = "#8fa39f"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X, 0); c.lineTo(X, Y - R * 1.08); c.stroke();
      c.fillStyle = "#2a3b38"; c.fillRect(X - R * .075, Y - R * 1.09, R * .15, R * .12);
      var g = c.createRadialGradient(X - R * .3, Y - R * .3, R * .2, X, Y, R); g.addColorStop(0, "#20302e"); g.addColorStop(1, "#060d0c"); c.fillStyle = g; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill();
      for (i = 0; i < tiles.length; i++) {
        t = tiles[i]; lo = t.lo + turn; var cz = t.c * Math.cos(lo); if (cz < .02) continue;
        nx = t.c * Math.sin(lo); ny = t.y; nz = cz;
        /* what this tile shows you: a mirror looks at the room along the bounced sight line */
        var vx = 2 * nz * nx, vy = 2 * nz * ny, vz = 2 * nz * nz - 1, spec = -(vx * L[0] + vy * L[1] + vz * L[2]), v = .13 + .24 * Math.max(0, -vy) + .1 * t.q + .2 * Math.pow(Math.max(0, Math.sin(vx * 5 + vy * 3 + t.q * 1.4)), 3);
        var r = 150, gr = 180, b = 176; if (spec > .9) { v = 1; r = 255; gr = 248; b = 232; } else if (spec > .55) { v += (spec - .55) * 1.5; r = 226; gr = 214; b = 196; } else if (vy > .35) { r = 176; gr = 96; b = 118; v += .06; }
        v = Math.min(1, v); c.fillStyle = "rgb(" + (r * v | 0) + "," + (gr * v | 0) + "," + (b * v | 0) + ")"; c.beginPath();
        for (var k = 0; k < 4; k++) { var A = t.la + (k > 1 ? t.h : -t.h), O = lo + (k === 1 || k === 2 ? t.w : -t.w), qx = X + R * Math.cos(A) * Math.sin(O), qy = Y + R * Math.sin(A); if (k) c.lineTo(qx, qy); else c.moveTo(qx, qy); }
        c.closePath(); c.fill();
        if (spec > best) { best = spec; bx = X + R * nx; by = Y + R * ny; }
      }
      if (best > .96) { var q = R * .5 * (best - .94) / .06; c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .8; c.strokeStyle = "#fff6e4"; c.lineWidth = 1.4; c.translate(bx, by); c.beginPath(); c.moveTo(-q, 0); c.lineTo(q, 0); c.moveTo(0, -q); c.lineTo(0, q); c.stroke(); c.restore(); }
    }
    function tick(now) {
      var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (!drag) { var want = on ? .13 : 0; speed += (want - speed) * Math.min(1, dt * 1.1); turn += speed * dt; }
      draw(); if (seen && !document.hidden && (on || drag || Math.abs(speed) > .002)) requestAnimationFrame(tick); else last = -1;
    }
    function wake() { if (last === -1 || !last) { last = performance.now(); requestAnimationFrame(tick); } }
    function say() { motor.setAttribute("aria-pressed", on); motor.textContent = on ? "Stop" : "Spin"; }
    motor.addEventListener("click", function () { on = !on; say(); wake(); });
    all("[data-lamp]", mb).forEach(function (b) { b.addEventListener("click", function () { lamp = b.dataset.lamp; all("[data-lamp]", mb).forEach(function (o) { o.setAttribute("aria-pressed", o === b); }); press(); draw(); }); });
    wall.addEventListener("input", function () { press(); draw(); });
    grip.addEventListener("pointerdown", function (e) { drag = {x: e.clientX, t: e.timeStamp}; speed = 0; grip.setPointerCapture(e.pointerId); wake(); });
    grip.addEventListener("pointermove", function (e) { if (!drag) return; var d = (e.clientX - drag.x) / R, dt = Math.max(8, e.timeStamp - drag.t) / 1000; turn += d; speed = speed * .6 + Math.max(-9, Math.min(9, d / dt)) * .4; drag = {x: e.clientX, t: e.timeStamp}; });
    ["pointerup", "pointercancel"].forEach(function (n) { grip.addEventListener(n, function () { drag = null; }); });
    if (window.IntersectionObserver) new IntersectionObserver(function (x) { seen = x[0].isIntersecting; if (seen) wake(); }).observe(hero);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
    if (window.ResizeObserver) new ResizeObserver(size).observe(hero); else window.addEventListener("resize", size);
    say(); size(); if (on) wake();
  }

  /* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }
})();

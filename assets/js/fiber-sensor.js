/* Interactive fiber optic sensor (WebGL 2, no libraries).
   - Geometry: assets/data/fiber-sensor.bin, packed from the three CAD parts (dome, stand, camera holder), in inches.
     The origin is the center of the dome's sphere. The camera and the path of each loose fiber are simplified.
   - Fiber order: from fiber_array_assignment.csv, the table saved by the assignment GUI.
   - Beam center: a port of estimate_beam_center_on_cad.m. The only change is that the centroid is projected
     straight out onto the ideal sphere instead of onto the nearest CAD triangle.
   - Light: SIMULATED. A Gaussian spot, I = exp(-2 d^2 / w^2), sampled at each hole. No measured readings are used. */
(function () {
  var root = document.getElementById('fs-lab');
  if (!root) return;
  var K = window.PlotKit, num = K.num, el = K.el, $ = function (id) { return document.getElementById(id); };
  var R = 6, RI = 5.15, MM = 25.4;
  /* dome holes in the order of the camera grid, R1C1, R1C2 ... R4C4 */
  var HOLE = [
    [-4.95, 3.31, .737], [-5.853, 1.162, .628], [-4.633, 3.095, 2.226], [-5.572, 1.102, 1.933],
    [-3.415, 4.877, .742], [-3.192, 4.558, 2.244], [-3.825, 2.555, 3.852], [-4.796, .953, 3.477],
    [-1.163, 5.853, .626], [-2.64, 3.763, 3.856], [-2.574, 2.573, 4.77], [-3.009, .602, 5.156],
    [-1.107, 5.572, 1.93], [-.948, 4.809, 3.461], [-.6, 3.029, 5.145], [-1.093, 1.089, 5.798]
  ];
  var MOUNT = [15, 16, 11, 12, 14, 10, 7, 8, 13, 6, 4, 3, 9, 5, 2, 1];
  var PAL = ['#4ea1ff', '#ff8a3d', '#ffd23f', '#b57bff', '#6fdc5a', '#4fd8ff', '#ff5f7e', '#9aa8ff', '#ff9ed2', '#2fe0a8', '#e8f06a', '#ff6f4a', '#7fb8c9', '#d6a15a', '#c96bff', '#f2f4ff'];
  var PALF = new Float32Array([].concat.apply([], PAL.map(function (c) { return [1, 3, 5].map(function (k) { return parseInt(c.substr(k, 2), 16) / 255; }); })));
  function GRIDHOLE(i) { return [-.8 + .2 * (i % 4), .8 - .2 * (i >> 2)]; } // R1C1 is top left seen from above, as in the assignment GUI
  function name(i) { return 'R' + ((i >> 2) + 1) + 'C' + (i % 4 + 1); }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function at(az, e) { var c = Math.cos(e); return [-R * c * Math.cos(az), R * c * Math.sin(az), R * Math.sin(e)]; }
  function arc(a, b) { a = unit(a); b = unit(b); return R * MM * Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])); } // mm along the surface

  function read(p, w) { // w: 1/e^2 spot radius, mm
    w /= MM; return HOLE.map(function (h) { var x = p[0] - h[0], y = p[1] - h[1], z = p[2] - h[2]; return Math.exp(-2 * (x * x + y * y + z * z) / (w * w)); });
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function hullOf(q) { // ordered outline of 2D points [u, v, fiber]
    q = q.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function half(l) { var o = []; l.forEach(function (p) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 1e-9) o.pop(); o.push(p); }); o.pop(); return o; }
    return half(q).concat(half(q.reverse()));
  }
  function locate(I, cut) { // cut: "high" threshold in percent
    var high = [], best = 0, floor = Math.max(.5, Math.min(2, .25 * cut)), s = [0, 0, 0], sum = 0, W = [];
    I.forEach(function (v, i) { v *= 100; if (v > I[best] * 100) best = i; if (v >= cut) high.push(i); var w = W[i] = Math.max(v - floor, 0); sum += w; for (var j = 0; j < 3; j++) s[j] += w * HOLE[i][j]; });
    var e = { n: high.length, best: best, ok: false }; if (high.length < 3) return e;
    var n = unit(s), p = n.map(function (v) { return v * R; }), U = unit(cross(n, Math.abs(n[0]) < .6 ? [1, 0, 0] : [0, 1, 0])), V = cross(n, U);
    var q = high.map(function (i) { var d = sub(HOLE[i], p); return [dot(d, U), dot(d, V), i]; }), h = hullOf(q); if (h.length < 3) return e;
    var inside = true, margin = 1e9;
    h.forEach(function (a, k) { var b = h[(k + 1) % h.length], x = b[0] - a[0], y = b[1] - a[1], t = clamp(-(a[0] * x + a[1] * y) / (x * x + y * y)); if (x * -a[1] - y * -a[0] < 0) inside = false; margin = Math.min(margin, Math.hypot(a[0] + t * x, a[1] + t * y)); });
    var near = q.map(function (a) { return Math.min.apply(0, q.map(function (b) { return a === b ? 1e9 : Math.hypot(a[0] - b[0], a[1] - b[1]); })); }).sort(function (a, b) { return a - b; }), m = near.length >> 1, pitch = near.length % 2 ? near[m] : (near[m] + near[m - 1]) / 2;
    var a1 = 0, a2 = 0; high.forEach(function (i) { a1 += W[i]; a2 += W[i] * W[i]; }); e.eff = a1 * a1 / a2;
    e.conf = clamp(.35 * clamp((high.length - 2) / 4) + .25 * clamp((e.eff - 1) / (Math.min(high.length, 6) - 1)) + .4 * (inside ? Math.min(1, 2 * margin / pitch) : 0));
    e.label = e.conf >= .8 ? 'High' : e.conf >= .5 ? 'Medium' : 'Low'; e.ok = true; e.p = p; e.inside = inside; e.hull = h.map(function (a) { return a[2]; }); return e;
  }

  /* average over the whole dome, for the chart */
  var GRID = []; for (var i = 1; i < 18; i++) for (var j = 0; j < 18; j++) GRID.push(at((j + .5) * Math.PI / 36, Math.asin((i - .5) / 17)));
  var CURVE; function sweepAll(cut) {
    CURVE = []; for (var w = 20; w <= 120; w += 5) { var a = 0, b = 0, c = 0; GRID.forEach(function (p) { var e = locate(read(p, w), cut); if (e.ok) { c++; a += arc(p, e.p); b += arc(p, HOLE[e.best]); } }); CURVE.push([w, c ? a / c : null, c ? b / c : null, c / GRID.length * 100]); }
  }

  var S = { az: .72, el: .72, w: 50, cut: 5, map: false }, hit = at(S.az, S.el), I = [], est = null, ask3d = null, C = {};
  var wIn = $('fs-w'), cIn = $('fs-c'), goTo = null;

  /* ---------- camera view ---------- */
  var svg = $('fs-cam'), cells = [];
  HOLE.forEach(function (h, i) {
    var x = 48 + (i % 4) * 78, y = 34 + (i >> 2) * 70, g = el('g', { tabindex: 0, role: 'button', 'aria-label': name(i) + ', mount ' + MOUNT[i] + '. Aim the laser at this fiber.' }, svg);
    el('rect', { x: x - 37, y: y - 24, width: 74, height: 66, rx: 8, 'class': 'pick' }, g);
    cells.push({ core: el('circle', { cx: x, cy: y, r: 13, fill: '#fff', opacity: 0 }, g), ring: el('circle', { cx: x, cy: y, r: 16, fill: 'none', 'stroke-width': 2.5 }, g), t: el('text', { x: x, y: y + 32, 'text-anchor': 'middle' }, g) });
    function pick() { var h = HOLE[i]; S.az = Math.atan2(h[1], -h[0]); S.el = Math.asin(h[2] / R); if (goTo) goTo(); update(); }
    g.addEventListener('click', pick); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });

  function draw() {
    var x = [20, 120], xt = [20, 40, 60, 80, 100, 120];
    var f = K.frame($('fs-err'), { label: 'Simulated average position error against laser spot radius, for the MATLAB beam-center estimate and for picking the brightest fiber.', x: x, y: [0, 40], xt: xt, yt: [0, 10, 20, 30, 40], h: 250, xl: 'Spot radius (mm)' });
    var ok = CURVE.filter(function (p) { return p[1] !== null && p[3] >= 5; });
    el('path', { d: K.path(ok.map(function (p) { return [p[0], p[2]]; }), f), 'class': 'ghost' }, f.svg);
    el('path', { d: K.path(ok, f), 'class': 'line' }, f.svg); C.now = el('circle', { r: 6.5, 'class': 'now' }, f.svg); C.f = f;
    K.hover(f, function () { return ok; }, function (p) { return [num(p[1], 1) + ' mm', 'beam center, against ' + num(p[2], 1) + ' mm for the brightest fiber, at ' + p[0] + ' mm']; });
    var g = K.frame($('fs-cov'), { label: 'Simulated share of dome positions where at least three fibers pass the threshold, against laser spot radius.', x: x, y: [0, 100], xt: xt, yt: [0, 25, 50, 75, 100], h: 250, xl: 'Spot radius (mm)' });
    el('path', { d: K.path(CURVE.map(function (p) { return [p[0], p[3]]; }), g), 'class': 'line' }, g.svg); C.now2 = el('circle', { r: 6.5, 'class': 'now' }, g.svg); C.g = g;
    K.hover(g, function () { return CURVE.map(function (p) { return [p[0], p[3]]; }); }, function (p) { return [num(p[1], 0) + '%', 'of the dome gives an estimate at ' + p[0] + ' mm']; });
    update();
  }
  function say(id, v, u) { var o = $(id); o.firstChild.nodeValue = v + ' '; o.querySelector('small').textContent = u; }
  function update() {
    S.w = +wIn.value; hit = at(S.az, S.el); I = read(hit, S.w); est = locate(I, S.cut);
    say('fs-w-out', S.w, 'mm'); say('fs-c-out', S.cut, '%'); wIn.setAttribute('aria-valuetext', S.w + ' millimetres'); cIn.setAttribute('aria-valuetext', S.cut + ' percent');
    cells.forEach(function (c, i) {
      var v = I[i], on = v * 100 >= S.cut; c.core.setAttribute('opacity', S.map ? (.3 + .7 * v).toFixed(2) : on ? (.25 + .75 * v).toFixed(2) : (v * 2).toFixed(2)); c.core.setAttribute('fill', S.map ? PAL[i] : '#fff');
      c.ring.setAttribute('stroke', S.map ? PAL[i] : on ? (v > .5 ? '#ff9457' : '#ffe14d') : '#8f3040'); c.t.textContent = S.map ? 'Mount ' + MOUNT[i] : name(i) + ' ' + Math.round(v * 100) + '%'; c.t.setAttribute('class', on || S.map ? 'on' : '');
    });
    say('fs-n', est.n, 'of 16'); say('fs-b', num(arc(hit, HOLE[est.best]), 1), 'mm');
    if (est.ok) { say('fs-e', num(arc(hit, est.p), 1), 'mm'); say('fs-conf', Math.round(est.conf * 100) + '%', est.label); } else { say('fs-e', '\u2013', ''); say('fs-conf', '\u2013', ''); }
    var msg = !est.ok ? (est.n < 3 ? 'No beam center: the code needs at least 3 fibers above the threshold, and ' + (est.n || 'none') + (est.n === 1 ? ' is.' : ' are.') : 'No beam center: the lit fibers sit in a line, so they cannot fix a position.')
      : est.inside ? est.n + ' fibers support the estimate, and it lands inside the outline they form.' : est.n + ' fibers are lit, but the estimate falls outside the outline they form, so confidence drops.';
    var st = $('fs-status'); st.classList.toggle('over', !est.ok); st.querySelector('i').className = 'bi ' + (est.ok ? 'bi-info-circle-fill' : 'bi-exclamation-triangle-fill'); st.querySelector('span').textContent = msg;
    if (C.f) { var k = (S.w - 20) / 5, a = CURVE[Math.floor(k)], b = CURVE[Math.ceil(k)], q = function (j) { return a[j] + (b[j] - a[j]) * (k % 1); }, sh = a[1] !== null && b[1] !== null && a[3] >= 5; C.now.setAttribute('display', sh ? '' : 'none'); if (sh) { C.now.setAttribute('cx', C.f.x(S.w)); C.now.setAttribute('cy', C.f.y(q(1))); } C.now2.setAttribute('cx', C.g.x(S.w)); C.now2.setAttribute('cy', C.g.y(q(3))); }
    if (ask3d) ask3d();
  }
  sweepAll(5);
  cIn.addEventListener('input', function () { S.cut = +cIn.value; sweepAll(S.cut); draw(); });
  wIn.addEventListener('input', update);
  draw(); K.onWidth(root, draw);

  /* ---------- 3D ---------- */
  function load(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw Error('HTTP ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(function (buf) {
      var n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n;
      function part(c) { var b = new Uint8Array(buf, o, c * 2), out = new Uint16Array(c), s = 0; o += c * 2; for (var i = 0; i < c; i++) { s = (s + (b[i] | b[i + c] << 8)) & 65535; out[i] = s; } return out; }
      var q = part(h.nv * 3), f = part(h.nf * 3), P = new Float32Array(h.nv * 3);
      for (var i = 0; i < h.nv; i++) for (var j = 0; j < 3; j++) P[3 * i + j] = h.lo[j] + q[i + j * h.nv] / 65535 * h.size[j];
      h.P = P; h.F = f; return h;
    });
  }
  /* fibers: from the dome's outer surface, through the wall, along a loose curve, down through the grid hole. attributes: position, normal, fiber number */
  function fibers() {
    var out = [];
    HOLE.forEach(function (h, i) {
      var u = unit(h), g = GRIDHOLE(i), a = u.map(function (v) { return v * RI; }), pts = [u.map(function (v) { return v * 6.015; }), a], e = [g[0], g[1], .5];
      var c1 = u.map(function (v) { return v * 3.3; }), c2 = [g[0] * 1.9, g[1] * 1.9, 2.1];
      for (var t = 1; t <= 22; t++) { var s = t / 22, r = 1 - s; pts.push([0, 1, 2].map(function (j) { return r * r * r * a[j] + 3 * r * r * s * c1[j] + 3 * r * s * s * c2[j] + s * s * s * e[j]; })); }
      pts.push([g[0], g[1], -.015]);
      var ring = pts.map(function (p, k) {
        var q = pts[Math.min(k + 1, pts.length - 1)], b = pts[Math.max(k - 1, 0)], d = unit([q[0] - b[0], q[1] - b[1], q[2] - b[2]]), x = unit(Math.abs(d[2]) < .9 ? [-d[1], d[0], 0] : [0, -d[2], d[1]]), y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], o = [];
        for (var m = 0; m <= 6; m++) { var w = m * Math.PI / 3, n = [0, 1, 2].map(function (j) { return x[j] * Math.cos(w) + y[j] * Math.sin(w); }); o.push([p[0] + n[0] * .04, p[1] + n[1] * .04, p[2] + n[2] * .04, n[0], n[1], n[2], i]); }
        return o;
      });
      for (var k = 0; k < ring.length - 1; k++) for (var m = 0; m < 6; m++) [[k, m], [k + 1, m], [k, m + 1], [k, m + 1], [k + 1, m], [k + 1, m + 1]].forEach(function (q) { out.push.apply(out, ring[q[0]][q[1]]); });
      // bright discs at both ends, so the lit fibers read from a distance
      [[pts[0], u, .085], [pts[pts.length - 1], [0, 0, -1], .06]].forEach(function (d) {
        var n = d[1], x = unit(Math.abs(n[2]) < .9 ? [-n[1], n[0], 0] : [0, -n[2], n[1]]), y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]];
        for (var m = 0; m < 14; m++) [null, m, m + 1].forEach(function (q) { var p = d[0].slice(); if (q !== null) p = p.map(function (v, j) { return v + d[2] * (x[j] * Math.cos(q * Math.PI / 7) + y[j] * Math.sin(q * Math.PI / 7)); }); out.push(p[0], p[1], p[2], n[0], n[1], n[2], i); });
      });
    });
    return new Float32Array(out);
  }
  /* webcam: a rounded bar in the holder's slot, lens under the middle of the grid */
  function webcam() {
    var out = [], z0 = -2.35, z1 = -1.72, half = .52, L = [-.05, 2.15], cx = -.5, prof = [];
    function v(x, y, z, n) { out.push(x, y, z, n[0], n[1], n[2], 20); }
    for (var i = 0; i <= 24; i++) { var t = i / 24 * 2 * Math.PI, s = Math.sin(t), c = Math.cos(t); prof.push([cx + half * c, (s >= 0 ? L[1] - .05 : L[0] + half + .03) + half * s * .95, c, s]); }
    for (i = 0; i < 24; i++) { var a = prof[i], b = prof[i + 1], na = [a[2], a[3], 0], nb = [b[2], b[3], 0];
      v(a[0], a[1], z0, na); v(b[0], b[1], z0, nb); v(a[0], a[1], z1, na); v(a[0], a[1], z1, na); v(b[0], b[1], z0, nb); v(b[0], b[1], z1, nb);
      [[z1, 1], [z0, -1]].forEach(function (q) { v(cx, 1, q[0], [0, 0, q[1]]); v(a[0], a[1], q[0], [0, 0, q[1]]); v(b[0], b[1], q[0], [0, 0, q[1]]); }); }
    var n0 = out.length / 7;
    [[.3, .03, 21], [.17, .05, 22]].forEach(function (r) { for (var i = 0; i < 28; i++) [null, i, i + 1].forEach(function (q) { var w = q * Math.PI / 14; out.push(cx + (q === null ? 0 : r[0] * Math.cos(w)), .5 + (q === null ? 0 : r[0] * Math.sin(w)), z1 + r[1], 0, 0, 1, r[2]); }); });
    return new Float32Array(out);
  }

  var VS = '#version 300 es\nprecision highp float; layout(location=0) in vec3 p; uniform mat4 M; uniform vec3 off; out vec3 L,W; void main(){ L = p; W = p+off; gl_Position = M*vec4(W,1.); }';
  var FS = '#version 300 es\nprecision highp float; in vec3 L,W; uniform vec3 eye,col,hit,est; uniform float alpha,w,dome,mark; out vec4 o; void main(){' +
    'vec3 v = normalize(eye-W), n = normalize(cross(dFdx(W),dFdy(W))); float r = length(L);' +
    'if (dome > .5 && (abs(r-6.) < .012 || abs(r-5.15) < .012)) n = L/r;' +
    'if (dot(n,v) < 0.) n = -n; vec3 k = normalize(vec3(-.55,.35,.8)); float d = max(dot(n,k),0.), f = pow(1.-max(dot(n,v),0.),3.), s = pow(max(dot(n,normalize(k+v)),0.),30.);' +
    'vec3 c = col*(.38+.8*d) + s*.10 + f*vec3(.12,.17,.28); float a = alpha + (alpha < 1. ? f*.35 : 0.);' +
    'if (dome > .5 && r > 5.98) { float q = distance(L,hit); float g = exp(-2.*q*q/(w*w)); c += vec3(1.,.16,.12)*g*.95; a = max(a, g*.8);' +
    'if (mark > .5) { float e = distance(L,est), aa = fwidth(e); float ring = 1.-smoothstep(.035,.035+aa,abs(e-.3)); c = mix(c, vec3(.37,.92,.83), ring); a = max(a,ring); }' +
    'float t = distance(L,hit); c = mix(c, vec3(1.,.95,.9), 1.-smoothstep(.07,.1,t)); if (t < .1) a = 1.; }' +
    'o = vec4(c,a); }';
  var TVS = '#version 300 es\nprecision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float id; uniform mat4 M; uniform vec3 off,off2; uniform float I[16]; uniform vec3 pal[16]; out vec3 W,N; out float g; flat out vec3 h; flat out int k;' +
    'void main(){ k = int(id+.5); W = p + off; N = n; g = k < 16 ? I[k] : 0.; h = k < 16 ? pal[k] : vec3(0.); gl_Position = M*vec4(W,1.); }';
  var TFS = '#version 300 es\nprecision highp float; in vec3 W,N; in float g; flat in int k; flat in vec3 h; uniform vec3 eye; uniform float map; out vec4 o; void main(){ vec3 v = normalize(eye-W); float d = .45+.55*abs(dot(normalize(N),v));' +
    'vec3 c = k == 22 ? vec3(.10,.22,.42) : k == 21 ? vec3(.02) : k == 20 ? vec3(.17,.18,.22) : mix(vec3(.62,.69,.82), vec3(1.,.36,.22), smoothstep(0.,.35,g)); if (k < 16 && map > .5) c = h*(d*.75+.25) + vec3(1.)*smoothstep(.05,1.,g)*.35; else if (k < 16) c = c*d + vec3(1.,.55,.4)*smoothstep(.05,1.,g)*.6; else c *= d; o = vec4(c,1.); }';
  var BVS = '#version 300 es\nprecision highp float; layout(location=0) in vec4 s; uniform mat4 M; uniform vec3 a,b,side; uniform float wd; out float x; out float y; void main(){ x = s.x; y = s.y; gl_Position = M*vec4(mix(a,b,s.x)+side*s.y*wd,1.); }';
  var BFS = '#version 300 es\nprecision highp float; in float x,y; uniform float line; out vec4 o; void main(){ if (line > .5) { o = vec4(.37,.92,.83,.95); return; } float c = 1.-abs(y); o = vec4(1.,.25+.6*c*c*c,.2+.6*c*c*c, c*c*smoothstep(0.,.35,x)*.95); }';

  function viewer(host, h) {
    var stage = host.querySelector('.w3-stage'), canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Rotatable 3D model of the fiber optic sensor with a movable laser');
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false }); if (!gl) throw Error('WebGL 2 is not available');
    function program(a, b) {
      var p = gl.createProgram(), u = {}; [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return { p: p, u: function (n) { return n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)); } };
    }
    function vao(data, sizes, index) {
      var a = gl.createVertexArray(), at = 0, st = sizes.reduce(function (x, y) { return x + y; }, 0) * 4; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      sizes.forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, at); at += n * 4; });
      if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } gl.bindVertexArray(null); return { a: a, n: data.length * 4 / st };
    }
    var solid = program(VS, FS), tube = program(TVS, TFS), beam = program(BVS, BFS);
    var cad = vao(h.P, [3], h.F), fib = vao(fibers(), [3, 3, 1]), cam3 = vao(webcam(), [3, 3, 1]), quad = vao(new Float32Array([0, -1, 0, 0, 1, -1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0]), [4]);
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches, HOME = { yaw: 2.62, pitch: .42, dist: 22.5 }, cam = { yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist };
    var st = { sweep: !REDUCE, inside: false, explode: false, map: false }, ex = 0, inn = 0, phase = 0, mat = new Float32Array(16), eye, X, Y, Z, W = 1, H = 1, visible = false, queued = false, last = 0, dprMax = 1.75, slow = 16, frames = 0, running = false, active = false, TAN = Math.tan(.3);
    function camera() {
      var c = Math.cos(cam.pitch); Z = [c * Math.cos(cam.yaw), c * Math.sin(cam.yaw), Math.sin(cam.pitch)]; X = unit([-Z[1], Z[0], 0]); Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
      var d = cam.dist * Math.max(1, 1.15 / (W / H)) * (1 + (W > H * 1.2 ? .5 : .62) * ex), sh = 1 - Math.max(0, ex), at = [-2.6, 2.6, 1.6 * sh + 2.3 * ex]; eye = Z.map(function (v, i) { return at[i] + v * d; });
      var f = 1 / TAN, n = 1, r = 90, A = (r + n) / (n - r), D = 2 * r * n / (n - r), s = f / (W / H);
      for (var i = 0; i < 3; i++) { mat[4 * i] = s * X[i]; mat[4 * i + 1] = f * Y[i]; mat[4 * i + 2] = A * Z[i]; mat[4 * i + 3] = -Z[i]; }
      var e = function (v) { return -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]); }; mat[12] = s * e(X); mat[13] = f * e(Y); mat[14] = A * e(Z) + D; mat[15] = -e(Z);
    }
    /* exploded view: the stand slides aside, the rest separates along the vertical axis. Order: dome, stand, holder, fibers, webcam */
    function offs() { var a = (W > H * 1.2 ? 5 : 1.6) * ex, b = W > H * 1.2 ? 0 : 1, X = [-.5, -.87]; function o(k, z) { return [X[0] * k * a, X[1] * k * a, z * ex]; } return [o(-1, 4.9 + b * 2), o(1.15, -.6 - b * 1.5), o(-1, -3.6 - b * 3.6), o(-1, .4 + b), o(-1, -1.5 - b * 3.1)]; }
    function draw() {
      camera(); var O = offs(), COL = [[.25, .28, .38], [.33, .365, .47], [.36, .56, .98]], AL = [1 - .78 * inn, 1 - .84 * inn, 1 - .45 * inn];
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
      function parts(clear) {
        gl.useProgram(solid.p); gl.uniformMatrix4fv(solid.u('M'), false, mat); gl.uniform3fv(solid.u('eye'), eye); gl.uniform3fv(solid.u('hit'), hit); gl.uniform1f(solid.u('w'), S.w / MM); gl.uniform1f(solid.u('mark'), est.ok ? 1 : 0); gl.uniform3fv(solid.u('est'), est.ok ? est.p : [0, 0, 0]); gl.bindVertexArray(cad.a);
        [1, 2, 0].forEach(function (i) { if ((AL[i] < .999) !== clear) return; gl.uniform3fv(solid.u('off'), O[i]); gl.uniform3fv(solid.u('col'), COL[i]); gl.uniform1f(solid.u('alpha'), AL[i]); gl.uniform1f(solid.u('dome'), i ? 0 : 1); gl.drawElements(gl.TRIANGLES, (h.parts[i + 1] - h.parts[i]) * 3, gl.UNSIGNED_SHORT, h.parts[i] * 6); });
      }
      parts(false);
      gl.useProgram(tube.p); gl.uniformMatrix4fv(tube.u('M'), false, mat); gl.uniform3fv(tube.u('eye'), eye); gl.uniform1fv(tube.u('I'), I);
      gl.uniform3fv(tube.u('pal'), PALF); gl.uniform1f(tube.u('map'), st.map ? 1 : 0); gl.uniform3fv(tube.u('off'), O[3]); gl.bindVertexArray(fib.a); gl.drawArrays(gl.TRIANGLES, 0, fib.n);
      gl.uniform3fv(tube.u('off'), O[4]); gl.bindVertexArray(cam3.a); gl.drawArrays(gl.TRIANGLES, 0, cam3.n);
      gl.enable(gl.BLEND); gl.depthMask(false); parts(true);
      var n = unit(hit), a = [0, 1, 2].map(function (i) { return hit[i] + n[i] * 5.5 + O[0][i]; }), b = [0, 1, 2].map(function (i) { return hit[i] + O[0][i]; }), v = unit([eye[0] - b[0], eye[1] - b[1], eye[2] - b[2]]);
      gl.useProgram(beam.p); gl.uniformMatrix4fv(beam.u('M'), false, mat); gl.uniform3fv(beam.u('a'), a); gl.uniform3fv(beam.u('b'), b); gl.uniform3fv(beam.u('side'), unit([n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]])); gl.uniform1f(beam.u('wd'), .17); gl.uniform1f(beam.u('line'), 0); gl.bindVertexArray(quad.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (est.ok) { // dashed outline of the lit fibers, laid along the surface
        gl.uniform1f(beam.u('line'), 1); gl.uniform1f(beam.u('wd'), .028);
        est.hull.forEach(function (i, k) { var p = HOLE[i], q = HOLE[est.hull[(k + 1) % est.hull.length]], N = Math.max(5, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / .22) | 1);
          for (var m = 0; m < N; m += 2) { var e = [m / N, (m + 1) / N].map(function (t) { return unit([0, 1, 2].map(function (j) { return p[j] + (q[j] - p[j]) * t; })).map(function (v, j) { return v * 6.05 + O[0][j]; }); }), d = sub(e[1], e[0]); gl.uniform3fv(beam.u('a'), e[0]); gl.uniform3fv(beam.u('b'), e[1]); gl.uniform3fv(beam.u('side'), unit(cross(d, sub(eye, e[0])))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } });
      }
      gl.depthMask(true); gl.disable(gl.BLEND); tags(O);
    }
    /* text labels over the 3D view: part names when exploded, mount numbers in the fiber map */
    var layer = document.createElement('div'), PART = [['Fiber dome', [-.8, 6, 1.6], 0, -1], ['16 fibers', [-1.1, 5.9, 1.2], 3, -1], ['Webcam', [-.5, 2.2, -2], 4, -1], ['Camera holder', [0, 4.1, -2.6], 2, -1], ['Stand', [0, 0, 7.4], 1, 0]]; layer.className = 'fs-tags'; layer.setAttribute('aria-hidden', 'true');
    function tag(t, c) { var d = document.createElement('span'); d.textContent = t; if (c) d.style.setProperty('--c', c); layer.appendChild(d); return d; }
    var pt = PART.map(function (p) { return tag(p[0]); }), mt = HOLE.map(function (h, i) { return tag(MOUNT[i], PAL[i]); });
    function place(d, p, on, side) { if (on) { var w = mat[3] * p[0] + mat[7] * p[1] + mat[11] * p[2] + mat[15], x = (mat[0] * p[0] + mat[4] * p[1] + mat[8] * p[2] + mat[12]) / w, y = (mat[1] * p[0] + mat[5] * p[1] + mat[9] * p[2] + mat[13]) / w; d.style.transform = 'translate(' + ((x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - y) / 2 * H).toFixed(1) + 'px) translate(' + (side ? 'calc(-100% - 14px)' : '-50%') + ',-50%)'; } d.style.opacity = on; }
    function tags(O) {
      var a = clamp(ex * 3 - 2); PART.forEach(function (p, i) { var o = O[p[2]]; place(pt[i], [p[1][0] + o[0], p[1][1] + o[1], p[1][2] + o[2]], a, p[3]); });
      HOLE.forEach(function (h, i) { var n = unit(h), p = [0, 1, 2].map(function (j) { return n[j] * 6.35 + O[0][j]; }); place(mt[i], p, st.map && (inn > .5 || dot(n, sub(eye, p)) > 0) ? 1 : 0); });
    }
    function tick(t) {
      queued = false; if (!visible) return; var gap = t - last, dt = Math.min(gap / 1000 || 0, .05), more = false; last = t;
      // Slow graphics: lower the resolution first, then stop the motion, so the page never lags.
      if (running && gap < 1000) { slow = slow * .8 + gap * .2; if (++frames > 8 && slow > 45) { frames = 0; if (dprMax > 1) { dprMax = 1; resize(); } else if (st.sweep) { st.sweep = false; sync(); } } }
      if (st.sweep && !grab) { phase += dt; S.az = .785 + .68 * Math.sin(phase * .55); S.el = .74 + .56 * Math.sin(phase * .37 + .4); var keep = ask3d; ask3d = null; update(); ask3d = keep; more = true; }
      [['explode', ex], ['inside', inn]].forEach(function (q) { var to = st[q[0]] ? 1 : 0, g = to - q[1]; if (!g) return; var v = REDUCE || Math.abs(g) < dt * 1.8 ? to : q[1] + Math.sign(g) * dt * 1.8; if (q[0] === 'explode') ex = v; else inn = v; more = more || v !== to; });
      draw(); running = more; if (more) ask();
    }
    function ask() { if (!queued && visible) { queued = true; if (!running) last = performance.now(); requestAnimationFrame(tick); } }
    function zoom(f) { cam.dist = Math.min(Math.max(cam.dist * f, 6), 48); ask(); }

    /* Drag on the dome to move the laser, anywhere else to rotate. */
    var ptr = new Map(), grab = false;
    function aim(e) {
      camera(); var b = canvas.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width * 2 - 1) * TAN * W / H, y = (1 - (e.clientY - b.top) / b.height * 2) * TAN, d = unit([0, 1, 2].map(function (i) { return X[i] * x + Y[i] * y - Z[i]; })), o = sub(eye, offs()[0]);
      var B = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], q = B * B - (o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - R * R); if (q < 0) return null; var t = -B - Math.sqrt(q), p = [0, 1, 2].map(function (i) { return o[i] + d[i] * t; }); return p[0] <= .02 && p[1] >= -.02 && p[2] >= -.02 ? p : null;
    }
    function move(p) { S.az = Math.atan2(Math.max(p[1], 0), Math.max(-p[0], 1e-6)); S.el = Math.asin(Math.max(0, Math.min(1, p[2] / R))); if (st.sweep) { st.sweep = false; sync(); } update(); }
    canvas.addEventListener('pointerdown', function (e) { ptr.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (x) {} active = true; if (ptr.size === 1 && !e.shiftKey) { var p = aim(e); if (p) { grab = true; move(p); } } else grab = false; });
    canvas.addEventListener('pointermove', function (e) {
      var p = ptr.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') canvas.style.cursor = aim(e) ? 'crosshair' : 'grab'; return; }
      if (grab) { var q = aim(e); if (q) move(q); }
      else if (ptr.size === 1) { cam.yaw -= (e.clientX - p[0]) * .0075; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch + (e.clientY - p[1]) * .0075)); }
      else { var o; ptr.forEach(function (v, id) { if (id !== e.pointerId) o = v; }); var a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 5 && b > 5) zoom(a / b); }
      p[0] = e.clientX; p[1] = e.clientY; ask();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function (e) { ptr.delete(e.pointerId); if (!ptr.size) grab = false; }); });
    canvas.addEventListener('pointerleave', function () { if (!ptr.size) active = false; });
    canvas.addEventListener('wheel', function (e) { if (!active && !e.ctrlKey) return; e.preventDefault(); zoom(Math.exp(Math.max(-80, Math.min(80, e.deltaY)) * .0022)); }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var k = e.key, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k];
      if (d && e.shiftKey) { S.az = Math.max(0, Math.min(1.5708, S.az - d[0] * .05)); S.el = Math.max(0, Math.min(1.5, S.el + d[1] * .05)); st.sweep = false; sync(); update(); }
      else if (d) { cam.yaw += d[0] * .1; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch + d[1] * .1)); }
      else if (k === '+' || k === '=') zoom(.85); else if (k === '-') zoom(1.18); else return; e.preventDefault(); ask();
    });
    function sync() { host.querySelectorAll('[data-t]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!st[b.dataset.t])); }); }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) { st[b.dataset.t] = !st[b.dataset.t]; if (b.dataset.t === 'map') { S.map = st.map; update(); } frames = 0; slow = 16; }
      if (b.dataset.act === 'in') zoom(.8); if (b.dataset.act === 'out') zoom(1.25);
      if (b.dataset.act === 'reset') { cam.yaw = HOME.yaw; cam.pitch = HOME.pitch; cam.dist = HOME.dist; }
      if (b.dataset.act === 'below') { cam.yaw = 2.36; cam.pitch = -.75; cam.dist = 25; st.inside = true; }
      sync(); ask();
    });
    stage.insertBefore(layer, stage.firstChild); stage.insertBefore(canvas, layer); host.classList.add('ready');
    function resize() { var d = Math.min(devicePixelRatio || 1, dprMax); W = stage.clientWidth || 1; H = stage.clientHeight || 1; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); if (visible) draw(); }
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; running = false; ask(); }).observe(stage);
    canvas.addEventListener('webglcontextlost', function () { host.classList.remove('ready'); });
    sync(); ask3d = ask; goTo = function () { st.sweep = false; sync(); };
  }
  var host = root.querySelector('.wing3d'), msg = host.querySelector('.w3-msg'), io = new IntersectionObserver(function (en) { // start only when it is close to the screen
    if (!en[0].isIntersecting) return; io.disconnect();
    load(host.dataset.src).then(function (h) { viewer(host, h); }).catch(function (e) { console.error(e); msg.textContent = 'The 3D view needs WebGL 2, which this browser did not provide.'; });
  }, { rootMargin: '400px' });
  io.observe(host);
})();

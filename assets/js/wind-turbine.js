/* Interactive rotor for the wind turbine page (WebGL 2, no libraries, no data download).
   - Blade shape: the page's Betz chord and twist formulas (design tip-speed ratio 4.36, CL 1.06,
     angle of attack 7.3 deg), which match the printed blade to about 0.1 mm and 0.44 deg, with the
     root, mid-span and tip sections read from the section plot. Hub and shaft are simplified.
   - Power: the fit through the wind tunnel data, Cp = 0.351 L (1 - (L/5.45)^4.96) in percent,
     L = tip-speed ratio. It reproduces the page's Weibull averages (45.3 mW at 1306 rpm).
   - Dots: read from the plots of the measured data, so they are good to about 0.5%. */
(function () {
  var root = document.getElementById('wt-lab');
  if (!root) return;
  var K = window.PlotKit, num = K.num, el = K.el;
  var R = .1524, HUB = .0254, RHO = 1.2, B = 3, LD = 4.36, CL = 1.06, AD = 7.3 * Math.PI / 180, OZIN = .00706155;
  var AREA = Math.PI * R * R, FREE = 5.45;
  var $ = function (id) { return document.getElementById(id); };

  /* [rpm, mW, tip-speed ratio, Cp %] */
  var DATA = {
    4.9: [[569, 29.4, 1.838, .55], [1218, 54.8, 3.967, 1.072], [1319, 51.2, 4.3, .999], [1386, 44.6, 4.529, .881], [1421, 25.1, 4.645, .496], [1518, 18.9, 4.974, .377], [1534, 11.3, 5.04, .224]],
    5.5: [[639, 43.5, 1.814, .569], [1521, 78.5, 4.4, 1.07], [1644, 63.8, 4.769, .878], [1760, 31.1, 5.102, .427], [1775, 22, 5.152, .304], [1789, 13.2, 5.187, .179]],
    6.3: [[930, 84.4, 2.321, .737], [1762, 120.9, 4.443, 1.091], [1938, 100.1, 4.895, .904], [2006, 77.5, 5.067, .706], [2065, 36.5, 5.222, .332], [2083, 25.9, 5.264, .236], [2083, 15.4, 5.272, .139]],
    7.1: [[1952, 222.2, 4.35, 1.383], [2081, 189.2, 4.641, 1.179], [2158, 147.8, 4.819, .924], [2307, 89.3, 5.148, .559], [2390, 42.4, 5.342, .266], [2430, 30.2, 5.435, .191], [2447, 18.1, 5.477, .114]]
  };
  var COL = { 4.9: '#d3ecff', 5.5: '#8cc4f5', 6.3: '#4f95e0', 7.1: '#8b7bff' }, SPEEDS = [4.9, 5.5, 6.3, 7.1];

  function lam(U, n) { return n * Math.PI / 30 * R / U; }
  function cp(l) { return l <= 0 || l >= FREE ? 0 : .351 * l * (1 - Math.pow(l / FREE, 4.96)); }   // percent
  function power(U, n) { return cp(lam(U, n)) / 100 * .5 * RHO * AREA * U * U * U * 1000; }          // mW
  function meanPower(n) {                                                                            // Weibull k = 5, c = 5 m/s
    var s = 0, d = .05; for (var U = d / 2; U < 11; U += d) { var q = U / 5; s += power(U, n) * Math.pow(q, 4) * Math.exp(-Math.pow(q, 5)) * d; } return s;
  }

  var uIn = $('wt-u'), nIn = $('wt-n'), U = +uIn.value, N = +nIn.value, C = {}, view3d = null;

  /* ---------- charts ---------- */
  function draw() {
    var f = K.frame($('wt-cp'), { label: 'Measured power coefficient against tip-speed ratio, with the fitted curve and the selected operating point.', x: [0, 6], y: [0, 1.6], xt: [0, 1, 2, 3, 4, 5, 6], yt: [0, .4, .8, 1.2, 1.6], yd: 1, h: 290, xl: 'Tip-speed ratio \u03bb = \u03a9R/U' });
    el('line', { x1: f.x(LD), x2: f.x(LD), y1: f.m.t, y2: f.H - f.m.b, 'class': 'limit' }, f.svg);
    el('text', { x: f.x(LD) - 8, y: f.m.t + 10, 'text-anchor': 'end' }, f.svg, 'Design \u03bb = 4.36');
    var pts = []; for (var l = 0; l <= FREE + .01; l += .05) pts.push([l, cp(l)]);
    el('path', { d: K.path(pts, f), 'class': 'line' }, f.svg);
    var all = [];
    SPEEDS.forEach(function (s) { DATA[s].forEach(function (p) { all.push([p[2], p[3], s]); el('circle', { cx: f.x(p[2]), cy: f.y(p[3]), r: 4.5, fill: COL[s], stroke: '#0b1020', 'stroke-width': 1.5 }, f.svg); }); });
    C.cp = { f: f, now: el('circle', { r: 7, 'class': 'now' }, f.svg) };
    K.hover(f, function () { return all; }, function (p) { return ['Cp ' + num(p[1], 2) + '%', 'measured at ' + p[2] + ' m/s, \u03bb = ' + num(p[0], 2)]; }, true);

    f = K.frame($('wt-power'), { label: 'Shaft power against rotor speed at the selected wind speed, with the measured points.', x: [400, 2500], y: [0, 300], xt: [500, 1000, 1500, 2000, 2500], yt: [0, 100, 200, 300], xl: 'Rotor speed (rpm)' });
    el('line', { x1: f.x(2000), x2: f.x(2000), y1: f.m.t, y2: f.H - f.m.b, 'class': 'limit' }, f.svg);
    el('text', { x: f.x(2000) - 7, y: f.m.t + 10, 'text-anchor': 'end' }, f.svg, '2000 rpm limit');
    var line = el('path', { 'class': 'line' }, f.svg), dots = [], pw = [];
    SPEEDS.forEach(function (s) { DATA[s].forEach(function (p) { pw.push([p[0], p[1], s]); dots.push([s, el('circle', { cx: f.x(p[0]), cy: f.y(p[1]), r: 4, fill: COL[s], stroke: '#0b1020', 'stroke-width': 1.5 }, f.svg)]); }); });
    C.pw = { f: f, line: line, dots: dots, now: el('circle', { r: 7, 'class': 'now' }, f.svg) };
    K.hover(f, function () { return pw; }, function (p) { return [num(p[1], 0) + ' mW', 'measured at ' + p[2] + ' m/s, ' + p[0] + ' rpm, ' + num(p[1] / 1000 / (p[0] * Math.PI / 30) / OZIN, 3) + ' oz-in']; }, true);

    f = K.frame($('wt-mean'), { label: 'Average power over the Weibull wind against fixed rotor speed. It peaks near 1125 rpm.', x: [400, 2500], y: [0, 60], xt: [500, 1000, 1500, 2000, 2500], yt: [0, 20, 40, 60], xl: 'Fixed rotor speed (rpm)' });
    pts = []; for (var n = 400; n <= 2500; n += 25) pts.push([n, meanPower(n)]);
    el('path', { d: K.path(pts, f), 'class': 'line' }, f.svg);
    el('circle', { cx: f.x(1306), cy: f.y(meanPower(1306)), r: 4.5, 'class': 'dot' }, f.svg);
    el('text', { x: f.x(1306) + 9, y: f.y(meanPower(1306)) - 6 }, f.svg, 'Our design');
    C.mean = { f: f, now: el('circle', { r: 7, 'class': 'now' }, f.svg) };
    K.hover(f, function () { return pts; }, function (p) { return [num(p[1], 1) + ' mW', 'average at a fixed ' + p[0] + ' rpm']; });
    update();
  }
  function put(c, x, y) { c.now.setAttribute('cx', c.f.x(x)); c.now.setAttribute('cy', c.f.y(y)); }

  function update() {
    U = +uIn.value; N = +nIn.value;
    var l = lam(U, N), c = cp(l), P = power(U, N), T = P / 1000 / (N * Math.PI / 30) / OZIN, off = l >= FREE;
    $('wt-u-out').firstChild.nodeValue = num(U, 1) + ' '; $('wt-n-out').firstChild.nodeValue = N + ' ';
    uIn.setAttribute('aria-valuetext', num(U, 1) + ' metres per second'); nIn.setAttribute('aria-valuetext', N + ' rpm');
    $('wt-p').firstChild.nodeValue = num(P, P < 10 ? 1 : 0) + ' '; $('wt-c').firstChild.nodeValue = num(c, 2) + ' ';
    $('wt-l').textContent = num(l, 2); $('wt-t').firstChild.nodeValue = num(T, 3) + ' ';
    var over = N > 2000, measured = U >= 4.7 && U <= 7.3 && l >= 1.8, msg;
    if (off) msg = 'The wind is too slow to drive the rotor this fast. It makes no power above \u03bb \u2248 5.45.';
    else if (over) msg = 'Above the 2000 rpm limit set for the project.';
    else if (l < 2.5) msg = 'Far below the design tip-speed ratio. The blades meet the air at a steep angle and lose lift.';
    else if (Math.abs(l - 3.8) < .75) msg = 'Close to the best power this rotor makes at this wind speed.';
    else msg = 'Away from the peak. Changing the rotor speed would recover some power.';
    if (!measured && !off) msg += ' This point is outside the range we tested, so it is an extrapolation.';
    SPEEDS.forEach(function (s) { DATA[s].forEach(function (p) { if (Math.abs(s - U) < .01 && Math.abs(p[0] - N) < 4) msg += ' We measured ' + num(p[1], 0) + ' mW here.'; }); });
    var st = $('wt-status'); st.classList.toggle('over', off || over);
    st.querySelector('i').className = 'bi ' + (off || over ? 'bi-exclamation-triangle-fill' : 'bi-info-circle-fill');
    st.querySelector('span').textContent = msg;
    root.querySelectorAll('[data-u]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.u === U && +b.dataset.n === N)); });
    if (C.cp) {
      put(C.cp, Math.min(l, 6), c); put(C.pw, N, Math.min(P, 300)); put(C.mean, N, meanPower(N));
      var pts = []; for (var n = 400; n <= 2500; n += 20) { var q = power(U, n); if (q > 300) q = 300; pts.push([n, q]); }
      C.pw.line.setAttribute('d', K.path(pts, C.pw.f));
      C.pw.dots.forEach(function (d) { d[1].setAttribute('opacity', Math.abs(d[0] - U) < .31 ? 1 : .28); });
      $('wt-power-sub').textContent = 'Line: fitted curve at ' + num(U, 1) + ' m/s. Dots: measured, brightest near this wind speed.';
    }
    if (view3d) view3d();
  }
  [uIn, nIn].forEach(function (i) { i.addEventListener('input', update); });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-u]'); if (!b) return; uIn.value = b.dataset.u; nIn.value = b.dataset.n; update();
  });
  draw(); K.onWidth(root, draw);

  /* ---------- 3D rotor ---------- */
  var S = []; for (var i = 0; i < 17; i++) S.push((1 - Math.cos(Math.PI * i / 16)) / 2);
  var SEC = [ // upper and lower surface at x/c = S, for root, mid-span and tip
    [[0, .018, .041, .062, .08, .094, .102, .103, .097, .089, .076, .062, .047, .033, .022, .016, .014], [0, -.016, -.029, -.035, -.036, -.032, -.027, -.021, -.016, -.013, -.011, -.009, -.007, -.005, -.005, -.005, -.005]],
    [[0, .021, .046, .067, .086, .101, .11, .111, .107, .099, .087, .074, .06, .047, .036, .03, .027], [0, -.017, -.034, -.04, -.041, -.037, -.032, -.026, -.02, -.014, -.008, -.004, -.002, -.001, 0, 0, 0]],
    [[0, .029, .054, .077, .096, .113, .123, .126, .123, .115, .104, .091, .078, .066, .055, .05, .046], [0, -.024, -.039, -.046, -.047, -.044, -.038, -.031, -.024, -.019, -.013, -.008, -.005, -.002, -.001, 0, 0]]
  ];
  function build() {
    var P = [], NR = 44, ring = [], M = 33; // vertex: position 3, normal 3, radius, twist, kind (0 blade, 1 hub, 2 shaft)
    for (var j = 0; j <= NR; j++) {
      var r = HUB + (R - HUB) * j / NR, phi = Math.atan(2 / (3 * LD * r / R)), c = 8 * Math.PI * r * (1 - Math.cos(phi)) / (B * CL), th = phi - AD;
      var t = (r - HUB) / (R - HUB) * 2, a = Math.min(Math.floor(t), 1), g = t - a, row = [];
      for (var i = 0; i < M; i++) {
        var up = i <= 16, s = up ? 16 - i : i - 16, side = up ? 0 : 1; // trailing edge, over the top, back along the bottom
        var e = (SEC[a][side][s] * (1 - g) + SEC[a + 1][side][s] * g) * c, x = (S[s] - .33) * c;
        row.push([-x * Math.cos(th) + e * Math.sin(th), x * Math.sin(th) + e * Math.cos(th), r]);
      }
      row.r = r; row.th = th; ring.push(row);
    }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function nrm(a, b) { var n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }
    function normal(j, i) { // smooth over the skin, sharp at the blunt trailing edge
      var a = ring[Math.max(j - 1, 0)][i], b = ring[Math.min(j + 1, NR)][i], c = ring[j][Math.max(i - 1, 0)], d = ring[j][Math.min(i + 1, M - 1)];
      return nrm(sub(d, c), sub(b, a));
    }
    for (var k = 0; k < B; k++) {
      var ca = Math.cos(k * 2 * Math.PI / B), sa = Math.sin(k * 2 * Math.PI / B);
      var add = function (p, n, r, th) { P.push(p[0] * ca + p[2] * sa, p[1], -p[0] * sa + p[2] * ca, n[0] * ca + n[2] * sa, n[1], -n[0] * sa + n[2] * ca, r, th, 0); };
      var v = function (j, i, n) { add(ring[j][i], n || normal(j, i), ring[j].r, ring[j].th); };
      for (var j2 = 0; j2 < NR; j2++) {
        for (var i2 = 0; i2 < M - 1; i2++) { v(j2, i2); v(j2 + 1, i2); v(j2, i2 + 1); v(j2, i2 + 1); v(j2 + 1, i2); v(j2 + 1, i2 + 1); }
        var te = nrm(sub(ring[j2][0], ring[j2][M - 1]), sub(ring[j2 + 1][0], ring[j2][0]));
        v(j2, M - 1, te); v(j2 + 1, M - 1, te); v(j2, 0, te); v(j2, 0, te); v(j2 + 1, M - 1, te); v(j2 + 1, 0, te);
      }
      [0, NR].forEach(function (j) { var n = [0, 0, j ? 1 : -1]; for (var i = 1; i < 17; i++) { var o = M - 1 - i; v(j, i - 1, n); v(j, i, n); v(j, o + 1, n); v(j, i, n); v(j, o, n); v(j, o + 1, n); } });
    }
    function lathe(prof, kind, smooth) { // [axial, radius] pairs, revolved about the shaft
      for (var q = 0; q < prof.length - 1; q++) for (var s = 0; s < 40; s++) {
        var A = prof[q], D = prof[q + 1], l = Math.hypot(D[0] - A[0], D[1] - A[1]) || 1, ny = -(D[1] - A[1]) / l, nr = (D[0] - A[0]) / l;
        [[A, 0], [D, 0], [A, 1], [A, 1], [D, 0], [D, 1]].forEach(function (c) {
          var g = (s + c[1]) * Math.PI / 20, x = Math.cos(g), z = Math.sin(g); var a2 = nr, b2 = ny; if (smooth) { b2 = (c[0][0] + .014) / .02; a2 = c[0][1] / HUB; } P.push(x * c[0][1], c[0][0], z * c[0][1], x * a2, b2, z * a2, c[0][1], 0, kind);
        });
      }
    }
    var nose = []; for (var h = 0; h <= 10; h++) { var w = h / 10 * Math.PI / 2; nose.push([-.014 - .02 * Math.cos(w), HUB * Math.sin(w)]); }
    lathe(nose, 1, true); lathe([[-.014, HUB], [.018, HUB], [.018, 0]], 1);
    lathe([[.018, .006], [.05, .006], [.05, .017], [.052, .019], [.118, .019], [.12, .017], [.12, 0]], 2);
    return new Float32Array(P);
  }

  var VS = '#version 300 es\nprecision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 d;' +
    'uniform mat4 M; uniform float ang,lam; out vec3 W,Nn; out float aoa; flat out float kind;' +
    'void main(){ float a = d.z > 1.5 ? 0. : ang, c = cos(a), s = sin(a); mat3 Q = mat3(c,0.,-s, 0.,1.,0., s,0.,c); W = Q*p; Nn = Q*n; kind = d.z;' +
    'aoa = degrees(atan(2./(3.*lam*d.x/' + R + '))-d.y); gl_Position = M*vec4(W,1.); }';
  var FS = '#version 300 es\nprecision highp float; in vec3 W,Nn; in float aoa; flat in float kind; uniform vec3 eye; uniform float aero; uniform sampler2D map; out vec4 o;' +
    'void main(){ vec3 v = normalize(eye-W), n = normalize(Nn); if (dot(n,v) < 0.) n = -n;' +
    'vec3 L = normalize(vec3(.45,-.6,.75)); float df = max(dot(n,L),0.), rim = pow(1.-max(dot(n,v),0.),3.), sp = pow(max(dot(n,normalize(L+v)),0.),48.);' +
    'vec3 c = kind > 1.5 ? vec3(.17,.2,.3) : kind > .5 ? vec3(.62,.67,.78) : aero > .5 ? texture(map, vec2(clamp((aoa+5.)/30.,0.,1.)*.996+.002,.5)).rgb : vec3(.25,.5,.98);' +
    'o = vec4(c*(.3+.85*df) + sp*.22 + rim*vec3(.12,.2,.3), 1.); }';
  var WVS = '#version 300 es\nprecision highp float; layout(location=0) in vec4 s; uniform mat4 M; uniform float t,len; out float a;' + // s: x, z, phase, end
    'void main(){ float y = fract(s.z + t)*.62-.36; a = (1.-s.w)*smoothstep(-.36,-.2,y)*(1.-smoothstep(.08,.26,y)); gl_Position = M*vec4(s.x, y - s.w*len, s.y, 1.); }';
  var WFS = '#version 300 es\nprecision highp float; in float a; out vec4 o; void main(){ o = vec4(.62,.88,1.,a*.95); }';
  var STOPS = ['#3b4cc0', '#5d8df0', '#3fc6c0', '#5ce08a', '#f2d14b', '#f2873a', '#d8303f']; // 7.3 deg falls in the green band

  function viewer(host) {
    var stage = host.querySelector('.w3-stage'), canvas = document.createElement('canvas');
    canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Rotatable 3D model of the three-blade rotor, turning at the selected speed');
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false }); if (!gl) throw Error('WebGL 2 is not available');
    function program(a, b) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return { p: p, u: function (n) { return gl.getUniformLocation(p, n); } };
    }
    function mesh(data, sizes) {
      var a = gl.createVertexArray(), at = 0, st = sizes.reduce(function (x, y) { return x + y; }, 0) * 4; gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      sizes.forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, at); at += n * 4; }); return { a: a, n: data.length * 4 / st };
    }
    var pr = program(VS, FS), wp = program(WVS, WFS), rotor = mesh(build(), [3, 3, 3]), w = [], seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 240; i++) { var q = Math.sqrt(rnd()) * .19, g = rnd() * 6.283, ph = rnd(); w.push(q * Math.cos(g), q * Math.sin(g), ph, 0, q * Math.cos(g), q * Math.sin(g), ph, 1); }
    var wind = mesh(new Float32Array(w), [4]);
    var px = new Uint8Array(256 * 4), rgb = STOPS.map(function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); });
    for (i = 0; i < 256; i++) { var t = i / 255 * (rgb.length - 1), a = Math.min(t | 0, rgb.length - 2); for (var j = 0; j < 3; j++) px[4 * i + j] = rgb[a][j] + (rgb[a + 1][j] - rgb[a][j]) * (t - a); px[4 * i + 3] = 255; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches, SLOW = 40;
    var HOME = { yaw: -2.12, pitch: .2, dist: .6 }, cam = { yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist };
    var st = { run: !REDUCE, aero: false, wind: true }, ang = .35, blow = 0, visible = false, queued = false, last = 0, W = 1, H = 1, dprMax = 1.75, slow = 16, frames = 0, active = false, running = false, mat = new Float32Array(16);
    function camera() {
      var cp = Math.cos(cam.pitch), z = [cp * Math.cos(cam.yaw), cp * Math.sin(cam.yaw), Math.sin(cam.pitch)], d = cam.dist * Math.max(1, 1.05 / (W / H));
      var l = Math.hypot(z[0], z[1]), x = [-z[1] / l, z[0] / l, 0], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      var eye = z.map(function (v, i) { return v * d + (i === 1 ? .012 : 0); }), f = 1 / Math.tan(.3), n = .02, r = 4, A = (r + n) / (n - r), D = 2 * r * n / (n - r), s = f / (W / H);
      for (var i = 0; i < 3; i++) { mat[4 * i] = s * x[i]; mat[4 * i + 1] = f * y[i]; mat[4 * i + 2] = A * z[i]; mat[4 * i + 3] = -z[i]; }
      var e = function (v) { return -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]); };
      mat[12] = s * e(x); mat[13] = f * e(y); mat[14] = A * e(z) + D; mat[15] = -e(z); return eye;
    }
    function draw() {
      var eye = camera(); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(pr.p); gl.uniformMatrix4fv(pr.u('M'), false, mat); gl.uniform3fv(pr.u('eye'), eye); gl.uniform1f(pr.u('ang'), ang); gl.uniform1f(pr.u('lam'), lam(U, N)); gl.uniform1f(pr.u('aero'), st.aero ? 1 : 0);
      gl.bindVertexArray(rotor.a); gl.drawArrays(gl.TRIANGLES, 0, rotor.n);
      if (st.wind) { gl.useProgram(wp.p); gl.uniformMatrix4fv(wp.u('M'), false, mat); gl.uniform1f(wp.u('t'), blow); gl.uniform1f(wp.u('len'), .011 * U); gl.enable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(wind.a); gl.drawArrays(gl.LINES, 0, wind.n); gl.depthMask(true); gl.disable(gl.BLEND); }
    }
    function tick(t) {
      queued = false; if (!visible) return; var gap = t - last, dt = Math.min(gap / 1000 || 0, .05); last = t;
      // Slow graphics: lower the resolution first, then stop the motion, so the page never lags.
      if (running && gap < 1000) { slow = slow * .8 + gap * .2; if (++frames > 8 && slow > 45) { frames = 0; if (dprMax > 1) { dprMax = 1; resize(); } else if (st.run) { st.run = false; sync(); } } }
      if (st.run) { ang = (ang + N * Math.PI / 30 / SLOW * dt) % (2 * Math.PI); blow = (blow + U / SLOW / .62 * dt) % 1; }
      draw(); running = st.run; if (st.run) ask();
    }
    function ask() { if (!queued && visible) { queued = true; requestAnimationFrame(tick); } }
    function zoom(f) { cam.dist = Math.min(Math.max(cam.dist * f, .16), 1.5); ask(); }
    var ptr = new Map();
    canvas.addEventListener('pointerdown', function (e) { ptr.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (x) {} active = true; });
    canvas.addEventListener('pointermove', function (e) {
      var p = ptr.get(e.pointerId); if (!p) return;
      if (ptr.size === 1) { cam.yaw -= (e.clientX - p[0]) * .0075; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch + (e.clientY - p[1]) * .0075)); }
      else { var o; ptr.forEach(function (v, id) { if (id !== e.pointerId) o = v; }); var a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 5 && b > 5) zoom(a / b); }
      p[0] = e.clientX; p[1] = e.clientY; ask();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function (e) { ptr.delete(e.pointerId); }); });
    canvas.addEventListener('pointerleave', function () { if (!ptr.size) active = false; });
    canvas.addEventListener('wheel', function (e) { if (!active && !e.ctrlKey) return; e.preventDefault(); zoom(Math.exp(Math.max(-80, Math.min(80, e.deltaY)) * .0022)); }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var k = e.key; if (k === 'ArrowLeft') cam.yaw -= .1; else if (k === 'ArrowRight') cam.yaw += .1; else if (k === 'ArrowUp') cam.pitch = Math.min(1.5, cam.pitch + .1); else if (k === 'ArrowDown') cam.pitch = Math.max(-1.5, cam.pitch - .1);
      else if (k === '+' || k === '=') zoom(.85); else if (k === '-') zoom(1.18); else return; e.preventDefault(); ask();
    });
    var legend = host.querySelector('.w3-legend');
    function sync() { host.querySelectorAll('[data-t]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!st[b.dataset.t])); }); legend.hidden = !st.aero; }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; last = performance.now();
      if (b.dataset.t) { st[b.dataset.t] = !st[b.dataset.t]; frames = 0; slow = 16; }
      if (b.dataset.act === 'in') zoom(.8); if (b.dataset.act === 'out') zoom(1.25);
      if (b.dataset.act === 'reset') { cam.yaw = HOME.yaw; cam.pitch = HOME.pitch; cam.dist = HOME.dist; }
      sync(); ask();
    });
    legend.querySelector('.w3-bar').style.background = 'linear-gradient(90deg,' + STOPS.join(',') + ')';
    stage.insertBefore(canvas, stage.firstChild); host.classList.add('ready');
    function resize() { var d = Math.min(devicePixelRatio || 1, dprMax); W = stage.clientWidth || 1; H = stage.clientHeight || 1; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); if (visible) draw(); }
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; running = false; last = performance.now(); ask(); }).observe(stage);
    canvas.addEventListener('webglcontextlost', function () { host.classList.remove('ready'); });
    sync(); view3d = ask;
  }
  var host = root.querySelector('.wing3d'), io = new IntersectionObserver(function (en) { // start only when it is close to the screen
    if (!en[0].isIntersecting) return; io.disconnect();
    try { viewer(host); } catch (e) { console.error(e); host.querySelector('.w3-msg').textContent = 'The 3D view needs WebGL 2, which this browser did not provide.'; }
  }, { rootMargin: '400px' });
  io.observe(host);
})();

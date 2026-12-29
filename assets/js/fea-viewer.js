/* 3D result viewer for the UAV wing FEA page (WebGL 2, no libraries).
   Data: assets/data/wing-fea.bin, gzip-compressed, packed from the project's extra-fine-mesh
   result files. It holds the 50 m/s solution. Other speeds multiply displacement and stress by
   (V/50)^2 and divide the factor of safety by it, as the linear model does. The vibration shapes
   come from the project's modal results, interpolated onto the same surface mesh. */
(function () {
  var hosts = document.querySelectorAll('.wing3d');
  if (!hosts.length) return;
  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- colour maps ---------- */
  var MAPS = {
    stress: ['#30123b', '#4560d6', '#36a9f9', '#1ae4b6', '#72fe5e', '#c8ef34', '#fabd23', '#f66b19', '#cb2b04', '#7a0403'],
    disp: ['#440154', '#472d7b', '#3b528b', '#2c728e', '#21918c', '#28ae80', '#5ec962', '#addc30', '#fde725'],
    fos: ['#fee08b', '#d9ef8b', '#a6d96a', '#66bd63', '#1a9850', '#006837']
  };
  var VIEWS = {
    stress: { title: 'Von Mises stress, MPa', lo: -2, hi: Math.log10(250), ticks: [[-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10'], [2, '100']], note: 'log scale' },
    disp: { title: 'Displacement, mm', lo: 0, hi: 40, ticks: [[0, '0'], [10, '10'], [20, '20'], [30, '30'], [40, '40']], note: '' },
    fos: { title: 'Factor of safety', lo: 0, hi: 2, ticks: [[0, '1'], [Math.log10(3), '3'], [1, '10'], [Math.log10(30), '30'], [2, '100+']], note: 'log scale, red is below 1' },
    parts: { title: 'Materials', parts: true }
  };
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function ramp(list) {
    var out = new Uint8Array(256 * 4), s = list.map(rgb);
    for (var i = 0; i < 256; i++) {
      var t = i / 255 * (s.length - 1), a = Math.min(Math.floor(t), s.length - 2), f = t - a;
      for (var j = 0; j < 3; j++) out[4 * i + j] = s[a][j] + (s[a + 1][j] - s[a][j]) * f;
      out[4 * i + 3] = 255;
    }
    return out;
  }

  /* ---------- parts: mesh order follows the CAD bodies ---------- */
  var RIB = 'Balsa rib', STR = 'Balsa stringer', SUP = 'Balsa support', SPAR = 'Carbon fiber spar';
  function part(i) {
    if (i < 5 || i === 26 || i === 27 || i === 28 || i === 29) return RIB + (i === 27 ? ' Body111' : i === 26 ? ' Body110' : '');
    if (i === 25) return 'Balsa leading edge';
    if (i === 7 || i === 8) return 'Balsa rear spar strip';
    if (i >= 9 && i <= 18) return STR;
    if (i === 30) return 'Forward ' + SPAR.toLowerCase();
    if (i === 31) return 'Aft ' + SPAR.toLowerCase();
    return SUP;
  }
  /* Exploded view: each part moves along the direction it would be pulled off the ribs (mm). */
  function pull(i, zc) {
    if (part(i).indexOf(RIB) === 0) return [0, 0, 0];
    if (i === 25) return [-170, 0, 0];
    if (i >= 30) return [0, 0, -190];
    if (i === 7 || i === 8) return [150, 0, 0];
    if (i >= 9 && i <= 18) return [0, 0, zc > 15 ? 130 : -90];
    return [60, 0, 130];
  }

  /* ---------- data: fetched once, shared by both viewers ---------- */
  var dataPromise;
  function load(url) {
    return dataPromise || (dataPromise = fetch(url).then(function (r) {
      if (!r.ok) throw Error('HTTP ' + r.status);
      return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }).then(unpack));
  }
  function unpack(buf) {
    var n = new DataView(buf).getUint32(0, true), at = 4 + n, B = {};
    var h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    h.blocks.forEach(function (b) { B[b[0]] = new Uint8Array(buf, at, b[1]); at += b[1]; });
    function planes(src, size) { // undo the byte-plane split
      var c = src.length / size, out = new Uint32Array(c);
      for (var i = 0; i < c; i++) { var v = 0; for (var k = 0; k < size; k++) v |= src[i + k * c] << (8 * k); out[i] = v; }
      return out;
    }
    function undelta(a, Type) { var o = new Type(a.length), s = 0; for (var i = 0; i < a.length; i++) { s = (s + a[i]) | 0; o[i] = s; } return o; }
    var nv = h.nv, nf = h.nf, F = undelta(planes(B.faces, 4), Uint32Array);
    var P = undelta(planes(B.pos, 2), Uint16Array), D = undelta(planes(B.disp, 2), Int16Array);
    var S = planes(B.stress, 2), Q = planes(B.fos, 2);
    // one record per triangle corner, so element values stay flat instead of being smoothed
    var N = nf * 3, pos = new Uint16Array(N * 4), dis = new Int16Array(N * 4), fld = new Uint16Array(N * 2);
    var zc = [], c = 0;
    for (var b = 0; b < h.bodies.length - 1; b++) {
      var zs = 0, z0 = c;
      for (; c < h.bodies[b + 1] * 3; c++) {
        var v = F[c], f = (c / 3) | 0;
        for (var j = 0; j < 3; j++) { pos[4 * c + j] = P[v + j * nv]; dis[4 * c + j] = D[v + j * nv]; }
        pos[4 * c + 3] = b; fld[2 * c] = S[f]; fld[2 * c + 1] = Q[f]; zs += pos[4 * c + 2];
      }
      zc.push(h.lo[2] + zs / (c - z0) / 65535 * h.size[2]);
    }
    h.off = new Float32Array(zc.length * 3); h.peel = new Float32Array(zc.length * 3); h.peel[25 * 3] = -260;
    zc.forEach(function (z, i) { h.off.set(pull(i, z), 3 * i); });
    h.pos = pos; h.dis = dis; h.fld = fld; h.count = N;
    h.mode = function (i) {
      var m = new Int8Array(B['mode' + i].buffer, B['mode' + i].byteOffset, nv * 3), o = new Int8Array(N * 4);
      for (var k = 0; k < N; k++) { var w = F[k]; o[4 * k] = m[w]; o[4 * k + 1] = m[w + nv]; o[4 * k + 2] = m[w + 2 * nv]; }
      return o;
    };
    return h;
  }

  /* ---------- shaders ---------- */
  var VS = '#version 300 es\nprecision highp float;' +
    'layout(location=0) in vec3 aPos; layout(location=1) in float aBody; layout(location=2) in vec3 aDis; layout(location=3) in vec2 aFld; layout(location=4) in vec3 aMode;' +
    'uniform mat4 M; uniform vec3 lo,size,off[32]; uniform float k,scale,amp,explode,dmax; uniform vec3 pick; uniform int view;' +
    'out vec3 W,B; out float val; flat out int id; flat out float carbon;' +
    'void main(){ vec3 u = aMode*amp + aDis*dmax*k; vec3 p = lo + aPos*size + u*scale + off[int(aBody)]*explode; W = p;' +
    'int c = gl_VertexID % 3; B = vec3(c==0,c==1,c==2); id = gl_VertexID/3; carbon = aBody > 29.5 ? 1. : 0.;' +
    'float lk = log(max(k,1e-6))/log(10.);' +
    'val = view==0 ? aFld.x/400.-2.+lk : view==1 ? length(aDis)*dmax*k : view==2 ? aFld.y/400.-2.-lk : length(aMode);' +
    'vec4 g = M*vec4(p,1.); if (pick.z > 0.) g.xy = (g.xy - pick.xy*g.w)*pick.z; gl_Position = g; }';
  var FS = '#version 300 es\nprecision highp float; precision highp int;' +
    'in vec3 W,B; in float val; flat in int id; flat in float carbon; uniform sampler2D map; uniform vec2 lim; uniform vec3 eye; uniform int view,pass; uniform float mesh;' +
    'out vec4 o; void main(){' +
    'if (pass==1) { int i = id+1; o = vec4(float(i&255),float((i>>8)&255),float((i>>16)&255),255.)/255.; return; }' +
    'vec3 n = normalize(cross(dFdx(W),dFdy(W))), v = normalize(eye-W); float a = abs(dot(n,v)), l = .5+.5*a;' +
    'if (pass==2) { o = vec4(vec3(.62,.7,.86), .10+.30*(1.-a)); return; }' +
    'vec3 c; if (view==3) c = carbon>.5 ? vec3(.33,.38,.5) : vec3(.87,.71,.5);' +
    'else { c = texture(map, vec2(clamp((val-lim.x)/(lim.y-lim.x),0.,1.)*.996+.002,.5)).rgb; if (view==2 && val<0.) c = vec3(.95,.12,.2); }' +
    'c *= l; c += .10*pow(a,24.);' +
    'if (mesh>.5) { vec3 w = fwidth(B); vec3 e = smoothstep(vec3(0.),w*1.2,B); float d = 1.-min(e.x,min(e.y,e.z));' +
    'float far = smoothstep(.10,.45,max(w.x,max(w.y,w.z))); c = mix(c, vec3(.02,.03,.08), d*.75*(1.-far)); }' +
    'o = vec4(c,1.); }';

  /* ---------- small matrix helpers (column-major) ---------- */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { var l = Math.sqrt(dot(a, a)); return [a[0] / l, a[1] / l, a[2] / l]; }

  function Viewer(host, h) {
    var modal = host.dataset.kind === 'modes', q = function (s) { return host.querySelector(s); };
    var stage = q('.w3-stage'), canvas = document.createElement('canvas');
    canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', host.dataset.label);
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
    if (!gl) throw Error('WebGL 2 is not available');

    function shader(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; }
    var pr = gl.createProgram(); gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    var U = {}; ['M', 'lo', 'size', 'off', 'k', 'scale', 'amp', 'explode', 'dmax', 'pick', 'view', 'lim', 'eye', 'pass', 'mesh', 'map'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    function buffer(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    function attr(i, n, type, norm, stride, at) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, at); }
    buffer(h.pos); attr(0, 3, gl.UNSIGNED_SHORT, true, 8, 0); attr(1, 1, gl.UNSIGNED_SHORT, false, 8, 6);
    var modeBuf = null;
    if (modal) modeBuf = gl.createBuffer();
    else { buffer(h.dis); attr(2, 3, gl.SHORT, true, 8, 0); buffer(h.fld); attr(3, 2, gl.UNSIGNED_SHORT, false, 4, 0); }
    gl.uniform3fv(U.lo, h.lo); gl.uniform3fv(U.size, h.size); gl.uniform3fv(U.off, h.off); gl.uniform1f(U.dmax, h.dispMax);
    var tex = {}; Object.keys(MAPS).forEach(function (n) {
      tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[n]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, ramp(MAPS[n]));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    });
    var pickFb = gl.createFramebuffer(), pickTex = gl.createTexture(), pickRb = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, pickTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, pickRb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, 1, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, pickFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pickTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pickRb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    /* ---------- state ---------- */
    var MID = [h.lo[0] + h.size[0] / 2, h.lo[1] + h.size[1] / 2, -35];
    var HOME = { yaw: 2.35, pitch: .5, dist: 1480, at: MID }, cam = { yaw: HOME.yaw, pitch: HOME.pitch, dist: HOME.dist, at: MID.slice() };
    var st = { view: modal ? 'mode' : 'stress', V: 50, scale: 5, mesh: false, ghost: true, explode: 0, explodeTo: 0, peel: false, amp: 0, spin: !REDUCE, play: !REDUCE, phase: Math.PI / 2 };
    var running = false, slow = 16, frames = 0, dprMax = 1.75, fly = null, visible = false, queued = false, last = 0, active = false, W = 1, H = 1, eye = [0, 0, 1], mat = new Float32Array(16);
    var SPOT = [38.045, -243.005, 1.874];               // governing element in rib Body111
    var SPOT_U = [-.023, -.0748, 2.2488];               // its displacement at 50 m/s, mm
    var kOf = function () { return st.V * st.V / 2500; };

    function camera() {
      var cp = Math.cos(cam.pitch), dir = [cp * Math.cos(cam.yaw), cp * Math.sin(cam.yaw), Math.sin(cam.pitch)];
      // keep the whole wing in frame on narrow screens
      var d = cam.dist * Math.max(1, 1.2 / (W / H));
      eye = [cam.at[0] + dir[0] * d, cam.at[1] + dir[1] * d, cam.at[2] + dir[2] * d];
      var z = dir, x = unit(cross([0, 0, 1], z)), y = cross(z, x), f = 1 / Math.tan(.3), n = Math.max(d * .02, 1), fr = d + 2500;
      var A = (fr + n) / (n - fr), Bz = 2 * fr * n / (n - fr), a = f / (W / H), ex = -dot(x, eye), ey = -dot(y, eye), ez = -dot(z, eye);
      for (var i = 0; i < 3; i++) { mat[4 * i] = a * x[i]; mat[4 * i + 1] = f * y[i]; mat[4 * i + 2] = A * z[i]; mat[4 * i + 3] = -z[i]; }
      mat[12] = a * ex; mat[13] = f * ey; mat[14] = A * ez + Bz; mat[15] = -ez;
      cam.x = x; cam.y = y; cam.d = d;
    }
    function project(p) {
      var w = mat[3] * p[0] + mat[7] * p[1] + mat[11] * p[2] + mat[15];
      return [((mat[0] * p[0] + mat[4] * p[1] + mat[8] * p[2] + mat[12]) / w + 1) / 2 * W, (1 - (mat[1] * p[0] + mat[5] * p[1] + mat[9] * p[2] + mat[13]) / w) / 2 * H];
    }
    function setup(pass) {
      gl.uniformMatrix4fv(U.M, false, mat); gl.uniform3fv(U.eye, eye); gl.uniform1i(U.pass, pass);
      gl.uniform1f(U.k, modal ? 0 : kOf()); gl.uniform1f(U.scale, modal ? 1 : st.scale); gl.uniform1f(U.amp, st.amp);
      gl.uniform1f(U.explode, st.explode); gl.uniform3fv(U.off, st.peel ? h.peel : h.off); gl.uniform1f(U.mesh, st.mesh ? 1 : 0);
      gl.uniform1i(U.view, { stress: 0, disp: 1, fos: 2, parts: 3, mode: 4 }[st.view]);
      var v = VIEWS[st.view] || { lo: 0, hi: 1 }; gl.uniform2f(U.lim, v.lo || 0, v.hi || 1);
      gl.bindTexture(gl.TEXTURE_2D, tex[modal ? 'disp' : MAPS[st.view] ? st.view : 'disp']);
    }
    function draw() {
      camera(); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(U.pick, 0, 0, 0); setup(0); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, h.count);
      if (st.ghost && st.explode < .01) {
        gl.uniform1i(U.pass, 2); gl.uniform1f(U.k, 0); gl.uniform1f(U.amp, 0);
        gl.enable(gl.BLEND); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, h.count); gl.depthMask(true); gl.disable(gl.BLEND);
      }
      if (spot) {
        var on = st.view === 'fos' && (st.peel || st.explode < .01); spot.hidden = !on;
        if (on) {
          var k = kOf(), p = project(SPOT.map(function (v, i) { return v + SPOT_U[i] * k * st.scale; }));
          spot.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
          spot.classList.toggle('flip', p[0] > W - 190); spot.lastChild.textContent = 'Rib Body111, FoS ' + (.8407 / k).toFixed(2);
        }
      }
    }
    function tick(t) {
      queued = false; if (!visible) return;
      var gap = t - last, dt = Math.min(gap / 1000 || 0, .05); last = t; var more = false;
      // Slow graphics: drop the resolution first, then stop the automatic motion, so the page never lags.
      if (running && gap < 1000) { slow = slow * .8 + gap * .2; if (++frames > 8 && slow > 45) { frames = 0; if (dprMax > 1) { dprMax = 1; resize(); } else if (st.spin || (modal && st.play)) { st.spin = false; st.play = false; if (modal) st.phase = Math.PI / 2; sync(); } } }
      if (st.spin) { cam.yaw += dt * .16; more = true; }
      if (fly) {
        fly.t = Math.min(fly.t + dt / .9, 1); var e = fly.t * fly.t * (3 - 2 * fly.t), a = fly.a, b = fly.b;
        ['yaw', 'pitch', 'dist'].forEach(function (n) { cam[n] = a[n] + (b[n] - a[n]) * e; });
        cam.at = a.at.map(function (v, i) { return v + (b.at[i] - v) * e; }); if (fly.t >= 1) fly = null; else more = true;
      }
      if (st.explode !== st.explodeTo) { var s = dt * 1.8, g = st.explodeTo - st.explode; st.explode = Math.abs(g) <= s ? st.explodeTo : st.explode + Math.sign(g) * s; more = true; }
      if (modal) { if (st.play) { st.phase += dt * 2 * Math.PI / 2.4; more = true; } st.amp = 90 * Math.sin(st.phase); }
      draw(); running = more; if (more) ask();
    }
    function ask() { if (!queued && visible) { queued = true; requestAnimationFrame(tick); } }
    function stopSpin() { if (st.spin) { st.spin = false; sync(); } }
    function goTo(b) { stopSpin(); // turn the short way round
      var y = cam.yaw; while (y - b.yaw > Math.PI) y -= 2 * Math.PI; while (b.yaw - y > Math.PI) y += 2 * Math.PI; cam.yaw = y;
      if (REDUCE) { cam.yaw = b.yaw; cam.pitch = b.pitch; cam.dist = b.dist; cam.at = b.at.slice(); } else fly = { t: 0, a: { yaw: y, pitch: cam.pitch, dist: cam.dist, at: cam.at.slice() }, b: b };
      last = performance.now(); ask(); }
    function zoom(f) { fly = null; stopSpin(); cam.dist = Math.min(Math.max(cam.dist * f, 45), 3600); ask(); }
    function pan(dx, dy) { var s = 2 * cam.d * Math.tan(.3) / H; cam.at = cam.at.map(function (v, i) { return v - cam.x[i] * dx * s + cam.y[i] * dy * s; }); }

    /* ---------- pointer, wheel, keyboard ---------- */
    var ptr = new Map(), tip = q('.w3-tip'), hover = null, hoverQ = false;
    canvas.addEventListener('pointerdown', function (e) { ptr.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (x) {} active = true; fly = null; stopSpin(); if (tip) tip.hidden = true; });
    canvas.addEventListener('pointermove', function (e) {
      var p = ptr.get(e.pointerId);
      if (!p) { if (!modal && e.pointerType === 'mouse') { hover = [e.offsetX, e.offsetY]; if (!hoverQ) { hoverQ = true; requestAnimationFrame(probe); } } return; }
      var dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (ptr.size === 1) {
        if (e.shiftKey || e.buttons === 2) pan(dx, dy);
        else { cam.yaw -= dx * .0075; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch + dy * .0075)); }
      } else if (ptr.size === 2) {
        var o; ptr.forEach(function (v, id) { if (id !== e.pointerId) o = v; });
        var a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
        if (a > 5 && b > 5) cam.dist = Math.min(Math.max(cam.dist * a / b, 45), 3600); pan(dx / 2, dy / 2);
      }
      p[0] = e.clientX; p[1] = e.clientY; ask();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function (e) { ptr.delete(e.pointerId); }); });
    canvas.addEventListener('pointerleave', function () { if (!ptr.size) active = false; hover = null; if (tip) tip.hidden = true; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // The wheel scrolls the page until the viewer has been clicked, so nobody gets stuck on it.
    canvas.addEventListener('wheel', function (e) { if (!active && !e.ctrlKey && !host.classList.contains('full')) return; e.preventDefault(); zoom(Math.exp(Math.max(-80, Math.min(80, e.deltaY)) * .0022)); }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var s = .1, k = e.key;
      if (k === 'ArrowLeft') cam.yaw -= s; else if (k === 'ArrowRight') cam.yaw += s; else if (k === 'ArrowUp') cam.pitch = Math.min(1.5, cam.pitch + s); else if (k === 'ArrowDown') cam.pitch = Math.max(-1.5, cam.pitch - s);
      else if (k === '+' || k === '=') return zoom(.85); else if (k === '-') return zoom(1.18); else return;
      e.preventDefault(); fly = null; stopSpin(); ask();
    });
    function probe() {
      hoverQ = false; if (!hover || ptr.size || !tip) return;
      var x = hover[0], y = hover[1]; camera();
      gl.bindFramebuffer(gl.FRAMEBUFFER, pickFb); gl.viewport(0, 0, 1, 1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND); setup(1); gl.uniform3f(U.pick, x / W * 2 - 1, 1 - y / H * 2, H); // magnify one pixel to fill the 1x1 target
      gl.drawArrays(gl.TRIANGLES, 0, h.count);
      var px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); ask();
      var f = px[0] + px[1] * 256 + px[2] * 65536 - 1; if (f < 0) { tip.hidden = true; return; }
      var c = 3 * f, k = kOf(), d = 0;
      for (var i = 0; i < 3; i++) d += Math.hypot(h.dis[4 * (c + i)], h.dis[4 * (c + i) + 1], h.dis[4 * (c + i) + 2]) / 3 / 32767 * h.dispMax * k;
      var s = Math.pow(10, h.fld[2 * c] / 400 - 2) * k, q50 = h.fld[2 * c + 1] / 400 - 2, fs = Math.pow(10, q50) / k;
      var fsTxt = q50 >= 1.999 || fs > 100 ? 'over 100' : fs.toFixed(2);
      tip.textContent = ''; var b = document.createElement('b'); b.textContent = part(h.pos[4 * c + 3]); tip.appendChild(b);
      [['Stress', (s < .1 ? s.toFixed(3) : s.toFixed(s < 10 ? 2 : 1)) + ' MPa'], ['Displacement', d.toFixed(2) + ' mm'], ['Factor of safety', fsTxt]].forEach(function (r) { var l = document.createElement('span'); l.textContent = r[0] + ' ' + r[1]; tip.appendChild(l); });
      tip.hidden = false; var tw = tip.offsetWidth, th = tip.offsetHeight;
      tip.style.transform = 'translate(' + Math.min(x + 16, W - tw - 6) + 'px,' + (y + th + 24 > H ? y - th - 12 : y + 16) + 'px)';
    }

    /* ---------- controls ---------- */
    var spot = q('.w3-spot'), legend = q('.w3-legend');
    function sync() {
      host.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === st.view)); });
      host.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.mode === st.mode)); });
      host.querySelectorAll('[data-toggle]').forEach(function (b) { var t = b.dataset.toggle; b.setAttribute('aria-pressed', String(t === 'explode' ? st.explodeTo > 0 && !st.peel : !!st[t])); });
    }
    function drawLegend() {
      if (!legend || modal) return; var v = VIEWS[st.view]; legend.textContent = '';
      var t = document.createElement('div'); t.textContent = v.title + (v.note ? ' (' + v.note + ')' : ''); legend.appendChild(t);
      if (v.parts) { [['#dcb580', 'Balsa, 30 parts'], ['#66728f', 'Carbon fiber, 2 spars']].forEach(function (p) { var s = document.createElement('span'), i = document.createElement('i'); i.style.background = p[0]; s.appendChild(i); s.appendChild(document.createTextNode(p[1])); legend.appendChild(s); }); return; }
      var bar = document.createElement('div'); bar.className = 'w3-bar'; bar.style.background = 'linear-gradient(90deg,' + MAPS[st.view].join(',') + ')'; legend.appendChild(bar);
      var row = document.createElement('div'); row.className = 'w3-ticks';
      v.ticks.forEach(function (k) { var s = document.createElement('span'); s.textContent = k[1]; s.style.left = (k[0] - v.lo) / (v.hi - v.lo) * 100 + '%'; row.appendChild(s); }); legend.appendChild(row);
    }
    function setMode(i) {
      st.mode = i; gl.bindBuffer(gl.ARRAY_BUFFER, modeBuf); gl.bufferData(gl.ARRAY_BUFFER, h.mode(i), gl.STATIC_DRAW); attr(4, 3, gl.BYTE, true, 4, 0);
      st.phase = st.play ? 0 : Math.PI / 2; sync(); ask();
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var d = b.dataset; last = performance.now();
      if (d.view) { st.view = d.view; drawLegend(); }
      if (d.mode) return setMode(+d.mode);
      if (d.toggle) { if (d.toggle === 'explode') { st.explodeTo = st.explodeTo && !st.peel ? 0 : 1; st.peel = false; if (REDUCE) st.explode = st.explodeTo; } else st[d.toggle] = !st[d.toggle]; }
      if (d.act === 'in') zoom(.8); if (d.act === 'out') zoom(1.25);
      if (d.act === 'reset') { if (st.peel) st.explodeTo = 0; goTo(HOME); }
      if (d.act === 'critical') { st.view = 'fos'; st.peel = true; st.explodeTo = 1; if (REDUCE) st.explode = 1; // slide the leading edge forward, it covers the spot
        drawLegend(); var k = kOf(); goTo({ yaw: .75, pitch: .62, dist: 125, at: SPOT.map(function (v, i) { return v + SPOT_U[i] * k * st.scale; }) }); }
      if (d.act === 'full') full(!host.classList.contains('full'));
      sync(); ask();
    });
    function full(on) { host.classList.toggle('full', on); document.documentElement.style.overflow = on ? 'hidden' : ''; var b = q('[data-act=full]'); if (b) { b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); b.firstElementChild.className = 'bi ' + (on ? 'bi-fullscreen-exit' : 'bi-arrows-fullscreen'); } }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && host.classList.contains('full')) full(false); });
    var sc = q('[data-range=scale]'); if (sc) sc.addEventListener('input', function () { st.scale = +sc.value; q('.w3-scale').textContent = sc.value + '\u00d7'; ask(); });
    document.addEventListener('fea-speed', function (e) { st.V = e.detail; ask(); });

    /* ---------- start ---------- */
    stage.insertBefore(canvas, stage.firstChild); host.classList.add('ready');
    function resize() {
      var dpr = Math.min(devicePixelRatio || 1, dprMax); W = stage.clientWidth || 1; H = stage.clientHeight || 1;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); if (visible) draw();
    }
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; last = performance.now(); ask(); }).observe(stage);
    canvas.addEventListener('webglcontextlost', function () { host.classList.remove('ready'); });
    if (modal) setMode(0); var sp = document.getElementById('fea-v'); if (sp) st.V = +sp.value;
    drawLegend(); sync();
  }

  /* Each viewer starts only when it is close to the screen. */
  hosts.forEach(function (host) {
    var msg = host.querySelector('.w3-msg');
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; io.disconnect(); msg.textContent = 'Loading the mesh (1.1 MB)';
      load(host.dataset.src).then(function (h) { Viewer(host, h); }).catch(function (e) { console.error(e); msg.textContent = 'The 3D view needs WebGL 2, which this browser did not provide.'; });
    }, { rootMargin: '500px' });
    io.observe(host);
  });
})();

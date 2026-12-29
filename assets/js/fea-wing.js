/* Interactive charts for the UAV wing FEA page. No dependencies.
   Numbers are from the project's result files (extra-fine mesh). The two spar curves are the
   50 m/s solution; every other speed uses the V^2 scaling that the linear model gives, which
   the team checked against direct solves at 27, 45 and 50 m/s. */
(function () {
  var root = document.getElementById('fea-explorer');
  if (!root) return;
  var CASES = [27, 45, 50], REF = 50, ALLOW = 2.10;
  var AT50 = { tip: 32.08, max: 39.98, vm: 209.19, fos: 0.841 };
  var VCRIT = 45.845;
  var DEFL = [[0.0,0.0],[16.8,0.048],[33.7,0.162],[50.5,0.337],[67.4,0.57],[84.2,0.857],[101.0,1.195],[117.9,1.579],[134.7,2.005],[151.6,2.469],[168.4,2.967],[185.2,3.494],[202.1,4.046],[218.9,4.624],[235.8,5.224],[252.6,5.845],[269.4,6.485],[286.3,7.14],[303.1,7.809],[320.0,8.493],[336.8,9.189],[353.6,9.896],[370.5,10.614],[387.3,11.341],[404.2,12.074],[421.0,12.814],[437.8,13.56],[454.7,14.311],[471.5,15.067],[488.4,15.828],[505.2,16.592],[522.0,17.36],[538.9,18.131],[555.7,18.904],[572.6,19.679],[589.4,20.455],[606.2,21.231],[623.1,22.008],[639.9,22.785],[656.8,23.562],[673.6,24.339],[690.4,25.116],[707.3,25.892],[724.1,26.668],[741.0,27.443],[757.8,28.217],[774.6,28.991],[791.5,29.765],[808.3,30.538],[825.2,31.312],[842.0,32.084]];
  var STRESS = [[0.0,-155.56],[16.8,-151.82],[33.7,-144.33],[50.5,-139.08],[67.4,-132.14],[84.2,-127.46],[101.0,-120.68],[117.9,-115.28],[134.7,-108.49],[151.6,-103.07],[168.4,-96.27],[185.2,-90.47],[202.1,-86.4],[218.9,-80.32],[235.8,-75.44],[252.6,-70.43],[269.4,-64.4],[286.3,-60.54],[303.1,-56.54],[320.0,-52.43],[336.8,-48.71],[353.6,-44.09],[370.5,-40.29],[387.3,-36.24],[404.2,-33.17],[421.0,-30.18],[437.8,-27.12],[454.7,-25.39],[471.5,-23.28],[488.4,-21.52],[505.2,-19.27],[522.0,-17.5],[538.9,-15.28],[555.7,-13.52],[572.6,-11.27],[589.4,-9.51],[606.2,-8.01],[623.1,-6.95],[639.9,-6.11],[656.8,-5.01],[673.6,-4.22],[690.4,-3.09],[707.3,-2.31],[724.1,-1.74],[741.0,-1.33],[757.8,-1.15],[774.6,-0.83],[791.5,-0.54],[808.3,-0.23],[825.2,0.1],[842.0,0.12]];
  var SHEAR = [['Rib Body110', [.67, 1.86, 2.29]], ['Rib Body111', [.73, 2.02, 2.50]]];
  var MESH = [['Coarse', 66156, 58.09], ['Medium', 87329, 59.04], ['Fine', 151686, 60.39], ['Extra fine', 234772, 61.00]];
  var SPEED_COLORS = ['#0f6e4f', '#199e70', '#7fe0bd'];
  var NS = 'http://www.w3.org/2000/svg';

  function k(v) { return (v / REF) * (v / REF); }
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  /* One chart frame: draws grid + axes at the container's real width, so text never shrinks. */
  function frame(host, o) {
    var W = Math.max(host.clientWidth, 240), H = o.h || 240, m = o.m || { l: 42, r: 16, t: 18, b: 40 };
    host.textContent = '';
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': o.label }, host);
    var x = function (v) { return m.l + (v - o.x[0]) / (o.x[1] - o.x[0]) * (W - m.l - m.r); };
    var y = function (v) { return H - m.b - (v - o.y[0]) / (o.y[1] - o.y[0]) * (H - m.t - m.b); };
    o.yt.forEach(function (t) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), 'class': 'grid' }, svg);
      el('text', { x: m.l - 8, y: y(t) + 4, 'text-anchor': 'end' }, svg, String(t).replace('-', '\u2212'));
    });
    (o.xt || []).forEach(function (t) {
      el('text', { x: x(t[0]), y: H - m.b + 18, 'text-anchor': 'middle' }, svg, t[1]);
    });
    el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, 'class': 'axis' }, svg);
    if (o.xl) el('text', { x: (m.l + W - m.r) / 2, y: H - 4, 'text-anchor': 'middle' }, svg, o.xl);
    return { svg: svg, x: x, y: y, W: W, H: H, m: m, host: host };
  }
  function path(pts, f) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + f.x(p[0]).toFixed(1) + ' ' + f.y(p[1]).toFixed(1); }).join('');
  }
  function tip(host) {
    var t = document.createElement('div'); t.className = 'fea-tip'; t.hidden = true; host.appendChild(t);
    return {
      show: function (px, py, strong, rest) {
        t.textContent = ''; var b = document.createElement('b'); b.textContent = strong;
        t.appendChild(b); t.appendChild(document.createTextNode(rest)); t.hidden = false;
        var half = t.offsetWidth / 2;
        t.style.left = Math.min(Math.max(px, half), host.clientWidth - half) + 'px';
        t.style.top = Math.max(py, t.offsetHeight + 4) + 'px';
      },
      hide: function () { t.hidden = true; }
    };
  }
  /* Crosshair that snaps to the nearest data point. get() returns [[x, y], ...] */
  function crosshair(f, get, fmt) {
    var t = tip(f.host);
    var hair = el('line', { y1: f.m.t, y2: f.H - f.m.b, 'class': 'hair', visibility: 'hidden' }, f.svg);
    var dot = el('circle', { r: 5, 'class': 'dot', visibility: 'hidden' }, f.svg);
    var hit = el('rect', { x: f.m.l - 8, y: 0, width: f.W - f.m.l - f.m.r + 16, height: f.H - f.m.b, fill: 'transparent' }, f.svg);
    hit.addEventListener('pointermove', function (e) {
      var px = (e.clientX - f.svg.getBoundingClientRect().left), best = null, d = 1e9;
      get().forEach(function (p) { var q = Math.abs(f.x(p[0]) - px); if (q < d) { d = q; best = p; } });
      var bx = f.x(best[0]), by = f.y(best[1]), s = fmt(best);
      hair.setAttribute('x1', bx); hair.setAttribute('x2', bx); hair.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', bx); dot.setAttribute('cy', by); dot.setAttribute('visibility', 'visible');
      t.show(bx, by, s[0], s[1]);
    });
    hit.addEventListener('pointerleave', function () {
      hair.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); t.hide();
    });
  }

  var $ = function (id) { return document.getElementById(id); };
  var slider = $('fea-v'), V = +slider.value, live = {};
  var num = function (v, d) { return v.toFixed(d).replace('-', '\u2212'); };

  /* ---------- charts that follow the airspeed slider ---------- */
  function drawFos() {
    var f = frame($('fea-fos'), { label: 'Minimum factor of safety against airspeed. It falls below 1 at 45.8 metres per second.', x: [27, 50], y: [0, 3], yt: [0, 1, 2, 3], xt: [[27, '27'], [35, '35'], [40, '40'], [45, '45'], [50, '50']], xl: 'Airspeed (m/s)', m: { l: 30, r: 16, t: 18, b: 40 } });
    var pts = []; for (var v = 27; v <= 50.01; v += .5) pts.push([v, AT50.fos / k(v)]);
    el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(1), y2: f.y(1), 'class': 'limit' }, f.svg);
    el('text', { x: f.m.l + 6, y: f.y(1) + 17 }, f.svg, 'Allowable reached, FoS = 1');
    el('path', { d: path(pts, f), 'class': 'line' }, f.svg);
    [[27, 2.883], [45, 1.038], [50, .841]].forEach(function (p) { el('circle', { cx: f.x(p[0]), cy: f.y(p[1]), r: 4.5, 'class': 'dot' }, f.svg); });
    live.fos = { f: f, c: el('circle', { r: 6.5, 'class': 'now' }, f.svg) };
    crosshair(f, function () { return pts; }, function (p) { return ['FoS ' + num(p[1], 2), 'at ' + num(p[0], 1) + ' m/s']; });
  }
  function spar(id, key, data, o) {
    var f = frame($(id), o);
    CASES.forEach(function (c) { el('path', { d: path(data.map(function (p) { return [p[0], p[1] * k(c)]; }), f), 'class': 'ghost' }, f.svg); });
    live[key] = { f: f, data: data, p: el('path', { 'class': 'line' }, f.svg) };
    crosshair(f, function () { return data.map(function (p) { return [p[0], p[1] * k(V)]; }); },
      function (p) { return [num(p[1], 1) + ' ' + o.unit, p[0] + ' mm from the clamp, ' + num(V, 1) + ' m/s']; });
  }
  function update() {
    V = +slider.value; var s = k(V), over = V > VCRIT;
    $('fea-v-out').firstChild.nodeValue = num(V, 1) + ' ';
    slider.setAttribute('aria-valuetext', num(V, 1) + ' metres per second');
    $('t-tip').firstChild.nodeValue = num(AT50.tip * s, 1) + ' ';
    $('t-max').firstChild.nodeValue = num(AT50.max * s, 1) + ' ';
    $('t-vm').firstChild.nodeValue = num(AT50.vm * s, 1) + ' ';
    $('t-fos').textContent = num(AT50.fos / s, 2);
    var st = $('fea-status'); st.classList.toggle('over', over);
    st.querySelector('i').className = 'bi ' + (over ? 'bi-exclamation-triangle-fill' : 'bi-check-circle-fill');
    st.querySelector('span').textContent = over
      ? 'Over the limit: the peak shear in rib Body111 passes the balsa allowable.'
      : 'Every checked stress component is inside its allowable.';
    root.querySelectorAll('.fea-tabs [data-v]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === V)); });
    document.dispatchEvent(new CustomEvent('fea-speed', { detail: V }));
    if (live.fos) { live.fos.c.setAttribute('cx', live.fos.f.x(V)); live.fos.c.setAttribute('cy', live.fos.f.y(AT50.fos / s)); }
    ['defl', 'stress'].forEach(function (n) {
      var L = live[n]; if (L) L.p.setAttribute('d', path(L.data.map(function (p) { return [p[0], p[1] * s]; }), L.f));
    });
  }

  /* ---------- fixed charts ---------- */
  function drawShear() {
    var host = $('fea-shear');
    var f = frame(host, { label: 'Peak balsa shear stress in the two critical ribs at each speed, against the 2.10 megapascal allowable.', x: [0, 2], y: [0, 2.8], yt: [0, .5, 1, 1.5, 2, 2.5], xt: [[.5, SHEAR[0][0]], [1.5, SHEAR[1][0]]], h: 250, m: { l: 36, r: 16, t: 14, b: 28 } });
    var t = tip(host), bw = Math.min(24, f.W / 14), gap = Math.min(22, f.W / 22);
    SHEAR.forEach(function (g, gi) {
      g[1].forEach(function (v, i) {
        var x = f.x(gi + .5) + (i - 1) * (bw + gap) - bw / 2, y = f.y(v), b = f.y(0);
        el('path', { d: 'M' + x + ' ' + b + 'V' + (y + 4) + 'q0 -4 4 -4h' + (bw - 8) + 'q4 0 4 4V' + b + 'Z', fill: SPEED_COLORS[i] }, f.svg);
        // values near the limit line sit clear of it: just above the bar, or inside its tip
        var inside = v < ALLOW && f.y(v) - f.y(ALLOW) < 22;
        el('text', { x: x + bw / 2, y: inside ? y + 16 : y - 6, 'text-anchor': 'middle', 'class': 'strong', style: inside ? 'fill:#fff;font-size:11px' : '' }, f.svg, v.toFixed(2));
        var hit = el('rect', { x: x - gap / 2, y: f.m.t, width: bw + gap, height: b - f.m.t, fill: 'transparent' }, f.svg);
        hit.addEventListener('pointermove', function () { t.show(x + bw / 2, y - 14, v.toFixed(2) + ' MPa', g[0] + ' at ' + CASES[i] + ' m/s, ' + Math.round(v / ALLOW * 100) + '% of allowable'); });
        hit.addEventListener('pointerleave', t.hide);
      });
    });
    el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(ALLOW), y2: f.y(ALLOW), 'class': 'limit', 'pointer-events': 'none' }, f.svg);
    el('text', { x: f.m.l + 6, y: f.y(ALLOW) - 7 }, f.svg, f.W > 420 ? 'Allowable 2.10 MPa' : '2.10 limit');
  }
  function drawMesh() {
    var f = frame($('fea-mesh'), { label: 'Maximum von Mises stress at 27 metres per second against element count for four meshes. It levels off at 61.0 megapascals.', x: [50000, 250000], y: [57, 62], yt: [57, 58, 59, 60, 61, 62], xt: [[50000, '50k'], [100000, '100k'], [150000, '150k'], [200000, '200k'], [250000, '250k']], xl: 'Tet10 elements', h: 250, m: { l: 36, r: 20, t: 14, b: 40 } });
    var pts = MESH.map(function (r) { return [r[1], r[2], r[0]]; });
    el('path', { d: path(pts, f), 'class': 'line' }, f.svg);
    pts.forEach(function (p, i) {
      el('circle', { cx: f.x(p[0]), cy: f.y(p[1]), r: 4.5, 'class': 'dot' }, f.svg);
      var last = i === pts.length - 1;
      el('text', { x: f.x(p[0]) + (last ? 0 : 10), y: f.y(p[1]) + (last ? -12 : 16), 'text-anchor': last ? 'end' : 'start' }, f.svg, p[2]);
    });
    crosshair(f, function () { return pts; }, function (p) { return [num(p[1], 2) + ' MPa', p[2] + ', ' + p[0].toLocaleString('en-US') + ' elements']; });
  }

  function drawAll() {
    drawFos();
    var X = { x: [0, 842], xt: [[0, '0'], [200, '200'], [400, '400'], [600, '600'], [800, '800']], xl: 'Distance from the clamp (mm)' };
    spar('fea-defl', 'defl', DEFL, { x: X.x, xt: X.xt, xl: X.xl, y: [0, 35], yt: [0, 10, 20, 30], unit: 'mm', label: 'Upward spar deflection along the span at the selected airspeed.' });
    spar('fea-stress', 'stress', STRESS, { x: X.x, xt: X.xt, xl: X.xl, y: [-160, 5], yt: [0, -50, -100, -150], unit: 'MPa', label: 'Axial stress along the upper ledge of the main spar at the selected airspeed.' });
    drawShear(); drawMesh(); update();
  }
  slider.addEventListener('input', update);
  root.querySelectorAll('.fea-tabs [data-v]').forEach(function (b) {
    b.addEventListener('click', function () { if (raf) stop(); slider.value = b.dataset.v; update(); });
  });
  drawAll();
  var lastW = root.clientWidth, timer;
  new ResizeObserver(function () {
    if (root.clientWidth === lastW) return; lastW = root.clientWidth;
    clearTimeout(timer); timer = setTimeout(drawAll, 120);
  }).observe(root);

  /* Sweep: play the airspeed from 27 to 50 m/s */
  var play = $('fea-play'), raf = 0;
  function stop() { cancelAnimationFrame(raf); raf = 0; play.lastChild.nodeValue = ' Sweep'; play.firstChild.className = 'bi bi-play-fill'; }
  play.addEventListener('click', function () {
    if (raf) return stop();
    var from = V >= 50 ? 27 : V, t0 = performance.now(); play.lastChild.nodeValue = ' Pause'; play.firstChild.className = 'bi bi-pause-fill';
    (function step(t) {
      var v = Math.min(from + Math.max(t - t0, 0) / 1000 * 3.5, 50); slider.value = v; update();
      if (v < 50) raf = requestAnimationFrame(step); else stop();
    })(t0);
  });
  slider.addEventListener('pointerdown', function () { if (raf) stop(); });
})();

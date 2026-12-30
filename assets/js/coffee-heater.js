/* Live PID simulation for the coffee heater page. No libraries.
   Same equations and starting values as coffee_pid.m, integrated with fixed-step RK4 (0.25 s).
   With the original gains it gives the MATLAB results: 144 s rise, 72.9 C peak, 360 C first command. */
(function () {
  var root = document.getElementById('ch-lab');
  if (!root) return;
  var K = window.PlotKit, el = K.el, num = K.num, $ = function (id) { return document.getElementById(id); };
  var C = 1000, GB = 80 / 60, GC = 20 / 60, AIR = 20, TF = 1000, DT = .25, SKIP = 8;
  var OURS = { kp: 8, ki: .009, kd: 0, ref: 65, cap: 0 };

  function simulate(p) {
    var x = [AIR, 0, 0], cap = p.cap || Infinity, out = [], uMax = -1e9, peak = -1e9, rise = null, settle = 0, band = .02 * p.ref;
    function command(s) { var e = p.ref - s[0]; return p.kp * (p.ki * s[1] + e + p.kd * (e - s[2])); }
    function plate(v) { return p.cap ? Math.min(Math.max(v, AIR), cap) : v; } // a real plate cannot cool below the room
    function f(s) {
      var e = p.ref - s[0], v = command(s), u = plate(v), hold = p.cap && u !== v && (v - u) * e > 0; // stop integrating while limited
      return [(GB * (u - s[0]) + GC * (AIR - s[0])) / C, hold ? 0 : e, e - s[2]];
    }
    function step(s, k, h) { return [s[0] + k[0] * h, s[1] + k[1] * h, s[2] + k[2] * h]; }
    var n = Math.round(TF / DT);
    for (var i = 0; i <= n; i++) {
      var t = i * DT, u = plate(command(x));
      if (i % SKIP === 0 || i < 8) out.push([t, x[0], u]);
      if (u > uMax) uMax = u; if (x[0] > peak) peak = x[0];
      if (rise === null && x[0] >= p.ref) rise = t;
      if (Math.abs(x[0] - p.ref) > band) settle = t;
      var a = f(x), b = f(step(x, a, DT / 2)), c = f(step(x, b, DT / 2)), d = f(step(x, c, DT));
      x = x.map(function (v, j) { return v + DT / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j]); });
    }
    return { pts: out, uMax: uMax, peak: peak, rise: rise, settle: settle > TF - 1 ? null : settle, end: x[0] };
  }

  /* Closed-loop poles: (Cs + G) s (s + 1) + Gb Kp [ (s + Ki)(s + 1) + Kd s^2 ] = 0. The factor s + 1 cancels when Kd = 0. */
  function poles(p) {
    var G = GB + GC, g = GB * p.kp, c;
    if (!p.kd) {
      if (!p.ki) return [[-(G + g) / C, 0]];
      var b = (G + g) / C, q = b * b / 4 - g * p.ki / C;
      return q >= 0 ? [[-b / 2 + Math.sqrt(q), 0], [-b / 2 - Math.sqrt(q), 0]] : [[-b / 2, Math.sqrt(-q)], [-b / 2, -Math.sqrt(-q)]];
    }
    c = [(C + G + g * (1 + p.kd)) / C, (G + g * (1 + p.ki)) / C, g * p.ki / C]; // monic cubic
    var r = -c[0]; for (var i = 0; i < 60; i++) { var v = ((r + c[0]) * r + c[1]) * r + c[2], d = (3 * r + 2 * c[0]) * r + c[1]; r -= v / d; } // fast real pole by Newton
    var B = c[0] + r, D = c[1] + r * B, z = B * B / 4 - D, out = z >= 0 ? [[-B / 2 + Math.sqrt(z), 0], [-B / 2 - Math.sqrt(z), 0]] : [[-B / 2, Math.sqrt(-z)], [-B / 2, -Math.sqrt(-z)]];
    if (!p.ki) out = out.filter(function (q) { return Math.abs(q[0]) > 1e-9; });
    return out.concat([[r, 0]]);
  }

  var S = { kp: 8, ki: .009, kd: 0, ref: 65, cap: 0 }, base = simulate(OURS), now = base, ch = {}, time = 0, raf = 0;
  var IN = { kp: $('ch-kp'), ki: $('ch-ki'), kd: $('ch-kd'), ref: $('ch-ref'), cap: $('ch-cap') };

  function nice(max) { var s = [50, 100, 200, 500, 1000, 2000, 5000].filter(function (q) { return max / q <= 5; })[0] || 10000, t = []; for (var v = 0; v <= max * 1.02 + s * .3; v += s) t.push(v); return t; }

  function draw() {
    var X = { x: [0, TF], xt: [0, 200, 400, 600, 800, 1000], xl: 'Time (s)' };
    var hi = Math.max(80, Math.ceil(Math.max(now.peak, base.peak) / 20) * 20), yt = []; for (var v = 20; v <= hi; v += 20) yt.push(v);
    var f = K.frame($('ch-temp'), { x: X.x, xt: X.xt, xl: X.xl, y: [15, hi + 3], yt: yt, h: 300, label: 'Simulated coffee temperature against time for the selected gains, with our design for comparison.' });
    el('rect', { x: f.m.l, width: f.W - f.m.l - f.m.r, y: f.y(S.ref * 1.02), height: f.y(S.ref * .98) - f.y(S.ref * 1.02), fill: '#5eead4', opacity: .13 }, f.svg);
    el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(S.ref), y2: f.y(S.ref), 'class': 'limit' }, f.svg);
    el('path', { d: K.path(base.pts, f), 'class': 'ghost' }, f.svg);
    el('path', { d: K.path(now.pts, f), 'class': 'line hot' }, f.svg);
    ch.t = { f: f, dot: el('circle', { r: 6.5, 'class': 'now hot' }, f.svg) };
    K.hover(f, function () { return now.pts; }, function (p) { return [num(p[1], 1) + ' \u00b0C', 'coffee at ' + num(p[0], 0) + ' s']; });

    var u = function (r) { return r.pts.map(function (p) { return [p[0], p[2]]; }); }, top = nice(Math.max(now.uMax, base.uMax)), lo = Math.min(0, Math.min.apply(null, now.pts.map(function (p) { return p[2]; })));
    f = K.frame($('ch-plate'), { x: X.x, xt: X.xt, xl: X.xl, y: [lo, Math.max(top[top.length - 1], now.uMax, base.uMax)], yt: top, m: { l: 50, r: 16, t: 16, b: 42 }, label: 'Plate temperature command against time.' });
    if (S.cap) { el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(S.cap), y2: f.y(S.cap), 'class': 'limit' }, f.svg); }
    el('path', { d: K.path(u(base), f), 'class': 'ghost' }, f.svg); el('path', { d: K.path(u(now), f), 'class': 'line' }, f.svg);
    ch.u = { f: f, dot: el('circle', { r: 6.5, 'class': 'now' }, f.svg) };
    K.hover(f, function () { return u(now); }, function (p) { return [num(p[1], 0) + ' \u00b0C', 'plate at ' + num(p[0], 0) + ' s']; });

    var P = poles(S), Q = poles(OURS);
    f = K.frame($('ch-poles'), { x: [-.03, .005], xt: [-.03, -.02, -.01, 0], xd: 2, y: [-.02, .02], yt: [-.02, -.01, 0, .01, .02], yd: 2, xl: 'Real part (1/s)', m: { l: 50, r: 16, t: 16, b: 42 }, label: 'Closed-loop poles in the complex plane. Poles further left decay faster, poles further from the real axis oscillate more.' });
    el('rect', { x: f.x(0), y: f.m.t, width: f.x(.005) - f.x(0), height: f.H - f.m.b - f.m.t, fill: '#ff7a7a', opacity: .12 }, f.svg);
    el('line', { x1: f.x(0), x2: f.x(0), y1: f.m.t, y2: f.H - f.m.b, 'class': 'axis' }, f.svg); el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(0), y2: f.y(0), 'class': 'axis' }, f.svg);
    var cross = function (p, cls) { if (p[0] < -.03 || Math.abs(p[1]) > .02) return; var x = f.x(p[0]), y = f.y(p[1]); el('path', { d: 'M' + (x - 6) + ' ' + (y - 6) + 'l12 12m0 -12l-12 12', 'class': cls }, f.svg); };
    Q.forEach(function (p) { cross(p, 'pole old'); }); P.forEach(function (p) { cross(p, 'pole'); });
    var far = P.filter(function (p) { return p[0] < -.03; }).map(function (p) { return num(p[0], p[0] < -.1 ? 2 : 3); }), w = P.filter(function (p) { return p[1] > 0; })[0], text;
    if (w) { var wn = Math.hypot(w[0], w[1]); text = 'Damping ratio \u03b6 = ' + num(-w[0] / wn, 2) + ', natural frequency \u03c9\u2099 = ' + num(wn, 4) + ' rad/s.'; } else text = 'All poles are real, so the loop itself does not oscillate.';
    $('ch-poles-sub').textContent = text + (far.length ? ' Off the chart at s = ' + far.join(', ') + '.' : '');
    seek(time);
  }

  /* ---------- the mug ---------- */
  function mix(a, b, t) { t = Math.max(0, Math.min(1, t)); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function seek(t) {
    time = Math.max(0, Math.min(TF, t)); var a = now.pts, i = 0; while (i < a.length - 1 && a[i + 1][0] <= time) i++;
    var p = a[i], q = a[Math.min(i + 1, a.length - 1)], r = q[0] > p[0] ? (time - p[0]) / (q[0] - p[0]) : 0, T = p[1] + (q[1] - p[1]) * r, u = p[2] + (q[2] - p[2]) * r;
    $('mug-coffee').setAttribute('fill', mix([64, 42, 30], [196, 92, 34], (T - 20) / 60));
    var hot = (u - 40) / 300, glow = $('mug-plate'); glow.setAttribute('fill', mix([58, 66, 92], [255, 92, 40], hot)); $('mug-glow').setAttribute('opacity', Math.max(0, Math.min(.75, hot)).toFixed(2));
    $('mug-steam').setAttribute('opacity', Math.max(0, Math.min(.85, (T - 35) / 35)).toFixed(2));
    $('mug-t').textContent = num(T, 1) + ' \u00b0C'; $('mug-u').textContent = 'Plate ' + num(u, 0) + ' \u00b0C'; $('mug-time').textContent = 't = ' + num(time, 0) + ' s';
    if (ch.t) { ch.t.dot.setAttribute('cx', ch.t.f.x(time)); ch.t.dot.setAttribute('cy', ch.t.f.y(T)); ch.u.dot.setAttribute('cx', ch.u.f.x(time)); ch.u.dot.setAttribute('cy', ch.u.f.y(u)); }
    $('ch-time').value = time; $('ch-time').setAttribute('aria-valuetext', num(time, 0) + ' seconds');
  }

  function tile(id, v, d, unit) { var e = $(id); e.textContent = v === null ? '\u2013' : num(v, d); if (v !== null && unit) { var s = document.createElement('small'); s.textContent = ' ' + unit; e.appendChild(s); } }
  function update() {
    S = { kp: +IN.kp.value, ki: +IN.ki.value, kd: +IN.kd.value, ref: +IN.ref.value, cap: +IN.cap.value >= 400 ? 0 : +IN.cap.value };
    $('ch-kp-out').textContent = num(S.kp, 1); $('ch-ki-out').textContent = num(S.ki, 4); $('ch-kd-out').textContent = num(S.kd, 1); $('ch-ref-out').textContent = S.ref + ' \u00b0C'; $('ch-cap-out').textContent = S.cap ? S.cap + ' \u00b0C' : 'None';
    now = simulate(S);
    tile('ch-rise', now.rise, 0, 's'); tile('ch-settle', now.settle, 0, 's'); tile('ch-over', Math.max(0, now.peak - S.ref), 1, '\u00b0C'); tile('ch-peak', now.uMax, 0, '\u00b0C');
    var err = S.ref - now.end, msg, bad = false;
    if (now.rise === null && err > .02 * S.ref) { bad = true; msg = 'The coffee is still ' + num(err, 1) + ' \u00b0C short after 1000 s.' + (S.ki ? '' : ' Without integral action the heat lost through the cup leaves a permanent error.'); }
    else if (now.uMax > 400) { bad = true; msg = 'The controller asks for a ' + num(now.uMax, 0) + ' \u00b0C plate, far beyond what a mug warmer can do.'; }
    else if (now.settle === null) { bad = true; msg = 'The temperature has not settled within \u00b12% of the target after 1000 s.'; }
    else msg = 'Settles within \u00b12% of the target' + (now.peak - S.ref > .05 ? ', after overshooting by ' + num(now.peak - S.ref, 1) + ' \u00b0C.' : ' with no overshoot.');
    var st = $('ch-status'); st.classList.toggle('over', bad); st.querySelector('i').className = 'bi ' + (bad ? 'bi-exclamation-triangle-fill' : 'bi-check-circle-fill'); st.querySelector('span').textContent = msg;
    root.querySelectorAll('[data-kp]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.kp === S.kp && +b.dataset.ki === S.ki && +b.dataset.kd === S.kd && +b.dataset.cap === +IN.cap.value && S.ref === 65)); });
    draw();
  }
  var queued = false;
  Object.keys(IN).forEach(function (k) { IN[k].addEventListener('input', function () { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; update(); }); } }); });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kp]'); if (!b) return;
    ['kp', 'ki', 'kd', 'cap'].forEach(function (k) { IN[k].value = b.dataset[k]; }); IN.ref.value = 65; update();
  });

  /* ---------- playback, 1000 s in 12 s ---------- */
  var play = $('ch-play');
  function stop() { cancelAnimationFrame(raf); raf = 0; play.lastChild.nodeValue = ' Play'; play.firstChild.className = 'bi bi-play-fill'; }
  play.addEventListener('click', function () {
    if (raf) return stop(); if (time >= TF) time = 0; var last = performance.now(); play.lastChild.nodeValue = ' Pause'; play.firstChild.className = 'bi bi-pause-fill';
    raf = requestAnimationFrame(function go(t) { seek(time + Math.min(Math.max(t - last, 0), 100) / 12); last = t; if (time < TF) raf = requestAnimationFrame(go); else stop(); });
  });
  $('ch-time').addEventListener('input', function () { if (raf) stop(); seek(+this.value); });
  time = 144; update(); K.onWidth(root, draw);
})();

/* Small SVG chart helpers shared by the wind turbine and coffee heater pages. No libraries. */
window.PlotKit = (function () {
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function num(v, d) { return v.toFixed(d).replace('-', '\u2212'); }

  /* Grid and axes at the container's real width, so labels never shrink. */
  function frame(host, o) {
    var W = Math.max(host.clientWidth, 240), H = o.h || 250, m = o.m || { l: 44, r: 16, t: 16, b: 42 };
    host.textContent = '';
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': o.label }, host);
    var x = function (v) { return m.l + (v - o.x[0]) / (o.x[1] - o.x[0]) * (W - m.l - m.r); };
    var y = function (v) { return H - m.b - (v - o.y[0]) / (o.y[1] - o.y[0]) * (H - m.t - m.b); };
    var f = { svg: svg, x: x, y: y, W: W, H: H, m: m, host: host, o: o };
    f.gy = el('g', {}, svg); yTicks(f, o.yt);
    o.xt.forEach(function (t) { el('text', { x: x(t), y: H - m.b + 18, 'text-anchor': 'middle' }, svg, num(t, o.xd || 0)); });
    el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, 'class': 'axis' }, svg);
    el('text', { x: (m.l + W - m.r) / 2, y: H - 5, 'text-anchor': 'middle' }, svg, o.xl);
    return f;
  }
  function yTicks(f, ticks) {
    f.gy.textContent = '';
    ticks.forEach(function (t) {
      el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.y(t), y2: f.y(t), 'class': 'grid' }, f.gy);
      el('text', { x: f.m.l - 8, y: f.y(t) + 4, 'text-anchor': 'end' }, f.gy, num(t, f.o.yd || 0));
    });
  }
  function path(pts, f) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + f.x(p[0]).toFixed(1) + ' ' + f.y(p[1]).toFixed(1); }).join('');
  }
  /* Pointer readout. get() gives [[x, y, ...]]; snaps to the nearest x, or the nearest point when o.near is set. */
  function hover(f, get, fmt, near) {
    var t = document.createElement('div'); t.className = 'fea-tip'; t.hidden = true; f.host.appendChild(t);
    var hair = el('line', { y1: f.m.t, y2: f.H - f.m.b, 'class': 'hair', visibility: 'hidden' }, f.svg);
    var dot = el('circle', { r: 5, 'class': 'dot', visibility: 'hidden' }, f.svg);
    var hit = el('rect', { x: f.m.l - 8, y: 0, width: f.W - f.m.l - f.m.r + 16, height: f.H - f.m.b, fill: 'transparent' }, f.svg);
    function hide() { hair.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); t.hidden = true; }
    hit.addEventListener('pointermove', function (e) {
      var b = f.svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top, best = null, d = 1e9;
      get().forEach(function (p) { var q = near ? Math.hypot(f.x(p[0]) - px, f.y(p[1]) - py) : Math.abs(f.x(p[0]) - px); if (q < d) { d = q; best = p; } });
      if (!best) return hide();
      var bx = f.x(best[0]), by = f.y(best[1]), s = fmt(best);
      hair.setAttribute('x1', bx); hair.setAttribute('x2', bx); hair.setAttribute('visibility', near ? 'hidden' : 'visible');
      dot.setAttribute('cx', bx); dot.setAttribute('cy', by); dot.setAttribute('visibility', 'visible');
      t.textContent = ''; var s1 = document.createElement('b'); s1.textContent = s[0]; t.appendChild(s1); t.appendChild(document.createTextNode(s[1])); t.hidden = false;
      var half = t.offsetWidth / 2;
      t.style.left = Math.min(Math.max(bx, half), f.host.clientWidth - half) + 'px'; t.style.top = Math.max(by, t.offsetHeight + 4) + 'px';
    });
    hit.addEventListener('pointerleave', hide);
  }
  /* Redraw when the width changes. */
  function onWidth(root, draw) {
    var last = root.clientWidth, timer;
    new ResizeObserver(function () {
      if (root.clientWidth === last) return; last = root.clientWidth;
      clearTimeout(timer); timer = setTimeout(draw, 120);
    }).observe(root);
  }
  return { el: el, num: num, frame: frame, yTicks: yTicks, path: path, hover: hover, onWidth: onWidth };
})();

/* Copy buttons on code blocks */
document.querySelectorAll('.lab-code').forEach(function (box) {
  var b = box.querySelector('button'), pre = box.querySelector('pre');
  if (!b || !pre) return;
  b.addEventListener('click', function () {
    navigator.clipboard.writeText(pre.textContent).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Copy failed'; });
    setTimeout(function () { b.textContent = 'Copy'; }, 1600);
  });
});

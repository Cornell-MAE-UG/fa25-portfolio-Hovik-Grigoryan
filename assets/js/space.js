/* Space theme interactions: starfield, scroll effects, reveal, card tilt,
   section headings + table of contents, image lightbox. No dependencies. */
(function () {
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Starfield (3 parallax layers, twinkle, shooting stars) ---------- */
  var canvas = document.getElementById('starfield');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d'), stars = [], meteors = [], w, h, dpr;
    var mouseX = 0, mouseY = 0, tx = 0, ty = 0, scrollY = window.scrollY;
    var palette = ['255,255,255', '200,215,255', '170,240,230', '255,225,200'];
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(w * h / 2600);
      stars = [];
      for (var i = 0; i < n; i++) {
        var z = Math.random();
        stars.push({ x: Math.random() * w, y: Math.random() * h, z: z,
          r: z * 1.3 + 0.25, a: 0.35 + z * 0.6, tw: Math.random() * Math.PI * 2,
          ts: 0.005 + Math.random() * 0.02, c: palette[(Math.random() * palette.length) | 0] });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      tx += (mouseX - tx) * 0.04; ty += (mouseY - ty) * 0.04;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.tw += s.ts;
        var px = s.x + tx * s.z * 18;
        var py = ((s.y - scrollY * s.z * 0.25 + ty * s.z * 18) % h + h) % h;
        var a = s.a * (0.65 + 0.35 * Math.sin(s.tw));
        ctx.beginPath(); ctx.arc(px, py, s.r, 0, 6.283);
        ctx.fillStyle = 'rgba(' + s.c + ',' + a + ')'; ctx.fill();
        if (s.r > 1.35) { // diffraction glow on the brightest stars
          ctx.beginPath(); ctx.arc(px, py, s.r * 3.5, 0, 6.283);
          ctx.fillStyle = 'rgba(' + s.c + ',' + a * 0.08 + ')'; ctx.fill();
        }
      }
      if (!reduce && Math.random() < 0.004 && meteors.length < 2) {
        meteors.push({ x: Math.random() * w * 0.8 + w * 0.2, y: Math.random() * h * 0.4, vx: -(6 + Math.random() * 5), vy: 2.5 + Math.random() * 2, life: 1 });
      }
      for (var j = meteors.length - 1; j >= 0; j--) {
        var m = meteors[j];
        var g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 12, m.y - m.vy * 12);
        g.addColorStop(0, 'rgba(255,255,255,' + m.life + ')'); g.addColorStop(1, 'rgba(94,234,212,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath();
        ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 12, m.y - m.vy * 12); ctx.stroke();
        m.x += m.vx; m.y += m.vy; m.life -= 0.012;
        if (m.life <= 0) meteors.splice(j, 1);
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    }
    var raf;
    resize(); draw();
    window.addEventListener('resize', function () { resize(); if (reduce) draw(); });
    window.addEventListener('mousemove', function (e) { mouseX = e.clientX / w - 0.5; mouseY = e.clientY / h - 0.5; }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (reduce) return;
      if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(draw);
    });
  }

  /* ---------- Header shadow + scroll progress ---------- */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.scroll-progress span');
  function onScroll() {
    scrollY = window.scrollY;
    if (header) header.classList.toggle('scrolled', scrollY > 10);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--p', max > 0 ? Math.min(scrollY / max, 1) : 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Section headings (bold one-line paragraphs) + TOC ---------- */
  var body = document.querySelector('.project-body');
  var toc = document.getElementById('toc');
  if (body) {
    var heads = [];
    body.querySelectorAll(':scope > p').forEach(function (p) {
      if (p.children.length === 1 && p.firstElementChild.tagName === 'STRONG' &&
          p.textContent.trim() === p.firstElementChild.textContent.trim() && p.textContent.trim().length < 80 &&
          !p.classList.contains('tech-line')) {
        p.classList.add('section-title');
        p.id = p.id || 'sec-' + p.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        heads.push(p);
      }
    });
    var layout = body.parentElement;
    if (toc && heads.length >= 3) {
      toc.innerHTML = '<i class="bi bi-compass toc-icon" aria-hidden="true"></i>';
      heads.forEach(function (hd) {
        var a = document.createElement('a'); a.href = '#' + hd.id; a.textContent = hd.textContent.trim(); toc.appendChild(a);
      });
      var links = toc.querySelectorAll('a');
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) links.forEach(function (l) { l.classList.toggle('current', l.getAttribute('href') === '#' + en.target.id); });
        });
      }, { rootMargin: '-20% 0px -70% 0px' });
      heads.forEach(function (hd) { spy.observe(hd); });
    } else if (layout) { layout.classList.add('no-toc'); }
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('in'); }); }

  /* ---------- 3D tilt + glare on project cards ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.card-link').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 8).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (x * 100) + '%'); card.style.setProperty('--my', (y * 100) + '%');
      });
      card.addEventListener('mouseleave', function () { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- Lightbox for content images ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img');
    document.querySelectorAll('.project-body img').forEach(function (img) {
      if (img.closest('a')) return; // keep linked images (e.g. video thumbnails) as links
      img.addEventListener('click', function () {
        lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
        lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
      });
    });
    function close() { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); }
    lb.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }
})();

/* Roman telescope hero: gentle mouse parallax tilt */
(function () {
  var hero = document.getElementById('roman-hero');
  if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(hover: hover)').matches) return;
  var frame = hero.querySelector('.roman-frame');
  window.addEventListener('mousemove', function (e) {
    var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
    frame.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
    frame.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
  }, { passive: true });
})();
/* Space theme interactions: starfield, scroll effects, card tilt,
   section headings + table of contents, image lightbox. No dependencies. */
(function () {
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Starfield ----------
     Stars are painted ONCE (and again only on resize). Motion comes from cheap
     compositor-only effects: a CSS transform for mouse parallax, a few CSS
     twinkling stars, and an occasional CSS shooting star. Nothing redraws per frame. */
  var bg = document.querySelector('.space-bg');
  var canvas = document.getElementById('starfield');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var palette = ['255,255,255', '200,215,255', '170,240,230', '255,225,200'];
    var paint = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(Math.round(w * h / 2600), 700);
      for (var i = 0; i < n; i++) {
        var z = Math.random(), x = Math.random() * w, y = Math.random() * h, r = z * 1.3 + 0.25;
        var c = palette[(Math.random() * palette.length) | 0], a = 0.3 + z * 0.6;
        if (r > 1.35) { ctx.beginPath(); ctx.arc(x, y, r * 3.5, 0, 6.283); ctx.fillStyle = 'rgba(' + c + ',' + (a * 0.08) + ')'; ctx.fill(); }
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = 'rgba(' + c + ',' + a + ')'; ctx.fill();
      }
    };
    paint();
    var lastW = window.innerWidth, rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (Math.abs(window.innerWidth - lastW) > 40) { lastW = window.innerWidth; paint(); } }, 250);
    });

    if (!reduce && bg) {
      // twinkling stars (opacity animation only)
      for (var t = 0; t < 28; t++) {
        var s = document.createElement('span'); s.className = 'twinkle';
        s.style.left = (Math.random() * 100) + '%'; s.style.top = (Math.random() * 100) + '%';
        s.style.setProperty('--t', (2.5 + Math.random() * 4).toFixed(2) + 's');
        s.style.setProperty('--d', (-Math.random() * 6).toFixed(2) + 's');
        bg.appendChild(s);
      }
      // occasional shooting star
      var shoot = function () {
        if (!document.hidden) {
          var m = document.createElement('span'); m.className = 'meteor';
          m.style.left = (35 + Math.random() * 60) + '%'; m.style.top = (Math.random() * 40) + '%';
          m.style.setProperty('--a', (145 + Math.random() * 25).toFixed(0) + 'deg');
          bg.appendChild(m); setTimeout(function () { m.remove(); }, 1300);
        }
        setTimeout(shoot, 6000 + Math.random() * 9000);
      };
      setTimeout(shoot, 3000);
      // mouse parallax: one transform update per frame at most
      if (window.matchMedia('(hover: hover)').matches) {
        var px = 0, py = 0, queued = false;
        window.addEventListener('mousemove', function (e) {
          px = e.clientX / window.innerWidth - 0.5; py = e.clientY / window.innerHeight - 0.5;
          if (!queued) { queued = true; requestAnimationFrame(function () {
            canvas.style.setProperty('--sx', (px * -18).toFixed(1) + 'px');
            canvas.style.setProperty('--sy', (py * -18).toFixed(1) + 'px');
            queued = false; }); }
        }, { passive: true });
      }
    }
  }

  /* ---------- Header shadow + scroll progress ---------- */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.scroll-progress span');
  var scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return; scrollQueued = true;
    requestAnimationFrame(updateScroll);
  }
  function updateScroll() {
    scrollQueued = false;
    var scrollY = window.scrollY;
    if (header) header.classList.toggle('scrolled', scrollY > 10);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--p', max > 0 ? Math.min(scrollY / max, 1) : 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); updateScroll();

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

  /* ---------- 3D tilt + glare on project cards ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.card-link').forEach(function (card) {
      var ev = null, q = false;
      card.addEventListener('mousemove', function (e) {
        ev = e; if (q) return; q = true;
        requestAnimationFrame(function () {
          q = false;
          var r = card.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
          card.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
          card.style.setProperty('--rx', ((0.5 - y) * 8).toFixed(2) + 'deg');
          card.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        });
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
  var mx = 0, my = 0, q = false;
  window.addEventListener('mousemove', function (e) {
    mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5;
    if (q) return; q = true;
    requestAnimationFrame(function () {
      q = false;
      frame.style.setProperty('--ry', (mx * 10).toFixed(2) + 'deg');
      frame.style.setProperty('--rx', (-my * 8).toFixed(2) + 'deg');
    });
  }, { passive: true });
})();
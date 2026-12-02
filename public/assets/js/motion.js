// Motion utilities shared by every page (site público + painel interno).
// Scroll-reveal, staggered entrances and animated counters, all driven by
// IntersectionObserver so nothing costs anything until it's on screen.
// Fully inert when the visitor has "reduce motion" turned on.

(function () {
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function applyStagger() {
    document.querySelectorAll('[data-stagger]').forEach(function (group) {
      var step = parseInt(group.getAttribute('data-stagger'), 10) || 70;
      Array.prototype.forEach.call(group.children, function (child, i) {
        child.style.setProperty('--reveal-delay', i * step + 'ms');
      });
    });
  }

  function animateCount(el) {
    var to = parseFloat(el.getAttribute('data-count-to'));
    if (isNaN(to)) return;
    var decimals = (el.getAttribute('data-count-decimals') || '0') | 0;
    var suffix = el.getAttribute('data-count-suffix') || '';
    var prefix = el.getAttribute('data-count-prefix') || '';
    if (prefersReduced) {
      el.textContent = prefix + to.toFixed(decimals) + suffix;
      return;
    }
    var duration = 1100;
    var start = null;
    function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
    function step(ts) {
      if (!start) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var value = to * easeOutExpo(progress);
      el.textContent = prefix + value.toFixed(decimals) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function initObserver() {
    var revealEls = document.querySelectorAll('.reveal, .reveal-pop');
    var countEls = document.querySelectorAll('[data-count-to]');

    if (prefersReduced) {
      revealEls.forEach(function (el) { el.classList.add('in-view'); });
      countEls.forEach(animateCount);
      return;
    }

    if (!('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('in-view'); });
      countEls.forEach(animateCount);
      return;
    }

    var io = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in-view');
          if (entry.target.hasAttribute('data-count-to')) animateCount(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );

    revealEls.forEach(function (el) { io.observe(el); });
    countEls.forEach(function (el) {
      if (!el.classList.contains('reveal') && !el.classList.contains('reveal-pop')) io.observe(el);
    });
  }

  // Cenário de fundo (.bg-scene, páginas públicas): os blobs já se movem
  // sozinhos via @keyframes no CSS; aqui só adicionamos uma leve resposta
  // ao mouse (desktop) e ao scroll, aplicada ao contêiner como um todo, pra
  // não brigar com as animações de transform de cada blob individualmente.
  function initBgScene() {
    if (prefersReduced) return;
    var scene = document.querySelector('.bg-scene');
    if (!scene || !scene.children.length) return;

    var hasFinePointer = window.matchMedia &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var mx = 0, my = 0, ticking = false;

    function apply() {
      var scrollY = window.scrollY || window.pageYOffset || 0;
      var sy = Math.min(scrollY * 0.04, 40) * -1;
      scene.style.transform = 'translate3d(' + mx.toFixed(1) + 'px, ' + (my + sy).toFixed(1) + 'px, 0)';
      ticking = false;
    }
    function requestTick() {
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    }

    if (hasFinePointer) {
      window.addEventListener('pointermove', function (e) {
        mx = (e.clientX / window.innerWidth - 0.5) * 36;
        my = (e.clientY / window.innerHeight - 0.5) * 24;
        requestTick();
      }, { passive: true });
    }
    window.addEventListener('scroll', requestTick, { passive: true });
  }

  // Vídeo ambiente do hero (portfólio): injeta a fonte só quando compensa —
  // tela grande o bastante, sem "reduce motion" e sem Save-Data ativo. No
  // mobile e em conexões lentas fica só a foto estática (já no <img> ao
  // lado), que é bem mais leve.
  function initHeroVideo() {
    if (prefersReduced) return;
    var video = document.querySelector('.hero-ambient-video');
    if (!video) return;

    var isLargeEnough = window.matchMedia && window.matchMedia('(min-width: 760px)').matches;
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    var dataSaverOrSlow = conn && (conn.saveData || /^(slow-2g|2g)$/.test(conn.effectiveType || ''));
    if (!isLargeEnough || dataSaverOrSlow) return;

    var source = document.createElement('source');
    source.src = 'https://videos.pexels.com/video-files/35728942/15142718_1920_1080_30fps.mp4';
    source.type = 'video/mp4';
    video.appendChild(source);
    video.addEventListener('playing', function () {
      video.classList.add('is-playing');
    });
    video.load();
    var playAttempt = video.play();
    if (playAttempt && playAttempt.catch) playAttempt.catch(function () {});
  }

  function initStickyCta() {
    var bar = document.querySelector('.sticky-cta');
    var hero = document.querySelector('.hero');
    if (!bar) return;
    if (!hero) {
      bar.classList.add('visible');
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          bar.classList.toggle('visible', !entry.isIntersecting);
        });
      },
      { threshold: 0 }
    );
    io.observe(hero);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }

  function ready() {
    applyStagger();
    initObserver();
    initStickyCta();
    initBgScene();
    initHeroVideo();
  }

  // Expose a tiny API so page scripts can re-scan after injecting content
  // fetched from the API (service cards, reviews, etc. render async).
  window.motion = {
    refresh: function () {
      applyStagger();
      initObserver();
    },
  };
})();

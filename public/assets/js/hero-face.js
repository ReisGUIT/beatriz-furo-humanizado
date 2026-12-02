// Hero 3D do portfólio: o rosto gira conforme a página rola e cada
// piercing é "mapeado" (mira que trava no ponto) e depois colocado
// (joia desenhada exatamente no ponto rastreado em hero-points.js).
//
// Como funciona:
// 1. Carrega o vídeo licenciado (Pexels) com CORS e, em segundo plano,
//    extrai os 116 quadros do trecho do giro para JPEGs em memória
//    (primeiro de 8 em 8, depois preenche os intervalos) — assim a
//    rolagem já responde antes de tudo terminar.
// 2. A rolagem dentro de .hero3d vira um índice de quadro (com inércia
//    suave); o quadro é desenhado no canvas e a camada SVG/HTML por cima
//    posiciona mira, joia, linha e etiqueta de cada piercing.
// 3. Tudo é determinístico pela posição do scroll: rolar de volta
//    "desfaz" a animação.
// No celular, no Safari/iPhone e com economia de dados, em vez do vídeo
// são usados os 116 quadros já prontos em /assets/hero/ (WebP, ~1,8 MB),
// que não dependem de autoplay, CORS nem do modo de pouca energia do iOS.
// O mesmo vale se o vídeo falhar no computador.
// Só sem JS ou se nem os quadros carregarem a seção vira uma composição
// estática (giro já completo, todos os piercings no lugar).

(function () {
  var DATA = window.HERO_POINTS;
  var section = document.getElementById('hero3d');
  if (!DATA || !section) return;

  var stage = document.getElementById('hero-stage');
  var canvas = document.getElementById('hero-canvas');
  var overlay = document.getElementById('hero-overlay');
  var tagLayer = document.getElementById('hero-tags');
  var progressBar = section.querySelector('.hero3d-progress span');
  var listItems = Array.prototype.slice.call(section.querySelectorAll('[data-pierce]'));
  var ctx = canvas.getContext('2d');

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isSmall = window.matchMedia && window.matchMedia('(max-width: 959px)').matches;
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var saveData = !!(conn && (conn.saveData || /^(slow-2g|2g)$/.test(conn.effectiveType || '')));
  var ua = navigator.userAgent || '';
  var isAppleWebKit = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
  var useFrames = isSmall || saveData || isAppleWebKit;
  var FRAMES_URL = '/assets/hero/f';

  var N = DATA.frames;
  var LAST = N - 1;
  var STATIC_FRAME = 104; // pose usada na versão estática: ¾ de perfil, tudo visível

  // Ordem, posição no giro (quadro em que a joia entra) e para onde vai
  // a etiqueta (fração da largura/altura do palco, a partir do ponto).
  var PIERCINGS = [
    { key: 'nostril', name: 'Nostril', heal: 'cicatriza em 2 a 4 meses', at: 18, tag: [-0.32, -0.12], kind: 'gem' },
    { key: 'septo', name: 'Septo', heal: 'cicatriza em 6 a 8 semanas', at: 34, tag: [-0.32, 0.11], kind: 'septum' },
    { key: 'lobulo', name: 'Lóbulo', heal: 'cicatriza em 6 a 8 semanas', at: 64, tag: [0.16, 0.11], kind: 'crystal' },
    { key: 'tragus', name: 'Tragus', heal: 'cicatriza em 4 a 9 meses', at: 82, tag: [0.22, 0.0], kind: 'ball' },
    { key: 'helix', name: 'Hélix', heal: 'cicatriza em 3 a 6 meses', at: 99, tag: [0.15, -0.11], kind: 'hoop' },
  ];
  var LOCK = 16; // quadros que a mira leva para travar no ponto

  // ---------- helpers ----------
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function popScale(t) { // 0→1 com leve "overshoot", como uma joia encaixando
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    var c1 = 1.9, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function pointAt(key, f) {
    var arr = DATA.pts[key];
    var i = Math.floor(f), j = Math.min(i + 1, LAST), k = f - i;
    var a = arr[clamp(i, 0, LAST)], b = arr[j];
    if (!a && !b) return null;
    if (!a) return k > 0.5 ? b : null;
    if (!b) return a;
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  }
  function svg(tag, attrs, parent) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  // ---------- camada de joias / miras ----------
  var W = 0, H = 0;
  var parts = {};

  function buildOverlay() {
    overlay.innerHTML = '';
    var defs = svg('defs', {}, overlay);
    var g1 = svg('radialGradient', { id: 'pjGold', cx: '35%', cy: '30%', r: '75%' }, defs);
    [['0%', '#fff8dc'], ['35%', '#f4d27e'], ['72%', '#c69234'], ['100%', '#7d5212']].forEach(function (s) { svg('stop', { offset: s[0], 'stop-color': s[1] }, g1); });
    var g2 = svg('linearGradient', { id: 'pjRing', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
    [['0%', '#fff1c2'], ['40%', '#e0ae52'], ['70%', '#9a6619'], ['100%', '#f3d58f']].forEach(function (s) { svg('stop', { offset: s[0], 'stop-color': s[1] }, g2); });
    var g3 = svg('radialGradient', { id: 'pjGem', cx: '38%', cy: '32%', r: '70%' }, defs);
    [['0%', '#ffffff'], ['35%', '#ffe3f0'], ['70%', '#f08cba'], ['100%', '#b23c72']].forEach(function (s) { svg('stop', { offset: s[0], 'stop-color': s[1] }, g3); });

    PIERCINGS.forEach(function (p) {
      var root = svg('g', { class: 'pj pj-' + p.key }, overlay);
      var line = svg('line', { class: 'pj-line' }, root);
      var bracket = svg('g', { class: 'pj-bracket' }, root);
      svg('path', { class: 'pj-bracket-path' }, bracket);
      svg('circle', { class: 'pj-bracket-dot', r: 2 }, bracket);
      var burst = svg('g', { class: 'pj-burst' }, root);
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        svg('line', { x1: Math.cos(a) * 0.55, y1: Math.sin(a) * 0.55, x2: Math.cos(a), y2: Math.sin(a) }, burst);
      }
      var jewel = svg('g', { class: 'pj-jewel' }, root);
      drawJewel(jewel, p.kind);

      var tag = document.createElement('div');
      tag.className = 'pt-tag pt-tag-' + (p.tag[0] < 0 ? 'left' : 'right');
      tag.innerHTML = '<strong>' + p.name + '</strong><span>' + p.heal + '</span>';
      var hud = document.createElement('div');
      hud.className = 'pt-hud';
      hud.textContent = 'mapeando ' + p.name.toLowerCase();
      tagLayer.appendChild(tag);
      tagLayer.appendChild(hud);
      parts[p.key] = { root: root, line: line, bracket: bracket, bpath: bracket.firstChild, burst: burst, jewel: jewel, tag: tag, hud: hud };
    });
  }

  // Joias desenhadas em unidades de "1 = 1% da largura do palco";
  // a escala real é aplicada no transform a cada quadro.
  function drawJewel(g, kind) {
    if (kind === 'gem' || kind === 'crystal') {
      var r = kind === 'gem' ? 0.82 : 0.95;
      svg('circle', { r: r + 0.22, fill: 'url(#pjGold)' }, g);
      svg('circle', { r: r, fill: 'url(#pjGem)' }, g);
      svg('path', { d: 'M' + (-r * 0.55) + ' 0 L0 ' + (-r * 0.55) + ' L' + (r * 0.55) + ' 0 L0 ' + (r * 0.55) + ' Z', fill: 'rgba(255,255,255,.35)' }, g);
      svg('circle', { cx: -r * 0.35, cy: -r * 0.38, r: r * 0.22, fill: '#fff' }, g);
    } else if (kind === 'ball') {
      svg('circle', { r: 0.68, fill: 'url(#pjGold)' }, g);
      svg('circle', { cx: -0.22, cy: -0.25, r: 0.18, fill: 'rgba(255,255,255,.9)' }, g);
    } else if (kind === 'septum') {
      // argola que aparece pendurada abaixo do septo
      svg('path', { d: 'M -1.05 0.35 A 1.15 1.15 0 1 0 1.05 0.35', fill: 'none', stroke: 'url(#pjRing)', 'stroke-width': 0.38, 'stroke-linecap': 'round' }, g);
      svg('circle', { cx: 0, cy: 1.47, r: 0.3, fill: 'url(#pjGold)' }, g);
    } else if (kind === 'hoop') {
      // argolinha abraçando a borda da hélix
      svg('ellipse', { cx: 0.35, cy: 0.1, rx: 1.15, ry: 1.3, fill: 'none', stroke: 'url(#pjRing)', 'stroke-width': 0.34, transform: 'rotate(-25)' }, g);
      svg('circle', { cx: -0.55, cy: -0.95, r: 0.26, fill: 'url(#pjGold)' }, g);
    }
  }

  // ---------- atualização por quadro ----------
  function updateOverlay(f, staticMode) {
    var unit = W / 100; // 1% da largura do palco
    var activeKey = null;
    var yaw = clamp(f / 100, 0, 1); // 0 = de frente, 1 = de perfil
    // no celular só a etiqueta do último piercing colocado fica visível
    var lastPlaced = null;
    PIERCINGS.forEach(function (p) { if (staticMode || f - p.at >= 0) lastPlaced = p.key; });

    PIERCINGS.forEach(function (p, idx) {
      var el = parts[p.key];
      var pt = pointAt(p.key, f);
      var d = staticMode ? 99 : f - p.at;

      if (!pt) {
        el.root.style.opacity = 0;
        el.tag.style.opacity = 0;
        el.hud.style.opacity = 0;
        setItem(idx, 'idle');
        return;
      }
      el.root.style.opacity = 1;
      var x = pt[0] * W, y = pt[1] * H;

      // mira
      var lockT = smooth(-LOCK, 0, d);
      var bOp = d < 0 ? smooth(-LOCK, -LOCK + 5, d) : 1 - smooth(0, 6, d);
      var size = lerp(W * 0.2, W * 0.055, easeOut(lockT));
      var rot = lerp(18, 0, easeOut(lockT));
      var drift = (1 - lockT) * W * 0.04; // chega "procurando" de cima
      var s2 = size / 2, c = size * 0.28;
      el.bpath.setAttribute('d',
        'M' + -s2 + ' ' + (-s2 + c) + 'V' + -s2 + 'H' + (-s2 + c) +
        'M' + (s2 - c) + ' ' + -s2 + 'H' + s2 + 'V' + (-s2 + c) +
        'M' + s2 + ' ' + (s2 - c) + 'V' + s2 + 'H' + (s2 - c) +
        'M' + (-s2 + c) + ' ' + s2 + 'H' + -s2 + 'V' + (s2 - c));
      el.bracket.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + (y - drift).toFixed(1) + ') rotate(' + rot.toFixed(1) + ')');
      el.bracket.style.opacity = bOp.toFixed(3);

      // HUD "mapeando …"
      var hudOp = d < 0 ? smooth(-LOCK + 3, -LOCK + 7, d) * (1 - smooth(-1, 1, d)) : 0;
      el.hud.style.opacity = hudOp.toFixed(3);
      var hudX = clamp(x - s2, 4, W - (el.hud.offsetWidth || 120) - 4);
      el.hud.style.transform = 'translate(' + hudX.toFixed(1) + 'px,' + (y - drift - s2 - 20).toFixed(1) + 'px)';

      // brilho no encaixe
      var burstT = clamp(d / 5, 0, 1);
      var burstOp = d >= 0 && d < 5 ? 1 - burstT : 0;
      var burstR = lerp(unit * 1.2, unit * 3.4, easeOut(burstT));
      el.burst.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + burstR.toFixed(2) + ')');
      el.burst.style.opacity = burstOp.toFixed(3);

      // joia
      var js = staticMode ? 1 : popScale(clamp(d / 5, 0, 1));
      // a argola do septo é vista de frente no começo e de lado no perfil
      var sx = p.kind === 'septum' ? lerp(1, 0.42, yaw) : 1;
      el.jewel.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + (js * unit * sx).toFixed(3) + ' ' + (js * unit).toFixed(3) + ')');
      el.jewel.style.opacity = d >= 0 ? 1 : 0;

      // etiqueta + linha
      var tagT = staticMode ? 1 : easeOut(clamp((d - 1) / 7, 0, 1));
      var tx = x + p.tag[0] * W * tagT, ty = y + p.tag[1] * H * tagT;
      // a etiqueta nunca sai do palco (não invade o texto nem os números)
      var tagW = el.tag.offsetWidth || 120;
      tx = p.tag[0] < 0 ? clamp(tx, tagW + 8, Math.max(tagW + 8, x - 10)) : clamp(tx, Math.min(x + 10, W - tagW - 8), W - tagW - 8);
      if (isSmall && p.key !== lastPlaced) tagT = 0;
      el.tag.style.opacity = tagT.toFixed(3);
      el.tag.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)';
      el.line.setAttribute('x1', x.toFixed(1));
      el.line.setAttribute('y1', y.toFixed(1));
      el.line.setAttribute('x2', tx.toFixed(1));
      el.line.setAttribute('y2', ty.toFixed(1));
      el.line.style.opacity = (tagT * 0.9).toFixed(3);

      var state = d >= 0 ? 'done' : d >= -LOCK ? 'scanning' : 'idle';
      if (state !== 'idle') activeKey = p.key;
      setItem(idx, state);
    });

    listItems.forEach(function (li) { li.classList.toggle('is-current', li.getAttribute('data-pierce') === activeKey); });
  }

  var itemStates = [];
  function setItem(idx, state) {
    if (itemStates[idx] === state) return;
    itemStates[idx] = state;
    var li = listItems[idx];
    if (!li) return;
    li.classList.toggle('is-done', state === 'done');
    li.classList.toggle('is-scanning', state === 'scanning');
  }

  // ---------- quadros do vídeo ----------
  var video = null;
  var crop = null;
  var blobs = new Array(N);
  var bitmaps = new Map();
  var decoding = {};
  var lastDrawn = -1;

  function frameTime(i) { return DATA.t0 + i / DATA.fps; }

  function seek(t) {
    return new Promise(function (resolve) {
      var done = false;
      function finish() { if (done) return; done = true; video.removeEventListener('seeked', finish); resolve(); }
      video.addEventListener('seeked', finish);
      video.currentTime = t;
      setTimeout(finish, 4000);
    });
  }

  function drawSource(src) {
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  }

  function drawFromVideo() {
    ctx.save();
    try { ctx.filter = FILTER; } catch (e) {}
    ctx.drawImage(video, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  var FILTER = 'brightness(1.07) contrast(1.03) saturate(0.97)';
  var work = null, wctx = null;

  function captureCurrent(i) {
    if (!work) {
      var outH = Math.min(crop.h, 1080);
      var outW = Math.round(outH * DATA.crop);
      if (typeof OffscreenCanvas !== 'undefined') work = new OffscreenCanvas(outW, outH);
      else { work = document.createElement('canvas'); work.width = outW; work.height = outH; }
      wctx = work.getContext('2d');
      try { wctx.filter = FILTER; } catch (e) {}
    }
    wctx.drawImage(video, crop.x, crop.y, crop.w, crop.h, 0, 0, work.width, work.height);
    var p = work.convertToBlob
      ? work.convertToBlob({ type: 'image/jpeg', quality: 0.86 })
      : new Promise(function (r) { work.toBlob(r, 'image/jpeg', 0.86); });
    return p.then(function (b) { blobs[i] = b; });
  }

  function getBitmap(i) {
    if (bitmaps.has(i)) {
      var bm = bitmaps.get(i);
      bitmaps.delete(i); bitmaps.set(i, bm); // LRU: volta pro fim
      return bm;
    }
    if (blobs[i] && !decoding[i]) {
      decoding[i] = true;
      decodeBlob(blobs[i]).then(function (bm) {
        decoding[i] = false;
        bitmaps.set(i, bm);
        while (bitmaps.size > 18) {
          var oldest = bitmaps.keys().next().value;
          var ob = bitmaps.get(oldest);
          bitmaps.delete(oldest);
          if (ob && ob.close) ob.close();
        }
        needsDraw = true;
        requestFrame();
      }, function () { decoding[i] = false; });
    }
    return null;
  }

  function decodeImage(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function (e) { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  function decodeBlob(blob) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(blob).catch(function () { return decodeImage(blob); });
    }
    return decodeImage(blob);
  }

  function drawFrame(i) {
    var bm = getBitmap(i);
    if (bm) { drawSource(bm); lastDrawn = i; return; }
    // quadro ainda não pronto: usa o vizinho mais próximo já decodificado
    for (var r = 1; r < 10; r++) {
      var a = bitmaps.get(i - r) || bitmaps.get(i + r);
      if (a) { drawSource(a); lastDrawn = i; getBitmap(i); return; }
    }
    // se nem isso, pede para decodificar o vizinho com blob mais próximo
    for (var r2 = 1; r2 < 20; r2++) {
      if (blobs[i - r2]) { getBitmap(i - r2); break; }
      if (blobs[i + r2]) { getBitmap(i + r2); break; }
    }
  }

  function extractionOrder() {
    var order = [], seen = {};
    [8, 4, 2, 1].forEach(function (step) {
      for (var i = 0; i < N; i += step) if (!seen[i]) { seen[i] = 1; order.push(i); }
    });
    if (!seen[LAST]) order.push(LAST);
    return order;
  }

  function loadVideo(src) {
    return new Promise(function (resolve, reject) {
      video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.preload = 'auto';
      var timer = setTimeout(function () { reject(new Error('timeout')); }, 15000);
      video.addEventListener('loadedmetadata', function () {
        clearTimeout(timer);
        var vh = video.videoHeight, vw = video.videoWidth;
        crop = { x: (vw - vh * DATA.crop) / 2, y: 0, w: vh * DATA.crop, h: vh };
        resolve();
      }, { once: true });
      video.addEventListener('error', function () { clearTimeout(timer); reject(new Error('video error')); }, { once: true });
      video.src = src;
      // iOS só busca dados depois de um play(); como está mudo, é permitido
      var pp = video.play();
      if (pp && pp.then) pp.then(function () { video.pause(); }, function () {});
    });
  }

  async function extractAll() {
    var order = extractionOrder();
    for (var n = 0; n < order.length; n++) {
      var i = order[n];
      await seek(frameTime(i));
      await captureCurrent(i);
      if (Math.abs(i - Math.round(fCur)) < 3) { needsDraw = true; requestFrame(); }
    }
    // terminou: libera o vídeo para não continuar baixando
    video.removeAttribute('src');
    try { video.load(); } catch (e) {}
    section.classList.add('is-ready');
  }

  // ---------- quadros prontos (celular / Safari) ----------
  function fetchFrame(i) {
    var url = FRAMES_URL + String(i).padStart(3, '0') + '.webp';
    return fetch(url, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('frame ' + i);
      return r.blob();
    }).then(function (b) {
      blobs[i] = b;
      if (Math.abs(i - Math.round(fCur)) < 4) { needsDraw = true; requestFrame(); }
    });
  }

  function loadAllFrames() {
    var order = extractionOrder().filter(function (i) { return !blobs[i]; });
    var next = 0, failed = 0;
    function worker() {
      if (next >= order.length) return Promise.resolve();
      var i = order[next++];
      return fetchFrame(i).catch(function () { failed++; }).then(worker);
    }
    var pool = [];
    for (var k = 0; k < 6; k++) pool.push(worker());
    return Promise.all(pool).then(function () {
      section.classList.add('is-ready');
      return failed;
    });
  }

  async function startFrames() {
    mode = 'scroll';
    section.classList.remove('is-static', 'is-fallback');
    await fetchFrame(0);
    section.classList.add('is-loaded');
    needsDraw = true;
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    loadAllFrames();
  }

  // ---------- layout ----------
  function resize() {
    var r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    overlay.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    overlay.setAttribute('width', W);
    overlay.setAttribute('height', H);
    lastDrawn = -1;
    needsDraw = true;
    requestFrame();
  }

  // ---------- scroll → quadro ----------
  var fTarget = 0, fCur = 0, rafId = 0, needsDraw = true, mode = 'scroll';

  function progress() {
    var r = section.getBoundingClientRect();
    var total = section.offsetHeight - window.innerHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
  }

  function onScroll() {
    var p = progress();
    fTarget = clamp((p - 0.03) / 0.86, 0, 1) * LAST;
    if (progressBar) progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    section.classList.toggle('is-scrolled', p > 0.015);
    requestFrame();
  }

  function requestFrame() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function tick() {
    rafId = 0;
    if (mode === 'static') {
      if (blobs[STATIC_FRAME] && (needsDraw || lastDrawn !== STATIC_FRAME)) { drawFrame(STATIC_FRAME); needsDraw = false; }
      if (blobs[STATIC_FRAME]) updateOverlay(STATIC_FRAME, true);
      return;
    }
    var diff = fTarget - fCur;
    fCur = (prefersReduced || Math.abs(diff) < 0.02) ? fTarget : fCur + diff * 0.2;
    var i = Math.round(fCur);
    if (blobs.some(Boolean) && (i !== lastDrawn || needsDraw)) { drawFrame(i); needsDraw = false; }
    updateOverlay(fCur, false);
    if (fCur !== fTarget) requestFrame();
  }

  // ---------- modos ----------
  function setStatic() {
    mode = 'static';
    section.classList.add('is-static');
    resize();
  }

  async function start() {
    buildOverlay();
    resize();
    window.addEventListener('resize', function () { resize(); onScroll(); });

    // Celular, iPhone/Safari ou economia de dados: quadros prontos.
    // A rolagem controla o giro mesmo com "reduzir movimento" (sem inércia),
    // porque a animação só anda quando a própria pessoa rola.
    if (useFrames) {
      try { await startFrames(); } catch (e) { fallback(); }
      return;
    }

    try {
      await loadVideo(DATA.src.hd);
      await seek(frameTime(0));
      drawFromVideo();
      section.classList.add('is-loaded');
      await captureCurrent(0);
    } catch (e) {
      // vídeo indisponível neste navegador: usa os quadros prontos
      try { if (video) { video.removeAttribute('src'); } await startFrames(); } catch (e2) { fallback(); }
      return;
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    extractAll().catch(function () {
      // se a extração travar no meio, completa com os quadros prontos
      loadAllFrames();
    });
  }

  function fallback() {
    section.classList.add('is-fallback', 'is-loaded');
    setStatic();
  }

  start();
})();

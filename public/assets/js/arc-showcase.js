// Carrossel em arco ("fan of cards") pra mostrar furos já cicatrizados.
// Inspirado no efeito "Arc Focus Carousel": o card central fica grande e
// nítido, os vizinhos se afastam em leque — menores, rotacionados e com
// leve desfoque — como um baralho aberto à mão. Setas, pontos, teclado
// e arraste (touch/mouse) navegam entre os cards; tudo com transform +
// opacity + filter, reaproveitando as mesmas curvas de easing do resto
// do site (--ease-out-expo / --ease-spring em styles.css).
(function () {
  var RESULTS = [
    { name: 'Lóbulo', id: 'photo-1749027886921-606b713795a1' },
    { name: 'Hélix', id: 'photo-1560577938-a5ed9b19fe12' },
    { name: 'Cartilagem', id: 'photo-1723986071829-42d53407ae38' },
    { name: 'Nostril', id: 'photo-1657039610698-6951ceeb31b4' },
    { name: 'Septo', id: 'photo-1785559628246-d1530927c2ab' },
    { name: 'Microdermal', id: 'photo-1702034802346-1837090e3b30' },
    { name: 'Acompanhamento', id: 'photo-1612225865069-66aff23a15ad' },
  ];

  // Mantém o furo dentro do recorte vertical do card.
  var FOCUS = {
    'photo-1657039610698-6951ceeb31b4': '&crop=focalpoint&fp-x=0.32&fp-y=0.74&fp-z=1.4',
    'photo-1785559628246-d1530927c2ab': '&crop=focalpoint&fp-x=0.47&fp-y=0.74&fp-z=1.3'
  };

  function imgUrl(id, w) {
    return 'https://images.unsplash.com/' + id + '?fm=jpg&q=70&w=' + w + '&h=' + Math.round(w * 4 / 3) + '&auto=format&fit=crop' + (FOCUS[id] || '');
  }

  function init() {
    var stage = document.getElementById('arc-stage');
    var track = document.getElementById('arc-track');
    var dotsWrap = document.getElementById('arc-dots');
    var prevBtn = document.getElementById('arc-prev');
    var nextBtn = document.getElementById('arc-next');
    if (!stage || !track) return;

    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var count = RESULTS.length;
    var current = Math.floor(count / 2);

    track.innerHTML = RESULTS.map(function (item, i) {
      return (
        '<div class="arc-card" data-index="' + i + '">' +
          '<img src="' + imgUrl(item.id, 320) + '" alt="' + item.name + ' — resultado real" loading="lazy" />' +
          '<span class="arc-card-label">' + item.name + '</span>' +
        '</div>'
      );
    }).join('');

    dotsWrap.innerHTML = RESULTS.map(function (_, i) {
      return '<button type="button" class="arc-dot" data-index="' + i + '" aria-label="Ir para resultado ' + (i + 1) + '"></button>';
    }).join('');

    var cards = Array.prototype.slice.call(track.querySelectorAll('.arc-card'));
    var dots = Array.prototype.slice.call(dotsWrap.querySelectorAll('.arc-dot'));

    function isMobile() {
      return window.matchMedia('(max-width: 560px)').matches;
    }

    function render() {
      var spacingX = isMobile() ? 64 : 92;
      var spacingY = isMobile() ? 22 : 34;
      var maxOffset = isMobile() ? 2 : 3;

      cards.forEach(function (card, i) {
        // menor distância sinalizada (-count/2 .. count/2), pra girar
        // sempre pelo caminho mais curto mesmo pulando direto por um ponto
        var raw = i - current;
        var half = count / 2;
        var offset = ((raw + half) % count + count) % count - half;

        var abs = Math.abs(offset);
        var hidden = abs > maxOffset;
        var tx = offset * spacingX;
        var ty = abs * spacingY;
        var rot = offset * 13;
        var scale = Math.max(0.6, 1 - abs * 0.14);
        var opacity = hidden ? 0 : Math.max(0.3, 1 - abs * 0.24);
        var blur = prefersReduced ? 0 : abs * 1.1;

        card.style.transform =
          'translate(-50%, -50%) translate(' + tx + 'px,' + ty + 'px) rotate(' + rot + 'deg) scale(' + scale + ')';
        card.style.opacity = String(opacity);
        card.style.filter = blur ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';
        card.style.zIndex = String(100 - Math.round(abs * 10));
        card.style.pointerEvents = hidden ? 'none' : 'auto';
        card.setAttribute('aria-hidden', offset === 0 ? 'false' : 'true');
      });

      dots.forEach(function (dot, i) {
        dot.classList.toggle('active', i === current);
      });
    }

    function goTo(index) {
      current = ((index % count) + count) % count;
      render();
    }

    prevBtn.addEventListener('click', function () { goTo(current - 1); });
    nextBtn.addEventListener('click', function () { goTo(current + 1); });
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () { goTo(parseInt(dot.getAttribute('data-index'), 10)); });
    });
    cards.forEach(function (card) {
      card.addEventListener('click', function () { goTo(parseInt(card.getAttribute('data-index'), 10)); });
    });

    stage.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') { goTo(current - 1); ev.preventDefault(); }
      if (ev.key === 'ArrowRight') { goTo(current + 1); ev.preventDefault(); }
    });

    // Arraste (touch + mouse) pra girar o leque.
    var dragging = false;
    var startX = 0;
    function dragStart(x) { dragging = true; startX = x; }
    function dragEnd(x) {
      if (!dragging) return;
      dragging = false;
      var delta = x - startX;
      if (Math.abs(delta) > 36) goTo(current + (delta < 0 ? 1 : -1));
    }
    stage.addEventListener('pointerdown', function (ev) { dragStart(ev.clientX); });
    stage.addEventListener('pointerup', function (ev) { dragEnd(ev.clientX); });
    stage.addEventListener('pointercancel', function () { dragging = false; });

    window.addEventListener('resize', render);
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

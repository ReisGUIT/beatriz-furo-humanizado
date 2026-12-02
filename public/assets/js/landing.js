// Interações da landing (portfolio.html) fora do hero:
// - barra de navegação ganha sombra ao rolar;
// - a frase grande se "acende" palavra por palavra conforme o scroll,
//   e as etiquetas flutuantes aparecem quando ela está quase toda lida.
(function () {
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.getElementById('lnav');
  var statement = document.querySelector('.statement');
  var words = [];

  function splitWords(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        var parts = child.textContent.split(/(\s+)/);
        var frag = document.createDocumentFragment();
        parts.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var span = document.createElement('span');
          span.className = 'w';
          span.textContent = part;
          frag.appendChild(span);
          words.push(span);
        });
        child.parentNode.replaceChild(frag, child);
      } else if (child.nodeType === 1) {
        splitWords(child);
      }
    });
  }

  if (statement) {
    var text = statement.querySelector('.statement-text');
    if (text) splitWords(text);
    if (prefersReduced) {
      words.forEach(function (w) { w.classList.add('on'); });
      statement.classList.add('tags-on');
    }
  }

  var ticking = false;
  function update() {
    ticking = false;
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 24);
    if (!statement || prefersReduced || !words.length) return;
    var r = statement.getBoundingClientRect();
    var vh = window.innerHeight;
    // começa a acender quando o topo da seção passa de 75% da tela e
    // termina quando o centro dela chega perto do meio da tela
    var start = vh * 0.78, end = vh * 0.38 - r.height * 0.2;
    var p = (start - r.top) / (start - end);
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    var lit = Math.round(p * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < lit);
    statement.classList.toggle('tags-on', p > 0.55);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

(function () {
  // Fotos ilustrativas (banco de imagens gratuito, licença Unsplash —
  // uso livre, inclusive comercial, sem necessidade de permissão).
  // Mapeadas por nome de serviço, com fallback por categoria.
  var IMAGE_BY_NAME = {
    'Lóbulo': 'photo-1749027886921-606b713795a1',
    'Hélix': 'photo-1560577938-a5ed9b19fe12',
    'Cartilagem (Tragus/Daith)': 'photo-1723986071829-42d53407ae38',
    'Nostril': 'photo-1657039610698-6951ceeb31b4',
    'Septo': 'photo-1785559628246-d1530927c2ab',
    'Microdermal': 'photo-1702034802346-1837090e3b30',
    'Reavaliação / Retorno': 'photo-1612225865069-66aff23a15ad',
  };
  var IMAGE_BY_CATEGORY = {
    'Orelha': 'photo-1749027886921-606b713795a1',
    'Nariz': 'photo-1657039610698-6951ceeb31b4',
    'Corpo': 'photo-1702034802346-1837090e3b30',
    'Acompanhamento': 'photo-1612225865069-66aff23a15ad',
  };
  var FALLBACK_IMAGE = 'photo-1749027886921-606b713795a1';

  // Enquadramento no furo: [x, y, zoom] — x/y de 0 a 1 a partir do canto superior esquerdo.
  var FOCUS = {
    'photo-1657039610698-6951ceeb31b4': [0.34, 0.66, 1.3], // nostril: argola na asa do nariz
    'photo-1785559628246-d1530927c2ab': [0.47, 0.66, 1.6]  // septo: argola no centro do nariz
  };
  function focusParams(id) {
    var f = FOCUS[id];
    return f ? '&crop=focalpoint&fp-x=' + f[0] + '&fp-y=' + f[1] + '&fp-z=' + f[2] : '';
  }

  function imageFor(service) {
    var id = IMAGE_BY_NAME[service.name] || IMAGE_BY_CATEGORY[service.category] || FALLBACK_IMAGE;
    return 'https://images.unsplash.com/' + id + '?fm=jpg&q=72&w=700&h=525&auto=format&fit=crop' + focusParams(id);
  }

  async function run() {
    const grid = document.getElementById('service-grid');
    const loading = document.getElementById('services-loading');
    const chipsWrap = document.getElementById('filter-chips');
    let allServices = [];

    try {
      const { services } = await api.get('/services');
      loading.remove();
      allServices = services || [];
      if (!allServices.length) {
        grid.innerHTML = '<div class="empty-state">Nenhum serviço publicado no momento.</div>';
      } else {
        renderServices(allServices);
        renderChips(allServices);
      }
    } catch (err) {
      loading.textContent = 'Não foi possível carregar os serviços agora.';
    }

    function renderServices(services) {
      grid.innerHTML = services
        .slice()
        .sort((a, b) => a.id - b.id)
        .map(
          (s, i) => `
        <div class="service-card" data-category="${escapeHtml(s.category)}" style="--reveal-delay:${i * 80}ms">
          <div class="service-media">
            <span class="service-category">${escapeHtml(s.category)}</span>
            <img src="${imageFor(s)}" alt="${escapeHtml(s.name)} — foto ilustrativa" loading="lazy" />
          </div>
          <div class="service-body">
            <h3>${escapeHtml(s.name)}</h3>
            <p class="small">${escapeHtml(s.description || '')}</p>
            <div class="meta">
              <span>${s.duration_min} min</span>
              ${s.healing_time ? `<span>cicatriza em ${escapeHtml(s.healing_time)}</span>` : ''}
            </div>
            <div class="service-foot">
              <div class="price">${s.price_cents ? formatCurrency(s.price_cents) : 'Sem custo'}</div>
              <a class="pill pill-dark" href="agendar.html?service=${s.id}">Agendar <span class="arr" aria-hidden="true">→</span></a>
            </div>
          </div>
        </div>`
        )
        .join('');
      if (window.motion) window.motion.refresh();
    }

    function renderChips(services) {
      const categories = ['Todos'].concat(
        Array.from(new Set(services.map((s) => s.category))).filter(Boolean)
      );
      chipsWrap.innerHTML = categories
        .map(
          (cat, i) =>
            `<button type="button" class="filter-chip${i === 0 ? ' active' : ''}" data-filter="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
        )
        .join('');

      chipsWrap.addEventListener('click', (ev) => {
        const btn = ev.target.closest('.filter-chip');
        if (!btn) return;
        chipsWrap.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        applyFilter(btn.getAttribute('data-filter'));
      });
    }

    function applyFilter(category) {
      const cards = grid.querySelectorAll('.service-card');
      cards.forEach((card) => {
        const show = category === 'Todos' || card.getAttribute('data-category') === category;
        if (show) {
          card.classList.remove('card-gone');
          // force reflow so the removal of card-hidden transitions in
          void card.offsetWidth;
          card.classList.remove('card-hidden');
        } else {
          card.classList.add('card-hidden');
          window.setTimeout(() => {
            if (card.classList.contains('card-hidden')) card.classList.add('card-gone');
          }, 240);
        }
      });
    }
  }

  run();

  (async function reviews() {
    const reviewGrid = document.getElementById('review-grid');
    const reviewsEmpty = document.getElementById('reviews-empty');
    try {
      const { reviews } = await api.get('/reviews');
      if (!reviews.length) {
        reviewsEmpty.classList.remove('hidden');
      } else {
        reviewGrid.innerHTML = reviews
          .map(
            (r, i) => `
          <div class="review-card reveal" style="--reveal-delay:${i * 90}ms">
            <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
            <p class="small">${escapeHtml(r.comment || '')}</p>
            <p class="small muted" style="margin:0;">${escapeHtml(r.patient_name)}${r.service_name ? ` · ${escapeHtml(r.service_name)}` : ''}</p>
          </div>`
          )
          .join('');
        if (window.motion) window.motion.refresh();
      }
    } catch {
      reviewsEmpty.classList.remove('hidden');
    }
  })();
})();

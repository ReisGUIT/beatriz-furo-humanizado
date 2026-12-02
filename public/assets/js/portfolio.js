(async function () {
  const grid = document.getElementById('service-grid');
  const loading = document.getElementById('services-loading');
  try {
    const { services } = await api.get('/services');
    loading.remove();
    if (!services.length) {
      grid.innerHTML = '<div class="empty-state">Nenhum serviço publicado no momento.</div>';
    } else {
      grid.innerHTML = services
        .map(
          (s) => `
        <div class="service-card">
          <span class="service-category">${escapeHtml(s.category)}</span>
          <h3>${escapeHtml(s.name)}</h3>
          <p class="small">${escapeHtml(s.description || '')}</p>
          <div class="meta">
            <span>⏱ ${s.duration_min} min</span>
            ${s.healing_time ? `<span>🩹 cicatriza em ${escapeHtml(s.healing_time)}</span>` : ''}
          </div>
          <div class="price">${formatCurrency(s.price_cents)}</div>
          <a class="btn btn-primary btn-block" href="agendar.html?service=${s.id}">Agendar este serviço</a>
        </div>`
        )
        .join('');
    }
  } catch (err) {
    loading.textContent = 'Não foi possível carregar os serviços agora.';
  }

  const reviewGrid = document.getElementById('review-grid');
  const reviewsEmpty = document.getElementById('reviews-empty');
  try {
    const { reviews } = await api.get('/reviews');
    if (!reviews.length) {
      reviewsEmpty.classList.remove('hidden');
    } else {
      reviewGrid.innerHTML = reviews
        .map(
          (r) => `
        <div class="review-card">
          <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
          <p class="small">${escapeHtml(r.comment || '')}</p>
          <p class="small muted" style="margin:0;">${escapeHtml(r.patient_name)}${r.service_name ? ` · ${escapeHtml(r.service_name)}` : ''}</p>
        </div>`
        )
        .join('');
    }
  } catch {
    reviewsEmpty.classList.remove('hidden');
  }
})();

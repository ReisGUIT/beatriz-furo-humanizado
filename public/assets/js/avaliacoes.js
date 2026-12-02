(async function () {
  const user = await initAdminPage('avaliacoes');
  if (!user) return;
  if (user.role !== 'admin') {
    document.querySelector('.main-content').innerHTML = '<div class="alert alert-error">Apenas a administradora pode moderar avaliações.</div>';
    return;
  }

  const tableBox = document.getElementById('reviews-table');

  async function load() {
    tableBox.innerHTML = '<div class="empty-state">Carregando…</div>';
    try {
      const { reviews } = await api.get('/reviews?all=1');
      renderTable(reviews);
    } catch (err) {
      tableBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderTable(reviews) {
    if (!reviews.length) {
      tableBox.innerHTML = '<div class="empty-state">Nenhuma avaliação recebida ainda.</div>';
      return;
    }
    tableBox.innerHTML = reviews.map((r) => `
      <div class="card" style="box-shadow:none; border:1px solid var(--color-border); margin-bottom:12px;">
        <div class="section-title" style="margin-bottom:6px;">
          <div>
            <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
            <strong>${escapeHtml(r.patient_name)}</strong>
            ${r.approved ? '<span class="badge badge-success">publicada</span>' : '<span class="badge badge-warning">pendente</span>'}
          </div>
          <div class="table-actions">
            ${!r.approved ? `<button class="btn btn-outline btn-sm" data-approve="${r.id}">Aprovar</button>` : `<button class="btn btn-ghost btn-sm" data-hide="${r.id}">Ocultar</button>`}
            <button class="btn btn-danger btn-sm" data-del="${r.id}">Excluir</button>
          </div>
        </div>
        <p class="small">${escapeHtml(r.comment || '')}</p>
      </div>`).join('');

    qsa('[data-approve]', tableBox).forEach((btn) => btn.addEventListener('click', () => setApproved(Number(btn.dataset.approve), true)));
    qsa('[data-hide]', tableBox).forEach((btn) => btn.addEventListener('click', () => setApproved(Number(btn.dataset.hide), false)));
    qsa('[data-del]', tableBox).forEach((btn) => btn.addEventListener('click', () => remove(Number(btn.dataset.del))));
  }

  async function setApproved(id, approved) {
    try {
      await api.put(`/reviews/${id}`, { approved });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function remove(id) {
    if (!confirm('Excluir esta avaliação?')) return;
    try {
      await api.del(`/reviews/${id}`);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  load();
})();

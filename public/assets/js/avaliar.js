(async function () {
  const select = document.getElementById('service_id');
  const form = document.getElementById('review-form');
  const alertBox = document.getElementById('form-alert');
  const picker = document.getElementById('star-picker');
  const ratingField = document.getElementById('rating');

  if (picker) {
    picker.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-value]');
      if (!btn) return;
      ratingField.value = btn.getAttribute('data-value');
      picker.querySelectorAll('button').forEach((b) => b.classList.remove('active', 'just-picked'));
      btn.classList.add('active', 'just-picked');
    });
  }

  try {
    const { services } = await api.get('/services');
    select.innerHTML += services.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
  } catch {
    /* seleção opcional, ok seguir sem lista */
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.innerHTML = '';
    const payload = {
      service_id: select.value ? Number(select.value) : null,
      rating: Number(document.getElementById('rating').value),
      patient_name: document.getElementById('name').value.trim(),
      comment: document.getElementById('comment').value.trim(),
    };
    try {
      await api.post('/reviews', payload);
      form.classList.add('hidden');
      document.getElementById('success-box').classList.remove('hidden');
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });
})();

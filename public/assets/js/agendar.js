(async function () {
  const select = document.getElementById('service_id');
  const alertBox = document.getElementById('form-alert');
  const form = document.getElementById('booking-form');
  const submitBtn = document.getElementById('submit-btn');
  const params = new URLSearchParams(window.location.search);
  const preselect = params.get('service');

  try {
    const { services } = await api.get('/services');
    select.innerHTML = services
      .map((s) => `<option value="${s.id}">${escapeHtml(s.name)} — ${formatCurrency(s.price_cents)}</option>`)
      .join('');
    if (preselect) select.value = preselect;
  } catch {
    select.innerHTML = '<option value="">Não foi possível carregar os serviços</option>';
  }

  // data mínima = hoje
  const dateInput = document.getElementById('date');
  dateInput.min = new Date().toISOString().slice(0, 10);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.innerHTML = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando…';

    const payload = {
      service_id: Number(select.value),
      date: dateInput.value,
      time: document.getElementById('time').value,
      notes: document.getElementById('notes').value,
      consent_signed_name: document.getElementById('consent_name').value.trim(),
      patient: {
        name: document.getElementById('name').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
      },
    };

    try {
      const result = await api.post('/appointments', payload);
      form.classList.add('hidden');
      document.getElementById('access-code-display').textContent = result.patient_access_code;
      document.getElementById('success-box').classList.remove('hidden');
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Confirmar solicitação de agendamento';
    }
  });
})();

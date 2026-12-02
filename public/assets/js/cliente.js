(function () {
  const form = document.getElementById('lookup-form');
  const alertBox = document.getElementById('form-alert');
  const lookupCard = document.getElementById('lookup-card');
  const resultArea = document.getElementById('result-area');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.innerHTML = '';
    const phone = document.getElementById('phone').value.trim();
    const access_code = document.getElementById('access_code').value.trim();
    try {
      const data = await api.post('/client/lookup', { phone, access_code });
      lookupCard.classList.add('hidden');
      resultArea.classList.remove('hidden');
      document.getElementById('patient-greeting').textContent = `Olá, ${data.patient.name.split(' ')[0]}!`;
      renderHistory(data.appointments);
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  document.getElementById('exit-btn').addEventListener('click', () => {
    resultArea.classList.add('hidden');
    lookupCard.classList.remove('hidden');
    form.reset();
  });

  function renderHistory(appointments) {
    const list = document.getElementById('history-list');
    if (!appointments.length) {
      list.innerHTML = '<div class="empty-state">Nenhum atendimento encontrado ainda.</div>';
      return;
    }
    list.innerHTML = appointments
      .map(
        (a) => `
      <div class="card" style="box-shadow:none; border:1px solid var(--color-border); margin-bottom:12px;">
        <div class="section-title" style="margin-bottom:6px;">
          <strong>${escapeHtml(a.service_name)}</strong>
          ${statusBadge(a.status)}
        </div>
        <p class="small muted">${formatDateBR(a.date)} às ${a.time}</p>
        ${a.care_instructions ? `<p class="small"><strong>Cuidados:</strong> ${escapeHtml(a.care_instructions)}</p>` : ''}
        ${a.healing_time ? `<p class="small"><strong>Cicatrização estimada:</strong> ${escapeHtml(a.healing_time)}</p>` : ''}
      </div>`
      )
      .join('');
  }
})();

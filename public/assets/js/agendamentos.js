(async function () {
  const user = await initAdminPage('agendamentos');
  if (!user) return;

  const tableBox = document.getElementById('appointments-table');
  const filterFrom = document.getElementById('filter-from');
  const filterTo = document.getElementById('filter-to');
  const filterStatus = document.getElementById('filter-status');
  const modalBackdrop = document.getElementById('appointment-modal-backdrop');
  const form = document.getElementById('appointment-form');
  const modalAlert = document.getElementById('modal-alert');
  const serviceSelect = document.getElementById('a-service');

  // período padrão: próximos 30 dias
  const today = new Date();
  filterFrom.value = today.toISOString().slice(0, 10);
  filterTo.value = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  async function loadAppointments() {
    tableBox.innerHTML = '<div class="empty-state">Carregando…</div>';
    const params = new URLSearchParams();
    if (filterFrom.value) params.set('from', filterFrom.value);
    if (filterTo.value) params.set('to', filterTo.value);
    if (filterStatus.value) params.set('status', filterStatus.value);
    try {
      const { appointments } = await api.get(`/appointments?${params.toString()}`);
      renderTable(appointments);
    } catch (err) {
      tableBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderTable(appointments) {
    if (!appointments.length) {
      tableBox.innerHTML = '<div class="empty-state">Nenhum agendamento no período selecionado.</div>';
      return;
    }
    tableBox.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>Data</th><th>Hora</th><th>Paciente</th><th>Telefone</th><th>Serviço</th><th>Valor</th><th>Status</th><th></th>
    </tr></thead><tbody>` +
      appointments.map((a) => `<tr data-id="${a.id}">
        <td>${formatDateBR(a.date)}</td>
        <td>${a.time}</td>
        <td>${escapeHtml(a.patient_name)}</td>
        <td>${escapeHtml(a.patient_phone)}</td>
        <td>${escapeHtml(a.service_name)}</td>
        <td>${formatCurrency(a.price_cents)}</td>
        <td>${statusBadge(a.status)}</td>
        <td class="table-actions">
          ${statusActionButtons(a)}
        </td>
      </tr>`).join('') +
      `</tbody></table></div>`;

    qsa('[data-action]', tableBox).forEach((btn) => {
      btn.addEventListener('click', () => updateStatus(Number(btn.dataset.id), btn.dataset.action));
    });
  }

  function statusActionButtons(a) {
    const buttons = [];
    if (a.status === 'solicitado') {
      buttons.push(`<button class="btn btn-outline btn-sm" data-id="${a.id}" data-action="confirmado">Confirmar</button>`);
    }
    if (a.status === 'confirmado') {
      buttons.push(`<button class="btn btn-outline btn-sm" data-id="${a.id}" data-action="concluido">Concluir</button>`);
    }
    if (a.status !== 'cancelado' && a.status !== 'concluido') {
      buttons.push(`<button class="btn btn-danger btn-sm" data-id="${a.id}" data-action="cancelado">Cancelar</button>`);
    }
    return buttons.join(' ');
  }

  async function updateStatus(id, status) {
    try {
      await api.put(`/appointments/${id}`, { status });
      showToast('Agendamento atualizado.', 'success');
      loadAppointments();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  [filterFrom, filterTo, filterStatus].forEach((el) => el.addEventListener('change', loadAppointments));

  document.getElementById('new-appointment-btn').addEventListener('click', async () => {
    form.reset();
    modalAlert.innerHTML = '';
    document.getElementById('a-date').value = today.toISOString().slice(0, 10);
    try {
      const { services } = await api.get('/services?all=1');
      serviceSelect.innerHTML = services
        .filter((s) => s.active)
        .map((s) => `<option value="${s.id}">${escapeHtml(s.name)} — ${formatCurrency(s.price_cents)}</option>`)
        .join('');
    } catch {
      serviceSelect.innerHTML = '';
    }
    modalBackdrop.classList.remove('hidden');
  });

  document.getElementById('modal-close-btn').addEventListener('click', () => modalBackdrop.classList.add('hidden'));
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) modalBackdrop.classList.add('hidden'); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    modalAlert.innerHTML = '';
    const payload = {
      service_id: Number(serviceSelect.value),
      date: document.getElementById('a-date').value,
      time: document.getElementById('a-time').value,
      notes: document.getElementById('a-notes').value,
      consent_signed_name: document.getElementById('a-consent').value.trim(),
      patient: {
        name: document.getElementById('a-name').value.trim(),
        phone: document.getElementById('a-phone').value.trim(),
      },
    };
    try {
      await api.post('/appointments', payload);
      modalBackdrop.classList.add('hidden');
      showToast('Agendamento criado.', 'success');
      loadAppointments();
    } catch (err) {
      modalAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  loadAppointments();
})();

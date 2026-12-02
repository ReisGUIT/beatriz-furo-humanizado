(async function () {
  const user = await initAdminPage('pacientes');
  if (!user) return;

  const tableBox = document.getElementById('patients-table');
  const searchInput = document.getElementById('search-input');
  const modalBackdrop = document.getElementById('patient-modal-backdrop');
  const form = document.getElementById('patient-form');
  const modalAlert = document.getElementById('modal-alert');
  const modalTitle = document.getElementById('modal-title');
  const accessCodeBox = document.getElementById('access-code-box');
  const historySection = document.getElementById('history-section');
  const patientHistory = document.getElementById('patient-history');

  let patients = [];

  async function loadPatients(query) {
    tableBox.innerHTML = '<div class="empty-state">Carregando…</div>';
    try {
      const data = await api.get('/patients' + (query ? `?q=${encodeURIComponent(query)}` : ''));
      patients = data.patients;
      renderTable();
    } catch (err) {
      tableBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderTable() {
    if (!patients.length) {
      tableBox.innerHTML = '<div class="empty-state">Nenhuma paciente encontrada.</div>';
      return;
    }
    tableBox.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>Nome</th><th>Telefone</th><th>Documento</th><th></th>
    </tr></thead><tbody>` +
      patients.map((p) => `<tr>
        <td>${escapeHtml(p.name)}</td>
        <td>${escapeHtml(p.phone)}</td>
        <td>${escapeHtml(p.document || '—')}</td>
        <td class="table-actions">
          <button class="btn btn-outline btn-sm" data-open="${p.id}">Ver / editar</button>
        </td>
      </tr>`).join('') +
      `</tbody></table></div>`;

    qsa('[data-open]', tableBox).forEach((btn) => {
      btn.addEventListener('click', () => openPatient(Number(btn.dataset.open)));
    });
  }

  searchInput.addEventListener('input', debounce(() => loadPatients(searchInput.value.trim()), 350));

  document.getElementById('new-patient-btn').addEventListener('click', () => openModal());
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });

  function openModal() {
    form.reset();
    document.getElementById('patient-id').value = '';
    modalTitle.textContent = 'Nova paciente';
    modalAlert.innerHTML = '';
    accessCodeBox.classList.add('hidden');
    historySection.classList.add('hidden');
    modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    modalBackdrop.classList.add('hidden');
  }

  async function openPatient(id) {
    modalAlert.innerHTML = '';
    modalTitle.textContent = 'Editar paciente';
    modalBackdrop.classList.remove('hidden');
    try {
      const { patient, appointments } = await api.get(`/patients/${id}`);
      document.getElementById('patient-id').value = patient.id;
      document.getElementById('p-name').value = patient.name;
      document.getElementById('p-phone').value = patient.phone;
      document.getElementById('p-email').value = patient.email || '';
      document.getElementById('p-birthdate').value = patient.birthdate || '';
      document.getElementById('p-document').value = patient.document || '';
      document.getElementById('p-allergies').value = patient.allergies || '';
      document.getElementById('p-notes').value = patient.notes || '';
      accessCodeBox.classList.remove('hidden');
      accessCodeBox.textContent = `Código de acesso à área do cliente: ${patient.access_code}`;
      historySection.classList.remove('hidden');
      if (!appointments.length) {
        patientHistory.innerHTML = '<div class="empty-state">Sem atendimentos registrados.</div>';
      } else {
        patientHistory.innerHTML = appointments.map((a) => `
          <div style="padding:8px 0; border-bottom:1px solid var(--color-border);">
            ${formatDateBR(a.date)} · ${a.time} · ${escapeHtml(a.service_name)} ${statusBadge(a.status)}
          </div>`).join('');
      }
    } catch (err) {
      modalAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    modalAlert.innerHTML = '';
    const id = document.getElementById('patient-id').value;
    const payload = {
      name: document.getElementById('p-name').value.trim(),
      phone: document.getElementById('p-phone').value.trim(),
      email: document.getElementById('p-email').value.trim(),
      birthdate: document.getElementById('p-birthdate').value,
      document: document.getElementById('p-document').value.trim(),
      allergies: document.getElementById('p-allergies').value.trim(),
      notes: document.getElementById('p-notes').value.trim(),
    };
    try {
      if (id) {
        await api.put(`/patients/${id}`, payload);
      } else {
        await api.post('/patients', payload);
      }
      closeModal();
      showToast('Paciente salva com sucesso.', 'success');
      loadPatients(searchInput.value.trim());
    } catch (err) {
      modalAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  function debounce(fn, delay) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  loadPatients();
})();

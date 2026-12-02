(async function () {
  const user = await initAdminPage('portfolio-admin');
  if (!user) return;
  if (user.role !== 'admin') {
    document.querySelector('.main-content').innerHTML = '<div class="alert alert-error">Apenas a administradora pode editar o portfólio.</div>';
    return;
  }

  const tableBox = document.getElementById('services-table');
  const modalBackdrop = document.getElementById('service-modal-backdrop');
  const form = document.getElementById('service-form');
  const modalAlert = document.getElementById('modal-alert');
  const modalTitle = document.getElementById('modal-title');

  async function load() {
    tableBox.innerHTML = '<div class="empty-state">Carregando…</div>';
    try {
      const { services } = await api.get('/services?all=1');
      renderTable(services);
    } catch (err) {
      tableBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderTable(services) {
    if (!services.length) {
      tableBox.innerHTML = '<div class="empty-state">Nenhum serviço cadastrado.</div>';
      return;
    }
    tableBox.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>Nome</th><th>Categoria</th><th>Preço</th><th>Status</th><th></th>
    </tr></thead><tbody>` +
      services.map((s) => `<tr>
        <td>${escapeHtml(s.name)}</td>
        <td>${escapeHtml(s.category)}</td>
        <td>${formatCurrency(s.price_cents)}</td>
        <td>${s.active ? '<span class="badge badge-success">ativo</span>' : '<span class="badge badge-muted">inativo</span>'}</td>
        <td class="table-actions">
          <button class="btn btn-outline btn-sm" data-open="${s.id}">Editar</button>
        </td>
      </tr>`).join('') +
      `</tbody></table></div>`;

    qsa('[data-open]', tableBox).forEach((btn) => btn.addEventListener('click', () => openService(services, Number(btn.dataset.open))));
  }

  function openService(services, id) {
    const s = services.find((x) => x.id === id);
    modalTitle.textContent = 'Editar serviço';
    modalAlert.innerHTML = '';
    document.getElementById('s-id').value = s.id;
    document.getElementById('s-name').value = s.name;
    document.getElementById('s-category').value = s.category;
    document.getElementById('s-description').value = s.description || '';
    document.getElementById('s-duration').value = s.duration_min;
    document.getElementById('s-price').value = (s.price_cents / 100).toFixed(2).replace('.', ',');
    document.getElementById('s-healing').value = s.healing_time || '';
    document.getElementById('s-care').value = s.care_instructions || '';
    document.getElementById('s-active').checked = !!s.active;
    modalBackdrop.classList.remove('hidden');
  }

  document.getElementById('new-service-btn').addEventListener('click', () => {
    form.reset();
    modalTitle.textContent = 'Novo serviço';
    modalAlert.innerHTML = '';
    document.getElementById('s-id').value = '';
    document.getElementById('s-active').checked = true;
    modalBackdrop.classList.remove('hidden');
  });
  document.getElementById('modal-close-btn').addEventListener('click', () => modalBackdrop.classList.add('hidden'));
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) modalBackdrop.classList.add('hidden'); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    modalAlert.innerHTML = '';
    const id = document.getElementById('s-id').value;
    const payload = {
      name: document.getElementById('s-name').value.trim(),
      category: document.getElementById('s-category').value.trim(),
      description: document.getElementById('s-description').value.trim(),
      duration_min: Number(document.getElementById('s-duration').value) || 30,
      price_cents: parseCurrencyToCents(document.getElementById('s-price').value),
      healing_time: document.getElementById('s-healing').value.trim(),
      care_instructions: document.getElementById('s-care').value.trim(),
      active: document.getElementById('s-active').checked,
    };
    try {
      if (id) {
        await api.put(`/services/${id}`, payload);
      } else {
        await api.post('/services', payload);
      }
      modalBackdrop.classList.add('hidden');
      showToast('Serviço salvo.', 'success');
      load();
    } catch (err) {
      modalAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  load();
})();

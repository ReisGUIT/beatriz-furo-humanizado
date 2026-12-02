(async function () {
  const user = await initAdminPage('estoque');
  if (!user) return;

  const tableBox = document.getElementById('inventory-table');
  const modalBackdrop = document.getElementById('item-modal-backdrop');
  const form = document.getElementById('item-form');
  const modalAlert = document.getElementById('modal-alert');
  const modalTitle = document.getElementById('modal-title');

  async function load() {
    tableBox.innerHTML = '<div class="empty-state">Carregando…</div>';
    try {
      const { items } = await api.get('/inventory');
      renderTable(items);
    } catch (err) {
      tableBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderTable(items) {
    if (!items.length) {
      tableBox.innerHTML = '<div class="empty-state">Nenhum item cadastrado.</div>';
      return;
    }
    tableBox.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>Item</th><th>Categoria</th><th>Quantidade</th><th>Mínimo</th><th></th>
    </tr></thead><tbody>` +
      items.map((i) => {
        const low = i.quantity <= i.min_quantity;
        return `<tr>
          <td>${escapeHtml(i.name)}</td>
          <td>${escapeHtml(i.category || '—')}</td>
          <td>${i.quantity} ${escapeHtml(i.unit)} ${low ? '<span class="badge badge-warning">baixo</span>' : ''}</td>
          <td>${i.min_quantity} ${escapeHtml(i.unit)}</td>
          <td class="table-actions">
            <button class="btn btn-outline btn-sm" data-open="${i.id}">Editar</button>
            ${user.role === 'admin' ? `<button class="btn btn-danger btn-sm" data-del="${i.id}">Excluir</button>` : ''}
          </td>
        </tr>`;
      }).join('') +
      `</tbody></table></div>`;

    qsa('[data-open]', tableBox).forEach((btn) => btn.addEventListener('click', () => openItem(items, Number(btn.dataset.open))));
    qsa('[data-del]', tableBox).forEach((btn) => btn.addEventListener('click', () => removeItem(Number(btn.dataset.del))));
  }

  function openItem(items, id) {
    const item = items.find((i) => i.id === id);
    modalTitle.textContent = 'Editar item';
    modalAlert.innerHTML = '';
    document.getElementById('item-id').value = item.id;
    document.getElementById('i-name').value = item.name;
    document.getElementById('i-category').value = item.category || '';
    document.getElementById('i-quantity').value = item.quantity;
    document.getElementById('i-min').value = item.min_quantity;
    document.getElementById('i-unit').value = item.unit;
    modalBackdrop.classList.remove('hidden');
  }

  async function removeItem(id) {
    if (!confirm('Excluir este item do estoque?')) return;
    try {
      await api.del(`/inventory/${id}`);
      showToast('Item excluído.', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  document.getElementById('new-item-btn').addEventListener('click', () => {
    form.reset();
    modalTitle.textContent = 'Novo item';
    modalAlert.innerHTML = '';
    document.getElementById('item-id').value = '';
    modalBackdrop.classList.remove('hidden');
  });
  document.getElementById('modal-close-btn').addEventListener('click', () => modalBackdrop.classList.add('hidden'));
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) modalBackdrop.classList.add('hidden'); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    modalAlert.innerHTML = '';
    const id = document.getElementById('item-id').value;
    const payload = {
      name: document.getElementById('i-name').value.trim(),
      category: document.getElementById('i-category').value.trim(),
      quantity: Number(document.getElementById('i-quantity').value),
      min_quantity: Number(document.getElementById('i-min').value),
      unit: document.getElementById('i-unit').value.trim() || 'un',
    };
    try {
      if (id) {
        await api.put(`/inventory/${id}`, payload);
      } else {
        await api.post('/inventory', payload);
      }
      modalBackdrop.classList.add('hidden');
      showToast('Item salvo.', 'success');
      load();
    } catch (err) {
      modalAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  load();
})();

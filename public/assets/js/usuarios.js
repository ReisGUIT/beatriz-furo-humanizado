(async function () {
  const user = await initAdminPage('usuarios');
  if (!user) return;
  if (user.role !== 'admin') {
    document.querySelector('.main-content').innerHTML = '<div class="alert alert-error">Apenas a administradora pode gerenciar usuários.</div>';
    return;
  }

  const tableBox = document.getElementById('users-table');
  const modalBackdrop = document.getElementById('user-modal-backdrop');
  const form = document.getElementById('user-form');
  const modalAlert = document.getElementById('modal-alert');

  async function load() {
    tableBox.innerHTML = '<div class="empty-state">Carregando…</div>';
    try {
      const { users } = await api.get('/users');
      renderTable(users);
    } catch (err) {
      tableBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderTable(users) {
    tableBox.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>Nome</th><th>E-mail</th><th>Perfil</th><th>Status</th><th></th>
    </tr></thead><tbody>` +
      users.map((u) => `<tr>
        <td>${escapeHtml(u.name)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>${u.role === 'admin' ? 'Administradora' : 'Auxiliar'}</td>
        <td>${u.active ? '<span class="badge badge-success">ativo</span>' : '<span class="badge badge-muted">inativo</span>'}</td>
        <td class="table-actions">
          <button class="btn btn-outline btn-sm" data-toggle="${u.id}" data-active="${u.active}">${u.active ? 'Desativar' : 'Ativar'}</button>
        </td>
      </tr>`).join('') +
      `</tbody></table></div>`;

    qsa('[data-toggle]', tableBox).forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const isCurrentlyActive = btn.dataset.active === '1' || btn.dataset.active === 'true';
          await api.put(`/users/${btn.dataset.toggle}`, { active: !isCurrentlyActive });
          load();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  document.getElementById('new-user-btn').addEventListener('click', () => {
    form.reset();
    modalAlert.innerHTML = '';
    modalBackdrop.classList.remove('hidden');
  });
  document.getElementById('modal-close-btn').addEventListener('click', () => modalBackdrop.classList.add('hidden'));
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) modalBackdrop.classList.add('hidden'); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    modalAlert.innerHTML = '';
    const payload = {
      name: document.getElementById('u-name').value.trim(),
      email: document.getElementById('u-email').value.trim(),
      password: document.getElementById('u-password').value,
      role: document.getElementById('u-role').value,
    };
    try {
      await api.post('/users', payload);
      modalBackdrop.classList.add('hidden');
      showToast('Usuário criado.', 'success');
      load();
    } catch (err) {
      modalAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  load();
})();

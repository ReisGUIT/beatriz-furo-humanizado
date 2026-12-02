(async function () {
  const user = await initAdminPage('conta');
  if (!user) return;

  const form = document.getElementById('password-form');
  const alertBox = document.getElementById('form-alert');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.innerHTML = '';
    try {
      await api.put('/auth/password', {
        current_password: document.getElementById('current-password').value,
        new_password: document.getElementById('new-password').value,
      });
      alertBox.innerHTML = '<div class="alert alert-success">Senha alterada com sucesso.</div>';
      form.reset();
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });
})();

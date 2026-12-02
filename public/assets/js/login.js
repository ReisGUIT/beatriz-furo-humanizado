(function () {
  const form = document.getElementById('login-form');
  const alertBox = document.getElementById('form-alert');
  const submitBtn = document.getElementById('submit-btn');

  // Se já estiver logado, manda direto para o painel.
  api.get('/auth/me').then((data) => {
    if (data.user) window.location.href = 'dashboard.html';
  }).catch(() => {});

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.innerHTML = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Entrando…';
    try {
      await api.post('/auth/login', {
        email: document.getElementById('email').value.trim(),
        password: document.getElementById('password').value,
      });
      window.location.href = 'dashboard.html';
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Entrar';
    }
  });
})();

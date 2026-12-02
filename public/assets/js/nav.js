// Monta o menu lateral do painel administrativo, confere a sessão
// (redireciona para o login se não houver usuário logado) e aplica
// as regras de permissão por papel (admin vs auxiliar).

const NAV_ITEMS = [
  { key: 'dashboard', href: 'dashboard.html', label: 'Painel', icon: '🏠' },
  { key: 'agendamentos', href: 'agendamentos.html', label: 'Agendamentos', icon: '📅' },
  { key: 'pacientes', href: 'pacientes.html', label: 'Pacientes', icon: '🧑‍🤝‍🧑' },
  { key: 'metas', href: 'metas.html', label: 'Metas', icon: '🎯' },
  { key: 'dre', href: 'dre.html', label: 'DRE', icon: '💰', adminOnly: true },
  { key: 'estoque', href: 'estoque.html', label: 'Estoque', icon: '📦' },
  { key: 'portfolio-admin', href: 'portfolio-admin.html', label: 'Portfólio', icon: '✨', adminOnly: true },
  { key: 'avaliacoes', href: 'avaliacoes.html', label: 'Avaliações', icon: '⭐', adminOnly: true },
  { key: 'usuarios', href: 'usuarios.html', label: 'Usuários', icon: '🔑', adminOnly: true },
  { key: 'conta', href: 'conta.html', label: 'Minha conta', icon: '⚙️' },
];

async function initAdminPage(activeKey) {
  let me;
  try {
    me = await api.get('/auth/me');
  } catch {
    me = { user: null };
  }
  if (!me.user) {
    window.location.href = 'login.html';
    return null;
  }
  renderSidebar(activeKey, me.user);
  renderUserPill(me.user);
  return me.user;
}

function renderSidebar(activeKey, user) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'admin');
  sidebar.innerHTML = `
    <div class="brand">
      <svg class="leaf" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20c6-1 9-4 10-10 .5-3 2-5 6-6-1 4-3 5.5-6 6-6 1-9 4-10 10Z"/></svg>
      Furo Humanizado
    </div>
    ${items
      .map(
        (item) => `<a href="${item.href}" class="${item.key === activeKey ? 'active' : ''}">
          <span aria-hidden="true">${item.icon}</span> ${item.label}
        </a>`
      )
      .join('')}
    <div class="sidebar-footer">
      <a href="#" id="logout-link">🚪 Sair</a>
    </div>
  `;
  const logoutLink = document.getElementById('logout-link');
  if (logoutLink) {
    logoutLink.addEventListener('click', async (event) => {
      event.preventDefault();
      try {
        await api.post('/auth/logout');
      } catch {
        /* segue mesmo se der erro */
      }
      window.location.href = 'login.html';
    });
  }
}

function renderUserPill(user) {
  const pill = document.getElementById('user-pill');
  if (!pill) return;
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const roleLabel = user.role === 'admin' ? 'Administradora' : 'Auxiliar';
  pill.innerHTML = `<span class="avatar">${initials}</span> ${escapeHtml(user.name)} · ${roleLabel}`;
}

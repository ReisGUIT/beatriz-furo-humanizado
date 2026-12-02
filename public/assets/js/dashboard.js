(async function () {
  const user = await initAdminPage('dashboard');
  if (!user) return;

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;

  try {
    const { actual } = await api.get(`/goals?year=${year}&month=${month}`);
    document.getElementById('stat-revenue').textContent = formatCurrency(actual.revenue_cents);
    document.getElementById('stat-revenue-sub').textContent = `${MONTH_NAMES[month - 1]}/${year}`;
    document.getElementById('stat-appointments').textContent = actual.appointments_count;
    document.getElementById('stat-appointments-sub').textContent = 'no mês';
    document.getElementById('stat-clients').textContent = actual.new_clients_count;
    document.getElementById('stat-clients-sub').textContent = 'no mês';
  } catch {
    /* sem permissão ou sem dados ainda — mantém os traços */
  }

  const upcomingList = document.getElementById('upcoming-list');
  try {
    const from = today.toISOString().slice(0, 10);
    const toDate = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const to = toDate.toISOString().slice(0, 10);
    const { appointments } = await api.get(`/appointments?from=${from}&to=${to}`);
    const relevant = appointments.filter((a) => a.status !== 'cancelado').slice(0, 8);
    if (!relevant.length) {
      upcomingList.innerHTML = '<div class="empty-state">Nenhum agendamento nos próximos 7 dias.</div>';
    } else {
      upcomingList.innerHTML = `<div class="table-wrap"><table><thead><tr>
        <th>Data</th><th>Hora</th><th>Paciente</th><th>Serviço</th><th>Status</th>
      </tr></thead><tbody>` +
        relevant.map((a) => `<tr>
          <td>${formatDateBR(a.date)}</td>
          <td>${a.time}</td>
          <td>${escapeHtml(a.patient_name)}</td>
          <td>${escapeHtml(a.service_name)}</td>
          <td>${statusBadge(a.status)}</td>
        </tr>`).join('') +
        `</tbody></table></div>`;
    }
  } catch {
    upcomingList.innerHTML = '<div class="empty-state">Não foi possível carregar os agendamentos.</div>';
  }

  const alertsList = document.getElementById('alerts-list');
  const alerts = [];
  try {
    const { items } = await api.get('/inventory');
    const low = items.filter((i) => i.quantity <= i.min_quantity);
    if (low.length) {
      alerts.push(
        `<div class="alert alert-warning">📦 ${low.length} item(ns) de estoque no limite: ${low
          .map((i) => escapeHtml(i.name))
          .join(', ')}. <a href="estoque.html">Ver estoque</a></div>`
      );
    }
  } catch {
    /* auxiliar e admin podem ver estoque, então normalmente funciona */
  }

  if (user.role === 'admin') {
    try {
      const { reviews } = await api.get('/reviews?all=1');
      const pending = reviews.filter((r) => !r.approved);
      if (pending.length) {
        alerts.push(
          `<div class="alert alert-info">⭐ ${pending.length} avaliação(ões) aguardando aprovação. <a href="avaliacoes.html">Revisar</a></div>`
        );
      }
    } catch {
      /* ignore */
    }
  }

  alertsList.innerHTML = alerts.length ? alerts.join('') : '<div class="empty-state">Tudo certo por aqui ✅</div>';
})();

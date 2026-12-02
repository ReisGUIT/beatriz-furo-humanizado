(async function () {
  const user = await initAdminPage('metas');
  if (!user) return;

  const yearInput = document.getElementById('sel-year');
  const monthSelect = document.getElementById('sel-month');
  const goalForm = document.getElementById('goal-form');
  const goalAlert = document.getElementById('goal-alert');
  const goalSubmit = document.getElementById('goal-submit');
  const progressArea = document.getElementById('progress-area');
  const goalFormCard = document.getElementById('goal-form-card');

  const today = new Date();
  yearInput.value = today.getFullYear();
  monthSelect.innerHTML = MONTH_NAMES.map((name, idx) => `<option value="${idx + 1}">${name}</option>`).join('');
  monthSelect.value = today.getMonth() + 1;

  if (user.role !== 'admin') {
    goalForm.querySelectorAll('input, button').forEach((el) => (el.disabled = true));
    goalFormCard.querySelector('h2').textContent = 'Metas do mês (somente a administradora pode editar)';
  }

  async function load() {
    const year = Number(yearInput.value);
    const month = Number(monthSelect.value);
    progressArea.innerHTML = '<div class="empty-state">Carregando…</div>';
    try {
      const { goal, actual } = await api.get(`/goals?year=${year}&month=${month}`);
      document.getElementById('g-revenue').value = (goal.revenue_goal_cents / 100).toFixed(2).replace('.', ',');
      document.getElementById('g-appointments').value = goal.appointments_goal;
      document.getElementById('g-clients').value = goal.new_clients_goal;
      renderProgress(goal, actual);
    } catch (err) {
      progressArea.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderProgress(goal, actual) {
    progressArea.innerHTML = [
      progressBar('Faturamento', formatCurrency(actual.revenue_cents), formatCurrency(goal.revenue_goal_cents), actual.revenue_cents, goal.revenue_goal_cents),
      progressBar('Atendimentos concluídos', actual.appointments_count, goal.appointments_goal, actual.appointments_count, goal.appointments_goal),
      progressBar('Novas pacientes', actual.new_clients_count, goal.new_clients_goal, actual.new_clients_count, goal.new_clients_goal),
    ].join('');
  }

  function progressBar(label, actualLabel, goalLabel, actualValue, goalValue) {
    const pct = goalValue > 0 ? Math.min(100, Math.round((actualValue / goalValue) * 100)) : 0;
    const over = goalValue > 0 && actualValue >= goalValue;
    return `
      <div style="margin-bottom:18px;">
        <div class="section-title" style="margin-bottom:4px;">
          <strong>${label}</strong>
          <span class="small muted">${actualLabel} de ${goalLabel} (${pct}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill ${over ? 'over' : ''}" style="width:${pct}%;"></div></div>
      </div>`;
  }

  goalForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    goalAlert.innerHTML = '';
    goalSubmit.disabled = true;
    try {
      await api.post('/goals', {
        year: Number(yearInput.value),
        month: Number(monthSelect.value),
        revenue_goal_cents: parseCurrencyToCents(document.getElementById('g-revenue').value),
        appointments_goal: Number(document.getElementById('g-appointments').value) || 0,
        new_clients_goal: Number(document.getElementById('g-clients').value) || 0,
      });
      showToast('Metas salvas.', 'success');
      load();
    } catch (err) {
      goalAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    } finally {
      goalSubmit.disabled = false;
    }
  });

  yearInput.addEventListener('change', load);
  monthSelect.addEventListener('change', load);

  load();
})();

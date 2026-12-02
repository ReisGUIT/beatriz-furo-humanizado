(async function () {
  const user = await initAdminPage('dre');
  if (!user) return;
  if (user.role !== 'admin') {
    document.querySelector('.main-content').innerHTML = '<div class="alert alert-error">Apenas a administradora tem acesso ao DRE.</div>';
    return;
  }

  const yearInput = document.getElementById('sel-year');
  const monthSelect = document.getElementById('sel-month');
  const form = document.getElementById('dre-form');
  const alertBox = document.getElementById('dre-alert');
  const dreTitle = document.getElementById('dre-title');

  const today = new Date();
  yearInput.value = today.getFullYear();
  monthSelect.innerHTML = MONTH_NAMES.map((name, idx) => `<option value="${idx + 1}">${name}</option>`).join('');
  monthSelect.value = today.getMonth() + 1;

  function updateTitle() {
    dreTitle.textContent = `DRE — ${MONTH_NAMES[Number(monthSelect.value) - 1]}/${yearInput.value}`;
  }

  async function load() {
    const year = Number(yearInput.value);
    const month = Number(monthSelect.value);
    updateTitle();
    alertBox.innerHTML = '';

    try {
      const { actual } = await api.get(`/goals?year=${year}&month=${month}`);
      document.getElementById('suggested-revenue').textContent = formatCurrency(actual.revenue_cents);
    } catch {
      document.getElementById('suggested-revenue').textContent = '—';
    }

    try {
      const { entry } = await api.get(`/dre?year=${year}&month=${month}`);
      document.getElementById('d-revenue').value = entry ? (entry.revenue_cents / 100).toFixed(2).replace('.', ',') : '';
      document.getElementById('d-variable').value = entry ? (entry.variable_costs_cents / 100).toFixed(2).replace('.', ',') : '';
      document.getElementById('d-fixed').value = entry ? (entry.fixed_costs_cents / 100).toFixed(2).replace('.', ',') : '';
      document.getElementById('d-notes').value = entry ? entry.notes || '' : '';
      updateComputed();
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function updateComputed() {
    const revenue = parseCurrencyToCents(document.getElementById('d-revenue').value);
    const variable = parseCurrencyToCents(document.getElementById('d-variable').value);
    const fixed = parseCurrencyToCents(document.getElementById('d-fixed').value);
    const costs = variable + fixed;
    const net = revenue - costs;
    const margin = revenue > 0 ? ((net / revenue) * 100).toFixed(1) + '%' : '—';
    document.getElementById('r-revenue').textContent = formatCurrency(revenue);
    document.getElementById('r-costs').textContent = formatCurrency(costs);
    document.getElementById('r-net').textContent = formatCurrency(net);
    document.getElementById('r-margin').textContent = margin;
  }

  ['d-revenue', 'd-variable', 'd-fixed'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateComputed);
  });

  async function loadHistory() {
    const historyBox = document.getElementById('dre-history');
    try {
      const { entries } = await api.get('/dre');
      if (!entries.length) {
        historyBox.innerHTML = '<div class="empty-state">Nenhum DRE salvo ainda.</div>';
        return;
      }
      historyBox.innerHTML = `<div class="table-wrap"><table><thead><tr>
        <th>Mês</th><th>Receita</th><th>Custos</th><th>Resultado</th><th>Margem</th>
      </tr></thead><tbody>` +
        entries.map((e) => {
          const costs = e.variable_costs_cents + e.fixed_costs_cents;
          const net = e.revenue_cents - costs;
          const margin = e.revenue_cents > 0 ? ((net / e.revenue_cents) * 100).toFixed(1) + '%' : '—';
          return `<tr>
            <td>${MONTH_NAMES[e.month - 1]}/${e.year}</td>
            <td>${formatCurrency(e.revenue_cents)}</td>
            <td>${formatCurrency(costs)}</td>
            <td>${formatCurrency(net)}</td>
            <td>${margin}</td>
          </tr>`;
        }).join('') +
        `</tbody></table></div>`;
    } catch {
      historyBox.innerHTML = '<div class="empty-state">Não foi possível carregar o histórico.</div>';
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.innerHTML = '';
    try {
      await api.post('/dre', {
        year: Number(yearInput.value),
        month: Number(monthSelect.value),
        revenue_cents: parseCurrencyToCents(document.getElementById('d-revenue').value),
        variable_costs_cents: parseCurrencyToCents(document.getElementById('d-variable').value),
        fixed_costs_cents: parseCurrencyToCents(document.getElementById('d-fixed').value),
        notes: document.getElementById('d-notes').value.trim(),
      });
      showToast('DRE salvo.', 'success');
      loadHistory();
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  yearInput.addEventListener('change', load);
  monthSelect.addEventListener('change', load);

  load();
  loadHistory();
})();

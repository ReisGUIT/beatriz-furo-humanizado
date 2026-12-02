// Funções utilitárias compartilhadas por todas as páginas:
// chamadas à API, formatação e um pequeno sistema de aviso (toast).

const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(API_BASE + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = (data && data.error) || 'Ocorreu um erro. Tente novamente.';
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body || {}) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body || {}) }),
  del: (path) => request(path, { method: 'DELETE' }),
};

function formatCurrency(cents) {
  const value = (Number(cents) || 0) / 100;
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function parseCurrencyToCents(text) {
  if (!text) return 0;
  const normalized = String(text).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const value = parseFloat(normalized);
  if (Number.isNaN(value)) return 0;
  return Math.round(value * 100);
}

function formatDateBR(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function formatDateTimeBR(isoTimestamp) {
  if (!isoTimestamp) return '';
  const normalized = isoTimestamp.includes('T') ? isoTimestamp : isoTimestamp.replace(' ', 'T') + 'Z';
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return date.toLocaleString('pt-BR');
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const STATUS_LABELS = {
  solicitado: { label: 'Solicitado', className: 'badge-warning' },
  confirmado: { label: 'Confirmado', className: 'badge-muted' },
  concluido: { label: 'Concluído', className: 'badge-success' },
  cancelado: { label: 'Cancelado', className: 'badge-danger' },
};

function statusBadge(status) {
  const info = STATUS_LABELS[status] || { label: status, className: 'badge-muted' };
  return `<span class="badge ${info.className}">${info.label}</span>`;
}

function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = 'position:fixed;top:20px;right:20px;z-index:100;display:flex;flex-direction:column;gap:10px;max-width:320px;';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `alert alert-${type}`;
  el.style.cssText = 'box-shadow:0 8px 24px rgba(0,0,0,0.12);margin:0;';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function qs(selector, scope) { return (scope || document).querySelector(selector); }
function qsa(selector, scope) { return Array.from((scope || document).querySelectorAll(selector)); }

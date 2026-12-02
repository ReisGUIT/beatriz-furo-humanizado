import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, request } = context;
  const url = new URL(request.url);
  const year = url.searchParams.get('year');
  const month = url.searchParams.get('month');
  if (year && month) {
    const entry = await env.DB.prepare('SELECT * FROM dre_entries WHERE year=? AND month=?').bind(year, month).first();
    return json({ entry: entry || null });
  }
  const { results } = await env.DB.prepare('SELECT * FROM dre_entries ORDER BY year DESC, month DESC LIMIT 36').all();
  return json({ entries: results });
}

export async function onRequestPost(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const { year, month } = body;
  if (!year || !month) return errorJson('Informe ano e mês.', 400);
  await env.DB
    .prepare(
      `INSERT INTO dre_entries (year, month, revenue_cents, variable_costs_cents, fixed_costs_cents, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(year, month) DO UPDATE SET
         revenue_cents = excluded.revenue_cents,
         variable_costs_cents = excluded.variable_costs_cents,
         fixed_costs_cents = excluded.fixed_costs_cents,
         notes = excluded.notes,
         updated_at = datetime('now')`
    )
    .bind(year, month, body.revenue_cents || 0, body.variable_costs_cents || 0, body.fixed_costs_cents || 0, body.notes || null)
    .run();
  const entry = await env.DB.prepare('SELECT * FROM dre_entries WHERE year=? AND month=?').bind(year, month).first();
  return json({ entry });
}

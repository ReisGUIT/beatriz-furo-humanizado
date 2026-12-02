import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env, request } = context;
  const url = new URL(request.url);
  const year = parseInt(url.searchParams.get('year'), 10);
  const month = parseInt(url.searchParams.get('month'), 10);
  if (!year || !month) return errorJson('Informe ano e mês.', 400);

  const goal = await env.DB.prepare('SELECT * FROM goals WHERE year = ? AND month = ?').bind(year, month).first();

  const monthStr = String(month).padStart(2, '0');
  const prefix = `${year}-${monthStr}`;
  const revenueRow = await env.DB
    .prepare(
      `SELECT COALESCE(SUM(s.price_cents), 0) as total, COUNT(*) as count
       FROM appointments a JOIN services s ON s.id = a.service_id
       WHERE a.status = 'concluido' AND a.date LIKE ?`
    )
    .bind(`${prefix}%`)
    .first();
  const newClientsRow = await env.DB
    .prepare('SELECT COUNT(*) as count FROM patients WHERE created_at LIKE ?')
    .bind(`${prefix}%`)
    .first();

  return json({
    goal: goal || { year, month, revenue_goal_cents: 0, appointments_goal: 0, new_clients_goal: 0 },
    actual: {
      revenue_cents: revenueRow.total,
      appointments_count: revenueRow.count,
      new_clients_count: newClientsRow.count,
    },
  });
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
      `INSERT INTO goals (year, month, revenue_goal_cents, appointments_goal, new_clients_goal)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(year, month) DO UPDATE SET
         revenue_goal_cents = excluded.revenue_goal_cents,
         appointments_goal = excluded.appointments_goal,
         new_clients_goal = excluded.new_clients_goal`
    )
    .bind(year, month, body.revenue_goal_cents || 0, body.appointments_goal || 0, body.new_clients_goal || 0)
    .run();
  const goal = await env.DB.prepare('SELECT * FROM goals WHERE year = ? AND month = ?').bind(year, month).first();
  return json({ goal });
}

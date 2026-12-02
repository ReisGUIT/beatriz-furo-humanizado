import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

const VALID_STATUS = ['solicitado', 'confirmado', 'concluido', 'cancelado'];

export async function onRequestPut(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env, params, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const existing = await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(params.id).first();
  if (!existing) return errorJson('Agendamento não encontrado.', 404);
  const status = body.status && VALID_STATUS.includes(body.status) ? body.status : existing.status;
  await env.DB
    .prepare('UPDATE appointments SET date=?, time=?, status=?, notes=? WHERE id=?')
    .bind(body.date ?? existing.date, body.time ?? existing.time, status, body.notes ?? existing.notes, params.id)
    .run();
  const appointment = await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(params.id).first();
  return json({ appointment });
}

export async function onRequestDelete(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env, params } = context;
  await env.DB.prepare("UPDATE appointments SET status = 'cancelado' WHERE id = ?").bind(params.id).run();
  return json({ ok: true });
}

import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestPut(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, params, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const existing = await env.DB.prepare('SELECT * FROM reviews WHERE id = ?').bind(params.id).first();
  if (!existing) return errorJson('Avaliação não encontrada.', 404);
  await env.DB
    .prepare('UPDATE reviews SET approved = ? WHERE id = ?')
    .bind(body.approved === false ? 0 : 1, params.id)
    .run();
  const review = await env.DB.prepare('SELECT * FROM reviews WHERE id = ?').bind(params.id).first();
  return json({ review });
}

export async function onRequestDelete(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, params } = context;
  await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}

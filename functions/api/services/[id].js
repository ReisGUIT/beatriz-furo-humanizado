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
  const existing = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(params.id).first();
  if (!existing) return errorJson('Serviço não encontrado.', 404);
  await env.DB
    .prepare(
      `UPDATE services SET name=?, category=?, description=?, duration_min=?, price_cents=?, healing_time=?, care_instructions=?, image_url=?, active=? WHERE id=?`
    )
    .bind(
      body.name ?? existing.name,
      body.category ?? existing.category,
      body.description ?? existing.description,
      body.duration_min ?? existing.duration_min,
      body.price_cents ?? existing.price_cents,
      body.healing_time ?? existing.healing_time,
      body.care_instructions ?? existing.care_instructions,
      body.image_url ?? existing.image_url,
      body.active === undefined ? existing.active : body.active ? 1 : 0,
      params.id
    )
    .run();
  const service = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(params.id).first();
  return json({ service });
}

export async function onRequestDelete(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, params } = context;
  await env.DB.prepare('UPDATE services SET active = 0 WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}

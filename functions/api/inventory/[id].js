import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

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
  const existing = await env.DB.prepare('SELECT * FROM inventory_items WHERE id = ?').bind(params.id).first();
  if (!existing) return errorJson('Item não encontrado.', 404);
  await env.DB
    .prepare(
      "UPDATE inventory_items SET name=?, category=?, quantity=?, min_quantity=?, unit=?, updated_at=datetime('now') WHERE id=?"
    )
    .bind(
      body.name ?? existing.name,
      body.category ?? existing.category,
      body.quantity ?? existing.quantity,
      body.min_quantity ?? existing.min_quantity,
      body.unit ?? existing.unit,
      params.id
    )
    .run();
  const item = await env.DB.prepare('SELECT * FROM inventory_items WHERE id = ?').bind(params.id).first();
  return json({ item });
}

export async function onRequestDelete(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, params } = context;
  await env.DB.prepare('DELETE FROM inventory_items WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}

import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env } = context;
  const { results } = await env.DB.prepare('SELECT * FROM inventory_items ORDER BY category, name').all();
  return json({ items: results });
}

export async function onRequestPost(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const name = (body.name || '').trim();
  if (!name) return errorJson('Informe o nome do item.', 400);
  const result = await env.DB
    .prepare('INSERT INTO inventory_items (name, category, quantity, min_quantity, unit) VALUES (?, ?, ?, ?, ?)')
    .bind(name, body.category || null, body.quantity || 0, body.min_quantity || 0, body.unit || 'un')
    .run();
  const item = await env.DB.prepare('SELECT * FROM inventory_items WHERE id = ?').bind(result.meta.last_row_id).first();
  return json({ item }, { status: 201 });
}

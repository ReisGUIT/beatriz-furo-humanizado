import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  const includeInactive = url.searchParams.get('all') === '1';
  let services;
  if (includeInactive) {
    const { response } = await requireUser(context);
    if (response) return response;
    services = (await env.DB.prepare('SELECT * FROM services ORDER BY category, name').all()).results;
  } else {
    services = (
      await env.DB.prepare('SELECT * FROM services WHERE active = 1 ORDER BY category, name').all()
    ).results;
  }
  return json({ services });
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
  const name = (body.name || '').trim();
  const category = (body.category || '').trim();
  if (!name || !category) return errorJson('Nome e categoria são obrigatórios.', 400);
  const result = await env.DB
    .prepare(
      `INSERT INTO services (name, category, description, duration_min, price_cents, healing_time, care_instructions, image_url, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      name,
      category,
      body.description || null,
      body.duration_min || 30,
      body.price_cents || 0,
      body.healing_time || null,
      body.care_instructions || null,
      body.image_url || null,
      body.active === false ? 0 : 1
    )
    .run();
  const service = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(result.meta.last_row_id).first();
  return json({ service }, { status: 201 });
}

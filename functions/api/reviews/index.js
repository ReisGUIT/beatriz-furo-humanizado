import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  if (url.searchParams.get('all') === '1') {
    const { response } = await requireUser(context, ['admin']);
    if (response) return response;
    const { results } = await env.DB.prepare('SELECT * FROM reviews ORDER BY created_at DESC').all();
    return json({ reviews: results });
  }
  const { results } = await env.DB
    .prepare(
      `SELECT r.*, s.name as service_name FROM reviews r LEFT JOIN services s ON s.id = r.service_id
       WHERE r.approved = 1 ORDER BY r.created_at DESC LIMIT 30`
    )
    .all();
  return json({ reviews: results });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const name = (body.patient_name || '').trim();
  const rating = parseInt(body.rating, 10);
  if (!name || !rating || rating < 1 || rating > 5) {
    return errorJson('Informe seu nome e uma nota de 1 a 5.', 400);
  }
  const result = await env.DB
    .prepare('INSERT INTO reviews (patient_name, service_id, rating, comment, approved) VALUES (?, ?, ?, ?, 0)')
    .bind(name, body.service_id || null, rating, body.comment || null)
    .run();
  const review = await env.DB.prepare('SELECT * FROM reviews WHERE id = ?').bind(result.meta.last_row_id).first();
  return json({ review }, { status: 201 });
}

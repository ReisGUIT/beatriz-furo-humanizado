import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env, request } = context;
  const url = new URL(request.url);
  const search = (url.searchParams.get('q') || '').trim();
  let stmt;
  if (search) {
    stmt = env.DB
      .prepare('SELECT * FROM patients WHERE name LIKE ? OR phone LIKE ? OR document LIKE ? ORDER BY name LIMIT 200')
      .bind(`%${search}%`, `%${search}%`, `%${search}%`);
  } else {
    stmt = env.DB.prepare('SELECT * FROM patients ORDER BY name LIMIT 200');
  }
  const { results } = await stmt.all();
  return json({ patients: results });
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
  const phone = (body.phone || '').trim();
  if (!name || !phone) return errorJson('Nome e telefone são obrigatórios.', 400);

  const accessCode = Math.floor(100000 + Math.random() * 900000).toString();
  const result = await env.DB
    .prepare(
      `INSERT INTO patients (name, phone, email, birthdate, document, allergies, notes, access_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      name,
      phone,
      body.email || null,
      body.birthdate || null,
      body.document || null,
      body.allergies || null,
      body.notes || null,
      accessCode
    )
    .run();
  const patient = await env.DB.prepare('SELECT * FROM patients WHERE id = ?').bind(result.meta.last_row_id).first();
  return json({ patient }, { status: 201 });
}

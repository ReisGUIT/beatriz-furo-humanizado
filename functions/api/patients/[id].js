import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env, params } = context;
  const patient = await env.DB.prepare('SELECT * FROM patients WHERE id = ?').bind(params.id).first();
  if (!patient) return errorJson('Paciente não encontrado.', 404);
  const { results: appointments } = await env.DB
    .prepare(
      `SELECT a.*, s.name as service_name FROM appointments a
       JOIN services s ON s.id = a.service_id
       WHERE a.patient_id = ? ORDER BY a.date DESC, a.time DESC`
    )
    .bind(params.id)
    .all();
  return json({ patient, appointments });
}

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
  const existing = await env.DB.prepare('SELECT * FROM patients WHERE id = ?').bind(params.id).first();
  if (!existing) return errorJson('Paciente não encontrado.', 404);
  await env.DB
    .prepare(
      'UPDATE patients SET name=?, phone=?, email=?, birthdate=?, document=?, allergies=?, notes=? WHERE id=?'
    )
    .bind(
      body.name ?? existing.name,
      body.phone ?? existing.phone,
      body.email ?? existing.email,
      body.birthdate ?? existing.birthdate,
      body.document ?? existing.document,
      body.allergies ?? existing.allergies,
      body.notes ?? existing.notes,
      params.id
    )
    .run();
  const patient = await env.DB.prepare('SELECT * FROM patients WHERE id = ?').bind(params.id).first();
  return json({ patient });
}

export async function onRequestDelete(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, params } = context;
  await env.DB.prepare('DELETE FROM patients WHERE id = ?').bind(params.id).run();
  return json({ ok: true });
}

// Área do cliente: o paciente consulta seu próprio histórico usando
// telefone + código de acesso (gerado automaticamente no cadastro),
// sem precisar de uma conta/senha completa.
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestPost(context) {
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const phone = (body.phone || '').trim();
  const code = (body.access_code || '').trim();
  if (!phone || !code) return errorJson('Informe telefone e código de acesso.', 400);

  const patient = await env.DB
    .prepare('SELECT * FROM patients WHERE phone = ? AND access_code = ?')
    .bind(phone, code)
    .first();
  if (!patient) return errorJson('Telefone ou código de acesso incorretos.', 401);

  const { results: appointments } = await env.DB
    .prepare(
      `SELECT a.*, s.name as service_name, s.healing_time, s.care_instructions
       FROM appointments a JOIN services s ON s.id = a.service_id
       WHERE a.patient_id = ? ORDER BY a.date DESC, a.time DESC`
    )
    .bind(patient.id)
    .all();

  return json({
    patient: { id: patient.id, name: patient.name, phone: patient.phone },
    appointments,
  });
}

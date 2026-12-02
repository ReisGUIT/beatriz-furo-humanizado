import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { response } = await requireUser(context);
  if (response) return response;
  const { env, request } = context;
  const url = new URL(request.url);
  const date = url.searchParams.get('date');
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  const status = url.searchParams.get('status');

  let query = `SELECT a.*, p.name as patient_name, p.phone as patient_phone, s.name as service_name, s.price_cents
               FROM appointments a
               JOIN patients p ON p.id = a.patient_id
               JOIN services s ON s.id = a.service_id
               WHERE 1=1`;
  const binds = [];
  if (date) {
    query += ' AND a.date = ?';
    binds.push(date);
  }
  if (from) {
    query += ' AND a.date >= ?';
    binds.push(from);
  }
  if (to) {
    query += ' AND a.date <= ?';
    binds.push(to);
  }
  if (status) {
    query += ' AND a.status = ?';
    binds.push(status);
  }
  query += ' ORDER BY a.date, a.time';

  const { results } = await env.DB.prepare(query).bind(...binds).all();
  return json({ appointments: results });
}

// Criação de agendamento: usada tanto pela página pública de agendamento
// (visitante/paciente, sem login) quanto pelo painel administrativo.
export async function onRequestPost(context) {
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }

  const patientInfo = body.patient || {};
  const name = (patientInfo.name || '').trim();
  const phone = (patientInfo.phone || '').trim();
  const serviceId = body.service_id;
  const date = body.date;
  const time = body.time;
  const consentName = (body.consent_signed_name || '').trim();

  if (!name || !phone) return errorJson('Informe nome e telefone.', 400);
  if (!serviceId || !date || !time) return errorJson('Selecione serviço, data e horário.', 400);
  if (!consentName) {
    return errorJson('É necessário confirmar o consentimento informado com o nome completo.', 400);
  }

  const service = await env.DB.prepare('SELECT * FROM services WHERE id = ? AND active = 1').bind(serviceId).first();
  if (!service) return errorJson('Serviço inválido.', 400);

  let patient = await env.DB.prepare('SELECT * FROM patients WHERE phone = ?').bind(phone).first();
  if (!patient) {
    const accessCode = Math.floor(100000 + Math.random() * 900000).toString();
    const result = await env.DB
      .prepare('INSERT INTO patients (name, phone, email, document, access_code) VALUES (?, ?, ?, ?, ?)')
      .bind(name, phone, patientInfo.email || null, patientInfo.document || null, accessCode)
      .run();
    patient = await env.DB.prepare('SELECT * FROM patients WHERE id = ?').bind(result.meta.last_row_id).first();
  }

  const result = await env.DB
    .prepare(
      `INSERT INTO appointments (patient_id, service_id, date, time, status, notes, consent_signed_name, consent_signed_at)
       VALUES (?, ?, ?, ?, 'solicitado', ?, ?, datetime('now'))`
    )
    .bind(patient.id, service.id, date, time, body.notes || null, consentName)
    .run();

  const appointment = await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(result.meta.last_row_id).first();
  return json({ appointment, patient_access_code: patient.access_code }, { status: 201 });
}

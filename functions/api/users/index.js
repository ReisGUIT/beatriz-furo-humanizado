// Gestão de usuários do sistema (enfermeira/admin cria contas de auxiliares).
import { requireUser } from '../../_lib/guard.js';
import { hashPassword } from '../../_lib/crypto.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env } = context;
  const { results } = await env.DB
    .prepare('SELECT id, name, email, role, active, created_at FROM users ORDER BY name')
    .all();
  return json({ users: results });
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
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  const role = body.role === 'admin' ? 'admin' : 'assistant';
  if (!name || !email || password.length < 6) {
    return errorJson('Informe nome, e-mail e uma senha com pelo menos 6 caracteres.', 400);
  }
  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) {
    return errorJson('Já existe um usuário com este e-mail.', 409);
  }
  const { hash, salt } = await hashPassword(password);
  const result = await env.DB
    .prepare('INSERT INTO users (name, email, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?)')
    .bind(name, email, hash, salt, role)
    .run();
  const user = await env.DB
    .prepare('SELECT id, name, email, role, active, created_at FROM users WHERE id = ?')
    .bind(result.meta.last_row_id)
    .first();
  return json({ user }, { status: 201 });
}

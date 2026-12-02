import { requireUser } from '../../_lib/guard.js';
import { hashPassword, verifyPassword } from '../../_lib/crypto.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestPut(context) {
  const { user, response } = await requireUser(context);
  if (response) return response;
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const currentPassword = body.current_password || '';
  const newPassword = body.new_password || '';
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return errorJson('Informe a senha atual e uma nova senha com pelo menos 6 caracteres.', 400);
  }

  const row = await env.DB
    .prepare('SELECT password_hash, password_salt FROM users WHERE id = ?')
    .bind(user.id)
    .first();
  const ok = await verifyPassword(currentPassword, row.password_salt, row.password_hash);
  if (!ok) {
    return errorJson('Senha atual incorreta.', 401);
  }

  const { hash, salt } = await hashPassword(newPassword);
  await env.DB
    .prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?')
    .bind(hash, salt, user.id)
    .run();

  return json({ ok: true });
}

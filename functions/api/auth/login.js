import { verifyPassword } from '../../_lib/crypto.js';
import { createSession, sessionCookieHeader } from '../../_lib/auth.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo da requisição inválido.', 400);
  }
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  if (!email || !password) {
    return errorJson('Informe e-mail e senha.', 400);
  }

  const user = await env.DB
    .prepare('SELECT id, name, email, password_hash, password_salt, role FROM users WHERE email = ? AND active = 1')
    .bind(email)
    .first();
  if (!user) {
    return errorJson('E-mail ou senha incorretos.', 401);
  }

  const ok = await verifyPassword(password, user.password_salt, user.password_hash);
  if (!ok) {
    return errorJson('E-mail ou senha incorretos.', 401);
  }

  const { token } = await createSession(env.DB, user.id);
  const secure = new URL(request.url).protocol === 'https:';
  const response = json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
  response.headers.append('Set-Cookie', sessionCookieHeader(token, 60 * 60 * 24 * 30, secure));
  return response;
}

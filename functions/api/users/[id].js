import { requireUser } from '../../_lib/guard.js';
import { json, errorJson } from '../../_lib/response.js';

export async function onRequestPut(context) {
  const { response } = await requireUser(context, ['admin']);
  if (response) return response;
  const { env, params, request } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson('Corpo inválido.', 400);
  }
  const existing = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(params.id).first();
  if (!existing) return errorJson('Usuário não encontrado.', 404);
  const role = body.role === 'admin' ? 'admin' : body.role === 'assistant' ? 'assistant' : existing.role;
  const active = body.active === undefined ? existing.active : (body.active ? 1 : 0);
  await env.DB
    .prepare('UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?')
    .bind(body.name ?? existing.name, role, active, params.id)
    .run();
  const user = await env.DB
    .prepare('SELECT id, name, email, role, active, created_at FROM users WHERE id = ?')
    .bind(params.id)
    .first();
  return json({ user });
}

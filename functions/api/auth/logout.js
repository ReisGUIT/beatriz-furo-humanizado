import { destroySession, clearCookieHeader } from '../../_lib/auth.js';
import { json } from '../../_lib/response.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  await destroySession(env.DB, request);
  const secure = new URL(request.url).protocol === 'https:';
  const response = json({ ok: true });
  response.headers.append('Set-Cookie', clearCookieHeader(secure));
  return response;
}

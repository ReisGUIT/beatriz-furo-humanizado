import { getSessionUser } from '../../_lib/auth.js';
import { json } from '../../_lib/response.js';

export async function onRequestGet(context) {
  const user = await getSessionUser(context.env.DB, context.request);
  return json({ user });
}

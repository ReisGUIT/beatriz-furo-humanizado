// Helper para proteger endpoints: confere se existe uma sessão válida
// e, opcionalmente, se o usuário tem um dos papéis exigidos (roles).

import { getSessionUser } from './auth.js';
import { errorJson } from './response.js';

export async function requireUser(context, roles) {
  const user = await getSessionUser(context.env.DB, context.request);
  if (!user) {
    return { user: null, response: errorJson('Não autenticado. Faça login novamente.', 401) };
  }
  if (roles && roles.length && !roles.includes(user.role)) {
    return { user, response: errorJson('Seu perfil não tem permissão para esta ação.', 403) };
  }
  return { user, response: null };
}

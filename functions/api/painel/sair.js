// Encerra a sessão atual.
import { json, encerrarSessao, cookieApagado, auditar } from '../../../lib/painel.js';

export async function onRequestPost({ request, env }) {
  await auditar(env, request, 'logout');
  await encerrarSessao(request, env);
  return json({ ok: true }, 200, { 'set-cookie': cookieApagado() });
}

// Protege todas as rotas /api/painel/*: sem sessão válida, nada é respondido.
import { json, preparar, sessaoValida, origemOk } from '../../../lib/painel.js';

export async function onRequest(ctx) {
  const { request, env, next, data } = ctx;
  if (!env.DB || !env.ADMIN_SENHA || env.ADMIN_SENHA.length < 8) return json({ erro: 'painel_indisponivel' }, 503);
  await preparar(env.DB);
  const caminho = new URL(request.url).pathname;
  if (request.method !== 'GET' && request.method !== 'HEAD' && !origemOk(request)) return json({ erro: 'origem' }, 403);
  if (+(request.headers.get('content-length') || 0) > 32768) return json({ erro: 'grande_demais' }, 413);
  if (caminho !== '/api/painel/login') {
    const s = await sessaoValida(request, env);
    if (!s) return json({ erro: 'sessao' }, 401);
    data.sessao = s;
  }
  const r = await next();
  const h = new Headers(r.headers);
  h.set('cache-control', 'no-store');
  h.set('x-robots-tag', 'noindex');
  h.set('x-content-type-options', 'nosniff');
  return new Response(r.body, { status: r.status, headers: h });
}

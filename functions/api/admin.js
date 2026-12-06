// Moderação de comentários. Exige o cabeçalho x-senha igual à variável ADMIN_SENHA do Cloudflare.
import { preparar } from './avaliacoes.js';

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function autorizado(request, env) {
  const s = request.headers.get('x-senha') || '';
  return env.ADMIN_SENHA && env.ADMIN_SENHA.length >= 8 && s === env.ADMIN_SENHA;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ erro: 'sem_banco' }, 503);
  if (!autorizado(request, env)) return json({ erro: 'senha' }, 401);
  await preparar(env.DB);
  const status = new URL(request.url).searchParams.get('status') === 'aprovado' ? 'aprovado' : 'pendente';
  const { results } = await env.DB.prepare('SELECT id, alvo, nota, nome, texto, status, criado FROM avaliacoes WHERE status = ? ORDER BY criado DESC LIMIT 200').bind(status).all();
  return json({ itens: results });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ erro: 'sem_banco' }, 503);
  if (!autorizado(request, env)) return json({ erro: 'senha' }, 401);
  const b = await request.json().catch(() => ({}));
  const id = Math.round(+b.id);
  if (!id) return json({ erro: 'id' }, 400);
  if (b.acao === 'aprovar') await env.DB.prepare("UPDATE avaliacoes SET status = 'aprovado' WHERE id = ?").bind(id).run();
  else if (b.acao === 'ocultar') await env.DB.prepare("UPDATE avaliacoes SET status = 'oculto' WHERE id = ?").bind(id).run();
  else if (b.acao === 'apagar') await env.DB.prepare('DELETE FROM avaliacoes WHERE id = ?').bind(id).run();
  else return json({ erro: 'acao' }, 400);
  return json({ ok: true });
}

// Moderação de comentários das avaliações.
import { json, auditar } from '../../../lib/painel.js';
import { preparar } from '../avaliacoes.js';

const STATUS = { pendente: 'pendente', aprovado: 'aprovado', oculto: 'oculto' };

export async function onRequestGet({ request, env }) {
  await preparar(env.DB);
  const st = STATUS[new URL(request.url).searchParams.get('status')] || 'pendente';
  const { results } = await env.DB.prepare('SELECT id, alvo, nota, nome, texto, status, criado FROM avaliacoes WHERE status = ? ORDER BY criado DESC LIMIT 300').bind(st).all();
  return json({ itens: results });
}

export async function onRequestPost({ request, env }) {
  await preparar(env.DB);
  let b = {};
  try { b = await request.json(); } catch (e) {}
  const id = Number.isInteger(b.id) ? b.id : parseInt(b.id, 10);
  if (!(id > 0)) return json({ erro: 'id' }, 400);
  const antes = await env.DB.prepare('SELECT id, alvo, nota, nome, status FROM avaliacoes WHERE id = ?').bind(id).first();
  if (!antes) return json({ erro: 'nao_encontrada' }, 404);
  if (b.acao === 'aprovar') await env.DB.prepare("UPDATE avaliacoes SET status = 'aprovado' WHERE id = ?").bind(id).run();
  else if (b.acao === 'ocultar') await env.DB.prepare("UPDATE avaliacoes SET status = 'oculto' WHERE id = ?").bind(id).run();
  else if (b.acao === 'apagar') await env.DB.prepare('DELETE FROM avaliacoes WHERE id = ?').bind(id).run();
  else return json({ erro: 'acao' }, 400);
  await auditar(env, request, 'avaliacao_' + b.acao, antes.alvo, { id, nota: antes.nota, nome: antes.nome, de: antes.status });
  return json({ ok: true });
}

// Planos de assinatura (cadastro do administrador).
import { json, auditar } from '../../../lib/painel.js';
import { prepararFin, PERIODOS, texto, centavos, idOk } from '../../../lib/financeiro.js';

export async function onRequestGet({ env }) {
  await prepararFin(env.DB);
  const { results } = await env.DB.prepare('SELECT p.*, (SELECT COUNT(*) FROM fin_assinantes a WHERE a.plano_id = p.id AND a.status IN (\'ativa\', \'teste\')) AS assinantes FROM fin_planos p ORDER BY p.ativo DESC, p.nome').all();
  return json({ itens: results });
}

export async function onRequestPost({ request, env }) {
  await prepararFin(env.DB);
  let b = {};
  try { b = await request.json(); } catch (e) { return json({ erro: 'formato' }, 400); }
  if (b.acao !== 'salvar') return json({ erro: 'acao' }, 400);
  const nome = texto(b.nome, 80);
  if (nome.length < 2) return json({ erro: 'campo', campo: 'nome', msg: 'Dê um nome ao plano.' }, 400);
  const periodicidade = PERIODOS[b.periodicidade] ? b.periodicidade : null;
  if (!periodicidade) return json({ erro: 'campo', campo: 'periodicidade', msg: 'Escolha a periodicidade.' }, 400);
  let valor = null;
  if (b.valor !== null && b.valor !== undefined && b.valor !== '') {
    valor = centavos(b.valor, { zero: true });
    if (valor === null) return json({ erro: 'campo', campo: 'valor', msg: 'Valor inválido.' }, 400);
  }
  const descricao = texto(b.descricao, 400);
  const ativo = b.ativo === false ? 0 : 1;
  const agora = new Date().toISOString();
  if (b.id) {
    const id = idOk(b.id);
    const antes = id && await env.DB.prepare('SELECT * FROM fin_planos WHERE id = ?').bind(id).first();
    if (!antes) return json({ erro: 'nao_encontrado' }, 404);
    await env.DB.prepare('UPDATE fin_planos SET nome = ?, valor_centavos = ?, periodicidade = ?, descricao = ?, ativo = ?, atualizado = ? WHERE id = ?')
      .bind(nome, valor, periodicidade, descricao, ativo, agora, id).run();
    await auditar(env, request, 'plano_editar', nome, { id, antes: { nome: antes.nome, valor: antes.valor_centavos, periodicidade: antes.periodicidade, ativo: antes.ativo }, depois: { nome, valor, periodicidade, ativo } });
    return json({ ok: true, id });
  }
  const r = await env.DB.prepare('INSERT INTO fin_planos (nome, valor_centavos, periodicidade, descricao, ativo, criado, atualizado) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(nome, valor, periodicidade, descricao, ativo, agora, agora).run();
  const id = r.meta.last_row_id;
  await auditar(env, request, 'plano_criar', nome, { id, valor, periodicidade });
  return json({ ok: true, id });
}

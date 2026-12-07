// Pagamentos registrados manualmente. Nunca são apagados: um lançamento errado é estornado, com motivo.
import { json, auditar } from '../../../lib/painel.js';
import { prepararFin, FORMAS, competenciaOk, dataValida, mesValido, hojeSP, texto, centavos, idOk } from '../../../lib/financeiro.js';

export async function onRequestGet({ request, env }) {
  await prepararFin(env.DB);
  const q = new URL(request.url).searchParams;
  const mes = q.get('mes');
  if (!mesValido(mes)) return json({ erro: 'mes' }, 400);
  const { results } = await env.DB.prepare(`SELECT g.id, g.assinante_id, a.empresa, g.valor_centavos, g.valor_devido_centavos, g.data_pagamento, g.competencia, g.forma, g.observacao, g.estornado, g.estorno_motivo, g.estornado_em, g.criado
    FROM fin_pagamentos g JOIN fin_assinantes a ON a.id = g.assinante_id WHERE substr(g.data_pagamento, 1, 7) = ? ORDER BY g.data_pagamento DESC, g.id DESC`).bind(mes).all();
  return json({ itens: results });
}

export async function onRequestPost({ request, env }) {
  await prepararFin(env.DB);
  let b = {};
  try { b = await request.json(); } catch (e) { return json({ erro: 'formato' }, 400); }
  const campo = (c, msg, s = 400) => json({ erro: 'campo', campo: c, msg }, s);

  if (b.acao === 'registrar') {
    const id = idOk(b.assinante_id);
    const a = id && await env.DB.prepare('SELECT * FROM fin_assinantes WHERE id = ?').bind(id).first();
    if (!a) return json({ erro: 'nao_encontrado' }, 404);
    const valor = centavos(b.valor);
    if (valor === null) return campo('valor', 'Informe o valor recebido (maior que zero).');
    if (!dataValida(b.data)) return campo('data', 'Data do pagamento inválida.');
    if (b.data > hojeSP()) return campo('data', 'A data do pagamento não pode estar no futuro.');
    if (!competenciaOk(a, b.competencia)) return campo('competencia', 'Período de referência inválido para esta assinatura.');
    const forma = FORMAS.includes(b.forma) ? b.forma : null;
    if (!forma) return campo('forma', 'Escolha a forma de pagamento.');
    const chave = typeof b.chave === 'string' && /^[a-f0-9-]{16,64}$/.test(b.chave) ? b.chave : null;
    if (!chave) return json({ erro: 'chave' }, 400);
    const repetido = await env.DB.prepare('SELECT id FROM fin_pagamentos WHERE chave = ?').bind(chave).first();
    if (repetido) return json({ ok: true, id: repetido.id, repetido: true }); // clique duplo: não registra duas vezes
    if (!b.confirmar_duplicado) {
      const ja = await env.DB.prepare('SELECT COALESCE(SUM(valor_centavos), 0) AS s, COUNT(*) AS n FROM fin_pagamentos WHERE assinante_id = ? AND competencia = ? AND estornado = 0').bind(id, b.competencia).first();
      if (ja.n && ja.s >= a.valor_centavos) return json({ erro: 'duplicado', msg: 'Este período já está quitado para esta empresa. Confirme se é mesmo um pagamento a mais.', jaPago: ja.s }, 409);
    }
    const r = await env.DB.prepare('INSERT INTO fin_pagamentos (assinante_id, valor_centavos, valor_devido_centavos, data_pagamento, competencia, forma, observacao, chave, criado) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(id, valor, a.valor_centavos, b.data, b.competencia, forma, texto(b.observacao, 300), chave, new Date().toISOString()).run();
    const pid = r.meta.last_row_id;
    await auditar(env, request, 'pagamento_registrar', a.empresa, { pagamento: pid, valor, data: b.data, competencia: b.competencia, forma });
    return json({ ok: true, id: pid });
  }

  if (b.acao === 'estornar') {
    const id = idOk(b.id);
    const p = id && await env.DB.prepare('SELECT g.*, a.empresa FROM fin_pagamentos g JOIN fin_assinantes a ON a.id = g.assinante_id WHERE g.id = ?').bind(id).first();
    if (!p) return json({ erro: 'nao_encontrado' }, 404);
    if (p.estornado) return json({ erro: 'ja_estornado', msg: 'Este lançamento já foi estornado.' }, 409);
    const motivo = texto(b.motivo, 300);
    if (motivo.length < 3) return campo('motivo', 'Escreva o motivo do estorno.');
    await env.DB.prepare('UPDATE fin_pagamentos SET estornado = 1, estorno_motivo = ?, estornado_em = ? WHERE id = ? AND estornado = 0').bind(motivo, new Date().toISOString(), id).run();
    await auditar(env, request, 'pagamento_estornar', p.empresa, { pagamento: id, valor: p.valor_centavos, competencia: p.competencia, motivo });
    return json({ ok: true });
  }
  return json({ erro: 'acao' }, 400);
}

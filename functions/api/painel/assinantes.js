// Empresas assinantes: cadastro, situação de pagamento e histórico.
import { json, auditar } from '../../../lib/painel.js';
import { prepararFin, PERIODOS, STATUS, situacao, hojeSP, dataValida, texto, centavos, idOk } from '../../../lib/financeiro.js';

const CAMPOS = 'a.id, a.empresa, a.responsavel, a.telefone, a.email, a.documento, a.lugar_slug, a.plano_id, a.valor_centavos, a.periodicidade, a.dia_vencimento, a.inicio, a.status, a.observacoes, a.criado, a.atualizado, p.nome AS plano_nome';

export async function onRequestGet({ request, env }) {
  await prepararFin(env.DB);
  const hoje = hojeSP();
  const id = idOk(new URL(request.url).searchParams.get('id'));
  if (id) {
    const a = await env.DB.prepare(`SELECT ${CAMPOS} FROM fin_assinantes a LEFT JOIN fin_planos p ON p.id = a.plano_id WHERE a.id = ?`).bind(id).first();
    if (!a) return json({ erro: 'nao_encontrado' }, 404);
    const { results: pags } = await env.DB.prepare('SELECT id, valor_centavos, valor_devido_centavos, data_pagamento, competencia, forma, observacao, estornado, estorno_motivo, estornado_em, criado FROM fin_pagamentos WHERE assinante_id = ? ORDER BY competencia DESC, id DESC').bind(id).all();
    const validos = pags.filter((p) => !p.estornado);
    const total = validos.reduce((s, p) => s + p.valor_centavos, 0);
    return json({ assinante: { ...a, ...situacao(a, validos, hoje) }, pagamentos: pags, totalPago: total, hoje });
  }
  const [{ results: lista }, { results: pags }] = await env.DB.batch([
    env.DB.prepare(`SELECT ${CAMPOS} FROM fin_assinantes a LEFT JOIN fin_planos p ON p.id = a.plano_id ORDER BY a.empresa COLLATE NOCASE`),
    env.DB.prepare('SELECT assinante_id, competencia, valor_centavos, valor_devido_centavos FROM fin_pagamentos WHERE estornado = 0')
  ]);
  const porAss = new Map();
  for (const p of pags) { if (!porAss.has(p.assinante_id)) porAss.set(p.assinante_id, []); porAss.get(p.assinante_id).push(p); }
  return json({ itens: lista.map((a) => ({ ...a, ...situacao(a, porAss.get(a.id) || [], hoje) })), hoje });
}

function validar(b) {
  const e = (campo, msg) => ({ erro: { campo, msg } });
  const empresa = texto(b.empresa, 120);
  if (empresa.length < 2) return e('empresa', 'Informe o nome da empresa.');
  const email = texto(b.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return e('email', 'E-mail inválido.');
  const periodicidade = PERIODOS[b.periodicidade] ? b.periodicidade : null;
  if (!periodicidade) return e('periodicidade', 'Escolha a periodicidade.');
  const valor = centavos(b.valor, { zero: true });
  if (valor === null) return e('valor', 'Informe o valor contratado (pode ser 0 para cortesia).');
  const dia = idOk(b.dia_vencimento);
  if (!dia || dia > 31) return e('dia_vencimento', 'Dia de vencimento entre 1 e 31.');
  if (!dataValida(b.inicio)) return e('inicio', 'Data de início inválida.');
  const status = STATUS.includes(b.status) ? b.status : null;
  if (!status) return e('status', 'Situação inválida.');
  const slug = texto(b.lugar_slug, 80);
  if (slug && !/^[a-z0-9-]+$/.test(slug)) return e('lugar_slug', 'Estabelecimento inválido.');
  return { v: {
    empresa, responsavel: texto(b.responsavel, 80), telefone: texto(b.telefone, 30), email, documento: texto(b.documento, 30),
    lugar_slug: slug || null, plano_id: b.plano_id ? idOk(b.plano_id) : null, valor_centavos: valor, periodicidade,
    dia_vencimento: dia, inicio: b.inicio, status, observacoes: texto(b.observacoes, 1000)
  } };
}

export async function onRequestPost({ request, env }) {
  await prepararFin(env.DB);
  let b = {};
  try { b = await request.json(); } catch (e) { return json({ erro: 'formato' }, 400); }
  const agora = new Date().toISOString();

  if (b.acao === 'salvar') {
    const r = validar(b);
    if (r.erro) return json({ erro: 'campo', ...r.erro }, 400);
    const v = r.v;
    if (v.plano_id && !(await env.DB.prepare('SELECT id FROM fin_planos WHERE id = ?').bind(v.plano_id).first())) return json({ erro: 'campo', campo: 'plano_id', msg: 'Plano não encontrado.' }, 400);
    if (b.id) {
      const id = idOk(b.id);
      const antes = id && await env.DB.prepare('SELECT * FROM fin_assinantes WHERE id = ?').bind(id).first();
      if (!antes) return json({ erro: 'nao_encontrado' }, 404);
      const nPag = (await env.DB.prepare('SELECT COUNT(*) AS n FROM fin_pagamentos WHERE assinante_id = ? AND estornado = 0').bind(id).first()).n;
      if (nPag && (antes.inicio !== v.inicio || antes.periodicidade !== v.periodicidade))
        return json({ erro: 'campo', campo: antes.inicio !== v.inicio ? 'inicio' : 'periodicidade', msg: 'Já existem pagamentos registrados. Início e periodicidade não podem mudar, para não desalinhar o histórico.' }, 409);
      await env.DB.prepare('UPDATE fin_assinantes SET empresa=?, responsavel=?, telefone=?, email=?, documento=?, lugar_slug=?, plano_id=?, valor_centavos=?, periodicidade=?, dia_vencimento=?, inicio=?, status=?, observacoes=?, atualizado=? WHERE id=?')
        .bind(v.empresa, v.responsavel, v.telefone, v.email, v.documento, v.lugar_slug, v.plano_id, v.valor_centavos, v.periodicidade, v.dia_vencimento, v.inicio, v.status, v.observacoes, agora, id).run();
      const mud = {};
      for (const k of Object.keys(v)) if (String(antes[k] ?? '') !== String(v[k] ?? '')) mud[k] = { de: antes[k], para: v[k] };
      await auditar(env, request, 'assinante_editar', v.empresa, { id, mudancas: mud });
      return json({ ok: true, id });
    }
    const ins = await env.DB.prepare('INSERT INTO fin_assinantes (empresa, responsavel, telefone, email, documento, lugar_slug, plano_id, valor_centavos, periodicidade, dia_vencimento, inicio, status, observacoes, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(v.empresa, v.responsavel, v.telefone, v.email, v.documento, v.lugar_slug, v.plano_id, v.valor_centavos, v.periodicidade, v.dia_vencimento, v.inicio, v.status, v.observacoes, agora, agora).run();
    const id = ins.meta.last_row_id;
    await auditar(env, request, 'assinante_criar', v.empresa, { id, valor: v.valor_centavos, periodicidade: v.periodicidade, status: v.status });
    return json({ ok: true, id });
  }

  if (b.acao === 'status') {
    const id = idOk(b.id), status = STATUS.includes(b.status) ? b.status : null;
    if (!id || !status) return json({ erro: 'dados' }, 400);
    const antes = await env.DB.prepare('SELECT empresa, status FROM fin_assinantes WHERE id = ?').bind(id).first();
    if (!antes) return json({ erro: 'nao_encontrado' }, 404);
    await env.DB.prepare('UPDATE fin_assinantes SET status = ?, atualizado = ? WHERE id = ?').bind(status, agora, id).run();
    await auditar(env, request, 'assinante_status', antes.empresa, { id, de: antes.status, para: status, motivo: texto(b.motivo, 300) });
    return json({ ok: true });
  }

  if (b.acao === 'apagar') {
    const id = idOk(b.id);
    const antes = id && await env.DB.prepare('SELECT empresa FROM fin_assinantes WHERE id = ?').bind(id).first();
    if (!antes) return json({ erro: 'nao_encontrado' }, 404);
    const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM fin_pagamentos WHERE assinante_id = ?').bind(id).first()).n;
    if (n) return json({ erro: 'tem_pagamentos', msg: 'Este assinante tem pagamentos no histórico e não pode ser apagado. Use "Mudar situação" e escolha Cancelada.' }, 409);
    if (texto(b.confirmacao, 120) !== antes.empresa) return json({ erro: 'confirmacao', msg: 'Digite o nome exato da empresa para confirmar.' }, 400);
    await env.DB.prepare('DELETE FROM fin_assinantes WHERE id = ?').bind(id).run();
    await auditar(env, request, 'assinante_apagar', antes.empresa, { id });
    return json({ ok: true });
  }
  return json({ erro: 'acao' }, 400);
}

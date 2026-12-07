// Resumo financeiro: só valores registrados como pagos (e não estornados) contam como recebidos.
import { json } from '../../../lib/painel.js';
import { prepararFin, PERIODOS, situacao, hojeSP, somaMeses } from '../../../lib/financeiro.js';

export async function onRequestGet({ env }) {
  await prepararFin(env.DB);
  const hoje = hojeSP(), mes = hoje.slice(0, 7), inicio12 = somaMeses(mes, -11);
  const [{ results: ass }, { results: pags }, { results: porMes }] = await env.DB.batch([
    env.DB.prepare('SELECT id, empresa, valor_centavos, periodicidade, dia_vencimento, inicio, status FROM fin_assinantes'),
    env.DB.prepare('SELECT assinante_id, competencia, valor_centavos, valor_devido_centavos FROM fin_pagamentos WHERE estornado = 0'),
    env.DB.prepare('SELECT substr(data_pagamento, 1, 7) AS mes, SUM(valor_centavos) AS total, COUNT(*) AS n FROM fin_pagamentos WHERE estornado = 0 AND data_pagamento >= ? GROUP BY 1').bind(inicio12 + '-01')
  ]);
  const porAss = new Map();
  for (const p of pags) { if (!porAss.has(p.assinante_id)) porAss.set(p.assinante_id, []); porAss.get(p.assinante_id).push(p); }
  let contratadoMensal = 0, emAberto = 0;
  const cont = { ativa: 0, teste: 0, pausada: 0, cancelada: 0 }, atrasadas = [], vencendo = [];
  for (const a of ass) {
    cont[a.status] = (cont[a.status] || 0) + 1;
    if (a.status !== 'ativa') continue;
    contratadoMensal += a.valor_centavos / PERIODOS[a.periodicidade];
    const s = situacao(a, porAss.get(a.id) || [], hoje);
    emAberto += s.emAberto;
    if (s.situacao === 'atrasada') atrasadas.push({ id: a.id, empresa: a.empresa, vencimento: s.vencimento, dias: -s.dias, emAberto: s.emAberto, periodos: s.periodosAbertos });
    else if (s.situacao === 'vence_logo') vencendo.push({ id: a.id, empresa: a.empresa, vencimento: s.vencimento, dias: s.dias, valor: a.valor_centavos });
  }
  atrasadas.sort((x, y) => y.dias - x.dias); vencendo.sort((x, y) => x.dias - y.dias);
  const mapa = Object.fromEntries(porMes.map((m) => [m.mes, m]));
  const meses = []; for (let i = 0; i < 12; i++) { const m = somaMeses(inicio12, i); meses.push({ mes: m, total: mapa[m]?.total || 0, n: mapa[m]?.n || 0 }); }
  const ano = hoje.slice(0, 4);
  const doAno = (await env.DB.prepare('SELECT COALESCE(SUM(valor_centavos), 0) AS s FROM fin_pagamentos WHERE estornado = 0 AND substr(data_pagamento, 1, 4) = ?').bind(ano).first()).s;
  return json({
    hoje, mes, recebidoMes: mapa[mes]?.total || 0, pagamentosMes: mapa[mes]?.n || 0, recebidoAno: doAno, ano,
    contratadoMensal: Math.round(contratadoMensal), emAberto, contagem: cont, atrasadas, vencendo, meses
  });
}

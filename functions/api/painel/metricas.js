// Métricas do site para o painel (somente leitura, protegido pelo _middleware).
// GET /api/painel/metricas?de=AAAA-MM-DD&ate=AAAA-MM-DD
import { json } from '../../../lib/painel.js';
import { hojeSP, dataValida } from '../../../lib/financeiro.js';

const DIA = 86400000;
const soma = (d, n) => new Date(new Date(d + 'T12:00:00Z').getTime() + n * DIA).toISOString().slice(0, 10);
const dias = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / DIA) + 1;

export async function onRequestGet({ request, env }) {
  const db = env.DB;
  await db.prepare('CREATE TABLE IF NOT EXISTS met_dia (dia TEXT NOT NULL, tipo TEXT NOT NULL, chave TEXT NOT NULL, sub TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dia, tipo, chave, sub)) WITHOUT ROWID').run();
  const u = new URL(request.url), hoje = hojeSP();
  let ate = u.searchParams.get('ate'), de = u.searchParams.get('de');
  if (!dataValida(ate) || ate > hoje) ate = hoje;
  if (!dataValida(de) || de > ate) de = soma(ate, -6);
  if (dias(de, ate) > 400) de = soma(ate, -399);
  const n = dias(de, ate), antAte = soma(de, -1), antDe = soma(de, -n);

  const [serie, agg, ant, desde] = await db.batch([
    db.prepare("SELECT dia, tipo, SUM(n) AS n FROM met_dia WHERE dia BETWEEN ? AND ? AND tipo IN ('pv', 'visita', 'clique') GROUP BY dia, tipo").bind(de, ate),
    db.prepare("SELECT tipo, chave, sub, SUM(n) AS n FROM met_dia WHERE dia BETWEEN ? AND ? AND tipo != 'total' GROUP BY tipo, chave, sub").bind(de, ate),
    db.prepare("SELECT tipo, chave, SUM(n) AS n FROM met_dia WHERE dia BETWEEN ? AND ? AND tipo IN ('pv', 'visita', 'clique') GROUP BY tipo, chave").bind(antDe, antAte),
    db.prepare('SELECT MIN(dia) AS dia FROM met_dia')
  ]);
  return json({
    de, ate, hoje, anterior: { de: antDe, ate: antAte }, desde: (desde.results[0] || {}).dia || null,
    serie: serie.results, linhas: agg.results, linhasAnterior: ant.results
  });
}

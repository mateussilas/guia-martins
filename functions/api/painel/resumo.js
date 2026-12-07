// Números da página inicial do painel.
import { json } from '../../../lib/painel.js';
import { preparar as prepararAval } from '../avaliacoes.js';

export async function onRequestGet({ request, env }) {
  let cat = { lugares: [], pontos: [] };
  try {
    const r = await env.ASSETS.fetch(new Request(new URL('/_dados/catalogo.json', request.url)));
    if (r.ok) cat = await r.json();
  } catch (e) {}
  await prepararAval(env.DB);
  const [av, at] = await env.DB.batch([
    env.DB.prepare('SELECT status, COUNT(*) AS n FROM avaliacoes GROUP BY status'),
    env.DB.prepare('SELECT quando, acao, alvo FROM painel_auditoria ORDER BY id DESC LIMIT 8')
  ]);
  const st = Object.fromEntries(av.results.map((x) => [x.status, x.n]));
  const total = av.results.reduce((a, x) => a + x.n, 0);
  return json({
    lugares: cat.lugares.length,
    lugaresExemplo: cat.lugares.filter((l) => l.exemplo).length,
    porCategoria: cat.lugares.reduce((a, l) => { a[l.catLabel] = (a[l.catLabel] || 0) + 1; return a; }, {}),
    pontos: cat.pontos.length,
    avaliacoes: { total, pendentes: st.pendente || 0, aprovadas: st.aprovado || 0, ocultas: st.oculto || 0, soNota: st.sem_texto || 0 },
    atividade: at.results,
    catalogoGerado: cat.gerado || null
  });
}

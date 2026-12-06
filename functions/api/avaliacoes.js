// Avaliações (1 a 5 estrelas) guardadas no banco D1 do Cloudflare (ligação "DB").
// GET  /api/avaliacoes?alvo=lugar/slug   -> média, total, distribuição e comentários aprovados
// GET  /api/avaliacoes?resumo=1          -> média e total de todos os alvos (para os cards)
// POST /api/avaliacoes {alvo, nota, nome, texto, site}

const json = (d, s = 200, extra = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', ...extra } });
const ALVO = /^(lugar|passeios)\/[a-z0-9-]{1,80}$/;

export async function preparar(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS avaliacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alvo TEXT NOT NULL, nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
      nome TEXT, texto TEXT, status TEXT NOT NULL DEFAULT 'sem_texto',
      criado TEXT NOT NULL, chave TEXT NOT NULL UNIQUE)`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_alvo ON avaliacoes (alvo, status)')
  ]);
}

async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function alvoExiste(env, request, alvo) {
  // confere se a página existe no site, para ninguém criar alvos falsos
  try {
    const u = new URL('/' + alvo + '/', request.url);
    const r = env.ASSETS ? await env.ASSETS.fetch(new Request(u, { method: 'HEAD' })) : { ok: true };
    return r.ok;
  } catch (e) { return false; }
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ erro: 'sem_banco' }, 503);
  await preparar(env.DB);
  const url = new URL(request.url);
  if (url.searchParams.get('resumo')) {
    const { results } = await env.DB.prepare('SELECT alvo, ROUND(AVG(nota), 1) AS media, COUNT(*) AS total FROM avaliacoes GROUP BY alvo').all();
    const out = {};
    for (const r of results) out[r.alvo] = { media: r.media, total: r.total };
    return json(out, 200, { 'cache-control': 'public, max-age=60' });
  }
  const alvo = url.searchParams.get('alvo') || '';
  if (!ALVO.test(alvo)) return json({ erro: 'alvo_invalido' }, 400);
  const [agg, dist, coms] = await env.DB.batch([
    env.DB.prepare('SELECT ROUND(AVG(nota), 1) AS media, COUNT(*) AS total FROM avaliacoes WHERE alvo = ?').bind(alvo),
    env.DB.prepare('SELECT nota, COUNT(*) AS n FROM avaliacoes WHERE alvo = ? GROUP BY nota').bind(alvo),
    env.DB.prepare("SELECT nome, nota, texto, criado FROM avaliacoes WHERE alvo = ? AND status = 'aprovado' ORDER BY criado DESC LIMIT 30").bind(alvo)
  ]);
  const d = [0, 0, 0, 0, 0];
  for (const r of dist.results) d[r.nota - 1] = r.n;
  return json({ media: agg.results[0].media || 0, total: agg.results[0].total || 0, distribuicao: d, comentarios: coms.results }, 200, { 'cache-control': 'public, max-age=30' });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ erro: 'sem_banco' }, 503);
  let b;
  try { b = await request.json(); } catch (e) { return json({ erro: 'formato' }, 400); }
  if (b.site) return json({ ok: true }); // campo-isca: robôs preenchem, pessoas não veem
  const alvo = String(b.alvo || ''), nota = Math.round(+b.nota);
  if (!ALVO.test(alvo) || !(nota >= 1 && nota <= 5)) return json({ erro: 'dados_invalidos' }, 400);
  if (!(await alvoExiste(env, request, alvo))) return json({ erro: 'alvo_inexistente' }, 404);
  const nome = String(b.nome || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const texto = String(b.texto || '').trim().replace(/\n{3,}/g, '\n\n').slice(0, 500);
  const ip = request.headers.get('cf-connecting-ip') || '0';
  const mes = new Date().toISOString().slice(0, 7);
  const chave = await hash([ip, alvo, mes, env.SAL || 'guia-martins'].join('|'));
  await preparar(env.DB);
  try {
    await env.DB.prepare('INSERT INTO avaliacoes (alvo, nota, nome, texto, status, criado, chave) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(alvo, nota, nome || null, texto || null, texto ? 'pendente' : 'sem_texto', new Date().toISOString(), chave).run();
  } catch (e) {
    if (String(e).includes('UNIQUE')) return json({ erro: 'ja_avaliou' }, 409);
    return json({ erro: 'falha' }, 500);
  }
  return json({ ok: true, moderacao: !!texto });
}

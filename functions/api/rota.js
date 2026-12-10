// Rota pelas ruas até um lugar do guia.
// POST /api/rota {de:[lat,lng], para:[lat,lng], modo:'carro'|'pe'}
// -> {distancia_m, duracao_s, linha:[[lat,lng],...], modo, fonte, aviso_destino_m}
//
// Serviços usados (gratuitos, sem chave, baseados no OpenStreetMap):
//   1º routing.openstreetmap.de (FOSSGIS, perfis carro e a pé)
//   2º router.project-osrm.org (servidor de demonstração do OSRM, só carro) como reserva
// A localização do visitante não é guardada: só passa por aqui para pedir a rota.
// O banco guarda apenas um código do aparelho e a hora, para limitar abusos.

const json = (d, s = 200) => new Response(JSON.stringify(d), {
  status: s,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

const LIMITE_HORA = 60;     // rotas por aparelho por hora
const TEMPO_MAX = 8000;     // ms esperando o serviço de rotas
const DIST_MAX_KM = 1500;   // origem mais longe que isso não é atendida
// só calcula rotas até a região de Martins (o guia não é um roteador genérico)
const REGIAO = { latMin: -6.25, latMax: -5.95, lngMin: -38.10, lngMax: -37.75 };

const num = (v) => (typeof v === 'number' && isFinite(v) ? v : NaN);
function ponto(v) {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const la = num(v[0]), lo = num(v[1]);
  if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) return null;
  return [Math.round(la * 1e5) / 1e5, Math.round(lo * 1e5) / 1e5];
}
function km(a, b) {
  const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function pedir(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TEMPO_MAX);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'GuiaMartins/1.0 (+https://guia-martins.pages.dev)', accept: 'application/json' } });
    if (r.status === 429) return { erro: 'servico_ocupado' };
    const j = await r.json().catch(() => null);
    if (!j) return { erro: 'servico_indisponivel' };
    if (j.code === 'NoRoute' || j.code === 'NoSegment') return { erro: 'sem_rota' };
    if (j.code !== 'Ok' || !j.routes || !j.routes[0]) return { erro: 'servico_indisponivel' };
    return { ok: j };
  } catch (e) {
    return { erro: 'servico_indisponivel' };
  } finally { clearTimeout(t); }
}

export async function onRequestPost({ request, env }) {
  const origem = request.headers.get('origin');
  if (origem && origem !== new URL(request.url).origin) return json({ erro: 'origem' }, 403);
  if (!/^application\/json/i.test(request.headers.get('content-type') || '')) return json({ erro: 'formato' }, 415);
  if (+(request.headers.get('content-length') || 0) > 1024) return json({ erro: 'grande_demais' }, 413);
  let b;
  try { b = await request.json(); } catch (e) { return json({ erro: 'dados_invalidos' }, 400); }
  const de = ponto(b && b.de), para = ponto(b && b.para);
  const modo = b && b.modo === 'pe' ? 'pe' : 'carro';
  if (!de || !para) return json({ erro: 'dados_invalidos' }, 400);
  if (!(para[0] >= REGIAO.latMin && para[0] <= REGIAO.latMax && para[1] >= REGIAO.lngMin && para[1] <= REGIAO.lngMax)) return json({ erro: 'destino_fora' }, 400);
  if (km(de, para) > DIST_MAX_KM) return json({ erro: 'muito_longe' }, 422);

  // limite por aparelho (sem guardar a localização)
  if (env.DB) {
    try {
      const ip = request.headers.get('cf-connecting-ip') || '0';
      const ipH = (await hash(ip + '|rota|' + (env.SAL || 'guia-martins'))).slice(0, 32);
      const agora = Date.now();
      await env.DB.batch([
        env.DB.prepare('CREATE TABLE IF NOT EXISTS rota_pedidos (id INTEGER PRIMARY KEY AUTOINCREMENT, ip_hash TEXT NOT NULL, quando TEXT NOT NULL)'),
        env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_rota_ped ON rota_pedidos (ip_hash, quando)')
      ]);
      const [, rec] = await env.DB.batch([
        env.DB.prepare('DELETE FROM rota_pedidos WHERE quando < ?').bind(new Date(agora - 864e5).toISOString()),
        env.DB.prepare('SELECT COUNT(*) AS n FROM rota_pedidos WHERE ip_hash = ? AND quando > ?').bind(ipH, new Date(agora - 36e5).toISOString())
      ]);
      if (rec.results[0].n >= LIMITE_HORA) return json({ erro: 'muitas_rotas' }, 429);
      await env.DB.prepare('INSERT INTO rota_pedidos (ip_hash, quando) VALUES (?, ?)').bind(ipH, new Date(agora).toISOString()).run();
    } catch (e) { /* se o banco falhar, segue sem o limite */ }
  }

  const par = `${de[1]},${de[0]};${para[1]},${para[0]}?overview=full&geometries=geojson&alternatives=false&steps=false`;
  const fontes = modo === 'pe'
    ? [['https://routing.openstreetmap.de/routed-foot/route/v1/foot/', 'OSRM (FOSSGIS)']]
    : [['https://routing.openstreetmap.de/routed-car/route/v1/driving/', 'OSRM (FOSSGIS)'], ['https://router.project-osrm.org/route/v1/driving/', 'OSRM']];
  let res = null, fonte = '', ultimoErro = 'servico_indisponivel';
  for (const [base, nome] of fontes) {
    const r = await pedir(base + par);
    if (r.ok) { res = r.ok; fonte = nome; break; }
    ultimoErro = r.erro;
    if (r.erro === 'sem_rota') break;
  }
  if (!res) return json({ erro: ultimoErro }, ultimoErro === 'sem_rota' ? 422 : 503);

  const rota = res.routes[0];
  const coords = (rota.geometry && rota.geometry.coordinates) || [];
  if (coords.length < 2 || !(rota.distance >= 0) || !(rota.duration >= 0)) return json({ erro: 'servico_indisponivel' }, 503);
  // a rota termina na rua mais próxima do destino: avisa se ficar longe do ponto exato
  const wp = res.waypoints || [];
  const fimRua = wp[1] && isFinite(wp[1].distance) ? Math.round(wp[1].distance) : 0;
  const inicioRua = wp[0] && isFinite(wp[0].distance) ? Math.round(wp[0].distance) : 0;
  return json({
    distancia_m: Math.round(rota.distance),
    duracao_s: Math.round(rota.duration),
    linha: coords.map((c) => [Math.round(c[1] * 1e5) / 1e5, Math.round(c[0] * 1e5) / 1e5]),
    modo, fonte,
    aviso_destino_m: fimRua,
    aviso_origem_m: inicioRua
  });
}

export function onRequestGet() { return json({ erro: 'use_post' }, 405); }

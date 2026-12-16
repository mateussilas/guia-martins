// Métricas do site: contagens agregadas por dia, sem cookies e sem identificar ninguém.
// POST /api/m  (enviado pelo navegador com sendBeacon)
//   {t:'pv', p:'/lugar/x/', n:1|0 (visita nova), u:1|0 (1ª vez nesta página na visita), r:'host de origem', s:'utm_source'}
//   {t:'c',  p:'/pagina/', a:'whatsapp'|..., x:'/pagina-alvo/'}
//   {t:'b',  p:'/', q:'termo buscado'}
// Nada de IP, aparelho exato ou localização é guardado por pessoa: só somas do dia
// (ex.: "3 visitas vindas do Instagram em 15/12"). A cidade vem da rede (aproximada) e entra só na soma.

const DIA_MAX_EVENTOS = 15000;          // trava de segurança da cota gratuita do D1
const POR_MINUTO = 60;                  // por endereço, em cada servidor da Cloudflare
const ACOES = ['whatsapp', 'ligar', 'instagram', 'rota', 'rota_google', 'cardapio', 'compartilhar', 'copiar_endereco', 'contato_guia', 'site_externo'];
const FIXAS = ['/', '/pousadas/', '/passeios/', '/mapa/'];
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|headless|lighthouse|pagespeed|python|curl|wget|axios|node-fetch|go-http/i;

const vazio = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
const hojeSP = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

let pronto = false;
async function preparar(db) {
  if (pronto) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS met_dia (dia TEXT NOT NULL, tipo TEXT NOT NULL, chave TEXT NOT NULL, sub TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (dia, tipo, chave, sub)) WITHOUT ROWID').run();
  pronto = true;
}

// páginas válidas: as fixas e as de lugares e passeios que existem no catálogo
let catalogo = null, catalogoEm = 0;
async function paginas(env, request) {
  if (catalogo && Date.now() - catalogoEm < 10 * 60 * 1000) return catalogo;
  const s = new Set(FIXAS);
  try {
    const r = await env.ASSETS.fetch(new Request(new URL('/_dados/catalogo.json', request.url)));
    const c = await r.json();
    (c.lugares || []).forEach((l) => s.add('/lugar/' + l.slug + '/'));
    (c.pontos || []).forEach((p) => s.add('/passeios/' + p.slug + '/'));
  } catch (e) { /* sem catálogo: só as fixas */ }
  catalogo = s; catalogoEm = Date.now();
  return s;
}
function normPag(p) {
  if (typeof p !== 'string') return '';
  p = p.toLowerCase().split(/[?#]/)[0].replace(/index\.html$/, '');
  if (!/^\/[a-z0-9\-\/]{0,120}$/.test(p)) return '';
  if (!p.endsWith('/')) p += '/';
  return p.replace(/\/{2,}/g, '/');
}

const janela = new Map();
function limite(ip) {
  const m = Math.floor(Date.now() / 60000), k = ip + '|' + m;
  const n = (janela.get(k) || 0) + 1;
  janela.set(k, n);
  if (janela.size > 5000) for (const x of janela.keys()) if (!x.endsWith('|' + m)) janela.delete(x);
  return n <= POR_MINUTO;
}

function aparelho(ua) {
  if (/iPad|Tablet|Nexus 7|Nexus 10|SM-T|Kindle|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'Tablet';
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return 'Celular';
  return 'Computador';
}

function origem(host, src, ua) {
  const s = String(src || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
  if (s) {
    if (/^(qr|qrcode|cartaz|folder|ficha)/.test(s)) return 'QR code / impresso';
    if (/insta|^ig$/.test(s)) return 'Instagram';
    if (/whats|^wa$|^zap/.test(s)) return 'WhatsApp';
    if (/face|^fb$/.test(s)) return 'Facebook';
    return 'Campanha: ' + s;
  }
  const h = String(host || '').toLowerCase().replace(/^www\./, '');
  if (!h) {
    // navegadores dentro dos apps não mandam a origem, mas se identificam
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'Facebook';
    return 'Direto (link, favorito ou digitado)';
  }
  if (/(^|\.)google\./.test(h)) return 'Google';
  if (/instagram\.com$/.test(h)) return 'Instagram';
  if (/(facebook\.com|fb\.com|fb\.me)$/.test(h)) return 'Facebook';
  if (/(whatsapp\.com|wa\.me)$/.test(h)) return 'WhatsApp';
  if (/bing\.com$/.test(h)) return 'Bing';
  if (/(youtube\.com|youtu\.be)$/.test(h)) return 'YouTube';
  if (/tiktok\.com$/.test(h)) return 'TikTok';
  if (/(^t\.co|twitter\.com|x\.com)$/.test(h)) return 'X (Twitter)';
  if (/duckduckgo\.com$/.test(h)) return 'DuckDuckGo';
  if (/yahoo\./.test(h)) return 'Yahoo';
  return /^[a-z0-9.-]{3,60}$/.test(h) ? h : 'Outros sites';
}

function cidade(cf) {
  if (!cf) return '';
  if (cf.country && cf.country !== 'BR') return 'Fora do Brasil (' + String(cf.country).slice(0, 2) + ')';
  const c = String(cf.city || '').slice(0, 40), uf = String(cf.regionCode || '').slice(0, 2);
  return c ? c + (uf ? ' – ' + uf : '') : (uf ? 'Interior – ' + uf : '');
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return vazio();
    const url = new URL(request.url);
    const o = request.headers.get('origin');
    if (o ? o !== url.origin : request.headers.get('sec-fetch-site') !== 'same-origin') return vazio();
    if (+(request.headers.get('content-length') || 0) > 1024) return vazio();
    const ua = request.headers.get('user-agent') || '';
    if (!ua || BOT.test(ua)) return vazio();
    if (!limite(request.headers.get('cf-connecting-ip') || '0')) return vazio();

    let b;
    try { const t = await request.text(); if (t.length > 1024) return vazio(); b = JSON.parse(t); } catch (e) { return vazio(); }
    if (!b || typeof b !== 'object') return vazio();

    const validas = await paginas(env, request);
    const pag = normPag(b.p);
    if (!validas.has(pag)) return vazio();

    const linhas = [];
    if (b.t === 'pv') {
      linhas.push(['pv', pag, '']);
      if (b.u) linhas.push(['pvu', pag, '']);
      if (b.n) {
        linhas.push(['visita', pag, '']);
        linhas.push(['origem', origem(b.r, b.s, ua), '']);
        linhas.push(['aparelho', aparelho(ua), '']);
        const c = cidade(request.cf);
        if (c) linhas.push(['cidade', c, '']);
      }
    } else if (b.t === 'c') {
      if (!ACOES.includes(b.a)) return vazio();
      let alvo = b.x ? normPag(b.x) : pag;
      if (!validas.has(alvo)) alvo = pag;
      linhas.push(['clique', b.a, alvo]);
    } else if (b.t === 'b') {
      const q = String(b.q || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (q.length < 2) return vazio();
      linhas.push(['busca', q, '']);
    } else return vazio();

    const db = env.DB;
    await preparar(db);
    const dia = hojeSP();
    const tot = await db.prepare("SELECT n FROM met_dia WHERE dia = ? AND tipo = 'total' AND chave = '' AND sub = ''").bind(dia).first();
    if (tot && tot.n >= DIA_MAX_EVENTOS) return vazio();
    linhas.push(['total', '', '']);
    const up = 'INSERT INTO met_dia (dia, tipo, chave, sub, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT (dia, tipo, chave, sub) DO UPDATE SET n = n + 1';
    await db.batch(linhas.map((l) => db.prepare(up).bind(dia, l[0], l[1], l[2])));
  } catch (e) { /* métrica nunca atrapalha o site */ }
  return vazio();
}

export const onRequestGet = () => new Response('Método não permitido', { status: 405 });

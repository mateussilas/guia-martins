// Buscas no Google (Search Console) para o painel. Somente leitura, protegido pelo _middleware.
// GET /api/painel/buscas?dias=28
//
// Usa uma "conta de serviço" do Google Cloud com acesso de leitura à propriedade do site
// no Search Console. A chave fica só no Cloudflare (segredo GSC_CHAVE, o arquivo JSON inteiro),
// nunca no navegador nem no GitHub. Propriedade: GSC_SITE (padrão: o endereço do site).
// O resultado fica guardado no D1 por 6 horas (o Google atualiza esses dados uma vez por dia).
import { json } from '../../../lib/painel.js';

const VALIDADE_MS = 6 * 3600 * 1000;
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const txt64 = (s) => b64url(new TextEncoder().encode(s));

async function token(chave) {
  const pem = String(chave.private_key || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const agora = Math.floor(Date.now() / 1000);
  const corpo = txt64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + txt64(JSON.stringify({
    iss: chave.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: agora, exp: agora + 3000
  }));
  const ass = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(corpo));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + corpo + '.' + b64url(ass)
  });
  const j = await r.json().catch(() => ({}));
  if (!j.access_token) throw new Error('token');
  return j.access_token;
}

const hojeFortaleza = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(new Date());
const soma = (d, n) => new Date(new Date(d + 'T12:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10);

export async function onRequestGet({ request, env }) {
  if (!env.GSC_CHAVE) return json({ configurado: false });
  let chave;
  try { chave = JSON.parse(env.GSC_CHAVE); } catch (e) { return json({ configurado: true, erro: 'chave_invalida' }); }
  const site = env.GSC_SITE || (new URL(request.url).origin + '/');
  const dias = [7, 28, 90].includes(+new URL(request.url).searchParams.get('dias')) ? +new URL(request.url).searchParams.get('dias') : 28;
  const db = env.DB, k = 'gsc:' + dias;
  await db.prepare('CREATE TABLE IF NOT EXISTS gsc_cache (k TEXT PRIMARY KEY, v TEXT NOT NULL, t INTEGER NOT NULL)').run();
  const g = await db.prepare('SELECT v, t FROM gsc_cache WHERE k = ?').bind(k).first();
  if (g && Date.now() - g.t < VALIDADE_MS) return new Response(g.v, { headers: { 'content-type': 'application/json; charset=utf-8' } });

  // o Google demora uns 2 dias para fechar os números de um dia
  const fim = soma(hojeFortaleza(), -2), ini = soma(fim, -(dias - 1));
  let tk;
  try { tk = await token(chave); } catch (e) { return json({ configurado: true, erro: 'acesso_negado', email: chave.client_email || '' }); }
  const url = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(site) + '/searchAnalytics/query';
  const pedir = async (dim, lim) => {
    const r = await fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + tk, 'content-type': 'application/json' },
      body: JSON.stringify({ startDate: ini, endDate: fim, dimensions: dim, rowLimit: lim, dataState: 'final' }) });
    if (r.status === 403) throw new Error('sem_permissao');
    if (!r.ok) throw new Error('falha');
    return ((await r.json()).rows || []).map((x) => ({ k: (x.keys || [])[0] || '', cliques: x.clicks, vezes: x.impressions, ctr: x.ctr, pos: x.position }));
  };
  try {
    const [total, termos, paginas, serie] = await Promise.all([pedir([], 1), pedir(['query'], 25), pedir(['page'], 15), pedir(['date'], 100)]);
    const v = JSON.stringify({ configurado: true, site, de: ini, ate: fim, dias, total: total[0] || { cliques: 0, vezes: 0, ctr: 0, pos: 0 }, termos, paginas, serie, gerado: Date.now() });
    await db.prepare('INSERT OR REPLACE INTO gsc_cache (k, v, t) VALUES (?, ?, ?)').bind(k, v, Date.now()).run();
    return new Response(v, { headers: { 'content-type': 'application/json; charset=utf-8' } });
  } catch (e) {
    return json({ configurado: true, erro: e.message === 'sem_permissao' ? 'sem_permissao' : 'falha', email: chave.client_email || '', site });
  }
}

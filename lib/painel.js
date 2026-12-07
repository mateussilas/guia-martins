// Base do painel administrativo: sessões, limite de tentativas e registro de atividades.
// Tudo é verificado no servidor. O navegador só recebe um cookie que o JavaScript não lê.

export const COOKIE = '__Host-gm_painel';
export const DURACAO_S = 12 * 60 * 60; // sessão vale 12 horas
export const LIMITE_IP = 5;            // tentativas erradas por aparelho em 15 minutos
export const LIMITE_GERAL = 30;        // tentativas erradas no total em 1 hora

export const json = (d, s = 200, extra = {}) => new Response(JSON.stringify(d), {
  status: s,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', ...extra }
});

export async function sha(txt) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(txt)));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// comparação em tempo constante (não revela quantos caracteres acertou)
export function iguais(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export const ipHash = async (request, env) => (await sha((request.headers.get('cf-connecting-ip') || '0') + '|' + (env.SAL || 'gm-painel'))).slice(0, 32);

let pronto = false;
export async function preparar(db) {
  if (pronto) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS painel_sessoes (token_hash TEXT PRIMARY KEY, criada TEXT NOT NULL, expira TEXT NOT NULL, ip_hash TEXT, agente TEXT)'),
    db.prepare('CREATE TABLE IF NOT EXISTS painel_tentativas (id INTEGER PRIMARY KEY AUTOINCREMENT, ip_hash TEXT NOT NULL, quando TEXT NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_painel_tent ON painel_tentativas (ip_hash, quando)'),
    db.prepare('CREATE TABLE IF NOT EXISTS painel_auditoria (id INTEGER PRIMARY KEY AUTOINCREMENT, quando TEXT NOT NULL, acao TEXT NOT NULL, alvo TEXT, detalhes TEXT, ip_hash TEXT)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_painel_aud ON painel_auditoria (quando)')
  ]);
  pronto = true;
}

export function lerCookie(request, nome) {
  const c = request.headers.get('cookie') || '';
  for (const parte of c.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nome) return parte.slice(i + 1).trim();
  }
  return '';
}

export const cookieSessao = (token) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURACAO_S}`;
export const cookieApagado = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export async function criarSessao(request, env, ip) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = [...bytes].map((x) => x.toString(16).padStart(2, '0')).join('');
  const agora = new Date();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM painel_sessoes WHERE expira < ?').bind(agora.toISOString()),
    env.DB.prepare('INSERT INTO painel_sessoes (token_hash, criada, expira, ip_hash, agente) VALUES (?, ?, ?, ?, ?)')
      .bind(await sha(token), agora.toISOString(), new Date(agora.getTime() + DURACAO_S * 1000).toISOString(), ip, String(request.headers.get('user-agent') || '').slice(0, 160))
  ]);
  return token;
}

export async function sessaoValida(request, env) {
  const token = lerCookie(request, COOKIE);
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const h = await sha(token);
  const s = await env.DB.prepare('SELECT token_hash, criada, expira FROM painel_sessoes WHERE token_hash = ? AND expira > ?').bind(h, new Date().toISOString()).first();
  return s || null;
}

export async function encerrarSessao(request, env) {
  const token = lerCookie(request, COOKIE);
  if (token) await env.DB.prepare('DELETE FROM painel_sessoes WHERE token_hash = ?').bind(await sha(token)).run();
}

// pedidos que alteram dados só valem vindos do próprio site e com o cabeçalho do painel
export function origemOk(request) {
  const o = request.headers.get('origin');
  return !!o && o === new URL(request.url).origin && request.headers.get('x-painel') === '1';
}

export async function auditar(env, request, acao, alvo = '', detalhes = null) {
  try {
    await env.DB.prepare('INSERT INTO painel_auditoria (quando, acao, alvo, detalhes, ip_hash) VALUES (?, ?, ?, ?, ?)')
      .bind(new Date().toISOString(), acao, String(alvo || '').slice(0, 200), detalhes ? JSON.stringify(detalhes).slice(0, 2000) : null, await ipHash(request, env)).run();
  } catch (e) { /* o registro nunca derruba a operação principal */ }
}

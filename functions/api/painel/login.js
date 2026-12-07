// Entrada no painel: só a senha do administrador (segredo ADMIN_SENHA no Cloudflare).
import { json, sha, iguais, ipHash, criarSessao, cookieSessao, auditar, LIMITE_IP, LIMITE_GERAL } from '../../../lib/painel.js';

export async function onRequestPost({ request, env }) {
  const ip = await ipHash(request, env);
  const agora = Date.now();
  const [porIp, geral] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM painel_tentativas WHERE ip_hash = ? AND quando > ?').bind(ip, new Date(agora - 15 * 60e3).toISOString()),
    env.DB.prepare('SELECT COUNT(*) AS n FROM painel_tentativas WHERE quando > ?').bind(new Date(agora - 60 * 60e3).toISOString())
  ]);
  const nIp = porIp.results[0].n, nGeral = geral.results[0].n;
  if (nIp >= LIMITE_IP || nGeral >= LIMITE_GERAL) {
    await auditar(env, request, 'login_bloqueado');
    return json({ erro: 'bloqueado', minutos: nIp >= LIMITE_IP ? 15 : 60 }, 429);
  }
  let corpo = {};
  try { corpo = await request.json(); } catch (e) {}
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  const ok = senha.length > 0 && senha.length <= 200 && iguais(await sha(senha), await sha(env.ADMIN_SENHA));
  if (!ok) {
    await env.DB.prepare('INSERT INTO painel_tentativas (ip_hash, quando) VALUES (?, ?)').bind(ip, new Date().toISOString()).run();
    await auditar(env, request, 'login_falhou');
    await new Promise((r) => setTimeout(r, 600));
    return json({ erro: 'senha', restantes: Math.max(0, LIMITE_IP - nIp - 1) }, 401);
  }
  await env.DB.prepare('DELETE FROM painel_tentativas WHERE ip_hash = ?').bind(ip).run();
  const token = await criarSessao(request, env, ip);
  await auditar(env, request, 'login');
  return json({ ok: true }, 200, { 'set-cookie': cookieSessao(token) });
}

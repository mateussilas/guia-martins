// Registro de atividades do painel (somente leitura).
import { json } from '../../../lib/painel.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT id, quando, acao, alvo, detalhes FROM painel_auditoria ORDER BY id DESC LIMIT 300').all();
  return json({ itens: results });
}

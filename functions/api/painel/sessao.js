// Informa se a sessão está ativa e até quando vale.
import { json } from '../../../lib/painel.js';

export async function onRequestGet({ data }) {
  return json({ ok: true, criada: data.sessao.criada, expira: data.sessao.expira });
}

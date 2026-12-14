// Cópia de segurança do painel (só leitura): planos, assinantes, pagamentos, avaliações e registro de atividades.
// Protegida pelo _middleware: sem sessão válida, nada é respondido. O download fica registrado nas atividades.
import { json, auditar } from '../../../lib/painel.js';
import { prepararFin } from '../../../lib/financeiro.js';
import { preparar as prepararAval } from '../avaliacoes.js';

const TABELAS = {
  planos: 'SELECT * FROM fin_planos ORDER BY id',
  assinantes: 'SELECT * FROM fin_assinantes ORDER BY id',
  pagamentos: 'SELECT * FROM fin_pagamentos ORDER BY id',
  avaliacoes: 'SELECT id, alvo, nota, nome, texto, status, criado FROM avaliacoes ORDER BY id',
  atividades: 'SELECT id, quando, acao, alvo, detalhes FROM painel_auditoria ORDER BY id'
};

export async function onRequestGet({ request, env }) {
  await prepararFin(env.DB);
  await prepararAval(env.DB);
  const nomes = Object.keys(TABELAS);
  const rs = await env.DB.batch(nomes.map((k) => env.DB.prepare(TABELAS[k])));
  const copia = {
    sistema: 'Guia Martins',
    gerado: new Date().toISOString(),
    aviso: 'Valores em centavos. Guarde este arquivo em local seguro: ele contém dados dos assinantes.',
    contagem: {},
    dados: {}
  };
  nomes.forEach((k, i) => { copia.dados[k] = rs[i].results; copia.contagem[k] = rs[i].results.length; });
  await auditar(env, request, 'backup_baixar', '', copia.contagem);
  return json(copia);
}

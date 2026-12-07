// Assinantes, planos e pagamentos registrados manualmente pelo administrador.
// Dinheiro sempre em centavos (inteiros). Datas como texto AAAA-MM-DD no fuso de São Paulo.
// Nada aqui é estimado: "recebido" é só o que foi registrado como pago e não estornado.

export const PERIODOS = { mensal: 1, trimestral: 3, semestral: 6, anual: 12 };
export const STATUS = ['ativa', 'teste', 'pausada', 'cancelada'];
export const FORMAS = ['pix', 'dinheiro', 'transferencia', 'cartao', 'boleto', 'outro'];
export const VALOR_MAX = 100000000; // R$ 1.000.000,00 por lançamento

let pronto = false;
export async function prepararFin(db) {
  if (pronto) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS fin_planos (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL, valor_centavos INTEGER CHECK (valor_centavos IS NULL OR valor_centavos >= 0), periodicidade TEXT NOT NULL DEFAULT 'mensal', descricao TEXT, ativo INTEGER NOT NULL DEFAULT 1, criado TEXT NOT NULL, atualizado TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fin_assinantes (id INTEGER PRIMARY KEY AUTOINCREMENT, empresa TEXT NOT NULL, responsavel TEXT, telefone TEXT, email TEXT, documento TEXT, lugar_slug TEXT, plano_id INTEGER REFERENCES fin_planos(id), valor_centavos INTEGER NOT NULL CHECK (valor_centavos >= 0), periodicidade TEXT NOT NULL, dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31), inicio TEXT NOT NULL, status TEXT NOT NULL, observacoes TEXT, criado TEXT NOT NULL, atualizado TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS fin_pagamentos (id INTEGER PRIMARY KEY AUTOINCREMENT, assinante_id INTEGER NOT NULL REFERENCES fin_assinantes(id), valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0), valor_devido_centavos INTEGER NOT NULL DEFAULT 0, data_pagamento TEXT NOT NULL, competencia TEXT NOT NULL, forma TEXT NOT NULL, observacao TEXT, estornado INTEGER NOT NULL DEFAULT 0, estorno_motivo TEXT, estornado_em TEXT, chave TEXT UNIQUE, criado TEXT NOT NULL)`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_fin_pag_ass ON fin_pagamentos (assinante_id, competencia)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_fin_pag_data ON fin_pagamentos (data_pagamento)')
  ]);
  pronto = true;
}

// ---------- datas ----------
export const hojeSP = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
export const dataValida = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s;
export const mesValido = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
export function somaMeses(ym, n) {
  const [a, m] = ym.split('-').map(Number);
  const t = a * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
const difMeses = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 * 12 + m2) - (y1 * 12 + m1); };
export function vencimentoDe(ym, dia, inicio) {
  const [a, m] = ym.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const v = `${ym}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`;
  return inicio && v < inicio ? inicio : v; // o primeiro vencimento nunca fica antes do início
}
const dias = (de, ate) => Math.round((Date.parse(ate + 'T12:00:00Z') - Date.parse(de + 'T12:00:00Z')) / 864e5);

// competência válida para a assinatura: alinhada ao início e ao período
export function competenciaOk(a, ym) {
  if (!mesValido(ym)) return false;
  const d = difMeses(a.inicio.slice(0, 7), ym);
  return d >= 0 && d % PERIODOS[a.periodicidade] === 0 && d <= 1200;
}

// ---------- situação de uma assinatura ----------
// pags: pagamentos não estornados desta assinatura
export function situacao(a, pags, hoje = hojeSP()) {
  const n = PERIODOS[a.periodicidade] || 1;
  const porComp = new Map();
  for (const p of pags) {
    const x = porComp.get(p.competencia) || { pago: 0, devido: 0 };
    x.pago += p.valor_centavos; x.devido = Math.max(x.devido, p.valor_devido_centavos || 0);
    porComp.set(p.competencia, x);
  }
  const quitada = (ym) => { const x = porComp.get(ym); return !!x && x.pago >= (x.devido || a.valor_centavos); };
  const r = { situacao: a.status, proxima: null, vencimento: null, dias: null, periodosAbertos: 0, emAberto: 0, pagoAte: null, parcial: false };
  // próxima competência sem quitação
  let comp = a.inicio.slice(0, 7), voltas = 0;
  while (quitada(comp) && voltas < 1200) { r.pagoAte = comp; comp = somaMeses(comp, n); voltas++; }
  r.proxima = comp;
  r.vencimento = vencimentoDe(comp, a.dia_vencimento, a.inicio);
  r.parcial = porComp.has(comp);
  if (a.status !== 'ativa') return r;
  if (a.valor_centavos === 0) { r.situacao = 'cortesia'; return r; }
  r.dias = dias(hoje, r.vencimento);
  // períodos vencidos e não quitados (para o valor em aberto)
  let c = comp, k = 0;
  while (k < 240 && vencimentoDe(c, a.dia_vencimento, a.inicio) < hoje) {
    if (!quitada(c)) { const x = porComp.get(c); r.periodosAbertos++; r.emAberto += Math.max(0, a.valor_centavos - (x ? x.pago : 0)); }
    c = somaMeses(c, n); k++;
  }
  r.situacao = r.dias < 0 ? 'atrasada' : r.dias <= 7 ? 'vence_logo' : 'em_dia';
  return r;
}

// ---------- validação de entrada ----------
export const texto = (v, max) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim().slice(0, max);
export function centavos(v, { zero = false } = {}) {
  const n = typeof v === 'number' ? v : NaN;
  if (!Number.isInteger(n) || n > VALOR_MAX || n < 0 || (!zero && n === 0)) return null;
  return n;
}
export const idOk = (v) => { const n = typeof v === 'number' ? v : parseInt(v, 10); return Number.isInteger(n) && n > 0 ? n : null; };

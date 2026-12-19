// Tempo em Martins (RN): agora, próximos dias, nascer e pôr do sol.
// GET /api/clima -> {atualizado, agora:{temp,sensacao,umidade,vento,codigo,dia}, dias:[{data,max,min,chuva,codigo,nascer,por}]}
//
// Fonte: Open-Meteo (open-meteo.com), gratuita e sem chave, dados CC BY 4.0.
// A resposta fica guardada no D1 por 30 minutos: o serviço externo é consultado
// no máximo 2 vezes por hora, não importa quantas pessoas abram o site.
// Nada do visitante é enviado nem guardado.

const LAT = -6.0866, LNG = -37.9100;      // centro de Martins
const VALIDADE_MS = 30 * 60 * 1000;
const TEMPO_MAX = 6000;
const URL_OM = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LNG +
  '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset' +
  '&timezone=America%2FFortaleza&forecast_days=5';

const resp = (corpo, s = 200, cache = 'public, max-age=600') => new Response(corpo, {
  status: s,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache }
});

const r1 = (n) => (typeof n === 'number' && isFinite(n) ? Math.round(n) : null);
const hora = (s) => (typeof s === 'string' && s.length >= 16 ? s.slice(11, 16) : null);

function resumir(j) {
  const c = j.current || {}, d = j.daily || {};
  if (typeof c.temperature_2m !== 'number' || !Array.isArray(d.time)) return null;
  return {
    atualizado: Date.now(),
    agora: {
      temp: r1(c.temperature_2m), sensacao: r1(c.apparent_temperature), umidade: r1(c.relative_humidity_2m),
      vento: r1(c.wind_speed_10m), codigo: r1(c.weather_code), dia: c.is_day === 1, hora: hora(c.time)
    },
    dias: d.time.slice(0, 5).map((t, i) => ({
      data: t, max: r1(d.temperature_2m_max[i]), min: r1(d.temperature_2m_min[i]),
      chuva: r1((d.precipitation_probability_max || [])[i]), codigo: r1(d.weather_code[i]),
      nascer: hora(d.sunrise[i]), por: hora(d.sunset[i])
    }))
  };
}

async function buscar() {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TEMPO_MAX);
  try {
    const r = await fetch(URL_OM, { signal: ctl.signal, headers: { 'user-agent': 'GuiaMartins/1.0 (+https://guia-martins.pages.dev)', accept: 'application/json' } });
    if (!r.ok) return null;
    return resumir(await r.json());
  } catch (e) {
    return null;
  } finally { clearTimeout(t); }
}

export async function onRequestGet({ env }) {
  const db = env.DB;
  let guardado = null;
  if (db) {
    try {
      guardado = await db.prepare('SELECT v, t FROM clima_cache WHERE k = ?').bind('martins').first();
    } catch (e) {
      try { await db.prepare('CREATE TABLE IF NOT EXISTS clima_cache (k TEXT PRIMARY KEY, v TEXT NOT NULL, t INTEGER NOT NULL)').run(); } catch (e2) { /* segue sem cache */ }
    }
  }
  if (guardado && Date.now() - guardado.t < VALIDADE_MS) return resp(guardado.v);

  const novo = await buscar();
  if (novo) {
    const v = JSON.stringify(novo);
    if (db) { try { await db.prepare('INSERT OR REPLACE INTO clima_cache (k, v, t) VALUES (?, ?, ?)').bind('martins', v, novo.atualizado).run(); } catch (e) { /* ignora */ } }
    return resp(v);
  }
  // serviço fora do ar: usa o último dado se tiver até 6 horas; senão avisa
  if (guardado && Date.now() - guardado.t < 6 * 3600 * 1000) return resp(guardado.v, 200, 'public, max-age=120');
  return resp(JSON.stringify({ erro: 'indisponivel' }), 503, 'no-store');
}

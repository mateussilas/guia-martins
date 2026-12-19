// Agenda de eventos de Martins: content/eventos/*.json -> /agenda/ e bloco na página inicial.
// Eventos que já terminaram saem do site no build e também no navegador (agenda.js),
// porque o site só é reconstruído quando algo é publicado.
import fs from 'node:fs';
import path from 'node:path';

export const CATS_EVENTO = {
  religioso: 'Religioso', show: 'Show', festa: 'Festa', gastronomia: 'Gastronomia',
  cultura: 'Cultura', esporte: 'Esporte', feira: 'Feira', outro: 'Evento'
};
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

const dataOk = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.slice(0, 10));
const horaOk = (s) => typeof s === 'string' && /^\d{1,2}:\d{2}$/.test(s.trim());
const hh = (s) => { const [h, m] = s.trim().split(':'); return h.padStart(2, '0') + ':' + m; };
const partes = (d) => d.slice(0, 10).split('-').map(Number);
const dow = (d) => { const [y, m, dd] = partes(d); return new Date(Date.UTC(y, m - 1, dd)).getUTCDay(); };
const horaTxt = (h) => { const [a, b] = h.split(':'); return b === '00' ? `${+a}h` : `${+a}h${b}`; };
export const hojeFortaleza = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(new Date());

export async function carregarEventos({ ROOT, img, slugOf, pontos = [] }) {
  const dir = path.join(ROOT, 'content', 'eventos');
  if (!fs.existsSync(dir)) return [];
  const hoje = hojeFortaleza();
  const out = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let e;
    try { e = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (err) { console.warn('  ! evento inválido:', f); continue; }
    if (e.publicado === false || !e.titulo || !dataOk(e.data_inicio)) continue;
    const ini = e.data_inicio.slice(0, 10);
    const fim = dataOk(e.data_fim) && e.data_fim.slice(0, 10) >= ini ? e.data_fim.slice(0, 10) : ini;
    if (fim < hoje) continue; // já passou
    const p = e.passeio ? pontos.find((x) => x.slug === String(e.passeio).trim()) : null;
    const pc = p && p.localizacao_conferida !== false && +p.latitude && +p.longitude;
    const lat = +e.latitude || (pc ? +p.latitude : 0), lng = +e.longitude || (pc ? +p.longitude : 0);
    out.push({
      slug: slugOf(f), titulo: String(e.titulo).trim(), cat: CATS_EVENTO[e.categoria] ? e.categoria : 'outro',
      ini, fim, hIni: horaOk(e.hora_inicio) ? hh(e.hora_inicio) : '', hFim: horaOk(e.hora_fim) ? hh(e.hora_fim) : '',
      local: String(e.local || (p ? p.nome : '')).trim(), endereco: String(e.endereco || '').trim(),
      lat, lng, passeio: p ? { slug: p.slug, nome: p.nome } : null,
      descricao: String(e.descricao || '').trim(), organizador: String(e.organizador || '').trim(),
      gratuito: !!e.gratuito, valor: String(e.valor || '').trim(), link: /^https?:\/\//.test(e.link || '') ? e.link.trim() : '',
      destaque: !!e.destaque, imagem: e.imagem ? await img(e.imagem) : null,
      foto: e.foto ? await img(e.foto) : null, serie: String(e.serie || '').trim()
    });
  }
  // mesma data: eventos de vários dias primeiro, depois por horário (sem horário por último)
  out.sort((a, b) => a.ini.localeCompare(b.ini) || ((b.fim !== b.ini) - (a.fim !== a.ini)) || (a.hIni || '99:99').localeCompare(b.hIni || '99:99') || a.titulo.localeCompare(b.titulo));
  return out;
}

function quando(e) {
  const [, m, d] = partes(e.ini);
  let t = `${SEMANA[dow(e.ini)]}, ${d} de ${MESES[m - 1]}`;
  if (e.fim !== e.ini) { const [, m2, d2] = partes(e.fim); t = `De ${d} de ${MESES[m - 1]} a ${d2} de ${MESES[m2 - 1]}`; }
  if (e.hIni) t += e.hFim ? `, das ${horaTxt(e.hIni)} às ${horaTxt(e.hFim)}` : `, a partir das ${horaTxt(e.hIni)}`;
  else if (e.fim === e.ini) t += ' · horário a divulgar';
  return t;
}
const dataBloco = (e, esc) => { const [, m, d] = partes(e.ini); return `<time class="ev-data" datetime="${e.ini}"><b>${d}</b><span>${MES_CURTO[m - 1]}</span><small>${esc(SEMANA[dow(e.ini)].slice(0, 3))}</small></time>`; };
const mapaLink = (e) => e.lat && e.lng ? `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}` : '';

// arquivo .ics para "Salvar na agenda do celular"
function ics(e, SITE, URL_BASE) {
  const dt = (d, h) => d.replace(/-/g, '') + (h ? 'T' + h.replace(':', '') + '00' : '');
  const prox = (d) => { const [y, m, dd] = partes(d); const x = new Date(Date.UTC(y, m - 1, dd + 1)); return x.toISOString().slice(0, 10); };
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Guia Martins//Agenda//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${e.slug}@guia-martins`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`];
  if (e.hIni) {
    linhas.push(`DTSTART;TZID=America/Fortaleza:${dt(e.ini, e.hIni)}`);
    if (e.hFim) linhas.push(`DTEND;TZID=America/Fortaleza:${dt(e.fim, e.hFim)}`);
  } else {
    linhas.push(`DTSTART;VALUE=DATE:${dt(e.ini)}`, `DTEND;VALUE=DATE:${dt(prox(e.fim))}`);
  }
  linhas.push(`SUMMARY:${esc(e.titulo)}`);
  const loc = [e.local, e.endereco, 'Martins - RN'].filter(Boolean).join(', ');
  linhas.push(`LOCATION:${esc(loc)}`);
  if (e.descricao) linhas.push(`DESCRIPTION:${esc(e.descricao)}`);
  linhas.push(`URL:${URL_BASE}/agenda/#${e.slug}`, 'END:VEVENT', 'END:VCALENDAR');
  return linhas.join('\r\n') + '\r\n';
}

function cartaoEvento(e, h, completo = true) {
  const { esc, ICON } = h;
  const preco = e.gratuito ? 'Gratuito' : (e.valor || '');
  const rota = mapaLink(e);
  const imagem = e.imagem ? `<button type="button" class="ev-cartaz" data-cartaz="${esc(e.imagem.l)}" aria-label="Ver o cartaz de ${esc(e.titulo)}"><img src="${e.imagem.m}" alt="" width="${e.imagem.w}" height="${e.imagem.h}" loading="lazy" decoding="async"><span>Ver cartaz</span></button>` : '';
  const foto = e.foto ? `<div class="ev-foto"><img src="${e.foto.m}" srcset="${e.foto.srcset}" sizes="(min-width: 760px) 260px, 100vw" alt="${esc(e.titulo)}" width="${e.foto.w}" height="${e.foto.h}" loading="lazy" decoding="async"></div>` : '';
  return `<li class="ev${e.destaque ? ' ev-destaque' : ''}${e.foto ? ' ev-com-foto' : ''}" id="${e.slug}" data-fim="${e.fim}T${e.hFim || '23:59'}">
    ${foto}
    ${dataBloco(e, esc)}
    <div class="ev-corpo">
      <p class="ev-tags">${e.serie ? `<span class="ev-serie">${esc(e.serie)}</span>` : ''}<span>${esc(CATS_EVENTO[e.cat])}</span>${preco ? `<span class="ev-preco">${esc(preco)}</span>` : ''}</p>
      <h3>${esc(e.titulo)}</h3>
      <p class="ev-quando">${esc(quando(e))}</p>
      <p class="ev-local">${ICON.pin}<span>${e.local ? esc(e.local) + (e.endereco ? ` · ${esc(e.endereco)}` : '') : 'Local a divulgar'}</span></p>
      ${completo && e.descricao ? `<p class="ev-desc">${esc(e.descricao).replace(/\n+/g, '<br>')}</p>` : ''}
      ${completo && e.organizador ? `<p class="ev-org">Organização: ${esc(e.organizador)}</p>` : ''}
      ${completo ? `<p class="ev-acoes">
        ${rota ? `<a class="btn btn-sec" href="${rota}" target="_blank" rel="noopener" data-m="rota_google">${ICON.rota}Como chegar</a>` : ''}
        <a class="btn btn-sec" href="/agenda/${e.slug}.ics" download>Salvar na agenda</a>
        ${e.passeio ? `<a class="link-seta" href="/passeios/${e.passeio.slug}/">Conhecer o local ${ICON.seta}</a>` : ''}
        ${e.link ? `<a class="link-seta" href="${esc(e.link)}" target="_blank" rel="noopener">Mais informações ${ICON.seta}</a>` : ''}
      </p>` : ''}
    </div>
    ${completo ? imagem : ''}
  </li>`;
}

function jsonld(eventos, h) {
  const { SITE, URL_BASE } = h;
  const iso = (d, hr) => hr ? `${d}T${hr}:00-03:00` : d;
  return {
    '@context': 'https://schema.org', '@graph': eventos.map((e) => ({
      '@type': 'Event', name: e.titulo, startDate: iso(e.ini, e.hIni), endDate: e.hFim ? iso(e.fim, e.hFim) : (e.fim !== e.ini ? e.fim : undefined),
      eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      description: e.descricao || undefined, url: `${URL_BASE}/agenda/#${e.slug}`, image: (e.foto || e.imagem) ? [URL_BASE + (e.foto || e.imagem).l] : undefined,
      isAccessibleForFree: e.gratuito || undefined,
      location: { '@type': 'Place', name: e.local || 'Martins', address: { '@type': 'PostalAddress', streetAddress: e.endereco || undefined, addressLocality: 'Martins', addressRegion: 'RN', addressCountry: 'BR' },
        geo: e.lat && e.lng ? { '@type': 'GeoCoordinates', latitude: e.lat, longitude: e.lng } : undefined },
      organizer: e.organizador ? { '@type': 'Organization', name: e.organizador } : undefined
    }))
  };
}

export function paginaAgenda(eventos, h) {
  const { esc, SITE, wa, layout, topo, rodape, VERSION } = h;
  const zap = SITE.whatsapp_contato ? wa(SITE.whatsapp_contato, `Olá! Tenho um evento em Martins para a agenda do ${SITE.nome}.`) : '';
  // agrupa por mês do início
  const grupos = [];
  for (const e of eventos) {
    const [y, m] = partes(e.ini); const k = `${y}-${m}`;
    let g = grupos.find((x) => x.k === k);
    if (!g) { g = { k, titulo: `${MESES[m - 1]} de ${y}`, itens: [] }; grupos.push(g); }
    g.itens.push(e);
  }
  const body = `${topo(true, 'agenda')}
<main id="conteudo" class="pg-agenda">
  <section class="passeios-hero agenda-hero">
    <div class="wrap">
      <p class="hero-local">${esc(SITE.cidade || 'Martins, RN')}</p>
      <h1>Agenda de Martins</h1>
      <p class="hero-linha">Festas, celebrações, shows e eventos na serra, com data, horário e local.</p>
    </div>
  </section>
  <section class="agenda-lista">
    <div class="wrap">
      ${grupos.map((g) => `<div class="ev-mes" data-mes>
        <h2>${esc(g.titulo.charAt(0).toUpperCase() + g.titulo.slice(1))}</h2>
        <ul class="ev-lista">${g.itens.map((e) => cartaoEvento(e, h)).join('')}</ul>
      </div>`).join('')}
      <div class="ev-vazio" id="ev-vazio"${eventos.length ? ' hidden' : ''}>
        <h2>Nenhum evento anunciado no momento</h2>
        <p>Assim que a programação de Martins for divulgada, ela aparece aqui.</p>
      </div>
      ${zap ? `<p class="ev-convite">Vai acontecer um evento em Martins? <a href="${zap}" target="_blank" rel="noopener" data-m="contato_guia">Mande para a agenda pelo WhatsApp</a>.</p>` : ''}
    </div>
  </section>
</main>
<dialog class="ev-dlg" id="ev-dlg" aria-label="Cartaz do evento"><button type="button" class="btn-icone ev-dlg-x" data-fechar aria-label="Fechar">${h.ICON.fechar}</button><img alt="Cartaz do evento"></dialog>
${rodape()}`;
  return layout({
    title: `Agenda de Martins, RN: eventos, festas e programação | ${SITE.nome}`,
    desc: eventos.length ? `Próximos eventos em Martins, RN: ${eventos.slice(0, 3).map((e) => e.titulo).join(', ')}. Datas, horários e locais.` : 'Agenda de eventos de Martins, RN: festas, celebrações, shows e programação da serra.',
    body, canonical: '/agenda/', bodyClass: 'pg-agenda-b',
    jsonld: eventos.length ? JSON.stringify(jsonld(eventos, h)).replace(/</g, '\\u003c') : '',
    scripts: `<script src="/agenda.js?v=${VERSION}" defer></script>`
  });
}

export function blocoHome(eventos, h) {
  if (!eventos.length) return '';
  const { esc, ICON } = h;
  const prox = eventos.slice(0, 3);
  return `<section class="secao agenda-sec" id="agenda" aria-labelledby="t-agenda">
    <div class="wrap">
      <div class="cabeca cabeca-linha">
        <div>
          <p class="sobretitulo">Agenda</p>
          <h2 id="t-agenda">O que vai rolar <em>na serra</em></h2>
        </div>
        <a class="link-seta" href="/agenda/">Ver a agenda completa ${ICON.seta}</a>
      </div>
      <ul class="ev-lista ev-curta">${prox.map((e) => `<li class="ev" data-fim="${e.fim}T${e.hFim || '23:59'}"><a class="ev-link" href="/agenda/#${e.slug}">${e.foto ? `<img class="ev-mini" src="${e.foto.s}" alt="" width="${e.foto.w}" height="${e.foto.h}" loading="lazy" decoding="async">` : dataBloco(e, esc)}<div class="ev-corpo"><p class="ev-tags">${e.serie ? `<span class="ev-serie">${esc(e.serie)}</span>` : `<span>${esc(CATS_EVENTO[e.cat])}</span>`}${e.gratuito ? '<span class="ev-preco">Gratuito</span>' : ''}</p><h3>${esc(e.titulo)}</h3><p class="ev-quando">${esc(quando(e))}</p>${e.local ? `<p class="ev-local">${ICON.pin}<span>${esc(e.local)}</span></p>` : ''}</div></a></li>`).join('')}</ul>
    </div>
  </section>`;
}

export function arquivosIcs(eventos, h) {
  return eventos.map((e) => [`agenda/${e.slug}.ics`, ics(e, h.SITE, h.URL_BASE)]);
}

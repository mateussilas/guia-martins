// Pontos turísticos (aba Passeios) e mapa geral.
import fs from 'node:fs';
import path from 'node:path';

export const TIPOS = [
  { id: 'igreja', label: 'Igreja', plural: 'Igrejas', cor: '#E6D3B3', tipo: 'Church' },
  { id: 'capela', label: 'Capela ou nicho', plural: 'Capelas e nichos', cor: '#EBD9C6', tipo: 'PlaceOfWorship' },
  { id: 'museu', label: 'Museu', plural: 'Museus', cor: '#D9CBB4', tipo: 'Museum' },
  { id: 'historico', label: 'Patrimônio histórico', plural: 'Patrimônio histórico', cor: '#E3CDB8', tipo: 'LandmarksOrHistoricalBuildings' },
  { id: 'mirante', label: 'Mirante', plural: 'Mirantes', cor: '#C9D8E3', tipo: 'TouristAttraction' },
  { id: 'trilha', label: 'Trilha', plural: 'Trilhas', cor: '#C9D8B4', tipo: 'TouristAttraction' },
  { id: 'gruta', label: 'Gruta ou formação rochosa', plural: 'Grutas e pedras', cor: '#D4CFC6', tipo: 'TouristAttraction' },
  { id: 'praca', label: 'Praça e lazer', plural: 'Praças e lazer', cor: '#C6DCCB', tipo: 'Park' },
  { id: 'cultura', label: 'Cultura e artesanato', plural: 'Cultura e artesanato', cor: '#EDC6D5', tipo: 'TouristAttraction' },
  { id: 'passeio', label: 'Passeio', plural: 'Passeios ao ar livre', cor: '#F0D9B5', tipo: 'TouristAttraction' }
];
const TIPO = Object.fromEntries(TIPOS.map((t) => [t.id, t]));

// Ícones de traço (24x24) para cada tipo.
const IC = {
  igreja: '<path d="M12 2v4M10 4h4"/><path d="M7 21V11l5-5 5 5v10"/><path d="M3 21v-6l4-3M21 21v-6l-4-3"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/><path d="M2 21h20"/>',
  capela: '<path d="M6 21V10a6 6 0 0 1 12 0v11"/><path d="M9.5 21v-7a2.5 2.5 0 0 1 5 0v7"/><path d="M12 2v2.5M11 3.2h2"/><path d="M4 21h16"/>',
  museu: '<path d="M3 9l9-5 9 5"/><path d="M4 9h16"/><path d="M6 9v9M10 9v9M14 9v9M18 9v9"/><path d="M3 18h18M2 21h20"/>',
  historico: '<path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-5h3v5M14 13h3v3h-3z"/><path d="M7 11h3v2H7z"/><path d="M1 21h22"/>',
  mirante: '<path d="M2 20l6-9 4 5 3-4 7 8z"/><circle cx="17" cy="6" r="2.5"/><path d="M2 20h20"/>',
  trilha: '<path d="M12 22V3"/><path d="M5 5.5h11l3 2.5-3 2.5H5z"/><path d="M19 13.5H8l-3 2.5 3 2.5h11z"/><path d="M8 22h8"/>',

  gruta: '<path d="M2 21c0-8 4-14 10-14s10 6 10 14"/><path d="M8 21c0-4 1.8-7 4-7s4 3 4 7"/><path d="M6 10l2 1M17 9l-1 2"/>',
  praca: '<path d="M12 21v-6"/><path d="M12 15c-4 0-6-2.5-6-5.5A6 6 0 0 1 12 3a6 6 0 0 1 6 6.5c0 3-2 5.5-6 5.5z"/><path d="M3 21h18M5 18h4M15 18h4"/>',
  cultura: '<path d="M4 9h16l-1.5 11a1 1 0 0 1-1 .9h-11a1 1 0 0 1-1-.9z"/><path d="M8 9a4 4 0 0 1 8 0"/><path d="M5 13.5h14M6 17h12"/>',
  passeio: '<path d="M2 18h20"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 6v3M4.9 10.9l2 2M19.1 10.9l-2 2"/><path d="M6 21h12"/>',
  todos: '<path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'
};
export const iconeTipo = (id, cls = '') => `<svg class="ic-tipo ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[id] || IC.todos}</svg>`;
const arteTipo = (t) => `<span class="ponto-arte" style="--tile:${(TIPO[t] || TIPOS[0]).cor}"><svg class="serrinha" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 C30 22 55 20 80 30 C105 40 120 12 150 12 C172 12 188 24 200 30 L200 60 L0 60Z"/></svg>${iconeTipo(t, 'grande')}</span>`;

export async function carregarPontos({ ROOT, rd, img, slugOf }) {
  const dir = path.join(ROOT, 'content/pontos');
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const d = rd('content/pontos/' + f);
    if (d.publicado === false) continue;
    d.slug = slugOf(f);
    d.tp = TIPO[d.tipo] ? d.tipo : 'historico';
    d.tipoLabel = TIPO[d.tp].label;
    d.fotos = (d.fotos || []).filter((x) => x && x.imagem);
    d.horarios = (d.horarios || []).filter((x) => x && x.abre && x.fecha);
    d.fotosOk = [];
    for (const ft of d.fotos) { const r = await img(ft.imagem); if (r) d.fotosOk.push({ ...r, legenda: ft.legenda || d.nome }); }
    out.push(d);
  }
  // destaques primeiro, depois por nome
  return out.sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

const entradaTxt = (p, brl) => p.entrada_gratuita ? 'Entrada gratuita' : (+p.entrada_valor > 0 ? `Entrada ${brl(p.entrada_valor)}` : '');

function cartaoPonto(p, i, h) {
  const f = p.fotosOk[0];
  const media = f ? h.picture(f, f.legenda, '(min-width: 1100px) 360px, (min-width: 700px) 45vw, 100vw', 'cartao-foto') : arteTipo(p.tp);
  const ent = entradaTxt(p, h.brl);
  return `<li class="cartao-item" data-slug="${p.slug}" data-tipo="${p.tp}" data-gratis="${p.entrada_gratuita ? 1 : 0}" style="--i:${i}">
  <a class="cartao" href="/passeios/${p.slug}/">
    <span class="cartao-media">${media}<span class="selo" data-status hidden></span></span>
    <span class="cartao-corpo">
      <span class="cartao-nome">${h.esc(p.nome)}</span>
      <span class="cartao-meta">${h.esc(p.tipoLabel)}, ${h.esc(p.bairro || 'Martins')}</span>
      ${ent || p.tempo_visita ? `<span class="cartao-preco">${[ent, p.tempo_visita ? 'visita de ' + h.esc(p.tempo_visita.charAt(0).toLowerCase() + p.tempo_visita.slice(1)) : ''].filter(Boolean).join(' · ')}</span>` : ''}
    </span>
  </a>
</li>`;
}

export function secaoHome(pontos, h) {
  if (!pontos.length) return '';
  const lista = pontos.slice(0, 8).map((p, i) => cartaoPonto(p, i, h)).join('');
  return `<section class="passeios-home" aria-labelledby="t-visitar">
    <div class="wrap">
      <div class="lugares-topo">
        <h2 id="t-visitar">O que visitar <span class="contagem">${pontos.length}</span></h2>
        <a class="link-mais" href="/passeios/">Ver todos os passeios ${h.ICON.prox}</a>
      </div>
      <ul class="trilho-cartoes">${lista}</ul>
    </div>
    <script id="dados-pontos" type="application/json">${JSON.stringify(dadosStatus(pontos)).replace(/</g, '\\u003c')}</script>
  </section>`;
}

function dadosStatus(pontos) {
  return pontos.map((p) => ({ slug: p.slug, h: p.horarios, h24: !!p.acesso_livre, nome: p.nome, tipo: p.tp, lat: +p.latitude, lng: +p.longitude, url: `/passeios/${p.slug}/`,
    busca: [p.nome, p.tipoLabel, p.bairro, p.resumo].join(' ') }));
}

export function paginaLista(pontos, h) {
  const tipos = TIPOS.filter((t) => pontos.some((p) => p.tp === t.id));
  const chips = [`<button type="button" class="pilula ativo" data-tipo="todos" aria-pressed="true">${iconeTipo('todos')}Tudo</button>`,
    ...tipos.map((t) => `<button type="button" class="pilula" data-tipo="${t.id}" aria-pressed="false">${iconeTipo(t.id)}${h.esc(t.plural)}</button>`)].join('');
  const body = `${h.topo(false, 'passeios')}
<main id="conteudo" class="pg-passeios">
  <section class="passeios-hero">
    <div class="wrap">
      <p class="hero-local">${h.esc(h.SITE.cidade)}</p>
      <h1>O que visitar na serra</h1>
      <p class="hero-linha">Igrejas, museus, mirantes, trilhas e a história de Martins, com horário, entrada e como chegar.</p>
    </div>
  </section>
  <section class="lugares" aria-label="Pontos turísticos">
    <div class="wrap">
      <div class="pilulas" role="group" aria-label="Tipo de passeio">${chips}</div>
      <div class="lugares-topo">
        <h2>Passeios <span class="contagem" id="contagem">${pontos.length}</span></h2>
        <div class="controles">
          <button type="button" class="chave" id="abertos" role="switch" aria-checked="false"><span class="chave-trilho"><span class="chave-bola"></span></span>Abertos agora</button>
          <button type="button" class="chave" id="gratis" role="switch" aria-checked="false"><span class="chave-trilho"><span class="chave-bola"></span></span>Gratuitos</button>
        </div>
      </div>
      <ul class="grade" id="grade">${pontos.map((p, i) => cartaoPonto(p, i, h)).join('')}</ul>
      <div class="vazio" id="vazio" hidden><p>Nenhum passeio com esses filtros.</p><button type="button" class="btn btn-pri" id="limpar">Ver todos os passeios</button></div>
      <div class="clima-bloco clima-depois" data-clima="previsao" hidden></div>
    </div>
  </section>
</main>
${h.rodape()}
<script id="dados-pontos" type="application/json">${JSON.stringify(dadosStatus(pontos)).replace(/</g, '\\u003c')}</script>`;
  return h.layout({
    title: `O que visitar em Martins, RN: pontos turísticos | ${h.SITE.nome}`,
    desc: `Igrejas, museus, mirantes, trilhas e patrimônio histórico de Martins, RN, com horários, entrada e como chegar.`,
    body, canonical: '/passeios/', bodyClass: 'pg-lista-passeios',
    scripts: `<script src="/passeios.js?v=${h.VERSION}" defer></script><script src="/clima.js?v=${h.VERSION}" defer></script>`
  });
}

export function paginaPonto(p, h) {
  const t = TIPO[p.tp];
  const fotos = p.fotosOk;
  const slides = fotos.length
    ? fotos.map((f, i) => `<button type="button" class="slide" data-foto="${i}" aria-label="Ampliar foto ${i + 1} de ${fotos.length}: ${h.esc(f.legenda)}">${h.picture(f, f.legenda, '(min-width: 900px) 60vw, 100vw', '', i === 0)}</button>`).join('')
    : `<div class="slide slide-arte">${arteTipo(p.tp)}</div>`;
  const lb = JSON.stringify(fotos.map((f) => ({ src: f.l, srcset: f.srcset, w: f.w, h: f.h, alt: f.legenda }))).replace(/</g, '\\u003c');
  const end = [p.endereco, p.bairro && !String(p.endereco || '').includes(p.bairro) ? p.bairro : '', h.SITE.cidade].filter(Boolean).join(', ');
  const rota = `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`;
  const acoes = [
    `<a class="acao acao-pri" href="${rota}" target="_blank" rel="noopener">${h.ICON.rota}<span>Como chegar</span></a>`,
    p.whatsapp ? `<a class="acao" href="${h.wa(p.whatsapp, `Olá! Vi vocês no ${h.SITE.nome}.`)}" target="_blank" rel="noopener">${h.ICON.wa}<span>WhatsApp</span></a>` : '',
    p.telefone ? `<a class="acao" href="tel:+${String(p.telefone).replace(/\D/g, '')}">${h.ICON.tel}<span>Ligar</span></a>` : '',
    p.instagram ? `<a class="acao" href="https://instagram.com/${h.esc(p.instagram.replace('@', ''))}" target="_blank" rel="noopener">${h.ICON.insta}<span>Instagram</span></a>` : ''
  ].filter(Boolean).join('');
  const hor = p.acesso_livre ? [{ dia: 'Todos os dias', txt: 'Acesso livre' }] : h.DIAS.map((d) => {
    const hs = p.horarios.filter((x) => (x.dias || []).includes(d));
    return { dia: h.DIAS_NOME[d], d, txt: hs.length ? hs.map((x) => `${x.abre} às ${x.fecha}`).join(', ') : 'Fechado' };
  });
  const semHorario = !p.acesso_livre && !p.horarios.length;
  const ent = entradaTxt(p, h.brl);
  const infos = [
    ent ? `<div class="info"><span class="info-rot">Entrada</span><span class="info-val">${h.esc(ent.replace('Entrada ', '').replace(/^gratuita$/, 'Gratuita'))}</span>${p.entrada_obs ? `<span class="info-obs">${h.esc(p.entrada_obs)}</span>` : ''}</div>` : '',
    p.tempo_visita ? `<div class="info"><span class="info-rot">Tempo de visita</span><span class="info-val">${h.esc(p.tempo_visita)}</span></div>` : '',
    p.acessibilidade ? `<div class="info"><span class="info-rot">Acessibilidade</span><span class="info-val">${h.esc(p.acessibilidade)}</span></div>` : ''
  ].filter(Boolean).join('');
  const historia = String(p.historia || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${h.esc(x)}</p>`).join('');

  const body = `${h.topo(true, 'passeios', '/passeios/')}
<main id="conteudo" class="lugar ponto-pg" data-lat="${+p.latitude}" data-lng="${+p.longitude}" data-nome="${h.esc(p.nome)}" data-h24="${p.acesso_livre ? 1 : 0}">
  <section class="galeria ${fotos.length >= 3 ? 'galeria-mosaico' : ''}" aria-label="Fotos de ${h.esc(p.nome)}">
    <div class="galeria-trilho" id="trilho">${slides}</div>
    ${fotos.length > 1 ? `<span class="galeria-contador" id="contador">1 de ${fotos.length}</span>` : ''}
    ${fotos.length > 5 ? `<button type="button" class="btn galeria-todas" data-foto="0">Ver as ${fotos.length} fotos</button>` : ''}
  </section>
  <div class="wrap lugar-grade">
    <div class="lugar-principal">
      <p class="lugar-cat"><span class="tipo-tag">${iconeTipo(p.tp)}${h.esc(p.tipoLabel)}</span>${p.bairro ? `, ${h.esc(p.bairro)}` : ''}</p>
      <h1>${h.esc(p.nome)}</h1>
      ${notaLinha()}
      <p class="status-linha" id="status" data-h='${h.esc(JSON.stringify(p.horarios))}' ${semHorario ? 'hidden' : ''}><span class="ponto"></span><span class="status-txt">Horário</span><span class="status-sub"></span></p>
      ${p.resumo ? `<p class="lugar-desc">${h.esc(p.resumo)}</p>` : ''}
      <div class="acoes">${acoes}</div>
      ${infos ? `<div class="infos">${infos}</div>` : ''}
      ${historia ? `<section class="bloco" aria-labelledby="t-hist"><h2 id="t-hist">História</h2><div class="texto-longo">${historia}</div></section>` : ''}
      ${p.dica ? `<aside class="dica"><span class="dica-rot">Dica de quem é daqui</span><p>${h.esc(p.dica)}</p></aside>` : ''}
      ${semHorario ? '' : `<section class="bloco" aria-labelledby="t-horario"><h2 id="t-horario">${p.acesso_livre ? 'Acesso' : 'Horário de visita'}</h2><dl class="horarios">${hor.map((x) => `<div${x.d ? ` data-dia="${x.d}"` : ''}><dt>${x.dia}</dt><dd>${h.esc(x.txt)}</dd></div>`).join('')}</dl></section>`}
      ${blocoAvaliacoes('passeios/' + p.slug, p.nome, h.esc)}
      <section class="bloco" aria-labelledby="t-local">
        <h2 id="t-local">Onde fica</h2>
        <div class="mapa-lugar" id="mapa-lugar" role="img" aria-label="Mapa com a localização de ${h.esc(p.nome)}"></div>
        <p class="endereco">${h.ICON.pin}${h.esc(end)}</p>
        <a class="btn btn-sec" href="${rota}" target="_blank" rel="noopener">${h.ICON.rota}Abrir rota no Google Maps</a>
      </section>
      ${p.exemplo ? '<p class="aviso-exemplo">Este ponto mostra dados de exemplo.</p>' : ''}
    </div>
    <aside class="lugar-lado" aria-label="Informações rápidas">
      <div class="lado-card">
        <p class="lado-nome">${h.esc(p.nome)}</p>
        <p class="status-linha" data-espelho ${semHorario ? 'hidden' : ''}><span class="ponto"></span><span class="status-txt"></span></p>
        ${ent ? `<p class="lado-ent">${h.esc(ent)}</p>` : ''}
        <div class="acoes acoes-col">${acoes}</div>
      </div>
    </aside>
  </div>
</main>
<dialog class="lightbox" id="lightbox" aria-label="Fotos de ${h.esc(p.nome)}">
  <div class="livro-topo"><span id="lb-txt"></span><button type="button" class="btn-icone claro" data-fechar aria-label="Fechar fotos">${h.ICON.fechar}</button></div>
  <div class="lb-palco"><img id="lb-img" alt=""></div>
  <div class="livro-ctrl"><button type="button" class="btn-icone claro grande" data-ant aria-label="Foto anterior">${h.ICON.voltar}</button><span id="lb-num"></span><button type="button" class="btn-icone cheio grande" data-prox aria-label="Próxima foto">${h.ICON.prox}</button></div>
</dialog>
${h.rodape()}
<script id="fotos" type="application/json">${lb}</script>`;
  const ld = {
    '@context': 'https://schema.org', '@type': ['TouristAttraction', t.tipo].filter((x, i, a) => a.indexOf(x) === i), name: p.nome, description: p.resumo || undefined,
    address: { '@type': 'PostalAddress', streetAddress: p.endereco || undefined, addressLocality: 'Martins', addressRegion: 'RN', addressCountry: 'BR' },
    geo: { '@type': 'GeoCoordinates', latitude: +p.latitude, longitude: +p.longitude },
    isAccessibleForFree: !!p.entrada_gratuita, image: fotos.map((f) => h.URL_BASE + f.l), url: `${h.URL_BASE}/passeios/${p.slug}/`
  };
  return h.layout({
    title: `${p.nome}: horário, entrada e como chegar | ${h.SITE.nome}`,
    desc: `${p.tipoLabel} em Martins, RN. ${p.resumo || ''} Veja fotos, história, horário de visita e como chegar.`.trim(),
    body, canonical: `/passeios/${p.slug}/`, og: fotos[0] ? fotos[0].og : '/og.jpg', jsonld: JSON.stringify(ld), bodyClass: 'pg-lugar',
    scripts: `<script src="/lugar.js?v=${h.VERSION}" defer></script>`
  });
}

export function paginaMapa(lugares, pontos, h) {
  const pts = [
    ...lugares.map((l) => ({ g: l.cat === 'pousada' ? 'ficar' : 'comer', nome: l.nome, lat: +l.latitude, lng: +l.longitude, url: `/lugar/${l.slug}/`, sub: l.catLabel, tile: h.CAT[l.cat].cor, arte: h.dish(l.cat), h: l.horarios, h24: !!l.aberto_24h, ok: !!l.localizacao_conferida })),
    ...pontos.map((p) => ({ g: 'visitar', nome: p.nome, lat: +p.latitude, lng: +p.longitude, url: `/passeios/${p.slug}/`, sub: p.tipoLabel, tile: TIPO[p.tp].cor, arte: iconeTipo(p.tp), h: p.horarios, h24: !!p.acesso_livre, ok: !!p.localizacao_conferida }))
  ].filter((x) => isFinite(x.lat) && isFinite(x.lng));
  const n = (g) => pts.filter((x) => x.g === g).length;
  const body = `${h.topo(false, 'mapa')}
<main id="conteudo" class="pg-mapa">
  <div class="mapa-barra">
    <div class="wrap mapa-barra-in">
      <h1>Mapa de Martins</h1>
      <div class="pilulas" role="group" aria-label="Mostrar no mapa">
        <button type="button" class="pilula ativo" data-g="todos" aria-pressed="true">Tudo <span>${pts.length}</span></button>
        ${n('comer') ? `<button type="button" class="pilula" data-g="comer" aria-pressed="false">Comer <span>${n('comer')}</span></button>` : ''}
        ${n('ficar') ? `<button type="button" class="pilula" data-g="ficar" aria-pressed="false">Ficar <span>${n('ficar')}</span></button>` : ''}
        <button type="button" class="pilula" data-g="visitar" aria-pressed="false">Visitar <span>${n('visitar')}</span></button>
      </div>
    </div>
  </div>
  <div class="mapa-cheio" id="mapa-cheio" role="region" aria-label="Mapa interativo com lugares e passeios"></div>
</main>
<script id="dados-mapa" type="application/json">${JSON.stringify(pts).replace(/</g, '\\u003c')}</script>`;
  return h.layout({
    title: `Mapa de Martins, RN: onde comer, ficar e visitar | ${h.SITE.nome}`,
    desc: 'Mapa com restaurantes, pousadas e pontos turísticos de Martins, RN.',
    body, canonical: '/mapa/', bodyClass: 'pg-mapa-body',
    scripts: `<link rel="stylesheet" href="/vendor/leaflet.css"><script src="/vendor/leaflet.js" defer></script><script src="/mapa.js?v=${h.VERSION}" defer></script>`
  });
}

// a aba Pousadas só aparece quando já houver pousada cadastrada
export const abasCelular = (ativa, ICON, comPousadas = true) => `<nav class="abas${comPousadas ? '' : ' abas-3'}" aria-label="Seções">
  <a href="/" ${ativa === 'inicio' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg><span>Início</span></a>
  ${comPousadas ? `<a href="/pousadas/" ${ativa === 'pousadas' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V6M3 13h18v5M21 18v-3a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10" r="1.8"/></svg><span>Pousadas</span></a>` : ''}
  <a href="/passeios/" ${ativa === 'passeios' ? 'aria-current="page"' : ''}>${iconeTipo('museu')}<span>Passeios</span></a>
  <a href="/mapa/" ${ativa === 'mapa' ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg><span>Mapa</span></a>
</nav>`;

// ---------- Avaliações ----------
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8z"/></svg>';
export const notaLinha = () => '<a class="nota-linha" id="nota-linha" href="#avaliacoes" hidden></a>';
export function blocoAvaliacoes(alvo, nome, esc) {
  const est = [5, 4, 3, 2, 1].map((n) => `<input type="radio" name="nota" id="nota-${n}" value="${n}"><label for="nota-${n}" title="${n} ${n === 1 ? 'estrela' : 'estrelas'}"><span class="sr">${n} ${n === 1 ? 'estrela' : 'estrelas'}</span>${STAR}</label>`).join('');
  return `<section class="bloco" id="avaliacoes" data-alvo="${alvo}" aria-labelledby="t-aval" hidden>
        <div class="av-topo"><h2 id="t-aval">Avaliações</h2><button type="button" class="btn btn-pri" data-avaliar>Avaliar</button></div>
        <div class="av-resumo"></div>
        <ul class="av-lista"></ul>
      </section>
      <dialog class="avaliar" id="avaliar" aria-labelledby="t-avaliar">
        <form class="av-form" novalidate>
          <h2 id="t-avaliar">Avaliar ${esc(nome)}</h2>
          <fieldset><legend>Sua nota</legend><div class="av-estrelas" role="radiogroup">${est}</div><p class="av-rotulo" aria-live="polite"></p></fieldset>
          <label class="av-campo">Seu nome <small>(opcional)</small><input name="nome" maxlength="40" autocomplete="given-name"></label>
          <label class="av-campo">Comentário <small>(opcional, aparece depois de aprovado)</small><textarea name="texto" maxlength="500" placeholder="Conte como foi a sua experiência"></textarea></label>
          <label class="av-isca" aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label>
          <p class="av-msg" aria-live="polite"></p>
          <div class="av-acoes"><button type="button" class="btn btn-sec" data-fechar>Cancelar</button><button type="submit" class="btn btn-pri">Enviar avaliação</button></div>
        </form>
        <div class="av-obrigado" hidden><h2>Obrigado pela avaliação!</h2><p></p><div class="av-acoes"><button type="button" class="btn btn-pri" data-fechar>Fechar</button></div></div>
      </dialog>`;
}

export function paginaAdmin(h) {
  const body = `<main id="conteudo" class="wrap admin">
  <h1>Moderação de avaliações</h1>
  <form id="entrar" class="admin-entrar">
    <label class="av-campo">Senha de administrador<input type="password" id="senha" autocomplete="current-password" required></label>
    <button class="btn btn-pri" type="submit">Entrar</button>
    <p class="av-msg" id="msg-entrar"></p>
  </form>
  <section id="painel" hidden>
    <div class="segmento" role="group" aria-label="Filtro"><button type="button" data-st="pendente" aria-pressed="true">Aguardando</button><button type="button" data-st="aprovado" aria-pressed="false">Aprovados</button></div>
    <p class="admin-info" id="info"></p>
    <ul class="av-lista" id="lista-admin"></ul>
  </section>
</main>`;
  return h.layout({ title: `Moderação | ${h.SITE.nome}`, desc: 'Área restrita.', body, canonical: '/admin/', bodyClass: 'pg-admin', scripts: `<script src="/admin.js?v=${h.VERSION}" defer></script>` })
    .replace('<meta name="description"', '<meta name="robots" content="noindex, nofollow">\n<meta name="description"');
}

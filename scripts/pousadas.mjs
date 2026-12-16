// Pousadas: página própria com todas as hospedagens e a seção de quartos de cada uma.
// Não mostramos quartos livres: a disponibilidade é consultada direto com a pousada pelo WhatsApp.
import { COMODIDADES } from './ficha.mjs';

export const QUARTO_COMOD = {
  ar: 'Ar-condicionado', ventilador: 'Ventilador', tv: 'TV', frigobar: 'Frigobar', banheiro: 'Banheiro privativo',
  agua_quente: 'Água quente', varanda: 'Varanda', vista: 'Vista para a serra', wifi: 'Wi-Fi', cafe: 'Café da manhã incluso',
  cozinha: 'Cozinha', hidro: 'Banheira de hidromassagem', lareira: 'Lareira', rede: 'Rede de descanso'
};

const IC = {
  pessoas: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5v-.8A4.7 4.7 0 0 1 8.2 14h1.6a4.7 4.7 0 0 1 4.7 4.7v.8"/><path d="M15.5 5.3a3 3 0 0 1 0 5.6M17.6 14.2a4.4 4.4 0 0 1 3 4.2v1.1"/></svg>',
  cama: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V6M3 13h18v5M21 18v-3a3 3 0 0 0-3-3h-7v1"/><circle cx="7" cy="10" r="1.8"/></svg>',
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
  foto: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.2"/></svg>'
};

// leitura dos quartos de uma hospedagem (no build)
export async function carregarQuartos(d, img) {
  const lista = (d.quartos || []).filter((q) => q && String(q.nome || '').trim());
  const out = [];
  for (const q of lista) {
    const fotos = [];
    for (const f of (q.fotos || []).filter((x) => x && x.imagem)) { const r = await img(f.imagem); if (r) fotos.push({ ...r, legenda: f.legenda || q.nome }); }
    out.push({
      nome: String(q.nome).trim(), descricao: String(q.descricao || '').trim(), camas: String(q.camas || '').trim(),
      capacidade: +q.capacidade > 0 ? Math.round(+q.capacidade) : 0, diaria: +q.diaria > 0 ? +q.diaria : 0,
      comodidades: (q.comodidades || []).filter((x) => QUARTO_COMOD[x]), fotos
    });
  }
  return out;
}

const capTxt = (n) => n ? (n === 1 ? 'Para 1 pessoa' : `Até ${n} pessoas`) : '';

// ---------- seção "Quartos" na página da pousada ----------
export function secaoQuartos(F, h) {
  if (!F.quartos || !F.quartos.length) return { html: '', json: '[]' };
  const { esc, brl, wa, SITE } = h;
  const cards = F.quartos.map((q, k) => {
    const n = q.fotos.length;
    const fotos = n
      ? `<div class="qt-fotos" data-qt-trilho>${q.fotos.map((f, i) => `<button type="button" class="qt-foto" data-quarto="${k}" data-qi="${i}" aria-label="Ampliar foto ${i + 1} de ${n}: ${esc(f.legenda)}"><img src="${f.m}" srcset="${f.srcset}" sizes="(min-width: 1000px) 420px, 92vw" width="${f.w}" height="${f.h}" alt="${esc(f.legenda)}" loading="lazy" decoding="async"></button>`).join('')}</div>${n > 1 ? `<span class="qt-cont" aria-hidden="true">${IC.foto}<span data-qt-n>1</span>/${n}</span>` : ''}`
      : `<div class="qt-sem-foto" aria-hidden="true">${IC.cama}<span>Fotos em breve</span></div>`;
    const msg = `Olá! Vi a ${F.nome} no ${SITE.nome} e gostaria de saber a disponibilidade de "${q.nome}". Datas: `;
    const contato = F.whatsapp
      ? `<a class="btn btn-ouro qt-btn" href="${wa(F.whatsapp, msg)}" target="_blank" rel="noopener">Consultar disponibilidade</a>`
      : (F.telefone ? `<a class="btn btn-sec qt-btn" href="tel:+${String(F.telefone).replace(/\D/g, '')}">Ligar para consultar</a>` : '');
    const meta = [q.capacidade ? `<span>${IC.pessoas}${capTxt(q.capacidade)}</span>` : '', q.camas ? `<span>${IC.cama}${esc(q.camas)}</span>` : ''].filter(Boolean).join('');
    return `<article class="qt">
          <div class="qt-midia">${fotos}</div>
          <div class="qt-txt">
            <h3>${esc(q.nome)}</h3>
            ${meta ? `<p class="qt-meta">${meta}</p>` : ''}
            ${q.descricao ? `<p class="qt-desc">${esc(q.descricao)}</p>` : ''}
            ${q.comodidades.length ? `<ul class="qt-comod" aria-label="No quarto">${q.comodidades.map((c) => `<li>${IC.ok}${esc(QUARTO_COMOD[c])}</li>`).join('')}</ul>` : ''}
            <div class="qt-pe">
              ${q.diaria ? `<p class="qt-preco"><small>Diária a partir de</small><b>${brl(q.diaria)}</b></p>` : ''}
              ${contato}
            </div>
          </div>
        </article>`;
  }).join('');
  const html = `<section class="est-sec" id="sec-quartos" aria-labelledby="h-quartos">
        <div class="est-sec-topo"><div><p class="sobretitulo">Acomodações</p><h2 class="est-h2" id="h-quartos">Quartos e <em>chalés</em></h2></div></div>
        <p class="qt-aviso">A disponibilidade e as reservas são confirmadas direto com a ${F.tipoHosp ? esc(F.tipoHosp.toLowerCase()) : 'hospedagem'}.${F.exemplo ? ' Valores de exemplo.' : ' Valores informados e sujeitos a alteração.'}</p>
        <div class="qt-lista">${cards}</div>
      </section>`;
  const json = JSON.stringify(F.quartos.map((q) => q.fotos.map((f) => ({ src: f.l, srcset: f.srcset, w: f.w, h: f.h, alt: `${q.nome}: ${f.legenda}` })))).replace(/</g, '\\' + 'u003c');
  return { html, json };
}

// ---------- página /pousadas/ ----------
function cartaoPousada(l, i, h) {
  const { esc, brl, picture, ILUSTRA, CAT, dish, ICON, notaExemplo } = h;
  const fotos = l.fotosOk, propria = fotos[0], f = propria || ILUSTRA[l.slug];
  const mosaico = fotos.length >= 3;
  const media = f
    ? (mosaico
      ? `<span class="pz-mosaico">${picture(fotos[0], fotos[0].legenda, '(min-width: 1000px) 400px, 66vw', 'pz-m1')}${picture(fotos[1], fotos[1].legenda, '(min-width: 1000px) 200px, 33vw', 'pz-m2')}${picture(fotos[2], fotos[2].legenda, '(min-width: 1000px) 200px, 33vw', 'pz-m3')}</span>`
      : picture(f, propria ? propria.legenda : '', '(min-width: 1000px) 600px, 100vw', 'pz-img')) + (propria ? '' : '<span class="tag-ilustra">Imagem ilustrativa</span>')
    : `<span class="cartao-arte" style="--tile:${CAT.pousada.cor}">${dish('pousada')}</span>`;
  const nQ = (l.quartosOk || []).length;
  const nFotos = fotos.length + (l.quartosOk || []).reduce((s, q) => s + q.fotos.length, 0);
  const tags = l.comodidades.filter((c) => ['cafe_manha', 'piscina', 'vista', 'wifi', 'pet', 'estacionamento', 'lareira', 'ar'].includes(c)).slice(0, 4);
  const nota = l.exemplo ? notaExemplo(l.slug) : null;
  return `<li class="pz-item" data-slug="${l.slug}" data-tipo="${esc(l.catLabel)}" data-com="${l.comodidades.join(' ')}" style="--i:${i}">
  <a class="pz-cartao" href="/lugar/${l.slug}/">
    <span class="pz-midia">${media}${nFotos > 1 ? `<span class="pz-nfotos">${IC.foto}${nFotos} fotos</span>` : ''}</span>
    <span class="pz-corpo">
      <span class="pz-tipo">${esc(l.catLabel)}${l.bairro ? ` · ${esc(l.bairro)}` : ''}</span>
      <span class="pz-nome">${esc(l.nome)}</span>
      ${l.descricao ? `<span class="pz-desc">${esc(l.descricao)}</span>` : ''}
      ${tags.length ? `<span class="pz-tags">${tags.map((c) => `<span>${esc(COMODIDADES[c])}</span>`).join('')}</span>` : ''}
      <span class="pz-pe">
        ${l.desde ? `<span class="pz-preco">Diárias a partir de <b>${brl(l.desde)}</b></span>` : '<span class="pz-preco">Consulte valores</span>'}
        ${nQ ? `<span class="pz-nq">${nQ} ${nQ === 1 ? 'tipo de quarto' : 'tipos de quarto'}</span>` : ''}
        ${nota ? `<span class="pz-nota" data-exemplo title="Nota de exemplo, só para demonstração">★ ${nota.media} <small>exemplo</small></span>` : ''}
      </span>
    </span>
  </a>
</li>`;
}

export function paginaPousadas(pousadas, h) {
  const { esc, SITE, topo, rodape, layout, VERSION } = h;
  const tipos = [...new Set(pousadas.map((l) => l.catLabel))];
  const filtrosCom = [['cafe_manha', 'Café da manhã'], ['piscina', 'Piscina'], ['pet', 'Aceita animais'], ['vista', 'Vista para a serra']]
    .filter(([c]) => pousadas.some((l) => l.comodidades.includes(c)));
  const chipsTipo = tipos.length > 1 ? `<div class="pilulas" role="group" aria-label="Tipo de hospedagem"><button type="button" class="pilula ativo" data-pz-tipo="todos" aria-pressed="true">Todas</button>${tipos.map((t) => `<button type="button" class="pilula" data-pz-tipo="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div>` : '';
  const chipsCom = filtrosCom.length ? `<div class="pz-filtros" role="group" aria-label="Filtrar por estrutura">${filtrosCom.map(([c, t]) => `<button type="button" class="pz-filtro" data-pz-com="${c}" aria-pressed="false">${t}</button>`).join('')}</div>` : '';
  const body = `${topo(false, 'pousadas')}
<main id="conteudo" class="pg-pousadas">
  <section class="pz-hero">
    <div class="wrap">
      <p class="hero-local">${esc(SITE.cidade)}</p>
      <h1>Onde ficar <em>na serra</em></h1>
      <p class="hero-linha">${pousadas.length ? "Pousadas, chalés e hospedagens de Martins, com fotos dos quartos, valores, endereço e contato direto." : "As pousadas e chalés de Martins estão chegando ao guia."}</p>
    </div>
  </section>
  <section class="lugares" aria-label="Hospedagens">
    <div class="wrap">
      ${chipsTipo}
      ${pousadas.length ? `<div class="lugares-topo">
        <h2>Hospedagens <span class="contagem" id="pz-contagem">${pousadas.length}</span></h2>
        <a class="link-seta pz-mapa" href="/mapa/">Ver no mapa ${h.ICON.seta}</a>
      </div>` : ''}
      ${chipsCom}
      ${pousadas.length ? `<ul class="pz-grade" id="pz-grade">${pousadas.map((l, i) => cartaoPousada(l, i, h)).join('')}</ul>` : h.emBreve({ ic: h.ICON.cama, rot: 'Hospedagens', titulo: 'Pousadas e chalés <em>em breve</em>',
        txt: 'Estamos cadastrando as hospedagens da serra. Logo elas aparecem aqui, com fotos dos quartos, valores das diárias, avaliações e reserva direto pelo WhatsApp.',
        acoes: `<a class="btn btn-pri btn-grande" href="/passeios/">Ver os passeios ${h.ICON.seta}</a><a class="btn btn-sec btn-grande" href="${h.wa(SITE.whatsapp_contato, `Olá! Quero colocar minha pousada no ${SITE.nome}.`)}" target="_blank" rel="noopener">Tenho uma pousada</a><a class="btn btn-sec btn-grande" href="/exemplo-pousada">Ver como fica a página</a>` })}
      <div class="vazio" id="pz-vazio" hidden></div>
      ${pousadas.length ? `<aside class="pz-dica"><p class="pz-dica-tit">Disponibilidade</p><p>As vagas mudam todos os dias, por isso o guia não mostra quartos livres. Em cada quarto há um botão para consultar a disponibilidade direto com a hospedagem, pelo WhatsApp.</p></aside>` : ''}
    </div>
  </section>
</main>
${rodape()}`;
  return layout({
    title: `Pousadas em Martins, RN: onde ficar na serra | ${SITE.nome}`,
    desc: 'Pousadas, chalés e hospedagens de Martins, RN, com fotos dos quartos, valores das diárias, endereço e contato direto.',
    body, canonical: '/pousadas/', bodyClass: 'pg-lista-pousadas',
    scripts: `<link rel="stylesheet" href="/pousadas.css?v=${VERSION}"><script src="/pousadas.js?v=${VERSION}" defer></script>`
  });
}

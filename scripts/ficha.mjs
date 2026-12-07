// Página individual (estabelecimentos e passeios), montada com componentes reutilizáveis.
// Cada seção só aparece quando existem dados para ela.

export const COMODIDADES = {
  wifi: 'Wi-Fi', estacionamento: 'Estacionamento', cafe_manha: 'Café da manhã incluso', piscina: 'Piscina',
  ar: 'Ar-condicionado', lareira: 'Lareira', vista: 'Vista para a serra', pet: 'Aceita animais',
  acessivel: 'Acessível para cadeirantes', kids: 'Espaço infantil', area_externa: 'Área externa',
  musica: 'Música ao vivo', reservas: 'Aceita reservas', delivery: 'Delivery', cartao: 'Aceita cartão', pix: 'Aceita Pix'
};

export const precoItem = (it) => {
  const v = (it.variacoes || []).filter((x) => x && x.nome && +x.preco > 0);
  return v.length ? Math.min(...v.map((x) => +x.preco)) : +it.preco;
};

const fmtTel = (n) => {
  const d = String(n || '').replace(/\D/g, '').replace(/^55/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return String(n || '');
};

export function criarFicha(H) {
  const { picture, esc, brl, layout, topo, rodape, ICON, SITE, URL_BASE, VERSION, wa, CAT, dish, PS, SERRA_ARTE, faixaPreco, notaExemplo, cartao, ILUSTRA, arteSerraPonto, horariosTexto, lugares, DIAS, DIAS_NOME } = H;
  // resumo do horário escrito no HTML (o script troca pelo status de agora: aberto ou fechado)
  const resumoHorario = (horarios, h24, livre) => {
    if (h24) return livre ? 'Acesso livre' : 'Aberto 24 horas';
    const curto = (d) => DIAS_NOME[d].slice(0, 3);
    return horarios.map((h) => {
      const idx = DIAS.filter((d) => (h.dias || []).includes(d)).map((d) => DIAS.indexOf(d));
      let dias;
      if (idx.length === 7) dias = 'Todos os dias';
      else if (idx.length > 2 && idx[idx.length - 1] - idx[0] === idx.length - 1) dias = `${curto(DIAS[idx[0]])} a ${curto(DIAS[idx[idx.length - 1]])}`;
      else dias = idx.map((i) => curto(DIAS[i])).join(', ');
      return `${dias}, ${h.abre} às ${h.fecha}`;
    }).join(' · ');
  };
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
  const sec = (id, sobre, titulo, conteudo, extra = '') => `<section class="est-sec" id="sec-${id}" aria-labelledby="h-${id}">
        <div class="est-sec-topo"><div><p class="sobretitulo">${sobre}</p><h2 class="est-h2" id="h-${id}">${titulo}</h2></div>${extra}</div>
        ${conteudo}
      </section>`;
  const fatos = (lista) => {
    const l = lista.filter((x) => x && x[1]);
    return l.length ? `<dl class="est-fatos">${l.map(([dt, dd, id]) => `<div><dt>${dt}</dt><dd${id ? ` id="${id}"` : ''}>${dd}</dd></div>`).join('')}</dl>` : '';
  };

  // ---------- itens do cardápio ----------
  const itemHTML = (it) => {
    const v = (it.variacoes || []).filter((x) => x && x.nome && +x.preco > 0);
    return `<li class="menu-item${it.fotoOk ? ' com-foto' : ''}${it.destaque ? ' destaque' : ''}">
          ${it.fotoOk ? `<button type="button" class="menu-foto-btn" data-ampliar="${it.fotoOk.l}" aria-label="Ampliar foto de ${esc(it.nome)}"><img class="menu-foto" src="${it.fotoOk.s}" width="480" height="${Math.round(480 * it.fotoOk.h / it.fotoOk.w)}" alt="${esc(it.nome)}" loading="lazy" decoding="async"></button>` : ''}
          <div class="menu-txt">
            <div class="menu-linha"><h4 class="menu-nome">${esc(it.nome)}</h4>${v.length ? '' : `<span class="menu-pontos" aria-hidden="true"></span><span class="menu-preco">${brl(it.preco)}</span>`}</div>
            ${it.destaque ? '<span class="menu-selo">Destaque da casa</span>' : ''}
            ${it.descricao ? `<p class="menu-desc">${esc(it.descricao)}</p>` : ''}
            ${v.length ? `<ul class="menu-var" aria-label="Tamanhos e preços">${v.map((x) => `<li><span>${esc(x.nome)}</span><b>${brl(x.preco)}</b></li>`).join('')}</ul>` : ''}
            ${it.info ? `<p class="menu-info">${esc(it.info)}</p>` : ''}
          </div>
        </li>`;
  };

  // ---------- livro (cardápio folheável) ----------
  const livro = (F) => {
    const c = CAT[F.cat] || {};
    const folhas = [
      `<div class="folha capa" style="--tile:${c.cor}"><div class="folha-in"><span class="capa-moldura"></span>${F.logo ? `<img class="capa-logo" src="${F.logo.s}" alt="" width="120" height="120">` : `<span class="capa-prato">${dish(F.cat)}</span>`}<span class="capa-nome">${esc(F.nome)}</span><span class="capa-traco"></span><span class="capa-sub">${F.hosp ? 'Diárias' : 'Cardápio'}</span><span class="capa-local">${esc(SITE.cidade)}</span></div></div>`,
      ...F.cardapio.map((s, i) => `<div class="folha papel"><div class="folha-in"><span class="papel-moldura"></span><span class="papel-topo">${esc(F.nome)}</span><h3>${esc(s.secao)}</h3><span class="ornamento"><i></i><b></b><i></i></span><ul class="pratos-lista">${s.itens.map((it) => `<li><div class="linha-prato"><span class="nome-prato">${esc(it.nome)}</span><span class="pontos"></span><span class="preco">${(it.variacoes || []).some((x) => x && +x.preco > 0) ? 'a partir de ' + brl(precoItem(it)) : brl(it.preco)}</span></div>${it.descricao ? `<p>${esc(it.descricao)}</p>` : ''}</li>`).join('')}</ul><span class="folio">${i + 1}</span></div></div>`),
      `<div class="folha papel fim"><div class="folha-in"><span class="papel-moldura"></span><span class="fim-titulo">Bom apetite</span><p>${F.hor.filter((h) => h.txt !== 'Fechado').slice(0, 3).map((h) => esc(`${h.dia}: ${h.txt}`)).join('<br>')}</p><p>${esc(F.endereco)}</p>${F.exemplo ? '<p class="fim-nota">Preços de exemplo.</p>' : '<p class="fim-nota">Preços sujeitos a alteração.</p>'}</div></div>`
    ].join('');
    return `<dialog class="livro" id="livro" aria-label="${F.hosp ? 'Diárias' : 'Cardápio'} de ${esc(F.nome)}">
  <div class="livro-topo"><span>${esc(F.nome)}</span><button type="button" class="btn-icone claro" data-fechar aria-label="Fechar">${ICON.fechar}</button></div>
  <div class="livro-palco"><div class="livro-bloco" id="bloco">${folhas}</div></div>
  <div class="livro-ctrl"><button type="button" class="btn-icone claro grande" data-ant aria-label="Página anterior">${ICON.voltar}</button><span id="pagina" aria-live="polite">Capa</span><button type="button" class="btn-icone cheio grande" data-prox aria-label="Próxima página">${ICON.prox}</button></div>
</dialog>`;
  };

  // ---------- página ----------
  function pagina(F) {
    const fotos = F.fotos, n = fotos.length;
    const capa = fotos[0] || F.ilustra;
    const rota = `https://www.google.com/maps/dir/?api=1&destination=${F.lat},${F.lng}`;
    const waLink = F.whatsapp ? wa(F.whatsapp, `Olá! Vi vocês no ${SITE.nome}.`) : '';
    const tel = F.telefone || F.whatsapp;
    const semHorario = !F.h24 && !F.horarios.length;

    // atalhos (só para as seções que existem)
    const temSobre = F.descricao || F.historia || F.especialidades.length || F.destaques.length || F.fatos.some((x) => x && x[1]);
    const temEstrutura = F.comodidades.length || F.checkin || F.checkout;
    const atalhos = [
      temSobre && ['sobre', 'Visão geral'],
      F.cardapio.length && ['cardapio', F.hosp ? 'Diárias' : 'Cardápio'],
      n >= 2 && ['fotos', 'Fotos'],
      temEstrutura && ['estrutura', F.hosp ? 'Estrutura' : 'Comodidades'],
      ['info', 'Informações'],
      ['avaliacoes', 'Avaliações', true],
      ['local', 'Localização']
    ].filter(Boolean);

    const notaHero = F.nota ? `<span class="est-nota-ex" data-nota-exemplo title="Nota de exemplo, só para demonstração" aria-label="Nota de exemplo: ${F.nota.media} de 5"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8z"/></svg><b>${F.nota.media}</b> <small>exemplo</small></span>` : '';
    const horaTxt = semHorario ? '' : esc(resumoHorario(F.horarios, F.h24, F.tipo === 'ponto'));

    const hero = `<section class="est-capa ${capa ? 'com-foto' : 'sem-foto'}" aria-labelledby="t-nome">
    <div class="est-capa-fundo" aria-hidden="true">${capa ? `<img src="${capa.l}" srcset="${capa.srcset}" sizes="100vw" width="${capa.w}" height="${capa.h}" alt="" fetchpriority="high" decoding="async">` : (F.arte || SERRA_ARTE)}</div>
    ${!fotos.length && F.ilustra ? '<span class="tag-ilustra est-tag">Imagem ilustrativa</span>' : ''}
    ${n ? `<button type="button" class="est-ampliar" data-foto="0">${ICON.busca}<span>${n > 1 ? `Ver as ${n} fotos` : 'Ampliar foto'}</span></button>` : ''}
    <div class="wrap est-capa-in">
      <a class="est-voltar" href="${F.voltar}" data-voltar>${ICON.voltar}<span>${F.voltarTxt}</span></a>
      <p class="sobretitulo">${esc(F.rotulo)}${F.bairro ? ` <span aria-hidden="true">·</span> ${esc(F.bairro)}` : ''}</p>
      <h1 id="t-nome">${esc(F.nome)}</h1>
      <div class="est-meta">
        ${PS.notaLinha()}${notaHero}
        ${F.fx ? `<span class="faixa est-faixa" role="img" aria-label="Faixa de preço: ${esc(F.fx.txt)}" title="${esc(F.fx.txt)}">${'$'.repeat(F.fx.n)}</span>` : ''}
        ${F.bairro ? `<span class="est-local-meta">${ICON.pin}${esc(F.bairro)}</span>` : ''}
        <p class="status-linha est-status" id="status" data-h='${esc(JSON.stringify(F.horarios))}' ${semHorario ? 'hidden' : ''}><span class="ponto"></span><span class="status-txt">${horaTxt}</span><span class="status-sub"></span></p>
      </div>
      <div class="est-acoes">
        ${waLink ? `<a class="btn btn-ouro btn-grande" href="${waLink}" target="_blank" rel="noopener">${ICON.wa}WhatsApp</a>` : ''}
        <a class="btn btn-linha btn-grande" href="${rota}" target="_blank" rel="noopener">${ICON.rota}Como chegar</a>
        <button type="button" class="btn-icone est-compartilhar" data-compartilhar aria-label="Compartilhar ${esc(F.nome)}">${ICON.compartilhar}</button>
      </div>
    </div>
  </section>`;

    const nav = `<nav class="est-atalhos" aria-label="Seções da página"><div class="wrap"><div class="est-atalhos-in">${atalhos.map(([id, t, raw]) => `<a href="#${raw ? id : 'sec-' + id}" data-atalho>${t}</a>`).join('')}</div></div></nav>`;

    // visão geral
    const destaques = F.destaques.length ? `<div class="est-destaques"><p class="est-rot">${F.hosp ? 'Em destaque' : 'Destaques da casa'}</p><ul>${F.destaques.slice(0, 3).map((it) => `<li>${it.fotoOk ? `<img src="${it.fotoOk.s}" alt="" loading="lazy" width="480" height="${Math.round(480 * it.fotoOk.h / it.fotoOk.w)}">` : `<span class="est-dest-arte" style="--tile:${(CAT[F.cat] || {}).cor || '#E6D3B3'}">${dish(F.cat)}</span>`}<span><b>${esc(it.nome)}</b><small>${(it.variacoes || []).some((x) => x && +x.preco > 0) ? 'a partir de ' : ''}${brl(precoItem(it))}</small></span></li>`).join('')}</ul></div>` : '';
    const historia = F.historia ? `<div class="est-texto">${F.historia}</div>` : '';
    const sobre = temSobre ? sec('sobre', 'Visão geral', F.sobreTitulo,
      `${F.descricao ? `<p class="est-lead">${esc(F.descricao)}</p>` : ''}
        ${historia}
        ${F.especialidades.length ? `<div class="est-tags"><p class="est-rot">Especialidades</p><ul>${F.especialidades.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
        ${fatos(F.fatos)}
        ${F.dica ? `<aside class="est-dica"><p class="est-rot">Dica de quem é daqui</p><p>${esc(F.dica)}</p></aside>` : ''}
        ${destaques}`) : '';

    // cardápio
    const cardapio = F.cardapio.length ? sec('cardapio', F.hosp ? 'Valores' : 'Cardápio', F.hosp ? 'Diárias e <em>valores</em>' : 'O que tem <em>no cardápio</em>',
      `${F.cardapio.length > 1 ? `<nav class="menu-abas" aria-label="Seções do cardápio">${F.cardapio.map((s, i) => `<a href="#cm-${i}" data-cm>${esc(s.secao)}<span>${s.itens.length}</span></a>`).join('')}</nav>` : ''}
        ${F.cardapio.map((s, i) => `<div class="menu-secao" id="cm-${i}"><h3>${esc(s.secao)}</h3><ul class="menu-itens">${s.itens.map(itemHTML).join('')}</ul></div>`).join('')}
        <p class="est-obs">${F.exemplo ? 'Preços de exemplo, apenas para demonstração.' : 'Preços informados pelo estabelecimento e sujeitos a alteração.'}</p>`,
      `<button type="button" class="btn btn-sec" id="abrir-livro">${ICON.livro}Ver em modo livro</button>`) : '';

    // fotos
    const galeria = n >= 2 ? sec('fotos', 'Galeria', `Fotos <span class="contagem">${n}</span>`,
      `<div class="est-galeria g-${Math.min(n, 5)}" id="galeria-est">${fotos.map((f, i) => `<button type="button" class="est-foto" data-foto="${i}" aria-label="Ampliar foto ${i + 1} de ${n}: ${esc(f.legenda)}">${picture(f, f.legenda, i === 0 ? '(min-width: 1000px) 520px, 88vw' : '(min-width: 1000px) 260px, 88vw')}<span class="est-foto-leg">${esc(f.legenda)}</span></button>`).join('')}</div>
        <p class="est-galeria-cont" id="est-contador" aria-hidden="true">1 de ${n}</p>`) : '';

    // estrutura e comodidades
    const estrutura = temEstrutura ? sec('estrutura', 'Estrutura', F.hosp ? 'Estrutura e <em>comodidades</em>' : 'Comodidades',
      `${F.comodidades.length ? `<ul class="est-comod">${F.comodidades.map((c) => `<li>${ICON.check}${esc(COMODIDADES[c])}</li>`).join('')}</ul>` : ''}
        ${fatos([['Check-in', F.checkin ? esc(F.checkin) : ''], ['Check-out', F.checkout ? esc(F.checkout) : '']])}`) : '';

    // informações
    const contatos = [
      F.endereco && `<li>${ICON.pin}<span><small>Endereço</small>${esc(F.endereco)}</span></li>`,
      F.telefone && `<li>${ICON.tel}<span><small>Telefone</small><a href="tel:+${String(F.telefone).replace(/\D/g, '')}">${esc(fmtTel(F.telefone))}</a></span></li>`,
      F.whatsapp && `<li>${ICON.wa}<span><small>WhatsApp</small><a href="${waLink}" target="_blank" rel="noopener">${esc(fmtTel(F.whatsapp))}</a></span></li>`,
      F.instagram && `<li>${ICON.insta}<span><small>Instagram</small><a href="https://instagram.com/${esc(F.instagram.replace('@', ''))}" target="_blank" rel="noopener">@${esc(F.instagram.replace('@', ''))}</a></span></li>`,
      F.fx && `<li><span class="est-li-ic" aria-hidden="true">$</span><span><small>Faixa de preço</small>${esc(F.fx.txt)}${F.desde ? `, ${esc(F.desde)}` : ''}</span></li>`
    ].filter(Boolean).join('');
    const info = sec('info', 'Informações', F.infoTitulo,
      `<div class="est-info-grade">
          ${semHorario ? '' : `<div class="est-cartao"><h3>${F.h24 ? 'Funcionamento' : F.horarioTitulo}</h3><dl class="horarios">${F.hor.map((h) => `<div${h.d ? ` data-dia="${h.d}"` : ''}><dt>${h.dia}</dt><dd>${esc(h.txt)}</dd></div>`).join('')}</dl></div>`}
          <div class="est-cartao"><h3>${F.tipo === 'ponto' ? 'Endereço e contato' : 'Contato'}</h3><ul class="est-contatos">${contatos}</ul></div>
        </div>`);

    // avaliações (sistema existente, Cloudflare D1)
    let aval = PS.blocoAvaliacoes(F.alvo, F.nome, esc).replace('<section class="bloco" id="avaliacoes"', `<section class="bloco est-sec est-aval" id="avaliacoes"${F.nota ? ` data-exemplo="${F.nota.media}"` : ''}`);
    aval = aval.replace('<div class="av-topo"><h2 id="t-aval">Avaliações</h2>', '<div class="av-topo"><div><p class="sobretitulo">Avaliações</p><h2 id="t-aval" class="est-h2">O que dizem <em>os visitantes</em></h2></div>');

    // localização
    const local = sec('local', 'Localização', 'Como <em>chegar</em>',
      `<div class="est-local">
          <div class="mapa-lugar est-mapa" id="mapa-lugar" role="img" aria-label="Mapa com a localização de ${esc(F.nome)}"></div>
          <div class="est-local-txt">
            <p class="endereco">${ICON.pin}${esc(F.endereco)}</p>
            ${F.como_chegar ? `<p class="est-como"><span class="est-rot">Orientações</span>${esc(F.como_chegar)}</p>` : ''}
            <div class="est-local-acoes"><a class="btn btn-pri" href="${rota}" target="_blank" rel="noopener">${ICON.rota}Abrir no Google Maps</a><button type="button" class="btn btn-sec" data-copiar="${esc(F.endereco)}">Copiar endereço</button></div>
          </div>
        </div>`);

    // lateral e barra do celular
    const lado = `<aside class="est-lado" aria-label="Contato rápido"><div class="est-lado-card">
        <p class="est-lado-nome">${esc(F.nome)}</p>
        <p class="status-linha" data-espelho ${semHorario ? 'hidden' : ''}><span class="ponto"></span><span class="status-txt">${horaTxt}</span></p>
        ${F.desde ? `<p class="est-lado-preco">${esc(F.desde)}</p>` : ''}
        <div class="est-lado-acoes">
          ${waLink ? `<a class="btn btn-ouro" href="${waLink}" target="_blank" rel="noopener">${ICON.wa}Chamar no WhatsApp</a>` : ''}
          ${tel ? `<a class="btn btn-sec" href="tel:+${String(tel).replace(/\D/g, '')}">${ICON.tel}Ligar</a>` : ''}
          <a class="btn btn-sec" href="${rota}" target="_blank" rel="noopener">${ICON.rota}Como chegar</a>
          ${F.cardapio.length ? `<a class="btn btn-sec" href="#sec-cardapio">${ICON.livro}${F.hosp ? 'Ver diárias' : 'Ver cardápio'}</a>` : ''}
        </div>
        <button type="button" class="est-lado-comp" data-compartilhar>${ICON.compartilhar}Compartilhar esta página</button>
      </div></aside>`;
    const barra = `<nav class="barra-acoes" aria-label="Ações rápidas">
    ${waLink ? `<a class="ba-pri" href="${waLink}" target="_blank" rel="noopener">${ICON.wa}<span>WhatsApp</span></a>` : ''}
    ${tel ? `<a href="tel:+${String(tel).replace(/\D/g, '')}">${ICON.tel}<span>Ligar</span></a>` : ''}
    <a href="${rota}" target="_blank" rel="noopener"${waLink ? '' : ' class="ba-pri"'}>${ICON.rota}<span>Rota</span></a>
    ${F.cardapio.length ? `<a href="#sec-cardapio">${ICON.livro}<span>${F.hosp ? 'Diárias' : 'Cardápio'}</span></a>` : ''}
    <button type="button" data-compartilhar>${ICON.compartilhar}<span>Enviar</span></button>
  </nav>`;

    const mais = F.relacionados.length ? `<section class="est-mais" aria-labelledby="t-mais"><div class="wrap">
      <div class="cabeca cabeca-linha"><div><p class="sobretitulo">Continue explorando</p><h2 id="t-mais">${F.maisTitulo}</h2></div><a class="link-seta" href="${F.maisLink}">${F.maisLinkTxt} ${ICON.seta}</a></div>
      <ul class="grade">${F.relacionados}</ul>
    </div></section>` : '';

    const body = `${topo(false, F.ativa, F.voltar)}
<main id="conteudo" class="lugar est${F.tipo === 'ponto' ? ' ponto-pg' : ''}" data-lat="${+F.lat}" data-lng="${+F.lng}" data-nome="${esc(F.nome)}" data-h24="${F.h24 ? 1 : 0}">
  ${hero}
  ${nav}
  <div class="wrap est-grade">
    <div class="est-principal">
      ${sobre}
      ${cardapio}
      ${galeria}
      ${estrutura}
      ${info}
      ${aval}
      ${local}
      ${F.exemplo ? `<p class="aviso-exemplo est-aviso">Esta página mostra dados de exemplo (nome, fotos, preços, horários e contatos), apenas para demonstração.</p>` : ''}
    </div>
    ${lado}
  </div>
  ${mais}
</main>
${barra}
${F.cardapio.length ? livro(F) : ''}
<dialog class="lightbox" id="lightbox" aria-label="Fotos de ${esc(F.nome)}">
  <div class="livro-topo"><span id="lb-txt"></span><button type="button" class="btn-icone claro" data-fechar aria-label="Fechar fotos">${ICON.fechar}</button></div>
  <div class="lb-palco"><img id="lb-img" alt=""></div>
  <div class="livro-ctrl"><button type="button" class="btn-icone claro grande" data-ant aria-label="Foto anterior">${ICON.voltar}</button><span id="lb-num"></span><button type="button" class="btn-icone cheio grande" data-prox aria-label="Próxima foto">${ICON.prox}</button></div>
</dialog>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
${rodape()}
<script id="fotos" type="application/json">${json(fotos.map((f) => ({ src: f.l, srcset: f.srcset, w: f.w, h: f.h, alt: f.legenda })))}</script>`;

    const migalhas = { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: URL_BASE + '/' },
      { '@type': 'ListItem', position: 2, name: F.tipo === 'ponto' ? 'Passeios' : F.rotulo, item: URL_BASE + (F.tipo === 'ponto' ? '/passeios/' : '/#lugares') },
      { '@type': 'ListItem', position: 3, name: F.nome, item: URL_BASE + F.url }
    ] };
    return layout({
      title: F.titulo, desc: F.desc, body, canonical: F.url, og: capa ? capa.og : '/og.jpg',
      jsonld: JSON.stringify({ '@context': 'https://schema.org', '@graph': [F.ld, migalhas] }), bodyClass: 'pg-lugar pg-estab',
      scripts: `<link rel="stylesheet" href="/vendor/leaflet.css"><link rel="stylesheet" href="/estabelecimento.css?v=${VERSION}"><script src="/vendor/leaflet.js" defer></script><script src="/lugar.js?v=${VERSION}" defer></script><script src="/estabelecimento.js?v=${VERSION}" defer></script>`
    });
  }

  // ---------- adaptadores ----------
  function lugar(l) {
    const c = CAT[l.cat], hosp = l.cat === 'pousada', fx = faixaPreco(l);
    const desde = l.desde ? `${hosp ? 'Diárias a partir de' : 'A partir de'} ${brl(l.desde)}` : '';
    const end = [l.endereco, l.bairro && !String(l.endereco || '').includes(l.bairro) ? l.bairro : '', SITE.cidade].filter(Boolean).join(', ');
    const rel = [...lugares.filter((x) => x.slug !== l.slug && x.cat === l.cat), ...lugares.filter((x) => x.slug !== l.slug && x.cat !== l.cat)].slice(0, 3);
    const itens = l.cardapio.flatMap((s) => s.itens);
    return pagina({
      tipo: 'lugar', cat: l.cat, slug: l.slug, url: `/lugar/${l.slug}/`, nome: l.nome, rotulo: l.catLabel, bairro: l.bairro, hosp,
      descricao: l.descricao, historia: '', dica: '', especialidades: l.especialidades, comodidades: l.comodidades, checkin: l.checkin, checkout: l.checkout,
      destaques: itens.filter((i) => i.destaque), fotos: l.fotosOk, ilustra: ILUSTRA[l.slug] || null, arte: '', logo: l.logoOk,
      horarios: l.horarios, h24: !!l.aberto_24h, hor: horariosTexto(l), horarioTitulo: 'Horário de funcionamento',
      endereco: end, lat: l.latitude, lng: l.longitude, whatsapp: l.whatsapp, telefone: l.telefone, instagram: l.instagram, como_chegar: l.como_chegar,
      cardapio: l.cardapio, fx, desde, nota: l.exemplo ? notaExemplo(l.slug) : null, exemplo: !!l.exemplo, alvo: 'lugar/' + l.slug,
      sobreTitulo: hosp ? 'Sobre a <em>hospedagem</em>' : 'Sobre <em>o lugar</em>', infoTitulo: 'Horários e <em>contato</em>',
      fatos: [['Faixa de preço', fx ? `${esc(fx.txt)}${desde ? `<small>${esc(desde)}</small>` : ''}` : ''], ['Hoje', l.aberto_24h ? 'Aberto 24 horas' : (l.horarios.length ? '<span data-hoje>Consulte os horários</span>' : ''), 'hoje-txt'], ['Região', esc(l.bairro || '')], ['Tipo', esc(l.catLabel)]],
      voltar: '/#lugares', voltarTxt: 'Voltar aos resultados', ativa: 'inicio',
      relacionados: rel.map((x, i) => cartao(x, i)).join(''), maisTitulo: `Mais lugares <em>na serra</em>`, maisLink: '/#lugares', maisLinkTxt: 'Ver todos',
      titulo: hosp ? `${l.nome}: diárias, fotos e contato | ${SITE.nome}` : `${l.nome}: cardápio, preços e fotos | ${SITE.nome}`,
      desc: `${l.catLabel} em ${l.bairro}, Martins RN. ${l.descricao || ''} ${hosp ? 'Veja diárias, fotos, comodidades, WhatsApp e como chegar.' : 'Veja o cardápio com preços, fotos, horário, WhatsApp e como chegar.'}`.replace(/\s+/g, ' ').trim(),
      ld: {
        '@type': c.tipo, name: l.nome, description: l.descricao || undefined, url: `${URL_BASE}/lugar/${l.slug}/`,
        address: { '@type': 'PostalAddress', streetAddress: l.endereco || undefined, addressLocality: 'Martins', addressRegion: 'RN', addressCountry: 'BR' },
        geo: { '@type': 'GeoCoordinates', latitude: +l.latitude, longitude: +l.longitude },
        telephone: l.telefone || (l.whatsapp ? '+' + l.whatsapp : undefined), image: l.fotosOk.map((f) => URL_BASE + f.l),
        priceRange: fx ? '$'.repeat(fx.n) : undefined, servesCuisine: c.tipo === 'LodgingBusiness' ? undefined : c.frase,
        amenityFeature: hosp && l.comodidades.length ? l.comodidades.map((x) => ({ '@type': 'LocationFeatureSpecification', name: COMODIDADES[x], value: true })) : undefined,
        hasMenu: l.cardapio.length && c.tipo !== 'LodgingBusiness' ? { '@type': 'Menu', hasMenuSection: l.cardapio.map((s) => ({ '@type': 'MenuSection', name: s.secao, hasMenuItem: s.itens.map((it) => ({ '@type': 'MenuItem', name: it.nome, description: it.descricao || undefined, offers: { '@type': 'Offer', price: precoItem(it), priceCurrency: 'BRL' } })) })) } : undefined
      }
    });
  }

  function ponto(p, pontos) {
    const tipo = PS.TIPOS.find((t) => t.id === p.tp) || {};
    const ent = p.entrada_gratuita ? 'Gratuita' : (+p.entrada_valor > 0 ? brl(p.entrada_valor) : '');
    const end = [p.endereco, p.bairro && !String(p.endereco || '').includes(p.bairro) ? p.bairro : '', SITE.cidade].filter(Boolean).join(', ');
    const hist = String(p.historia || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('');
    const rel = pontos.filter((x) => x.slug !== p.slug).slice(0, 3);
    const horarios = p.acesso_livre ? [] : p.horarios;
    return pagina({
      tipo: 'ponto', cat: '', slug: p.slug, url: `/passeios/${p.slug}/`, nome: p.nome, rotulo: p.tipoLabel, bairro: p.bairro, hosp: false,
      descricao: p.resumo, historia: hist, dica: p.dica, especialidades: [], comodidades: [], destaques: [],
      fotos: p.fotosOk, ilustra: null, arte: arteSerraPonto(p.tp, 1), logo: null,
      horarios, h24: !!p.acesso_livre, hor: p.acesso_livre ? [{ dia: 'Todos os dias', txt: 'Acesso livre' }] : horariosTexto({ horarios, aberto_24h: false }), horarioTitulo: 'Horário de visita',
      endereco: end, lat: p.latitude, lng: p.longitude, whatsapp: p.whatsapp, telefone: p.telefone, instagram: p.instagram, como_chegar: p.como_chegar || '',
      cardapio: [], fx: null, desde: '', nota: null, exemplo: !!p.exemplo, alvo: 'passeios/' + p.slug,
      sobreTitulo: 'Sobre <em>o passeio</em>', infoTitulo: 'Visitação e <em>contato</em>',
      fatos: [['Entrada', ent ? esc(ent) + (p.entrada_obs ? `<small>${esc(p.entrada_obs)}</small>` : '') : ''], ['Tempo de visita', esc(p.tempo_visita || '')], ['Acessibilidade', esc(p.acessibilidade || '')], ['Hoje', p.acesso_livre ? 'Acesso livre' : (horarios.length ? '<span data-hoje>Consulte os horários</span>' : ''), 'hoje-txt']],
      voltar: '/passeios/', voltarTxt: 'Voltar aos passeios', ativa: 'passeios',
      relacionados: '', maisTitulo: '', maisLink: '', maisLinkTxt: '', relacionadosPontos: rel,
      titulo: `${p.nome}: horário, entrada e como chegar | ${SITE.nome}`,
      desc: `${p.tipoLabel} em Martins, RN. ${p.resumo || ''} Veja fotos, história, horário de visita e como chegar.`.replace(/\s+/g, ' ').trim(),
      ld: {
        '@type': ['TouristAttraction', tipo.tipo].filter((x, i, a) => x && a.indexOf(x) === i), name: p.nome, description: p.resumo || undefined, url: `${URL_BASE}/passeios/${p.slug}/`,
        address: { '@type': 'PostalAddress', streetAddress: p.endereco || undefined, addressLocality: 'Martins', addressRegion: 'RN', addressCountry: 'BR' },
        geo: { '@type': 'GeoCoordinates', latitude: +p.latitude, longitude: +p.longitude },
        isAccessibleForFree: !!p.entrada_gratuita, image: p.fotosOk.map((f) => URL_BASE + f.l)
      }
    });
  }

  return { lugar, ponto };
}

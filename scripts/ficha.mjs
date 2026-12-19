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
  const { picture, esc, brl, layout, topo, rodape, ICON, SITE, URL_BASE, VERSION, wa, CAT, dish, PS, PZ, SERRA_ARTE, faixaPreco, notaExemplo, cartao, ILUSTRA, arteSerraPonto, horariosTexto, lugares, DIAS, DIAS_NOME } = H;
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

  // ---------- cardápio em formato de livro ----------
  // O servidor entrega o conteúdo (bom para o Google e para leitores de tela);
  // o cardapio.js monta as páginas no aparelho, conforme o tamanho da tela, sem cortar nada.
  const SINAL = '<svg class="cl-sinal" viewBox="0 0 32 32" aria-hidden="true"><circle cx="22.5" cy="9" r="3.8"/><path d="M1.5 27 11.6 12.4l5.8 7.9 3.7-4.8L30.5 27z"/></svg>';
  const temVar = (it) => (it.variacoes || []).filter((x) => x && x.nome && +x.preco > 0);
  const itemLivro = (it) => {
    const v = temVar(it);
    return `<article class="cl-item${it.fotoOk ? ' com-foto' : ''}${it.destaque ? ' destaque' : ''}">
          ${it.fotoOk ? `<img class="cl-foto" src="${it.fotoOk.s}" width="72" height="72" alt="" loading="lazy" decoding="async">` : ''}
          <div class="cl-txt">
            <div class="cl-linha"><h4>${esc(it.nome)}</h4>${v.length ? '' : `<span class="cl-pontos" aria-hidden="true"></span><span class="cl-preco">${brl(it.preco)}</span>`}</div>
            ${it.destaque ? '<p class="cl-selo">Destaque da casa</p>' : ''}
            ${it.descricao ? `<p class="cl-desc">${esc(it.descricao)}</p>` : ''}
            ${v.length ? `<ul class="cl-var" aria-label="Tamanhos e preços">${v.map((x) => `<li><span>${esc(x.nome)}</span><span class="cl-pontos" aria-hidden="true"></span><b>${brl(x.preco)}</b></li>`).join('')}</ul>` : ''}
            ${it.info ? `<p class="cl-info">${esc(it.info)}</p>` : ''}
          </div>
        </article>`;
  };
  // logo larga (mais comprida que alta) aparece inteira, sem o corte redondo
  const capaArte = (F) => !F.logo ? SINAL : (F.logo.w / F.logo.h > 1.25
    ? `<img class="cl-logo cl-logo-larga" src="${F.logo.s}" alt="" width="${F.logo.w}" height="${F.logo.h}">`
    : `<img class="cl-logo" src="${F.logo.s}" alt="" width="96" height="96">`);
  // representação do livro fechado, na página do estabelecimento
  const livroFechado = (F) => `<div class="cl-mesa">
        <button type="button" class="cl-fechado" id="abrir-cardapio" aria-haspopup="dialog" aria-controls="cardapio-livro" aria-label="Abrir ${F.hosp ? 'as diárias' : 'o cardápio'} de ${esc(F.nome)}">
          <span class="cl-fechado-capa">
            <span class="cl-moldura" aria-hidden="true"></span>
            ${capaArte(F)}
            <span class="cl-capa-nome">${esc(F.nome)}</span>
            <span class="cl-capa-traco" aria-hidden="true"></span>
            <span class="cl-capa-sub">${F.hosp ? 'Diárias' : 'Cardápio'}</span>
            <span class="cl-capa-abrir" aria-hidden="true">Abrir ${ICON.prox}</span>
          </span>
        </button>
      </div>`;
  const livro = (F) => {
    // dias com o mesmo horário ficam juntos (ex.: "Ter, Qua, Qui, Sáb e Dom"), para nenhum dia sumir
    const grupos = [];
    F.hor.filter((h) => h.txt !== 'Fechado').forEach((h) => { const g = grupos.find((x) => x.txt === h.txt); if (g) g.dias.push(h.dia); else grupos.push({ txt: h.txt, dias: [h.dia] }); });
    const curto = (d) => d.length > 4 ? d.slice(0, 3) : d;
    const juntar = (ds) => ds.length === 1 ? ds[0] : ds.map(curto).slice(0, -1).join(', ') + ' e ' + curto(ds[ds.length - 1]);
    const fim = grupos.slice(0, 4).map((g) => `<li><span>${esc(juntar(g.dias))}</span><span>${esc(g.txt)}</span></li>`).join('');
    return `<dialog class="cardapio-livro" id="cardapio-livro" aria-label="${F.hosp ? 'Diárias' : 'Cardápio'} de ${esc(F.nome)}">
  <div class="cl-topo">
    <p class="cl-titulo"><b>${esc(F.nome)}</b><span>${F.hosp ? 'Diárias' : 'Cardápio'}</span></p>
    ${F.cardapio.length > 1 ? `<button type="button" class="cl-btn-sum" data-cl-sumario>${ICON.livro}<span>Índice</span></button>` : ''}
    <button type="button" class="btn-icone claro" data-fechar aria-label="Fechar e voltar à página">${ICON.fechar}</button>
  </div>
  <div class="cl-palco"><div class="cl-livro" aria-live="polite"></div></div>
  <div class="cl-ctrl">
    <button type="button" class="cl-seta" data-cl-ant aria-label="Página anterior">${ICON.voltar}</button>
    <p class="cl-pos"></p>
    <button type="button" class="cl-seta cl-seta-pri" data-cl-prox aria-label="Próxima página">${ICON.prox}</button>
  </div>
  <div class="cl-fonte" hidden>
    <div class="cl-capa-fonte"><span class="cl-moldura" aria-hidden="true"></span>${capaArte(F)}<span class="cl-capa-nome">${esc(F.nome)}</span><span class="cl-capa-traco" aria-hidden="true"></span><span class="cl-capa-sub">${F.hosp ? 'Diárias' : 'Cardápio'}</span><span class="cl-capa-local">${esc(SITE.cidade)}</span>${F.exemplo ? '<span class="cl-capa-ex">Preços de exemplo</span>' : ''}</div>
    ${F.cardapio.map((s) => `<section class="cl-sec"><h3>${esc(s.secao)}</h3>${s.itens.map(itemLivro).join('')}</section>`).join('')}
    <div class="cl-fim-fonte"><p class="cl-fim-tit">${F.hosp ? 'Boa estadia' : 'Bom apetite'}</p>${fim ? `<ul class="cl-fim-hor">${fim}</ul>` : ''}${F.endereco ? `<p class="cl-fim-end">${esc(F.endereco)}</p>` : ''}<p class="cl-fim-nota">${F.exemplo ? 'Preços de exemplo, apenas para demonstração.' : 'Preços informados pelo estabelecimento e sujeitos a alteração.'}</p></div>
  </div>
</dialog>`;
  };

  // ---------- página ----------
  function pagina(F) {
    const fotos = F.fotos, n = fotos.length;
    const capa = fotos[0] || F.ilustra;
    // "Como chegar" abre o mapa do guia com a rota pelas ruas; só com a localização conferida
    const rotaExt = `https://www.google.com/maps/dir/?api=1&destination=${F.lat},${F.lng}`;
    const rota = F.coordOk ? `/mapa/?destino=${F.url}` : '#sec-local';
    const waLink = F.whatsapp ? wa(F.whatsapp, `Olá! Vi vocês no ${SITE.nome}.`) : '';
    const tel = F.telefone || F.whatsapp;
    const semHorario = !F.h24 && !F.horarios.length;
    const QT = PZ && F.quartos && F.quartos.length ? PZ.secaoQuartos(F, H) : { html: '', json: '[]' };

    // atalhos (só para as seções que existem)
    const temSobre = F.descricao || F.historia || F.especialidades.length || F.destaques.length || F.fatos.some((x) => x && x[1]);
    const temEstrutura = F.comodidades.length || F.checkin || F.checkout;
    const atalhos = [
      temSobre && ['sobre', 'Visão geral'],
      QT.html && ['quartos', 'Quartos'],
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
    ${n ? `<button type="button" class="est-ampliar" data-foto="0">${ICON.busca}<span class="txt-longo">${n > 1 ? `Ver as ${n} fotos` : 'Ampliar foto'}</span><span class="txt-curto">${n > 1 ? `${n} fotos` : 'Ampliar'}</span></button>` : ''}
    <div class="wrap est-capa-in">
      <a class="est-voltar" href="${F.voltar}" data-voltar>${ICON.voltar}<span class="txt-longo">${F.voltarTxt}</span><span class="txt-curto">Voltar</span></a>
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
        <a class="btn btn-linha btn-grande" href="${rota}">${ICON.rota}${F.coordOk ? 'Como chegar' : 'Localização'}</a>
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
    const cardapio = F.cardapio.length ? sec('cardapio', F.hosp ? 'Valores' : 'Cardápio', F.hosp ? 'Diárias e <em>valores</em>' : 'O que tem <em>no cardápio</em>', livroFechado(F)) : '';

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
          ${F.tipo === 'ponto' ? '<div class="est-cartao clima-cartao" data-clima="cartao" hidden></div>' : ''}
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
            ${F.coordOk ? '' : '<p class="est-conferir">A localização deste lugar ainda está sendo conferida: o pino pode estar aproximado. Confirme o endereço antes de ir.</p>'}
            <div class="est-local-acoes">${F.coordOk ? `<a class="btn btn-pri" href="${rota}">${ICON.rota}Ver rota no mapa</a><a class="btn btn-sec" href="${rotaExt}" target="_blank" rel="noopener">Abrir no Google Maps</a>` : ''}<button type="button" class="btn btn-sec" data-copiar="${esc(F.endereco)}">Copiar endereço</button></div>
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
          <a class="btn btn-sec" href="${rota}">${ICON.rota}${F.coordOk ? 'Como chegar' : 'Localização'}</a>
          ${QT.html ? `<a class="btn btn-sec" href="#sec-quartos">${ICON.livro}Ver quartos</a>` : ''}
          ${F.cardapio.length ? `<a class="btn btn-sec" href="#sec-cardapio" data-abrir-cardapio>${ICON.livro}${F.hosp ? 'Ver diárias' : 'Ver cardápio'}</a>` : ''}
        </div>
        <button type="button" class="est-lado-comp" data-compartilhar>${ICON.compartilhar}Compartilhar esta página</button>
      </div></aside>`;
    const barra = `<nav class="barra-acoes" aria-label="Ações rápidas">
    ${waLink ? `<a class="ba-pri" href="${waLink}" target="_blank" rel="noopener">${ICON.wa}<span>WhatsApp</span></a>` : ''}
    ${tel ? `<a href="tel:+${String(tel).replace(/\D/g, '')}">${ICON.tel}<span>Ligar</span></a>` : ''}
    <a href="${rota}"${waLink ? '' : ' class="ba-pri"'}>${ICON.rota}<span>${F.coordOk ? 'Rota' : 'Local'}</span></a>
    ${QT.html ? `<a href="#sec-quartos">${ICON.livro}<span>Quartos</span></a>` : ''}
    ${F.cardapio.length ? `<a href="#sec-cardapio" data-abrir-cardapio>${ICON.livro}<span>${F.hosp ? 'Diárias' : 'Cardápio'}</span></a>` : ''}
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
      ${QT.html}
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
${QT.html ? `<script id="fotos-quartos" type="application/json">${QT.json}</script>` : ''}
<script id="fotos" type="application/json">${json(fotos.map((f) => ({ src: f.l, srcset: f.srcset, w: f.w, h: f.h, alt: f.legenda })))}</script>`;

    const migalhas = { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: URL_BASE + '/' },
      { '@type': 'ListItem', position: 2, name: F.tipo === 'ponto' ? 'Passeios' : (F.hosp ? 'Pousadas' : F.rotulo), item: URL_BASE + (F.tipo === 'ponto' ? '/passeios/' : (F.hosp ? '/pousadas/' : '/#lugares')) },
      { '@type': 'ListItem', position: 3, name: F.nome, item: URL_BASE + F.url }
    ] };
    return layout({
      title: F.titulo, desc: F.desc, body, canonical: F.url, og: capa ? capa.og : '/og.jpg',
      jsonld: JSON.stringify({ '@context': 'https://schema.org', '@graph': [F.ld, migalhas] }), bodyClass: 'pg-lugar pg-estab', noindex: !!F.exemplo,
      scripts: `<link rel="stylesheet" href="/estabelecimento.css?v=${VERSION}"><script src="/lugar.js?v=${VERSION}" defer></script><script src="/estabelecimento.js?v=${VERSION}" defer></script>${F.cardapio.length ? `<script src="/cardapio.js?v=${VERSION}" defer></script>` : ''}${F.tipo === 'ponto' ? `<script src="/clima.js?v=${VERSION}" defer></script>` : ''}`
    });
  }

  // ---------- adaptadores ----------
  function lugar(l) {
    const c = CAT[l.cat], hosp = l.cat === 'pousada', fx = faixaPreco(l);
    const desde = l.desde ? `${hosp ? 'Diárias a partir de' : 'A partir de'} ${brl(l.desde)}` : '';
    const end = [l.endereco, l.bairro && !String(l.endereco || '').toLowerCase().includes(String(l.bairro).toLowerCase()) ? l.bairro : '', String(l.endereco || '').includes(String(SITE.cidade).split(',')[0]) ? '' : SITE.cidade].filter(Boolean).join(', ');
    const rel = [...lugares.filter((x) => x.slug !== l.slug && x.cat === l.cat), ...lugares.filter((x) => x.slug !== l.slug && x.cat !== l.cat)].slice(0, 3);
    // hospedagem com quartos cadastrados: os quartos substituem a lista de diárias (sem informação repetida)
    const quartos = hosp ? (l.quartosOk || []) : [];
    const cardapio = quartos.length ? [] : l.cardapio;
    const itens = cardapio.flatMap((s) => s.itens);
    return pagina({
      tipo: 'lugar', cat: l.cat, slug: l.slug, url: `/lugar/${l.slug}/`, nome: l.nome, rotulo: l.catLabel, bairro: l.bairro, hosp, quartos, tipoHosp: hosp ? l.catLabel : '',
      descricao: l.descricao, historia: '', dica: '', especialidades: l.especialidades, comodidades: l.comodidades, checkin: l.checkin, checkout: l.checkout,
      destaques: itens.filter((i) => i.destaque), fotos: l.fotosOk, ilustra: ILUSTRA[l.slug] || null, arte: '', logo: l.logoOk,
      horarios: l.horarios, h24: !!l.aberto_24h, hor: horariosTexto(l), horarioTitulo: 'Horário de funcionamento',
      endereco: end, lat: l.latitude, lng: l.longitude, coordOk: !!l.localizacao_conferida, whatsapp: l.whatsapp, telefone: l.telefone, instagram: l.instagram, como_chegar: l.como_chegar,
      cardapio, fx, desde, nota: l.exemplo ? notaExemplo(l.slug) : null, exemplo: !!l.exemplo, alvo: 'lugar/' + l.slug,
      sobreTitulo: hosp ? 'Sobre a <em>hospedagem</em>' : 'Sobre <em>o lugar</em>', infoTitulo: 'Horários e <em>contato</em>',
      fatos: [['Faixa de preço', fx ? `${esc(fx.txt)}${desde ? `<small>${esc(desde)}</small>` : ''}` : ''], ['Hoje', l.aberto_24h ? 'Aberto 24 horas' : (l.horarios.length ? '<span data-hoje>Consulte os horários</span>' : ''), 'hoje-txt'], ['Região', esc(l.bairro || '')], ['Tipo', esc(l.catLabel)]],
      voltar: hosp ? '/pousadas/' : '/#lugares', voltarTxt: hosp ? 'Voltar às pousadas' : 'Voltar aos resultados', ativa: hosp ? 'pousadas' : 'inicio',
      relacionados: rel.map((x, i) => cartao(x, i)).join(''), maisTitulo: hosp ? `Mais lugares <em>na serra</em>` : `Mais lugares <em>na serra</em>`, maisLink: hosp ? '/pousadas/' : '/#lugares', maisLinkTxt: hosp ? 'Ver pousadas' : 'Ver todos',
      titulo: hosp ? `${l.nome} em Martins, RN: quartos, diárias e contato | ${SITE.nome}` : `${l.nome} em Martins, RN: cardápio, preços e fotos | ${SITE.nome}`,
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
    const end = [p.endereco, p.bairro && !String(p.endereco || '').toLowerCase().includes(String(p.bairro).toLowerCase()) ? p.bairro : '', String(p.endereco || '').includes(String(SITE.cidade).split(',')[0]) ? '' : SITE.cidade].filter(Boolean).join(', ');
    const hist = String(p.historia || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('');
    const rel = pontos.filter((x) => x.slug !== p.slug).slice(0, 3);
    const horarios = p.acesso_livre ? [] : p.horarios;
    return pagina({
      tipo: 'ponto', cat: '', slug: p.slug, url: `/passeios/${p.slug}/`, nome: p.nome, rotulo: p.tipoLabel, bairro: p.bairro, hosp: false,
      descricao: p.resumo, historia: hist, dica: p.dica, especialidades: [], comodidades: [], destaques: [],
      fotos: p.fotosOk, ilustra: null, arte: arteSerraPonto(p.tp, 1), logo: null,
      horarios, h24: !!p.acesso_livre, hor: p.acesso_livre ? [{ dia: 'Todos os dias', txt: 'Acesso livre' }] : horariosTexto({ horarios, aberto_24h: false }), horarioTitulo: 'Horário de visita',
      endereco: end, lat: p.latitude, lng: p.longitude, coordOk: !!p.localizacao_conferida, whatsapp: p.whatsapp, telefone: p.telefone, instagram: p.instagram, como_chegar: p.como_chegar || '',
      cardapio: [], fx: null, desde: '', nota: null, exemplo: !!p.exemplo, alvo: 'passeios/' + p.slug,
      sobreTitulo: 'Sobre <em>o passeio</em>', infoTitulo: 'Visitação e <em>contato</em>',
      fatos: [['Entrada', ent ? esc(ent) + (p.entrada_obs ? `<small>${esc(p.entrada_obs)}</small>` : '') : ''], ['Tempo de visita', esc(p.tempo_visita || '')], ['Acessibilidade', esc(p.acessibilidade || '')], ['Hoje', p.acesso_livre ? 'Acesso livre' : (horarios.length ? '<span data-hoje>Consulte os horários</span>' : ''), 'hoje-txt']],
      voltar: '/passeios/', voltarTxt: 'Voltar aos passeios', ativa: 'passeios',
      relacionados: '', maisTitulo: '', maisLink: '', maisLinkTxt: '', relacionadosPontos: rel,
      titulo: `${p.nome} em Martins, RN: horário, entrada e como chegar | ${SITE.nome}`,
      desc: `${p.tipoLabel} em Martins, RN. ${p.resumo || ''} Veja fotos, história, horário de visita e como chegar.`.replace(/\s+/g, ' ').trim(),
      ld: {
        '@type': ['TouristAttraction', tipo.tipo].filter((x, i, a) => x && a.indexOf(x) === i), name: p.nome, description: p.resumo || undefined, url: `${URL_BASE}/passeios/${p.slug}/`,
        address: { '@type': 'PostalAddress', streetAddress: p.endereco || undefined, addressLocality: 'Martins', addressRegion: 'RN', addressCountry: 'BR' },
        geo: { '@type': 'GeoCoordinates', latitude: +p.latitude, longitude: +p.longitude },
        isAccessibleForFree: p.entrada_gratuita ? true : (+p.entrada_valor > 0 ? false : undefined), image: p.fotosOk.map((f) => URL_BASE + f.l),
        telephone: p.telefone ? '+' + String(p.telefone).replace(/\D/g, '') : undefined,
        openingHoursSpecification: p.acesso_livre
          ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' }]
          : (horarios.length ? horarios.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: (h.dias || []).map((d) => ({ dom: 'Sunday', seg: 'Monday', ter: 'Tuesday', qua: 'Wednesday', qui: 'Thursday', sex: 'Friday', sab: 'Saturday' })[d]).filter(Boolean), opens: h.abre, closes: h.fecha })) : undefined)
      }
    });
  }

  return { lugar, ponto };
}

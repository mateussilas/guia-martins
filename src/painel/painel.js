// Painel administrativo do Guia Martins. Todos os dados vêm de /api/painel/*, protegidas no servidor.
(function () {
  'use strict';
  var app = document.getElementById('app');
  var TZ = 'America/Sao_Paulo';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var data = function (iso, op) { try { return new Date(iso).toLocaleString('pt-BR', Object.assign({ timeZone: TZ }, op || { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })); } catch (e) { return ''; } };
  var svg = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    marca: '<svg class="pn-sinal" viewBox="0 0 32 32" aria-hidden="true"><circle cx="22.5" cy="9" r="3.8" fill="#C5A66B"/><path d="M1.5 27 11.6 12.4l5.8 7.9 3.7-4.8L30.5 27z" fill="currentColor"/></svg>',
    inicio: svg('<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>'),
    aval: svg('<path d="M12 3.5l2.5 5.2 5.7.7-4.2 4 1.1 5.6L12 16.3 6.9 19l1.1-5.6-4.2-4 5.7-.7z"/>'),
    ativ: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'),
    sair: svg('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10"/>'),
    site: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    olho: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    pessoas: svg('<path d="M4 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"/><circle cx="10" cy="8" r="3.5"/><path d="M17 11a3 3 0 1 0-1-5.8M20 20v-1a4 4 0 0 0-3-3.9"/>'),
    dinheiro: svg('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9.5v5M17 9.5v5"/>'),
    mais: svg('<path d="M12 5v14M5 12h14"/>'),
    voltar: svg('<path d="M15 5l-7 7 7 7"/>'),
    baixar: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    grafico: svg('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    cadeado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
  };
  var ROTAS = {
    inicio: { titulo: 'Visão geral', curto: 'Início', icone: IC.inicio, render: telaInicio },
    metricas: { titulo: 'Métricas do site', curto: 'Métricas', icone: IC.grafico, render: telaMetricas },
    assinantes: { titulo: 'Assinantes', icone: IC.pessoas, render: telaAssinantes },
    financeiro: { titulo: 'Financeiro', curto: 'Finanças', icone: IC.dinheiro, render: telaFinanceiro },
    planos: { titulo: 'Planos', icone: IC.pessoas, render: telaPlanos, grupo: 'assinantes', oculta: true },
    avaliacoes: { titulo: 'Avaliações', curto: 'Avaliar', icone: IC.aval, render: telaAvaliacoes },
    atividades: { titulo: 'Registro de atividades', curto: 'Atividades', icone: IC.ativ, render: telaAtividades }
  };
  var ACOES = {
    login: 'Entrou no painel', login_falhou: 'Tentativa com senha incorreta', login_bloqueado: 'Acesso bloqueado por excesso de tentativas',
    logout: 'Saiu do painel', avaliacao_aprovar: 'Aprovou um comentário', avaliacao_ocultar: 'Ocultou um comentário', avaliacao_apagar: 'Apagou uma avaliação',
    plano_criar: 'Criou um plano', plano_editar: 'Editou um plano', assinante_criar: 'Cadastrou um assinante', assinante_editar: 'Editou um assinante',
    assinante_status: 'Mudou a situação de um assinante', assinante_apagar: 'Apagou um assinante', pagamento_registrar: 'Registrou um pagamento', pagamento_estornar: 'Estornou um pagamento', backup_baixar: 'Baixou uma cópia de segurança'
  };
  var sessao = null;

  // ---------- comunicação com o servidor ----------
  function api(caminho, op) {
    op = op || {};
    var init = { method: op.method || 'GET', credentials: 'same-origin', cache: 'no-store', headers: { 'x-painel': '1' } };
    if (op.corpo !== undefined) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(op.corpo); }
    return fetch('/api/painel/' + caminho, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && caminho !== 'login') { var tinha = !!sessao; sessao = null; telaLogin(tinha ? 'Sua sessão terminou. Entre de novo.' : ''); throw new Error('sessao'); }
        if (r.status === 503) { telaLogin('O painel está indisponível: falta configurar o servidor.'); throw new Error('indisponivel'); }
        return { status: r.status, dados: j };
      });
    }, function () { aviso('Sem conexão com o servidor. Tente de novo.', true); throw new Error('rede'); });
  }

  // ---------- avisos ----------
  var avisoEl = null, avisoT;
  function aviso(msg, erro) {
    if (!avisoEl) { avisoEl = document.createElement('div'); avisoEl.className = 'pn-aviso'; avisoEl.setAttribute('role', 'status'); document.body.appendChild(avisoEl); }
    avisoEl.textContent = msg; avisoEl.classList.toggle('erro', !!erro); avisoEl.classList.add('on');
    clearTimeout(avisoT); avisoT = setTimeout(function () { avisoEl.classList.remove('on'); }, 3200);
  }

  // ---------- login ----------
  function telaLogin(msg) {
    document.title = 'Entrar | Painel Guia Martins';
    app.className = 'pn-login';
    app.innerHTML = '<main class="pn-login-card">' +
      '<div class="pn-marca">' + IC.marca + '<span><em>Guia</em> Martins</span></div>' +
      '<h1>Painel administrativo</h1><p class="pn-sub">' + IC.cadeado + 'Área exclusiva do administrador</p>' +
      '<form id="f-login" novalidate><label for="senha">Senha</label>' +
      '<div class="pn-senha"><input id="senha" name="senha" type="password" autocomplete="current-password" required maxlength="200" autocapitalize="off" spellcheck="false">' +
      '<button type="button" class="pn-ver" aria-label="Mostrar senha" aria-pressed="false">' + IC.olho + '</button></div>' +
      '<p class="pn-msg" id="msg-login" role="alert">' + esc(msg || '') + '</p>' +
      '<button class="pn-btn pn-btn-pri pn-btn-largo" type="submit">Entrar</button></form>' +
      '<p class="pn-login-pe"><a href="/">Voltar ao site</a></p></main>';
    var f = document.getElementById('f-login'), campo = document.getElementById('senha'), msgEl = document.getElementById('msg-login');
    var ver = app.querySelector('.pn-ver');
    ver.addEventListener('click', function () {
      var mostrar = campo.type === 'password'; campo.type = mostrar ? 'text' : 'password';
      ver.setAttribute('aria-pressed', mostrar); ver.setAttribute('aria-label', mostrar ? 'Esconder senha' : 'Mostrar senha'); campo.focus();
    });
    campo.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!campo.value) { msgEl.textContent = 'Digite a senha.'; return; }
      var bt = f.querySelector('[type=submit]'); bt.disabled = true; bt.textContent = 'Verificando…'; msgEl.textContent = '';
      api('login', { method: 'POST', corpo: { senha: campo.value } }).then(function (x) {
        campo.value = '';
        if (x.status === 200) { iniciar(); return; }
        bt.disabled = false; bt.textContent = 'Entrar';
        if (x.status === 429) msgEl.textContent = 'Muitas tentativas erradas. Por segurança, o acesso foi bloqueado por ' + (x.dados.minutos || 15) + ' minutos.';
        else if (x.status === 401) msgEl.textContent = 'Senha incorreta.' + (x.dados.restantes > 0 ? ' Restam ' + x.dados.restantes + ' tentativa(s) antes de um bloqueio de 15 minutos.' : ' O próximo erro bloqueia o acesso por 15 minutos.');
        else if (x.status === 403) msgEl.textContent = 'Pedido recusado. Abra o painel pelo endereço do site.';
        else msgEl.textContent = 'Não foi possível entrar agora. Tente de novo.';
        campo.focus();
      }).catch(function () { bt.disabled = false; bt.textContent = 'Entrar'; });
    });
  }

  // ---------- estrutura do painel ----------
  function navLinks(cls) {
    return Object.keys(ROTAS).filter(function (k) { return !ROTAS[k].oculta; }).map(function (k) {
      return '<a class="' + cls + '" href="#/' + k + '" data-rota="' + k + '">' + ROTAS[k].icone + '<span>' + esc(cls === 'pn-aba' && ROTAS[k].curto ? ROTAS[k].curto : ROTAS[k].titulo) + '</span>' +
        (k === 'avaliacoes' ? '<b class="pn-badge" data-badge hidden></b>' : k === 'assinantes' ? '<b class="pn-badge pn-badge-alerta" data-badge-ass hidden></b>' : '') + '</a>';
    }).join('');
  }
  function montar() {
    app.className = 'pn';
    app.innerHTML =
      '<aside class="pn-lado"><div class="pn-marca pn-marca-clara">' + IC.marca + '<span><em>Guia</em> Martins</span></div>' +
      '<p class="pn-lado-rot">Administração</p><nav class="pn-nav" aria-label="Seções do painel">' + navLinks('pn-link') + '</nav>' +
      '<div class="pn-lado-pe"><a class="pn-link" href="/" target="_blank" rel="noopener">' + IC.site + '<span>Ver o site</span></a>' +
      '<button type="button" class="pn-link" data-sair>' + IC.sair + '<span>Sair</span></button></div></aside>' +
      '<div class="pn-corpo"><header class="pn-topo"><div><p class="pn-topo-rot">Painel administrativo</p><h1 id="pn-titulo" tabindex="-1"></h1></div>' +
      '<div class="pn-topo-dir"><span class="pn-sessao" id="pn-sessao"></span><button type="button" class="pn-btn pn-btn-sec pn-so-celular" data-sair>Sair</button></div></header>' +
      '<main class="pn-main" id="pn-main"></main></div>' +
      '<nav class="pn-abas" aria-label="Seções do painel">' + navLinks('pn-aba') + '</nav>';
    app.querySelectorAll('[data-sair]').forEach(function (b) { b.addEventListener('click', sair); });
    if (sessao) document.getElementById('pn-sessao').textContent = 'Sessão válida até ' + data(sessao.expira, { hour: '2-digit', minute: '2-digit' });
  }
  function sair() {
    api('sair', { method: 'POST' }).then(function () { sessao = null; location.hash = ''; telaLogin('Você saiu do painel.'); }).catch(function () {});
  }
  function rota() {
    var partes = (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0].split('/');
    var k = ROTAS[partes[0]] ? partes[0] : 'inicio';
    return { k: k, p: partes[1] || '' };
  }
  function render() {
    if (!sessao) return;
    var rt = rota(), k = rt.k, R = ROTAS[k], grupo = R.grupo || k;
    document.title = R.titulo + ' | Painel Guia Martins';
    var t = document.getElementById('pn-titulo'); t.textContent = R.titulo;
    app.querySelectorAll('[data-rota]').forEach(function (a) { if (a.dataset.rota === grupo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var main = document.getElementById('pn-main');
    main.innerHTML = '<div class="pn-carregando">Carregando…</div>';
    window.scrollTo(0, 0);
    R.render(main, rt.p);
  }
  function badge(n, attr) {
    app.querySelectorAll('[' + (attr || 'data-badge') + ']').forEach(function (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; });
  }

  // ---------- visão geral ----------
  function telaInicio(main) {
    var P7 = periodoMet('7');
    Promise.all([api('resumo'), api('financeiro'), api('metricas?de=' + P7[0] + '&ate=' + P7[1]).catch(function () { return { dados: {} }; })]).then(function (rs) {
      var x = rs[0], f = rs[1].dados || {}, m = resumirMet(rs[2].dados || {}), mc = m.cliques;
      var d = x.dados, a = d.avaliacoes || {};
      var atr = (f.atrasadas || []).length;
      badge(atr, 'data-badge-ass');
      badge(a.pendentes);
      var cats = Object.keys(d.porCategoria || {}).sort(function (p, q) { return d.porCategoria[q] - d.porCategoria[p]; });
      var maxCat = cats.length ? d.porCategoria[cats[0]] : 1;
      main.innerHTML =
        '<section class="pn-kpis" aria-label="Assinaturas e recebimentos">' +
        kpi('Assinantes ativos', (f.contagem || {}).ativa || 0, ((f.contagem || {}).teste ? f.contagem.teste + ' em teste · ' : '') + '<a href="#/assinantes">Ver assinantes</a>') +
        kpi('Recebido em ' + nomeMes(f.mes), brl(f.recebidoMes || 0), (f.pagamentosMes || 0) + ' pagamento(s) registrado(s)', '', true) +
        kpi('Em atraso', brl(f.emAberto || 0), atr ? atr + ' empresa(s) · <a href="#/financeiro">Ver quem</a>' : 'nenhuma empresa atrasada', atr ? 'perigo' : '', true) +
        kpi('Vencem nos próximos 7 dias', (f.vencendo || []).length, 'assinatura(s)') +
        '</section>' +
        '<h2 class="pn-sec-tit">Site nos últimos 7 dias <a href="#/metricas">Ver todas as métricas</a></h2>' +
        '<section class="pn-kpis" aria-label="Acessos nos últimos 7 dias">' +
        kpi('Visitas', fmtN(m.visita), esc(variacao(m.visita, m.ant.visita))) +
        kpi('Páginas vistas', fmtN(m.pv), esc(variacao(m.pv, m.ant.pv))) +
        kpi('Cliques no WhatsApp', fmtN(mc.whatsapp), 'dos estabelecimentos') +
        kpi('Pediram o caminho', fmtN((mc.rota || 0) + (mc.rota_google || 0)), '"Como chegar"') +
        '</section>' +
        '<section class="pn-kpis" aria-label="Site">' +
        kpi('Estabelecimentos no site', d.lugares, d.lugaresExemplo ? d.lugaresExemplo + ' de exemplo' : 'todos reais') +
        kpi('Passeios e pontos turísticos', d.pontos, 'publicados') +
        kpi('Comentários aguardando', a.pendentes, a.pendentes ? '<a href="#/avaliacoes">Moderar agora</a>' : 'nada pendente', a.pendentes ? 'alerta' : '') +
        kpi('Avaliações recebidas', a.total, (a.aprovadas || 0) + ' comentário(s) publicado(s)') +
        '</section>' +
        '<div class="pn-grade2">' +
        '<section class="pn-cartao"><h2>Estabelecimentos por categoria</h2>' +
        (cats.length ? '<ul class="pn-barras">' + cats.map(function (c) { return '<li><span>' + esc(c) + '</span><span class="pn-barra"><i data-w="' + Math.round(d.porCategoria[c] / maxCat * 100) + '"></i></span><b>' + d.porCategoria[c] + '</b></li>'; }).join('') + '</ul>' : '<p class="pn-vazio">Nenhum estabelecimento publicado.</p>') +
        '</section>' +
        '<section class="pn-cartao"><h2>Atividade recente</h2>' +
        (d.atividade && d.atividade.length ? '<ul class="pn-ativ">' + d.atividade.map(function (r) { return '<li><span>' + esc(ACOES[r.acao] || r.acao) + (r.alvo ? ' <small>' + esc(r.alvo) + '</small>' : '') + '</span><time>' + esc(data(r.quando)) + '</time></li>'; }).join('') + '</ul><a class="pn-link-mais" href="#/atividades">Ver todo o registro</a>' : '<p class="pn-vazio">Nada registrado ainda.</p>') +
        '</section></div>' +
        '<section class="pn-cartao pn-cartao-verde"><div><h2>Conteúdo do site</h2><p>Lugares, fotos, cardápios, preços e passeios continuam sendo editados no Pages CMS. Cada alteração salva publica o site em cerca de 1 minuto. Lá, entre com o GitHub e abra o projeto <b>guia-martins</b>.</p></div>' +
        '<a class="pn-btn pn-btn-ouro" href="https://app.pagescms.org/" target="_blank" rel="noopener">Abrir o Pages CMS</a></section>' +
        '';
      main.querySelectorAll('.pn-barra i').forEach(function (i) { i.style.width = i.dataset.w + '%'; });
    }).catch(function () {});
  }
  function kpi(rot, valor, sub, cls, dinheiro) {
    return '<article class="pn-kpi ' + (cls || '') + (dinheiro ? ' pn-kpi-din' : '') + '"><p class="pn-kpi-rot">' + esc(rot) + '</p><p class="pn-kpi-num">' + esc(valor == null ? '–' : valor) + '</p><p class="pn-kpi-sub">' + sub + '</p></article>';
  }

  // ---------- avaliações ----------
  var stAval = 'pendente';
  function telaAvaliacoes(main) {
    var abas = [['pendente', 'Aguardando'], ['aprovado', 'Publicados'], ['oculto', 'Ocultos']];
    main.innerHTML = '<div class="pn-seg" role="group" aria-label="Filtrar comentários">' + abas.map(function (a) { return '<button type="button" data-st="' + a[0] + '" aria-pressed="' + (a[0] === stAval) + '">' + a[1] + '</button>'; }).join('') + '</div>' +
      '<p class="pn-ajuda">Notas sem comentário entram direto na média. Comentários só aparecem no site depois que você aprova.</p><div id="lista-av"><div class="pn-carregando">Carregando…</div></div>';
    main.querySelectorAll('[data-st]').forEach(function (b) { b.addEventListener('click', function () { stAval = b.dataset.st; telaAvaliacoes(main); }); });
    var lista = document.getElementById('lista-av');
    api('avaliacoes?status=' + stAval).then(function (x) {
      var itens = x.dados.itens || [];
      if (stAval === 'pendente') badge(itens.length);
      if (!itens.length) { lista.innerHTML = '<div class="pn-cartao pn-vazio-grande">' + (stAval === 'pendente' ? 'Nenhum comentário aguardando aprovação.' : stAval === 'aprovado' ? 'Nenhum comentário publicado ainda.' : 'Nenhum comentário oculto.') + '</div>'; return; }
      lista.innerHTML = '<ul class="pn-coments">' + itens.map(function (c) {
        var estrelas = ''; for (var i = 1; i <= 5; i++) estrelas += '<i class="' + (i <= c.nota ? 'cheia' : '') + '"></i>';
        return '<li class="pn-cartao pn-coment" data-id="' + esc(c.id) + '"><div class="pn-coment-topo"><div><b>' + esc(c.nome || 'Visitante') + '</b><span class="pn-estrelas" aria-label="' + esc(c.nota) + ' de 5 estrelas">' + estrelas + '</span></div>' +
          '<a href="/' + esc(c.alvo) + '/" target="_blank" rel="noopener">' + esc(c.alvo) + '</a></div><p>' + esc(c.texto || '(sem comentário)') + '</p><time>' + esc(data(c.criado)) + '</time>' +
          '<div class="pn-acoes">' + (stAval !== 'aprovado' ? '<button type="button" class="pn-btn pn-btn-pri" data-a="aprovar">Aprovar e publicar</button>' : '') +
          (stAval !== 'oculto' ? '<button type="button" class="pn-btn pn-btn-sec" data-a="ocultar">' + (stAval === 'aprovado' ? 'Retirar do site' : 'Não publicar') + '</button>' : '') +
          '<button type="button" class="pn-btn pn-btn-perigo" data-a="apagar">Apagar</button></div></li>';
      }).join('') + '</ul>';
      lista.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-a]'); if (!b) return;
        var li = b.closest('[data-id]'), acao = b.dataset.a;
        if (acao === 'apagar' && !b.dataset.ok) {
          b.dataset.ok = '1'; b.textContent = 'Confirmar: apagar nota e comentário';
          setTimeout(function () { if (b.isConnected) { delete b.dataset.ok; b.textContent = 'Apagar'; } }, 5000);
          return;
        }
        li.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        api('avaliacoes', { method: 'POST', corpo: { id: +li.dataset.id, acao: acao } }).then(function (r) {
          if (r.status === 200) { aviso(acao === 'aprovar' ? 'Comentário publicado.' : acao === 'ocultar' ? 'Comentário retirado do site.' : 'Avaliação apagada.'); telaAvaliacoes(main); }
          else { aviso('Não foi possível concluir. Tente de novo.', true); li.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); }
        }).catch(function () {});
      });
    }).catch(function () {});
  }

  // ---------- métricas do site ----------
  var NOME_ACAO = { whatsapp: 'WhatsApp', ligar: 'Ligações', instagram: 'Instagram', rota: 'Como chegar', rota_google: 'Rota no Google Maps', cardapio: 'Cardápio aberto', compartilhar: 'Compartilhou', copiar_endereco: 'Copiou o endereço', contato_guia: 'Contato com você', site_externo: 'Links externos' };
  var perMet = '7';
  var catMet = null;
  function diaMais(iso, n) { return new Date(new Date(iso + 'T12:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10); }
  function periodoMet(k) {
    var h = hojeISO();
    if (k === 'hoje') return [h, h, 'hoje'];
    if (k === '30') return [diaMais(h, -29), h, 'nos últimos 30 dias'];
    if (k === 'mes') return [h.slice(0, 8) + '01', h, 'neste mês'];
    if (k === 'mesant') { var m = somaMeses(h.slice(0, 7), -1); return [m + '-01', diaMais(h.slice(0, 8) + '01', -1), 'em ' + nomeMes(m, true)]; }
    return [diaMais(h, -6), h, 'nos últimos 7 dias'];
  }
  function catalogo() {
    if (catMet) return Promise.resolve(catMet);
    return fetch('/_dados/catalogo.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
      .then(function (c) { catMet = c || {}; return catMet; });
  }
  function nomePagina(p, cat) {
    if (p === '/') return 'Página inicial';
    if (p === '/pousadas/') return 'Pousadas';
    if (p === '/passeios/') return 'Passeios (lista)';
    if (p === '/mapa/') return 'Mapa';
    var m = /^\/(lugar|passeios)\/([a-z0-9-]+)\/$/.exec(p);
    if (m) { var l = (m[1] === 'lugar' ? cat.lugares : cat.pontos) || []; for (var i = 0; i < l.length; i++) if (l[i].slug === m[2]) return l[i].nome; }
    return p;
  }
  function fmtN(n) { return Number(n || 0).toLocaleString('pt-BR'); }
  function variacao(atual, antes) {
    if (!antes) return atual ? 'sem dados do período anterior' : '';
    var p = Math.round((atual - antes) / antes * 100);
    return (p > 0 ? '▲ ' + p + '%' : p < 0 ? '▼ ' + (-p) + '%' : 'igual') + ' vs. período anterior';
  }
  function resumirMet(d) {
    var r = { pv: 0, visita: 0, cliques: {}, porPag: {}, grupos: { origem: {}, aparelho: {}, cidade: {}, busca: {} }, ant: { pv: 0, visita: 0, cliques: {} } };
    var pp = function (p) { return r.porPag[p] || (r.porPag[p] = { pv: 0, pvu: 0, c: {} }); };
    (d.linhas || []).forEach(function (l) {
      var n = +l.n || 0;
      if (l.tipo === 'pv') { r.pv += n; pp(l.chave).pv += n; }
      else if (l.tipo === 'pvu') pp(l.chave).pvu += n;
      else if (l.tipo === 'visita') r.visita += n;
      else if (l.tipo === 'clique') { r.cliques[l.chave] = (r.cliques[l.chave] || 0) + n; var x = pp(l.sub).c; x[l.chave] = (x[l.chave] || 0) + n; }
      else if (r.grupos[l.tipo]) r.grupos[l.tipo][l.chave] = (r.grupos[l.tipo][l.chave] || 0) + n;
    });
    (d.linhasAnterior || []).forEach(function (l) {
      if (l.tipo === 'clique') r.ant.cliques[l.chave] = (r.ant.cliques[l.chave] || 0) + (+l.n || 0);
      else r.ant[l.tipo] = (r.ant[l.tipo] || 0) + (+l.n || 0);
    });
    return r;
  }
  function barrasMet(obj, vazio, limite, nomeia) {
    var ks = Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a]; }).slice(0, limite || 8);
    if (!ks.length) return '<p class="pn-vazio">' + esc(vazio) + '</p>';
    var max = obj[ks[0]] || 1, tot = 0; Object.keys(obj).forEach(function (k) { tot += obj[k]; });
    return '<ul class="pn-barras pn-barras-larga">' + ks.map(function (k) {
      return '<li><span title="' + esc(nomeia ? nomeia(k) : k) + '">' + esc(nomeia ? nomeia(k) : k) + '</span><span class="pn-barra"><i data-w="' + Math.max(2, Math.round(obj[k] / max * 100)) + '"></i></span><b>' + fmtN(obj[k]) + '<small>' + Math.round(obj[k] / tot * 100) + '%</small></b></li>';
    }).join('') + '</ul>';
  }
  function graficoMet(d) {
    var por = {};
    (d.serie || []).forEach(function (s) { (por[s.dia] = por[s.dia] || {})[s.tipo] = +s.n || 0; });
    var ds = []; for (var x = d.de; x <= d.ate; x = diaMais(x, 1)) ds.push(x);
    if (ds.length < 2) return '';
    var max = 1; ds.forEach(function (k) { var o = por[k] || {}; max = Math.max(max, o.pv || 0, o.visita || 0); });
    var passo = Math.ceil(ds.length / (ds.length > 20 ? 6 : 8));
    var cols = ds.map(function (k) {
      var o = por[k] || {};
      return '<div class="pn-gr-col" title="' + dataBR(k) + ': ' + fmtN(o.visita || 0) + ' visita(s), ' + fmtN(o.pv || 0) + ' página(s) vista(s), ' + fmtN(o.clique || 0) + ' clique(s)">' +
        '<i class="pv" data-h="' + ((o.pv || 0) / max * 100).toFixed(1) + '"></i><i class="vis" data-h="' + ((o.visita || 0) / max * 100).toFixed(1) + '"></i></div>';
    }).join('');
    var rot = ds.map(function (k, i) { return '<span>' + (i % passo === 0 || i === ds.length - 1 ? k.slice(8, 10) + '/' + k.slice(5, 7) : '') + '</span>'; }).join('');
    return '<section class="pn-cartao pn-met-bloco"><h2>Visitas por dia</h2><p class="pn-gr-leg"><i class="vis"></i>Visitas <i class="pv"></i>Páginas vistas <span>máximo no dia: ' + fmtN(max) + '</span></p>' +
      '<div class="pn-gr" role="img" aria-label="Gráfico de visitas por dia">' + cols + '</div><div class="pn-gr-rot" aria-hidden="true">' + rot + '</div></section>';
  }
  function textoResumo(nome, url, p, rot) {
    var c = p.c || {}, l = ['📊 *' + nome + '* no Guia Martins', 'Período: ' + rot, '', '👀 ' + fmtN(p.pvu || p.pv) + ' pessoa(s) viram sua página (' + fmtN(p.pv) + ' visualizações)'];
    if (c.whatsapp) l.push('💬 ' + fmtN(c.whatsapp) + ' clique(s) no seu WhatsApp');
    if (c.ligar) l.push('📞 ' + fmtN(c.ligar) + ' ligação(ões)');
    if (c.rota || c.rota_google) l.push('📍 ' + fmtN((c.rota || 0) + (c.rota_google || 0)) + ' pediram o caminho até você');
    if (c.cardapio) l.push('📖 ' + fmtN(c.cardapio) + ' abriram o cardápio');
    if (c.instagram) l.push('📸 ' + fmtN(c.instagram) + ' foram para o seu Instagram');
    if (c.compartilhar) l.push('🔗 ' + fmtN(c.compartilhar) + ' compartilharam sua página');
    l.push('', url);
    return l.join('\n');
  }
  function telaMetricas(main) {
    var P = periodoMet(perMet);
    var abas = [['hoje', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['mes', 'Este mês'], ['mesant', 'Mês passado']];
    Promise.all([api('metricas?de=' + P[0] + '&ate=' + P[1]), catalogo()]).then(function (rs) {
      var d = rs[0].dados || {}, cat = rs[1] || {}, r = resumirMet(d), c = r.cliques, a = r.ant.cliques;
      var rotPer = P[0] === P[1] ? dataBR(P[0]) : dataBR(P[0]) + ' a ' + dataBR(P[1]);
      var naoConta = false; try { naoConta = localStorage.getItem('gm_nao_contar') === '1'; } catch (e) {}
      // estabelecimentos e passeios
      var lugares = (cat.lugares || []).filter(function (l) { return !l.exemplo; }).map(function (l) { var p = r.porPag['/lugar/' + l.slug + '/'] || { pv: 0, pvu: 0, c: {} }; return { l: l, p: p, url: '/lugar/' + l.slug + '/' }; })
        .sort(function (x, y) { return (y.p.pvu - x.p.pvu) || (y.p.pv - x.p.pv) || x.l.nome.localeCompare(y.l.nome); });
      var pontos = (cat.pontos || []).filter(function (l) { return !l.exemplo; }).map(function (l) { var p = r.porPag['/passeios/' + l.slug + '/'] || { pv: 0, pvu: 0, c: {} }; return { l: l, p: p }; })
        .sort(function (x, y) { return (y.p.pvu - x.p.pvu) || (y.p.pv - x.p.pv) || x.l.nome.localeCompare(y.l.nome); });
      var paginas = {}; Object.keys(r.porPag).forEach(function (k) { if (r.porPag[k].pv) paginas[k] = r.porPag[k].pv; });
      var cel = function (n, r) { return '<td class="pn-num" data-r="' + r + '">' + (n ? fmtN(n) : '<span class="pn-zero">0</span>') + '</td>'; };
      var rota = function (x) { return (x.rota || 0) + (x.rota_google || 0); };
      var semDados = !r.pv && !d.desde;
      main.innerHTML =
        '<div class="pn-met-topo"><div class="pn-seg" role="group" aria-label="Período">' + abas.map(function (b) { return '<button type="button" data-per="' + b[0] + '" aria-pressed="' + (b[0] === perMet) + '">' + b[1] + '</button>'; }).join('') + '</div>' +
        '<p class="pn-ajuda">' + esc(rotPer) + (d.desde ? ' · contando desde ' + dataBR(d.desde) : '') + '</p></div>' +
        (semDados ? '<div class="pn-cartao pn-cartao-aviso"><h2>A contagem começou agora</h2><p>Os números aparecem aqui conforme as pessoas visitam o site. Visitas anteriores a hoje não foram registradas.</p></div>' : '') +
        '<section class="pn-kpis" aria-label="Visitas">' +
        kpi('Visitas', fmtN(r.visita), esc(variacao(r.visita, r.ant.visita))) +
        kpi('Páginas vistas', fmtN(r.pv), esc(variacao(r.pv, r.ant.pv))) +
        kpi('Cliques no WhatsApp', fmtN(c.whatsapp), ['dos estabelecimentos', variacao(c.whatsapp || 0, a.whatsapp || 0)].filter(Boolean).map(esc).join(' · ')) +
        kpi('Pediram o caminho', fmtN(rota(c)), ['"Como chegar"', variacao(rota(c), rota(a))].filter(Boolean).map(esc).join(' · ')) +
        '</section><section class="pn-kpis" aria-label="Outras ações">' +
        kpi('Ligações', fmtN(c.ligar), 'toques no telefone') +
        kpi('Cardápios abertos', fmtN(c.cardapio), 'vezes que abriram o livro') +
        kpi('Instagram', fmtN(c.instagram), 'idas ao perfil das empresas') +
        kpi('Contatos com você', fmtN(c.contato_guia), 'cliques no seu WhatsApp (anunciar)', c.contato_guia ? 'alerta' : '') +
        '</section>' +
        graficoMet(d) +
        '<section class="pn-cartao pn-met-bloco pn-gsc" id="pn-gsc"><h2>Buscas no Google</h2><p class="pn-ajuda">Carregando…</p></section>' +
        '<section class="pn-cartao pn-tabela-caixa pn-met-bloco"><h2 class="pn-tab-tit">Estabelecimentos</h2>' +
        (lugares.length ? '<table class="pn-tabela pn-tab-met"><thead><tr><th scope="col">Empresa</th><th scope="col" title="Pessoas diferentes que abriram a página">Pessoas</th><th scope="col">Visualizações</th><th scope="col">WhatsApp</th><th scope="col">Ligações</th><th scope="col">Como chegar</th><th scope="col">Cardápio</th><th scope="col">Instagram</th><th scope="col"><span class="pn-so-leitor">Relatório</span></th></tr></thead><tbody>' +
          lugares.map(function (x, i) { var k = x.p.c; return '<tr><th scope="row"><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.l.nome) + '</a><small>' + esc(x.l.catLabel || '') + '</small></th>' + cel(x.p.pvu, 'Pessoas') + cel(x.p.pv, 'Visualizações') + cel(k.whatsapp, 'WhatsApp') + cel(k.ligar, 'Ligações') + cel(rota(k), 'Como chegar') + cel(k.cardapio, 'Cardápio') + cel(k.instagram, 'Instagram') +
            '<td class="pn-acao-linha"><button type="button" class="pn-btn pn-btn-sec pn-btn-mini" data-resumo="' + i + '">Copiar relatório</button></td></tr>'; }).join('') + '</tbody></table>' +
          '<p class="pn-ajuda pn-tab-nota">"Copiar relatório" copia um resumo pronto para mandar no WhatsApp da empresa: mostra quantos clientes o guia levou até ela.</p>'
          : '<p class="pn-vazio pn-tab-nota">Nenhum estabelecimento publicado.</p>') +
        '</section>' +
        '<div class="pn-grade2">' +
        '<section class="pn-cartao"><h2>De onde vêm os visitantes</h2>' + barrasMet(r.grupos.origem, 'Ainda sem visitas no período.') + '</section>' +
        '<section class="pn-cartao"><h2>Aparelho</h2>' + barrasMet(r.grupos.aparelho, 'Ainda sem visitas no período.') + '</section>' +
        '<section class="pn-cartao"><h2>Cidades <small>(aproximado, pela rede)</small></h2>' + barrasMet(r.grupos.cidade, 'Ainda sem visitas no período.', 10) + '</section>' +
        '<section class="pn-cartao"><h2>O que procuram na busca do site</h2>' + barrasMet(r.grupos.busca, 'Ninguém usou a busca no período.', 10) + '</section>' +
        '<section class="pn-cartao"><h2>Páginas mais vistas</h2>' + barrasMet(paginas, 'Ainda sem visitas no período.', 10, function (k) { return nomePagina(k, cat); }) + '</section>' +
        '<section class="pn-cartao"><h2>Passeios e pontos turísticos</h2>' + barrasMet(pontos.reduce(function (o, x) { if (x.p.pv) o[x.l.nome] = x.p.pv; return o; }, {}), 'Nenhum passeio visto no período.', 10) + '</section>' +
        '</div>' +
        '<section class="pn-cartao pn-met-pe"><div><h2>Suas próprias visitas</h2><p>' + (naoConta ? 'Este aparelho <b>não é contado</b> nas métricas.' : 'Este aparelho <b>está sendo contado</b>. Desligue para os números mostrarem só os visitantes.') + ' Faça isso em cada aparelho que você usa: computador e celular. Para o celular, entre no painel por ele.</p></div>' +
        '<button type="button" class="pn-btn ' + (naoConta ? 'pn-btn-sec' : 'pn-btn-pri') + '" id="pn-nao-contar">' + (naoConta ? 'Voltar a contar este aparelho' : 'Não contar este aparelho') + '</button></section>' +
        '<p class="pn-nota">Como é contado: uma visita é cada vez que alguém abre o site numa aba; "pessoas" na tabela são visitas diferentes à página da empresa. Nada é guardado sobre quem visitou (sem cookies, sem nome, sem localização exata). Robôs de busca não entram na conta. Pesquisas feitas no Google ficam no Search Console.</p>';
      main.querySelectorAll('.pn-barra i').forEach(function (i) { i.style.width = i.dataset.w + '%'; });
      main.querySelectorAll('.pn-gr i').forEach(function (i) { i.style.height = Math.max(+i.dataset.h ? 2 : 0, +i.dataset.h) + '%'; });
      main.querySelectorAll('[data-per]').forEach(function (b) { b.addEventListener('click', function () { perMet = b.dataset.per; main.innerHTML = '<div class="pn-carregando">Carregando…</div>'; telaMetricas(main); }); });
      main.querySelectorAll('[data-resumo]').forEach(function (b) {
        b.addEventListener('click', function () {
          var x = lugares[+b.dataset.resumo], txt = textoResumo(x.l.nome, location.origin + x.url, x.p, rotPer);
          (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { aviso('Relatório copiado. Cole no WhatsApp da empresa.'); }, function () { window.prompt('Copie o relatório:', txt); });
        });
      });
      blocoGsc(main.querySelector('#pn-gsc'), cat);
      var bt = main.querySelector('#pn-nao-contar');
      bt.addEventListener('click', function () {
        try { if (naoConta) localStorage.removeItem('gm_nao_contar'); else localStorage.setItem('gm_nao_contar', '1'); } catch (e) {}
        aviso(naoConta ? 'Este aparelho voltou a ser contado.' : 'Pronto: suas visitas deste aparelho não entram mais na conta.');
        telaMetricas(main);
      });
    }).catch(function () {});
  }

  // ---------- Buscas no Google (Search Console) ----------
  var diasGsc = 28;
  function blocoGsc(el, cat) {
    if (!el) return;
    var n1 = function (x) { return Number(x || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 }); };
    var pct = function (x) { return Number((x || 0) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'; };
    api('buscas?dias=' + diasGsc).then(function (r) {
      var g = r.dados || {};
      if (!g.configurado) {
        el.innerHTML = '<h2>Buscas no Google</h2><p>Ainda não ligado. Quando o Search Console estiver conectado, aparece aqui o que as pessoas pesquisam no Google antes de chegar ao guia, quantas vezes o site apareceu e em que posição.</p>';
        return;
      }
      if (g.erro) {
        var msg = g.erro === 'sem_permissao' ? 'O Google recusou o acesso. No Search Console, em Configurações > Usuários e permissões, adicione este e-mail com permissão Restrita: <b>' + esc(g.email || '') + '</b>' + (g.site ? ' (propriedade ' + esc(g.site) + ')' : '') + '.'
          : g.erro === 'chave_invalida' ? 'A chave guardada no Cloudflare (GSC_CHAVE) não é um arquivo JSON válido. Cole o conteúdo inteiro do arquivo baixado do Google Cloud.'
          : g.erro === 'acesso_negado' ? 'A chave da conta de serviço foi recusada pelo Google. Gere uma chave nova no Google Cloud e troque o segredo GSC_CHAVE no Cloudflare.'
          : 'Não foi possível falar com o Google agora. Tente de novo mais tarde.';
        el.innerHTML = '<h2>Buscas no Google</h2><p>' + msg + '</p>';
        return;
      }
      var t = g.total || {};
      var linhas = function (arr, rot) {
        return arr.length ? '<table class="pn-tabela pn-tab-gsc"><thead><tr><th scope="col">' + rot + '</th><th scope="col">Cliques</th><th scope="col">Aparições</th><th scope="col">Posição</th></tr></thead><tbody>' +
          arr.map(function (x) {
            var nome = rot === 'Página' ? nomePagina(x.k.replace(/^https?:\/\/[^/]+/, ''), cat) : x.k;
            return '<tr><th scope="row">' + esc(nome) + '</th><td class="pn-num" data-r="Cliques">' + fmtN(x.cliques) + '</td><td class="pn-num" data-r="Aparições">' + fmtN(x.vezes) + '</td><td class="pn-num" data-r="Posição">' + n1(x.pos) + '</td></tr>';
          }).join('') + '</tbody></table>' : '<p class="pn-vazio">Sem dados no período.</p>';
      };
      el.innerHTML = '<div class="pn-gsc-topo"><h2>Buscas no Google</h2><div class="pn-seg" role="group" aria-label="Período do Google">' +
        [[7, '7 dias'], [28, '28 dias'], [90, '3 meses']].map(function (b) { return '<button type="button" data-gsc="' + b[0] + '" aria-pressed="' + (b[0] === diasGsc) + '">' + b[1] + '</button>'; }).join('') + '</div></div>' +
        '<p class="pn-ajuda">' + esc(dataBR(g.de) + ' a ' + dataBR(g.ate)) + ' · o Google fecha os números com uns 2 dias de atraso</p>' +
        '<div class="pn-kpis">' + kpi('Cliques vindos do Google', fmtN(t.cliques), 'pessoas que clicaram no guia') + kpi('Aparições na busca', fmtN(t.vezes), 'vezes que o guia apareceu') +
        kpi('Taxa de clique', pct(t.ctr), 'cliques ÷ aparições') + kpi('Posição média', t.vezes ? n1(t.pos) : '–', '1 = primeiro resultado') + '</div>' +
        '<div class="pn-grade2"><div><h3 class="pn-sub">O que pesquisaram</h3>' + linhas(g.termos || [], 'Pesquisa') + '</div><div><h3 class="pn-sub">Páginas que apareceram</h3>' + linhas(g.paginas || [], 'Página') + '</div></div>';
      el.querySelectorAll('[data-gsc]').forEach(function (b) { b.addEventListener('click', function () { diasGsc = +b.dataset.gsc; el.innerHTML = '<h2>Buscas no Google</h2><p class="pn-ajuda">Carregando…</p>'; blocoGsc(el, cat); }); });
    }).catch(function () { el.innerHTML = '<h2>Buscas no Google</h2><p>Não foi possível carregar agora.</p>'; });
  }

  // ---------- registro de atividades ----------
  function telaAtividades(main) {
    api('atividades').then(function (x) {
      var itens = x.dados.itens || [];
      main.innerHTML = '<div class="pn-cartao pn-backup"><div><h2>Cópia de segurança</h2><p>Baixa um arquivo com planos, assinantes, pagamentos, avaliações e este registro. Faça uma vez por mês e guarde fora do computador, como no Google Drive: o servidor só permite voltar o banco até 7 dias atrás.</p></div><button type="button" class="pn-btn pn-btn-sec" id="pn-backup">Baixar cópia de segurança</button></div>' +
        '<p class="pn-ajuda">Tudo o que acontece no painel fica registrado aqui: entradas, tentativas com senha errada e alterações.</p>' +
        (itens.length ? '<div class="pn-cartao pn-tabela-caixa"><table class="pn-tabela"><thead><tr><th scope="col">Quando</th><th scope="col">O que aconteceu</th><th scope="col">Onde</th></tr></thead><tbody>' +
          itens.map(function (r) {
            var alerta = r.acao === 'login_falhou' || r.acao === 'login_bloqueado';
            return '<tr' + (alerta ? ' class="alerta"' : '') + '><td>' + esc(data(r.quando)) + '</td><td>' + esc(ACOES[r.acao] || r.acao) + '</td><td>' + esc(r.alvo || '–') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="pn-cartao pn-vazio-grande">Nada registrado ainda.</div>');
      var bt = main.querySelector('#pn-backup');
      bt.addEventListener('click', function () {
        bt.disabled = true; bt.textContent = 'Gerando a cópia…';
        api('backup').then(function (r) {
          if (r.status !== 200 || !r.dados || !r.dados.dados) throw new Error('falhou');
          var blob = new Blob([JSON.stringify(r.dados, null, 2)], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'guia-martins-copia-' + String(r.dados.gerado || '').slice(0, 10) + '.json';
          document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
          aviso('Cópia de segurança baixada.');
          setTimeout(function () { telaAtividades(main); }, 600);
        }).catch(function (e) { if (e && e.message !== 'sessao') aviso('Não foi possível gerar a cópia. Tente de novo.', true); })
          .then(function () { bt.disabled = false; bt.textContent = 'Baixar cópia de segurança'; });
      });
    }).catch(function () {});
  }

  // ---------- utilidades de dinheiro e datas ----------
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var PERIODOS = { mensal: ['Mensal', 1], trimestral: ['Trimestral', 3], semestral: ['Semestral', 6], anual: ['Anual', 12] };
  var FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', transferencia: 'Transferência', cartao: 'Cartão', boleto: 'Boleto', outro: 'Outro' };
  var STATUS = { ativa: 'Ativa', teste: 'Em teste', pausada: 'Pausada', cancelada: 'Cancelada' };
  var SIT = { em_dia: ['Em dia', 'ok'], vence_logo: ['Vence em breve', 'aviso'], atrasada: ['Atrasada', 'perigo'], cortesia: ['Cortesia', 'neutro'], teste: ['Em teste', 'neutro'], pausada: ['Pausada', 'neutro'], cancelada: ['Cancelada', 'apagado'] };
  function brl(c) { return (Number(c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  // "1.234,56", "1234,56", "1234.56", "R$ 50" -> centavos; null se não der para ler sem ambiguidade
  function lerValor(txt) {
    var s = String(txt || '').replace(/R\$|\s/g, '');
    if (!s) return null;
    if (s.indexOf(',') >= 0) { if (!/^\d{1,3}(\.\d{3})*,\d{1,2}$|^\d+,\d{1,2}$/.test(s)) return null; s = s.replace(/\./g, '').replace(',', '.'); }
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    else if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    var c = Math.round(parseFloat(s) * 100);
    return isFinite(c) && c <= 100000000 ? c : null;
  }
  function valorCampo(c) { return c == null ? '' : (c / 100).toFixed(2).replace('.', ','); }
  function dataBR(iso) { if (!iso) return '–'; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function nomeMes(ym, longo) { if (!ym) return ''; var p = ym.split('-'); return (longo ? MESES_LONGOS : MESES)[+p[1] - 1] + (longo ? ' de ' : '/') + p[0]; }
  function somaMeses(ym, n) { var p = ym.split('-'), t = +p[0] * 12 + (+p[1] - 1) + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); }
  function nomeComp(ym, per) {
    var n = (PERIODOS[per] || [0, 1])[1];
    if (n === 1) return nomeMes(ym);
    var fim = somaMeses(ym, n - 1), a = ym.split('-'), b = fim.split('-');
    return MESES[+a[1] - 1] + (a[0] !== b[0] ? '/' + a[0] : '') + ' a ' + MESES[+b[1] - 1] + '/' + b[0];
  }
  function hojeISO() { return new Date().toLocaleDateString('en-CA', { timeZone: TZ }); }
  function chaveNova() { return (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return b.toString(16).padStart(2, '0'); }).join('')); }
  function selo(sit) { var s = SIT[sit] || [sit, 'neutro']; return '<span class="pn-selo pn-selo-' + s[1] + '">' + esc(s[0]) + '</span>'; }
  function opcoes(obj, atual) { return Object.keys(obj).map(function (k) { var v = obj[k]; return '<option value="' + esc(k) + '"' + (k === atual ? ' selected' : '') + '>' + esc(Array.isArray(v) ? v[0] : v) + '</option>'; }).join(''); }
  function situacaoTexto(a) {
    if (a.situacao === 'atrasada') return 'Venceu em ' + dataBR(a.vencimento) + ' (' + (-a.dias) + ' dia' + (a.dias === -1 ? '' : 's') + ')';
    if (a.situacao === 'vence_logo') return a.dias === 0 ? 'Vence hoje' : 'Vence em ' + dataBR(a.vencimento) + ' (' + a.dias + ' dia' + (a.dias === 1 ? '' : 's') + ')';
    if (a.situacao === 'em_dia') return 'Próximo vencimento: ' + dataBR(a.vencimento);
    if (a.situacao === 'cortesia') return 'Sem cobrança';
    return STATUS[a.status] || '';
  }

  // ---------- janela de formulário ----------
  function janela(titulo, corpoHTML, aoEnviar, rotuloOk, perigo) {
    var d = document.createElement('dialog');
    d.className = 'pn-janela';
    d.innerHTML = '<form method="dialog" novalidate><header><h2>' + esc(titulo) + '</h2><button type="button" class="pn-fechar" aria-label="Fechar">×</button></header>' +
      '<div class="pn-janela-corpo">' + corpoHTML + '<p class="pn-msg" role="alert" data-msg></p></div>' +
      '<footer><button type="button" class="pn-btn pn-btn-sec" data-cancelar>Cancelar</button><button type="submit" class="pn-btn ' + (perigo ? 'pn-btn-perigo-cheio' : 'pn-btn-pri') + '">' + esc(rotuloOk || 'Salvar') + '</button></footer></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form'), msg = d.querySelector('[data-msg]'), ok = f.querySelector('[type=submit]');
    var fechar = function () { d.close(); };
    d.addEventListener('close', function () { d.remove(); });
    d.querySelector('.pn-fechar').addEventListener('click', fechar);
    d.querySelector('[data-cancelar]').addEventListener('click', fechar);
    var ctl = {
      el: d, form: f, fechar: fechar,
      erro: function (t, campo) {
        msg.textContent = t || ''; f.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
        if (campo && f.elements[campo]) { f.elements[campo].setAttribute('aria-invalid', 'true'); f.elements[campo].focus(); }
      },
      ocupado: function (sim) { ok.disabled = sim; ok.dataset.txt = ok.dataset.txt || ok.textContent; ok.textContent = sim ? 'Salvando…' : ok.dataset.txt; }
    };
    f.addEventListener('submit', function (e) { e.preventDefault(); if (!ok.disabled) aoEnviar(ctl); });
    d.showModal();
    var primeiro = f.querySelector('input:not([type=hidden]):not([disabled]), select, textarea'); if (primeiro) primeiro.focus();
    return ctl;
  }
  function campo(rot, html, ajuda, largo) { return '<label class="pn-campo' + (largo ? ' pn-campo-largo' : '') + '"><span>' + rot + '</span>' + html + (ajuda ? '<small>' + ajuda + '</small>' : '') + '</label>'; }
  function entrada(nome, valor, extra) { return '<input name="' + nome + '" value="' + esc(valor == null ? '' : valor) + '" ' + (extra || '') + '>'; }
  // mostra, ao lado do campo de valor, como o painel entendeu o número digitado
  function previaValor(input) {
    var p = input.parentNode.querySelector('.pn-previa');
    var at = function () { var c = lerValor(input.value); p.textContent = input.value.trim() === '' ? '' : c == null ? 'Valor não reconhecido. Use, por exemplo, 150,00' : '= ' + brl(c); p.classList.toggle('erro', input.value.trim() !== '' && c == null); };
    input.addEventListener('input', at); at();
  }
  function tratarErro(ctl, x) {
    var d = x.dados || {};
    if (d.erro === 'campo') ctl.erro(d.msg, d.campo);
    else if (d.msg) ctl.erro(d.msg);
    else if (x.status === 404) ctl.erro('Registro não encontrado. Atualize a página.');
    else ctl.erro('Não foi possível salvar. Tente de novo.');
  }

  // ---------- assinantes ----------
  var filtroAss = 'todos', buscaAss = '';
  function telaAssinantes(main, param) {
    if (param) return telaAssinante(main, +param);
    api('assinantes').then(function (x) {
      var itens = x.dados.itens || [];
      var cont = { todos: itens.length, atrasada: 0, vence_logo: 0, em_dia: 0, outros: 0 };
      itens.forEach(function (a) { if (cont[a.situacao] != null) cont[a.situacao]++; else cont.outros++; });
      badge(cont.atrasada, 'data-badge-ass');
      var filtros = [['todos', 'Todos'], ['atrasada', 'Atrasados'], ['vence_logo', 'Vencem em breve'], ['em_dia', 'Em dia'], ['outros', 'Teste, pausados e cancelados']];
      main.innerHTML = '<div class="pn-barra-acoes"><div class="pn-busca"><input type="search" id="busca-ass" placeholder="Buscar empresa, responsável ou telefone" value="' + esc(buscaAss) + '" aria-label="Buscar assinante"></div>' +
        '<a class="pn-btn pn-btn-sec" href="#/planos">Planos</a><button type="button" class="pn-btn pn-btn-pri" id="novo-ass">' + IC.mais + 'Novo assinante</button></div>' +
        '<div class="pn-seg pn-seg-rolar" role="group" aria-label="Filtrar assinantes">' + filtros.map(function (f) { return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === filtroAss) + '">' + f[1] + ' <b>' + cont[f[0]] + '</b></button>'; }).join('') + '</div>' +
        '<div id="lista-ass"></div>';
      var lista = document.getElementById('lista-ass');
      var desenhar = function () {
        var q = buscaAss.toLowerCase().trim();
        var vis = itens.filter(function (a) {
          var okF = filtroAss === 'todos' || a.situacao === filtroAss || (filtroAss === 'outros' && ['atrasada', 'vence_logo', 'em_dia'].indexOf(a.situacao) < 0);
          return okF && (!q || [a.empresa, a.responsavel, a.telefone, a.email].join(' ').toLowerCase().indexOf(q) >= 0);
        });
        if (!itens.length) { lista.innerHTML = '<div class="pn-cartao pn-vazio-grande"><p>Nenhum assinante cadastrado ainda.</p><p class="pn-ajuda">Cadastre a primeira empresa com o botão "Novo assinante". Se quiser, crie antes os planos em "Planos".</p></div>'; return; }
        if (!vis.length) { lista.innerHTML = '<div class="pn-cartao pn-vazio-grande">Nenhum assinante com esse filtro.</div>'; return; }
        lista.innerHTML = '<div class="pn-cartao pn-tabela-caixa"><table class="pn-tabela pn-tabela-ass"><thead><tr><th scope="col">Empresa</th><th scope="col">Contrato</th><th scope="col">Situação</th><th scope="col" class="pn-num">Em aberto</th><th scope="col"><span class="pn-so-leitor">Ações</span></th></tr></thead><tbody>' +
          vis.map(function (a) {
            return '<tr><td data-r="Empresa"><a class="pn-forte" href="#/assinantes/' + a.id + '">' + esc(a.empresa) + '</a>' + (a.responsavel ? '<small>' + esc(a.responsavel) + '</small>' : '') + '</td>' +
              '<td data-r="Contrato">' + brl(a.valor_centavos) + ' <small>' + esc((PERIODOS[a.periodicidade] || [''])[0].toLowerCase()) + (a.plano_nome ? ' · ' + esc(a.plano_nome) : '') + '</small></td>' +
              '<td data-r="Situação">' + selo(a.situacao) + '<small>' + esc(situacaoTexto(a)) + '</small></td>' +
              '<td data-r="Em aberto" class="pn-num">' + (a.emAberto ? '<b class="pn-txt-perigo">' + brl(a.emAberto) + '</b>' : '–') + '</td>' +
              '<td class="pn-acao-linha">' + (a.status === 'ativa' && a.valor_centavos > 0 ? '<button type="button" class="pn-btn pn-btn-sec pn-btn-peq" data-pagar="' + a.id + '">Registrar pagamento</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      };
      desenhar();
      document.getElementById('busca-ass').addEventListener('input', function (e) { buscaAss = e.target.value; desenhar(); });
      main.querySelectorAll('[data-f]').forEach(function (b) { b.addEventListener('click', function () { filtroAss = b.dataset.f; main.querySelectorAll('[data-f]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); desenhar(); }); });
      document.getElementById('novo-ass').addEventListener('click', function () { formAssinante(null, function (id) { location.hash = '#/assinantes/' + id; }); });
      lista.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pagar]'); if (!b) return;
        var a = itens.filter(function (i) { return i.id === +b.dataset.pagar; })[0];
        if (a) formPagamento(a, function () { telaAssinantes(main); });
      });
    }).catch(function () {});
  }

  function telaAssinante(main, id) {
    api('assinantes?id=' + id).then(function (x) {
      if (x.status !== 200) { main.innerHTML = '<div class="pn-cartao pn-vazio-grande">Assinante não encontrado. <a href="#/assinantes">Voltar à lista</a></div>'; return; }
      var a = x.dados.assinante, pags = x.dados.pagamentos || [];
      document.getElementById('pn-titulo').textContent = a.empresa;
      var info = function (r, v) { return '<div><dt>' + r + '</dt><dd>' + v + '</dd></div>'; };
      var podeApagar = !pags.length;
      main.innerHTML = '<div id="ficha-ass"><a class="pn-voltar" href="#/assinantes">' + IC.voltar + 'Todos os assinantes</a>' +
        '<section class="pn-cartao pn-ficha"><div class="pn-ficha-topo"><div>' + selo(a.situacao) + '<p class="pn-ficha-sit">' + esc(situacaoTexto(a)) + '</p></div>' +
        '<div class="pn-acoes">' + (a.status === 'ativa' && a.valor_centavos > 0 ? '<button type="button" class="pn-btn pn-btn-pri" data-x="pagar">Registrar pagamento</button>' : '') +
        '<button type="button" class="pn-btn pn-btn-sec" data-x="editar">Editar dados</button><button type="button" class="pn-btn pn-btn-sec" data-x="status">Mudar situação</button>' +
        (podeApagar ? '<button type="button" class="pn-btn pn-btn-perigo" data-x="apagar">Apagar</button>' : '') + '</div></div>' +
        '<dl class="pn-dados">' +
        info('Valor contratado', brl(a.valor_centavos) + ' <small>' + esc((PERIODOS[a.periodicidade] || [''])[0].toLowerCase()) + '</small>') +
        info('Plano', esc(a.plano_nome || '–')) +
        info('Vencimento', 'todo dia ' + a.dia_vencimento) +
        info('Início', dataBR(a.inicio)) +
        info('Pago até', a.pagoAte ? esc(nomeComp(a.pagoAte, a.periodicidade)) : 'nenhum período quitado') +
        info('Em aberto', a.emAberto ? '<b class="pn-txt-perigo">' + brl(a.emAberto) + '</b> <small>' + a.periodosAbertos + ' período(s)</small>' : brl(0)) +
        info('Total já recebido', brl(x.dados.totalPago)) +
        info('Responsável', esc(a.responsavel || '–')) +
        info('Telefone', a.telefone ? '<a href="tel:' + esc(a.telefone.replace(/[^\d+]/g, '')) + '">' + esc(a.telefone) + '</a>' : '–') +
        info('E-mail', a.email ? '<a href="mailto:' + esc(a.email) + '">' + esc(a.email) + '</a>' : '–') +
        info('CNPJ ou CPF', esc(a.documento || '–')) +
        info('Página no site', a.lugar_slug ? '<a href="/lugar/' + esc(a.lugar_slug) + '/" target="_blank" rel="noopener">/lugar/' + esc(a.lugar_slug) + '/</a>' : '–') +
        '</dl>' + (a.observacoes ? '<p class="pn-obs">' + esc(a.observacoes) + '</p>' : '') + '</section>' +
        '<section class="pn-cartao pn-tabela-caixa"><h2 class="pn-tabela-tit">Pagamentos registrados</h2>' +
        (pags.length ? '<table class="pn-tabela"><thead><tr><th scope="col">Referente a</th><th scope="col">Pago em</th><th scope="col">Forma</th><th scope="col" class="pn-num">Valor</th><th scope="col"><span class="pn-so-leitor">Ações</span></th></tr></thead><tbody>' +
          pags.map(function (p) {
            var aviso = !p.estornado && p.valor_devido_centavos && p.valor_centavos < p.valor_devido_centavos ? ' <small class="pn-txt-aviso">parcial: contrato era ' + brl(p.valor_devido_centavos) + '</small>' : '';
            return '<tr class="' + (p.estornado ? 'estornado' : '') + '"><td data-r="Referente a">' + esc(nomeComp(p.competencia, a.periodicidade)) + (p.observacao ? '<small>' + esc(p.observacao) + '</small>' : '') + (p.estornado ? '<small class="pn-txt-perigo">Estornado: ' + esc(p.estorno_motivo || '') + '</small>' : '') + '</td>' +
              '<td data-r="Pago em">' + dataBR(p.data_pagamento) + '</td><td data-r="Forma">' + esc(FORMAS[p.forma] || p.forma) + '</td>' +
              '<td data-r="Valor" class="pn-num"><b>' + brl(p.valor_centavos) + '</b>' + aviso + '</td>' +
              '<td class="pn-acao-linha">' + (p.estornado ? '' : '<button type="button" class="pn-btn pn-btn-perigo pn-btn-peq" data-estornar="' + p.id + '">Estornar</button>') + '</td></tr>';
          }).join('') + '</tbody></table>' : '<p class="pn-vazio pn-pad">Nenhum pagamento registrado.</p>') + '</section></div>';
      document.getElementById('ficha-ass').addEventListener('click', function (e) {
        var b = e.target.closest('[data-x],[data-estornar]'); if (!b) return;
        var volta = function () { telaAssinante(main, id); };
        if (b.dataset.estornar) { var p = pags.filter(function (q) { return q.id === +b.dataset.estornar; })[0]; if (p) formEstorno(p, a, volta); return; }
        if (b.dataset.x === 'pagar') formPagamento(a, volta);
        else if (b.dataset.x === 'editar') formAssinante(a, volta, !!pags.filter(function (q) { return !q.estornado; }).length);
        else if (b.dataset.x === 'status') formStatus(a, volta);
        else if (b.dataset.x === 'apagar') formApagar(a, function () { location.hash = '#/assinantes'; });
      });
    }).catch(function () {});
  }

  function formAssinante(a, depois, travado) {
    a = a || {};
    Promise.all([api('planos'), fetch('/_dados/catalogo.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { lugares: [] }; }).catch(function () { return { lugares: [] }; })]).then(function (rs) {
      var planos = (rs[0].dados.itens || []).filter(function (p) { return p.ativo || p.id === a.plano_id; });
      var lugares = rs[1].lugares || [];
      var html = '<div class="pn-grade-form">' +
        campo('Empresa *', entrada('empresa', a.empresa, 'required maxlength="120" autocomplete="off"'), '', true) +
        campo('Responsável', entrada('responsavel', a.responsavel, 'maxlength="80" autocomplete="off"')) +
        campo('Telefone ou WhatsApp', entrada('telefone', a.telefone, 'maxlength="30" inputmode="tel" autocomplete="off"')) +
        campo('E-mail', entrada('email', a.email, 'type="email" maxlength="120" autocomplete="off"')) +
        campo('CNPJ ou CPF', entrada('documento', a.documento, 'maxlength="30" autocomplete="off"')) +
        campo('Página no site', '<select name="lugar_slug"><option value="">Nenhuma</option>' + lugares.map(function (l) { return '<option value="' + esc(l.slug) + '"' + (l.slug === a.lugar_slug ? ' selected' : '') + '>' + esc(l.nome) + (l.exemplo ? ' (exemplo)' : '') + '</option>'; }).join('') + '</select>', '', true) +
        '<h3 class="pn-campo-largo pn-sub-form">Contrato</h3>' +
        campo('Plano', '<select name="plano_id"><option value="">Sem plano</option>' + planos.map(function (p) { return '<option value="' + p.id + '"' + (p.id === a.plano_id ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select>', planos.length ? '' : 'Nenhum plano criado. Você pode criar em "Planos".') +
        campo('Valor contratado (R$) *', entrada('valor', valorCampo(a.valor_centavos), 'required inputmode="decimal" autocomplete="off" placeholder="0,00"') + '<span class="pn-previa"></span>', 'Use 0 para cortesia (sem cobrança).') +
        campo('Periodicidade *', '<select name="periodicidade"' + (travado ? ' disabled' : '') + '>' + opcoes(PERIODOS, a.periodicidade || 'mensal') + '</select>', travado ? 'Não pode mudar: já há pagamentos.' : '') +
        campo('Dia do vencimento *', entrada('dia_vencimento', a.dia_vencimento || '', 'type="number" min="1" max="31" required inputmode="numeric"'), 'Em meses mais curtos, vence no último dia.') +
        campo('Início da assinatura *', entrada('inicio', a.inicio || hojeISO(), 'type="date" required' + (travado ? ' disabled' : '')), travado ? 'Não pode mudar: já há pagamentos.' : 'O primeiro período cobrado começa neste mês.') +
        campo('Situação *', '<select name="status">' + opcoes(STATUS, a.status || 'ativa') + '</select>', 'Só assinaturas ativas geram cobrança.') +
        campo('Observações', '<textarea name="observacoes" rows="3" maxlength="1000">' + esc(a.observacoes || '') + '</textarea>', '', true) + '</div>';
      var ctl = janela(a.id ? 'Editar assinante' : 'Novo assinante', html, function (c) {
        var f = c.form.elements, valor = lerValor(f.valor.value);
        if (f.empresa.value.trim().length < 2) return c.erro('Informe o nome da empresa.', 'empresa');
        if (valor == null) return c.erro('Valor contratado inválido. Exemplo: 150,00', 'valor');
        var dia = parseInt(f.dia_vencimento.value, 10);
        if (!(dia >= 1 && dia <= 31)) return c.erro('Dia do vencimento entre 1 e 31.', 'dia_vencimento');
        if (!f.inicio.value) return c.erro('Informe a data de início.', 'inicio');
        var corpo = { acao: 'salvar', id: a.id || undefined, empresa: f.empresa.value, responsavel: f.responsavel.value, telefone: f.telefone.value, email: f.email.value, documento: f.documento.value,
          lugar_slug: f.lugar_slug.value, plano_id: f.plano_id.value ? +f.plano_id.value : null, valor: valor, periodicidade: f.periodicidade.value, dia_vencimento: dia, inicio: f.inicio.value, status: f.status.value, observacoes: f.observacoes.value };
        c.ocupado(true);
        api('assinantes', { method: 'POST', corpo: corpo }).then(function (x) {
          c.ocupado(false);
          if (x.status === 200) { c.fechar(); aviso(a.id ? 'Dados atualizados.' : 'Assinante cadastrado.'); depois(x.dados.id); }
          else tratarErro(c, x);
        }).catch(function () { c.ocupado(false); });
      }, a.id ? 'Salvar alterações' : 'Cadastrar');
      var f = ctl.form.elements;
      previaValor(f.valor);
      f.plano_id.addEventListener('change', function () {
        var p = planos.filter(function (q) { return q.id === +f.plano_id.value; })[0]; if (!p) return;
        if (p.valor_centavos != null) { f.valor.value = valorCampo(p.valor_centavos); f.valor.dispatchEvent(new Event('input')); }
        if (!travado) f.periodicidade.value = p.periodicidade;
      });
    }).catch(function () {});
  }

  function formPagamento(a, depois) {
    var n = (PERIODOS[a.periodicidade] || [0, 1])[1], comps = [], c = a.inicio.slice(0, 7);
    var limite = somaMeses(a.proxima || c, n * 12);
    while (c <= limite && comps.length < 400) { comps.push(c); c = somaMeses(c, n); }
    var sugerido = a.proxima || comps[0];
    var faltando = a.parcial ? null : a.valor_centavos;
    var chave = chaveNova();
    var html = '<p class="pn-janela-sub"><b>' + esc(a.empresa) + '</b> · contrato de ' + brl(a.valor_centavos) + ' ' + esc((PERIODOS[a.periodicidade] || [''])[0].toLowerCase()) + '</p><div class="pn-grade-form">' +
      campo('Valor recebido (R$) *', entrada('valor', faltando != null ? valorCampo(faltando) : '', 'required inputmode="decimal" autocomplete="off" placeholder="0,00"') + '<span class="pn-previa"></span>') +
      campo('Data em que recebeu *', entrada('data', hojeISO(), 'type="date" required max="' + hojeISO() + '"')) +
      campo('Referente ao período *', '<select name="competencia">' + comps.map(function (m) { return '<option value="' + m + '"' + (m === sugerido ? ' selected' : '') + '>' + esc(nomeComp(m, a.periodicidade)) + (m === sugerido ? ' (próximo em aberto)' : m < sugerido ? ' (já quitado)' : '') + '</option>'; }).join('') + '</select>') +
      campo('Forma de pagamento *', '<select name="forma">' + opcoes(FORMAS, 'pix') + '</select>') +
      campo('Observação', entrada('observacao', '', 'maxlength="300" autocomplete="off" placeholder="Ex.: comprovante enviado no WhatsApp"'), '', true) +
      '<label class="pn-check pn-campo-largo" hidden data-dup><input type="checkbox" name="confirmar_duplicado"> Sim, é um pagamento a mais para um período já quitado</label></div>';
    var ctl = janela('Registrar pagamento', html, function (c) {
      var f = c.form.elements, valor = lerValor(f.valor.value);
      if (!valor) return c.erro('Informe o valor recebido. Exemplo: 150,00', 'valor');
      if (!f.data.value || f.data.value > hojeISO()) return c.erro('Data do pagamento inválida (não pode ser no futuro).', 'data');
      c.ocupado(true);
      api('pagamentos', { method: 'POST', corpo: { acao: 'registrar', assinante_id: a.id, valor: valor, data: f.data.value, competencia: f.competencia.value, forma: f.forma.value, observacao: f.observacao.value, chave: chave, confirmar_duplicado: f.confirmar_duplicado.checked } }).then(function (x) {
        c.ocupado(false);
        if (x.status === 200) { c.fechar(); aviso('Pagamento de ' + brl(valor) + ' registrado.'); depois(); }
        else if (x.status === 409 && x.dados.erro === 'duplicado') { c.form.querySelector('[data-dup]').hidden = false; c.erro(x.dados.msg + ' Já registrado: ' + brl(x.dados.jaPago) + '.'); }
        else tratarErro(c, x);
      }).catch(function () { c.ocupado(false); });
    }, 'Registrar pagamento');
    previaValor(ctl.form.elements.valor);
  }

  function formEstorno(p, a, depois) {
    janela('Estornar pagamento', '<p class="pn-janela-sub">' + brl(p.valor_centavos) + ' de <b>' + esc(a.empresa) + '</b>, referente a ' + esc(nomeComp(p.competencia, a.periodicidade)) + ', pago em ' + dataBR(p.data_pagamento) + '.</p>' +
      '<p class="pn-ajuda">O lançamento não é apagado: ele fica no histórico marcado como estornado e deixa de contar como recebido.</p>' +
      campo('Motivo do estorno *', entrada('motivo', '', 'required maxlength="300" autocomplete="off" placeholder="Ex.: lançado em duplicidade"'), '', true),
    function (c) {
      var m = c.form.elements.motivo.value.trim(); if (m.length < 3) return c.erro('Escreva o motivo do estorno.', 'motivo');
      c.ocupado(true);
      api('pagamentos', { method: 'POST', corpo: { acao: 'estornar', id: p.id, motivo: m } }).then(function (x) {
        c.ocupado(false); if (x.status === 200) { c.fechar(); aviso('Pagamento estornado.'); depois(); } else tratarErro(c, x);
      }).catch(function () { c.ocupado(false); });
    }, 'Estornar', true);
  }

  function formStatus(a, depois) {
    janela('Mudar situação', '<p class="pn-janela-sub"><b>' + esc(a.empresa) + '</b> está hoje como <b>' + esc(STATUS[a.status]) + '</b>.</p>' +
      campo('Nova situação', '<select name="status">' + opcoes(STATUS, a.status) + '</select>', 'Pausadas e canceladas não geram cobrança nem atraso.') +
      campo('Motivo (opcional)', entrada('motivo', '', 'maxlength="300" autocomplete="off"'), '', true),
    function (c) {
      var f = c.form.elements; if (f.status.value === a.status) return c.fechar();
      c.ocupado(true);
      api('assinantes', { method: 'POST', corpo: { acao: 'status', id: a.id, status: f.status.value, motivo: f.motivo.value } }).then(function (x) {
        c.ocupado(false); if (x.status === 200) { c.fechar(); aviso('Situação atualizada.'); depois(); } else tratarErro(c, x);
      }).catch(function () { c.ocupado(false); });
    }, 'Salvar');
  }

  function formApagar(a, depois) {
    janela('Apagar assinante', '<p class="pn-janela-sub">Isso apaga <b>' + esc(a.empresa) + '</b> do painel. Só é possível porque não há pagamentos registrados.</p>' +
      campo('Para confirmar, digite o nome da empresa', entrada('confirmacao', '', 'required autocomplete="off"'), '', true),
    function (c) {
      var v = c.form.elements.confirmacao.value.trim(); if (v !== a.empresa) return c.erro('O nome não confere.', 'confirmacao');
      c.ocupado(true);
      api('assinantes', { method: 'POST', corpo: { acao: 'apagar', id: a.id, confirmacao: v } }).then(function (x) {
        c.ocupado(false); if (x.status === 200) { c.fechar(); aviso('Assinante apagado.'); depois(); } else tratarErro(c, x);
      }).catch(function () { c.ocupado(false); });
    }, 'Apagar definitivamente', true);
  }

  // ---------- planos ----------
  function telaPlanos(main) {
    api('planos').then(function (x) {
      var itens = x.dados.itens || [];
      main.innerHTML = '<a class="pn-voltar" href="#/assinantes">' + IC.voltar + 'Assinantes</a>' +
        '<div class="pn-barra-acoes"><p class="pn-ajuda">Os planos são modelos: ao cadastrar um assinante, o valor e a periodicidade do plano são sugeridos, e você pode ajustar para cada empresa. Mudar um plano não altera contratos já cadastrados.</p>' +
        '<button type="button" class="pn-btn pn-btn-pri" id="novo-plano">' + IC.mais + 'Novo plano</button></div>' +
        (itens.length ? '<div class="pn-planos">' + itens.map(function (p) {
          return '<article class="pn-cartao pn-plano' + (p.ativo ? '' : ' inativo') + '"><div class="pn-plano-topo"><h2>' + esc(p.nome) + '</h2>' + (p.ativo ? '' : '<span class="pn-selo pn-selo-apagado">Inativo</span>') + '</div>' +
            '<p class="pn-plano-valor">' + (p.valor_centavos != null ? brl(p.valor_centavos) + ' <small>' + esc((PERIODOS[p.periodicidade] || [''])[0].toLowerCase()) + '</small>' : '<small>Valor ainda não definido · ' + esc((PERIODOS[p.periodicidade] || [''])[0].toLowerCase()) + '</small>') + '</p>' +
            (p.descricao ? '<p class="pn-plano-desc">' + esc(p.descricao) + '</p>' : '') +
            '<p class="pn-plano-pe"><span>' + p.assinantes + ' assinante(s) ativo(s) ou em teste</span><button type="button" class="pn-btn pn-btn-sec pn-btn-peq" data-editar="' + p.id + '">Editar</button></p></article>';
        }).join('') + '</div>' : '<div class="pn-cartao pn-vazio-grande">Nenhum plano criado ainda.</div>');
      var abrir = function (p) {
        p = p || {};
        janela(p.id ? 'Editar plano' : 'Novo plano', '<div class="pn-grade-form">' +
          campo('Nome do plano *', entrada('nome', p.nome, 'required maxlength="80" autocomplete="off" placeholder="Ex.: Destaque"'), '', true) +
          campo('Valor (R$)', entrada('valor', valorCampo(p.valor_centavos), 'inputmode="decimal" autocomplete="off" placeholder="Deixe vazio se ainda não definiu"') + '<span class="pn-previa"></span>') +
          campo('Periodicidade *', '<select name="periodicidade">' + opcoes(PERIODOS, p.periodicidade || 'mensal') + '</select>') +
          campo('O que inclui', '<textarea name="descricao" rows="3" maxlength="400">' + esc(p.descricao || '') + '</textarea>', '', true) +
          '<label class="pn-check pn-campo-largo"><input type="checkbox" name="ativo"' + (p.id && !p.ativo ? '' : ' checked') + '> Plano ativo (aparece ao cadastrar assinantes)</label></div>',
        function (c) {
          var f = c.form.elements, v = f.valor.value.trim() === '' ? null : lerValor(f.valor.value);
          if (f.nome.value.trim().length < 2) return c.erro('Dê um nome ao plano.', 'nome');
          if (f.valor.value.trim() !== '' && v == null) return c.erro('Valor inválido. Exemplo: 99,90', 'valor');
          c.ocupado(true);
          api('planos', { method: 'POST', corpo: { acao: 'salvar', id: p.id || undefined, nome: f.nome.value, valor: v, periodicidade: f.periodicidade.value, descricao: f.descricao.value, ativo: f.ativo.checked } }).then(function (x) {
            c.ocupado(false); if (x.status === 200) { c.fechar(); aviso('Plano salvo.'); telaPlanos(main); } else tratarErro(c, x);
          }).catch(function () { c.ocupado(false); });
        }, p.id ? 'Salvar alterações' : 'Criar plano');
        previaValor(document.querySelector('.pn-janela [name=valor]'));
      };
      document.getElementById('novo-plano').addEventListener('click', function () { abrir(); });
      main.querySelectorAll('[data-editar]').forEach(function (b) { b.addEventListener('click', function () { abrir(itens.filter(function (p) { return p.id === +b.dataset.editar; })[0]); }); });
    }).catch(function () {});
  }

  // ---------- financeiro ----------
  var mesFin = null;
  function telaFinanceiro(main) {
    api('financeiro').then(function (x) {
      var f = x.dados; mesFin = mesFin || f.mes;
      badge((f.atrasadas || []).length, 'data-badge-ass');
      var max = Math.max.apply(null, f.meses.map(function (m) { return m.total; }).concat([1]));
      var linhaLista = function (l, atr) {
        return '<li><a href="#/assinantes/' + l.id + '">' + esc(l.empresa) + '</a><span>' + (atr ? 'venceu ' + dataBR(l.vencimento) + ' · ' + l.dias + ' dia(s)' : (l.dias === 0 ? 'vence hoje' : 'vence ' + dataBR(l.vencimento))) + '</span><b class="' + (atr ? 'pn-txt-perigo' : '') + '">' + brl(atr ? l.emAberto : l.valor) + '</b></li>';
      };
      main.innerHTML =
        '<section class="pn-kpis" aria-label="Resumo financeiro">' +
        kpi('Recebido em ' + nomeMes(f.mes, true), brl(f.recebidoMes), f.pagamentosMes + ' pagamento(s) registrado(s)', '', true) +
        kpi('Recebido em ' + f.ano, brl(f.recebidoAno), 'soma dos pagamentos registrados', '', true) +
        kpi('Em atraso', brl(f.emAberto), f.atrasadas.length ? f.atrasadas.length + ' empresa(s)' : 'nenhuma empresa atrasada', f.atrasadas.length ? 'perigo' : '', true) +
        kpi('Receita mensal contratada', brl(f.contratadoMensal), 'valor dos contratos ativos por mês. Não é dinheiro recebido.', 'neutro', true) +
        '</section>' +
        '<section class="pn-cartao pn-grafico-caixa"><h2>Recebido nos últimos 12 meses</h2>' +
        (f.meses.some(function (m) { return m.total; }) ? '<ol class="pn-grafico" aria-label="Valores recebidos por mês">' + f.meses.map(function (m) {
          return '<li title="' + esc(nomeMes(m.mes, true) + ': ' + brl(m.total) + ' em ' + m.n + ' pagamento(s)') + '"><span class="pn-gr-val">' + (m.total ? esc(brl(m.total).replace(/,00$/, '')) : '') + '</span><span class="pn-gr-barra"><i data-h="' + Math.round(m.total / max * 100) + '"' + (m.mes === f.mes ? ' class="atual"' : '') + '></i></span><span class="pn-gr-mes">' + esc(nomeMes(m.mes).split('/')[0]) + '</span></li>';
        }).join('') + '</ol>' : '<p class="pn-vazio">Nenhum pagamento registrado nos últimos 12 meses.</p>') + '</section>' +
        '<div class="pn-grade2">' +
        '<section class="pn-cartao"><h2>Atrasados</h2>' + (f.atrasadas.length ? '<ul class="pn-lista-fin">' + f.atrasadas.map(function (l) { return linhaLista(l, true); }).join('') + '</ul>' : '<p class="pn-vazio">Nenhuma assinatura atrasada.</p>') + '</section>' +
        '<section class="pn-cartao"><h2>Vencem nos próximos 7 dias</h2>' + (f.vencendo.length ? '<ul class="pn-lista-fin">' + f.vencendo.map(function (l) { return linhaLista(l, false); }).join('') + '</ul>' : '<p class="pn-vazio">Nenhum vencimento nos próximos 7 dias.</p>') + '</section></div>' +
        '<section class="pn-cartao pn-tabela-caixa"><div class="pn-tabela-cab"><h2 class="pn-tabela-tit">Lançamentos do mês</h2><div class="pn-acoes"><input type="month" id="mes-fin" value="' + esc(mesFin) + '" max="' + esc(f.mes) + '" aria-label="Mês"><button type="button" class="pn-btn pn-btn-sec pn-btn-peq" id="csv">' + IC.baixar + 'Baixar planilha</button></div></div><div id="lanc"></div></section>';
      main.querySelectorAll('.pn-gr-barra i').forEach(function (i) { i.style.height = i.dataset.h + '%'; });
      var lanc = document.getElementById('lanc'), dados = [];
      var carregar = function () {
        lanc.innerHTML = '<div class="pn-carregando pn-pad">Carregando…</div>';
        api('pagamentos?mes=' + mesFin).then(function (r) {
          dados = r.dados.itens || [];
          var validos = dados.filter(function (p) { return !p.estornado; });
          lanc.innerHTML = dados.length ? '<table class="pn-tabela"><thead><tr><th scope="col">Pago em</th><th scope="col">Empresa</th><th scope="col">Forma</th><th scope="col" class="pn-num">Valor</th></tr></thead><tbody>' +
            dados.map(function (p) {
              return '<tr class="' + (p.estornado ? 'estornado' : '') + '"><td data-r="Pago em">' + dataBR(p.data_pagamento) + '</td><td data-r="Empresa"><a href="#/assinantes/' + p.assinante_id + '">' + esc(p.empresa) + '</a>' + (p.estornado ? '<small class="pn-txt-perigo">Estornado</small>' : '') + '</td><td data-r="Forma">' + esc(FORMAS[p.forma] || p.forma) + '</td><td data-r="Valor" class="pn-num"><b>' + brl(p.valor_centavos) + '</b></td></tr>';
            }).join('') + '</tbody><tfoot><tr><td colspan="3">Total recebido (sem estornos)</td><td class="pn-num"><b>' + brl(validos.reduce(function (s, p) { return s + p.valor_centavos; }, 0)) + '</b></td></tr></tfoot></table>' : '<p class="pn-vazio pn-pad">Nenhum pagamento registrado em ' + esc(nomeMes(mesFin, true)) + '.</p>';
        }).catch(function () {});
      };
      carregar();
      document.getElementById('mes-fin').addEventListener('change', function (e) { if (/^\d{4}-\d{2}$/.test(e.target.value)) { mesFin = e.target.value; carregar(); } });
      document.getElementById('csv').addEventListener('click', function () {
        if (!dados.length) { aviso('Não há lançamentos neste mês.', true); return; }
        var cel = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
        var linhas = [['Data do pagamento', 'Empresa', 'Referente a', 'Forma', 'Valor (R$)', 'Situação', 'Observação']].concat(dados.map(function (p) {
          return [dataBR(p.data_pagamento), p.empresa, nomeMes(p.competencia), FORMAS[p.forma] || p.forma, (p.valor_centavos / 100).toFixed(2).replace('.', ','), p.estornado ? 'Estornado: ' + (p.estorno_motivo || '') : 'Recebido', p.observacao || ''];
        }));
        var csv = String.fromCharCode(0xFEFF) + linhas.map(function (l) { return l.map(cel).join(';'); }).join('\r\n');
        var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        var a = document.createElement('a'); a.href = url; a.download = 'pagamentos-' + mesFin + '.csv'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      });
    }).catch(function () {});
  }

  // ---------- início ----------
  function iniciar() {
    api('sessao').then(function (x) {
      if (x.status !== 200) return;
      sessao = x.dados; montar(); render();
    }).catch(function () {});
  }
  window.addEventListener('hashchange', render);
  iniciar();
})();

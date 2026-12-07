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
    cadeado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
  };
  var ROTAS = {
    inicio: { titulo: 'Visão geral', icone: IC.inicio, render: telaInicio },
    avaliacoes: { titulo: 'Avaliações', icone: IC.aval, render: telaAvaliacoes },
    atividades: { titulo: 'Registro de atividades', icone: IC.ativ, render: telaAtividades }
  };
  var ACOES = {
    login: 'Entrou no painel', login_falhou: 'Tentativa com senha incorreta', login_bloqueado: 'Acesso bloqueado por excesso de tentativas',
    logout: 'Saiu do painel', avaliacao_aprovar: 'Aprovou um comentário', avaliacao_ocultar: 'Ocultou um comentário', avaliacao_apagar: 'Apagou uma avaliação'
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
    return Object.keys(ROTAS).map(function (k) {
      return '<a class="' + cls + '" href="#/' + k + '" data-rota="' + k + '">' + ROTAS[k].icone + '<span>' + esc(ROTAS[k].titulo === 'Registro de atividades' && cls === 'pn-aba' ? 'Atividades' : ROTAS[k].titulo) + '</span>' + (k === 'avaliacoes' ? '<b class="pn-badge" data-badge hidden></b>' : '') + '</a>';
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
    var k = (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
    if (!ROTAS[k]) k = 'inicio';
    return k;
  }
  function render() {
    if (!sessao) return;
    var k = rota(), R = ROTAS[k];
    document.title = R.titulo + ' | Painel Guia Martins';
    var t = document.getElementById('pn-titulo'); t.textContent = R.titulo;
    app.querySelectorAll('[data-rota]').forEach(function (a) { if (a.dataset.rota === k) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var main = document.getElementById('pn-main');
    main.innerHTML = '<div class="pn-carregando">Carregando…</div>';
    R.render(main);
  }
  function badge(n) {
    app.querySelectorAll('[data-badge]').forEach(function (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; });
  }

  // ---------- visão geral ----------
  function telaInicio(main) {
    api('resumo').then(function (x) {
      var d = x.dados, a = d.avaliacoes || {};
      badge(a.pendentes);
      var cats = Object.keys(d.porCategoria || {}).sort(function (p, q) { return d.porCategoria[q] - d.porCategoria[p]; });
      var maxCat = cats.length ? d.porCategoria[cats[0]] : 1;
      main.innerHTML =
        '<section class="pn-kpis" aria-label="Indicadores">' +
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
        '<section class="pn-cartao pn-cartao-verde"><div><h2>Conteúdo do site</h2><p>Lugares, fotos, cardápios, preços e passeios continuam sendo editados no Pages CMS. Cada alteração salva publica o site em cerca de 1 minuto.</p></div>' +
        '<a class="pn-btn pn-btn-ouro" href="https://app.pagescms.org/mateussilas/guia-martins" target="_blank" rel="noopener">Abrir o Pages CMS</a></section>' +
        '<p class="pn-nota">Próximas etapas do painel: assinantes e pagamentos, e estatísticas de acesso.</p>';
      main.querySelectorAll('.pn-barra i').forEach(function (i) { i.style.width = i.dataset.w + '%'; });
    }).catch(function () {});
  }
  function kpi(rot, valor, sub, cls) {
    return '<article class="pn-kpi ' + (cls || '') + '"><p class="pn-kpi-rot">' + esc(rot) + '</p><p class="pn-kpi-num">' + esc(valor == null ? '–' : valor) + '</p><p class="pn-kpi-sub">' + sub + '</p></article>';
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

  // ---------- registro de atividades ----------
  function telaAtividades(main) {
    api('atividades').then(function (x) {
      var itens = x.dados.itens || [];
      main.innerHTML = '<p class="pn-ajuda">Tudo o que acontece no painel fica registrado aqui: entradas, tentativas com senha errada e alterações.</p>' +
        (itens.length ? '<div class="pn-cartao pn-tabela-caixa"><table class="pn-tabela"><thead><tr><th scope="col">Quando</th><th scope="col">O que aconteceu</th><th scope="col">Onde</th></tr></thead><tbody>' +
          itens.map(function (r) {
            var alerta = r.acao === 'login_falhou' || r.acao === 'login_bloqueado';
            return '<tr' + (alerta ? ' class="alerta"' : '') + '><td>' + esc(data(r.quando)) + '</td><td>' + esc(ACOES[r.acao] || r.acao) + '</td><td>' + esc(r.alvo || '–') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : '<div class="pn-cartao pn-vazio-grande">Nada registrado ainda.</div>');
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

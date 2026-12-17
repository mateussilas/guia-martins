// Cardápio em formato de livro.
// As páginas são montadas no próprio aparelho, de acordo com o tamanho da tela:
// cada página recebe só os itens que cabem nela, então nada fica cortado e não é preciso ampliar.
(function () {
  'use strict';
  var dlg = document.getElementById('cardapio-livro');
  if (!dlg) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var fonte = $('.cl-fonte', dlg), livro = $('.cl-livro', dlg), palco = $('.cl-palco', dlg);
  var btAnt = $('[data-cl-ant]', dlg), btProx = $('[data-cl-prox]', dlg), pos = $('.cl-pos', dlg), btSum = $('[data-cl-sumario]', dlg);
  var nome = ($('.cl-titulo b', dlg) || {}).textContent || '';
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paginas = [], vistas = [], vista = 0, duplo = false, medida = '', idxSumario = -1;

  // ---------- montagem das páginas ----------
  function pagina(tipo) {
    var p = document.createElement('div');
    p.className = 'cl-pag cl-' + tipo;
    if (tipo === 'conteudo') {
      // cabeçalho e número já preenchidos antes de medir, para a altura útil ser a real
      p.innerHTML = '<p class="cl-cabeca"></p><div class="cl-corpo"></div><p class="cl-folio">00</p>';
      p.querySelector('.cl-cabeca').textContent = nome;
    }
    else p.innerHTML = '<div class="cl-corpo"></div>';
    return p;
  }
  var corpo = function (p) { return p.querySelector('.cl-corpo'); };
  var cabe = function (p) { var c = corpo(p); return c.scrollHeight <= c.clientHeight + 1; };
  function titulo(txt, cont) {
    var h = document.createElement('div');
    h.className = 'cl-sec-tit' + (cont ? ' cont' : '');
    h.innerHTML = '<h3></h3>' + (cont ? '<span>continuação</span>' : '<span class="cl-orn" aria-hidden="true"><i></i><b></b><i></i></span>');
    h.querySelector('h3').textContent = txt;
    return h;
  }

  function montar() {
    var r = palco.getBoundingClientRect();
    var chave = Math.round(r.width) + 'x' + Math.round(r.height);
    if (chave === medida || r.width < 50) return false;
    medida = chave;
    duplo = r.width >= 880 && r.height >= 520;
    var h = Math.min(r.height - 8, duplo ? 780 : 940);
    var w = duplo ? Math.min((r.width - 48) / 2, h * 0.74, 500) : Math.min(r.width - 20, 560);
    if (!duplo && h > w * 1.75) h = Math.round(w * 1.75);
    livro.style.setProperty('--pw', Math.floor(w) + 'px');
    livro.style.setProperty('--ph', Math.floor(h) + 'px');
    livro.classList.toggle('duplo', duplo);

    // área invisível do mesmo tamanho, só para medir
    var medidor = document.createElement('div');
    medidor.className = 'cl-medidor';
    medidor.style.setProperty('--pw', Math.floor(w) + 'px');
    medidor.style.setProperty('--ph', Math.floor(h) + 'px');
    dlg.appendChild(medidor);

    paginas = [];
    var capa = pagina('capa');
    corpo(capa).innerHTML = $('.cl-capa-fonte', fonte).innerHTML;
    paginas.push(capa);

    var secs = $$('.cl-sec', fonte), sumario = null, inicio = [];
    if (secs.length > 1) { sumario = pagina('sumario'); paginas.push(sumario); }
    idxSumario = sumario ? 1 : -1;

    var pg = null;
    function nova(sec, cont) {
      if (pg) paginas.push(pg);
      pg = pagina('conteudo');
      pg.dataset.secao = sec;
      pg.dataset.secoes = cont ? sec : '';
      medidor.appendChild(pg);
      if (cont) corpo(pg).appendChild(titulo(sec, true));
    }
    secs.forEach(function (s, si) {
      var nomeSec = $('h3', s).textContent;
      var itens = $$('.cl-item', s);
      if (!pg) nova(nomeSec);
      var tit = titulo(nomeSec, false);
      if (corpo(pg).children.length) tit.classList.add('com-espaco');
      corpo(pg).appendChild(tit);
      var registrado = false;
      itens.forEach(function (it, k) {
        var el = it.cloneNode(true);
        corpo(pg).appendChild(el);
        if (!cabe(pg)) {
          var soTitulo = k === 0;
          var vazia = corpo(pg).children.length <= (soTitulo ? 2 : 1);
          if (!vazia) {
            corpo(pg).removeChild(el);
            if (soTitulo) corpo(pg).removeChild(tit);
            nova(nomeSec, !soTitulo);
            if (soTitulo) { tit.classList.remove('com-espaco'); corpo(pg).appendChild(tit); }
            corpo(pg).appendChild(el);
            if (!cabe(pg)) pg.classList.add('rola'); // item maior que a página: rola só dentro dela
          } else pg.classList.add('rola');
        }
        if (k === 0 && !registrado) { inicio[si] = pg; registrado = true; var ls = pg.dataset.secoes ? pg.dataset.secoes.split('|') : []; if (ls.indexOf(nomeSec) < 0) ls.push(nomeSec); pg.dataset.secoes = ls.join('|'); }
      });
      if (!itens.length) inicio[si] = pg;
    });
    if (pg) paginas.push(pg);

    var fim = pagina('fim');
    corpo(fim).innerHTML = $('.cl-fim-fonte', fonte).innerHTML;
    paginas.push(fim);

    // cabeçalho e número de cada página
    paginas.forEach(function (p, i) {
      p.dataset.i = i;
      var cab = $('.cl-cabeca', p), fol = $('.cl-folio', p);
      if (cab) cab.textContent = nome;
      if (fol) fol.textContent = String(i);
    });

    // índice com as seções e as páginas
    if (sumario) {
      var c = corpo(sumario);
      c.innerHTML = '<p class="cl-sum-tit">Índice</p><span class="cl-orn" aria-hidden="true"><i></i><b></b><i></i></span><ol class="cl-sum"></ol>';
      var ol = $('.cl-sum', c);
      if (secs.length > 9) ol.classList.add('longo');
      secs.forEach(function (s, si) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        var alvo = paginas.indexOf(inicio[si]);
        b.dataset.ir = alvo;
        b.innerHTML = '<span class="cl-sum-nome"></span><span class="cl-pontos" aria-hidden="true"></span><span class="cl-sum-pag"></span>';
        $('.cl-sum-nome', b).textContent = $('h3', s).textContent;
        $('.cl-sum-pag', b).textContent = alvo;
        b.setAttribute('aria-label', $('h3', s).textContent + ', página ' + alvo);
        li.appendChild(b); ol.appendChild(li);
      });
    }
    medidor.remove();
    paginas.forEach(function (p) { p.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; }); });

    // em telas largas, duas páginas lado a lado (a capa fica sozinha)
    vistas = [];
    if (duplo) { vistas.push([0]); for (var i = 1; i < paginas.length; i += 2) vistas.push(paginas[i + 1] ? [i, i + 1] : [i]); }
    else paginas.forEach(function (p, i) { vistas.push([i]); });
    return true;
  }

  // ---------- exibição ----------
  function vistaDaPagina(i) { for (var v = 0; v < vistas.length; v++) if (vistas[v].indexOf(i) >= 0) return v; return 0; }
  function mostrar(v, dir) {
    v = Math.max(0, Math.min(vistas.length - 1, v));
    vista = v;
    livro.innerHTML = '';
    var idx = vistas[v];
    if (duplo && idx.length === 1) livro.classList.add(idx[0] === 0 ? 'so-capa' : 'so-uma');
    else livro.classList.remove('so-capa', 'so-uma');
    idx.forEach(function (i) { livro.appendChild(paginas[i]); paginas[i].scrollTop = 0; });
    if (dir && !reduz) {
      livro.classList.remove('vira-prox', 'vira-ant');
      void livro.offsetWidth;
      livro.classList.add(dir > 0 ? 'vira-prox' : 'vira-ant');
    }
    var p = paginas[idx[idx.length - 1]], prim = paginas[idx[0]];
    var txt;
    if (prim.classList.contains('cl-capa')) txt = 'Capa';
    else if (prim.classList.contains('cl-sumario')) txt = 'Índice' + (idx.length > 1 && p.dataset.secao ? ' · ' + p.dataset.secao : '');
    else if (p.classList.contains('cl-fim') && idx.length === 1) txt = 'Última página';
    else txt = (prim.dataset.secoes ? prim.dataset.secoes.split('|').join(', ').replace(/, ([^,]*)$/, ' e $1') : (prim.dataset.secao || '')) + ' · ' + (idx.length > 1 ? 'páginas ' + idx[0] + ' e ' + idx[1] : 'página ' + idx[0]) + ' de ' + (paginas.length - 1);
    pos.textContent = txt;
    btAnt.disabled = v === 0;
    btProx.disabled = v === vistas.length - 1;
    btProx.setAttribute('aria-label', v === 0 ? 'Abrir o cardápio' : 'Próxima página');
  }
  var ir = function (d) { if (vista + d >= 0 && vista + d < vistas.length) mostrar(vista + d, d); };

  // ---------- abrir e fechar ----------
  var historico = false;
  function abrir(e) {
    if (e) e.preventDefault();
    if (dlg.open) return;
    dlg.showModal();
    if (window.GM && GM.m) GM.m('cardapio');
    document.documentElement.classList.add('cl-aberto');
    try { history.pushState({ cardapio: 1 }, ''); historico = true; } catch (er) { historico = false; }
    var vai = function () { medida = ''; montar(); mostrar(0, 0); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(vai); });
    else requestAnimationFrame(vai);
  }
  dlg.addEventListener('close', function () {
    document.documentElement.classList.remove('cl-aberto');
    if (historico) { historico = false; if (history.state && history.state.cardapio) history.back(); }
  });
  window.addEventListener('popstate', function () { if (dlg.open) { historico = false; dlg.close(); } });
  $$('#abrir-cardapio, [data-abrir-cardapio]').forEach(function (b) { b.addEventListener('click', abrir); });

  // ---------- navegação ----------
  btAnt.addEventListener('click', function () { ir(-1); });
  btProx.addEventListener('click', function () { ir(1); });
  if (btSum) btSum.addEventListener('click', function () { if (idxSumario >= 0) { var v = vistaDaPagina(idxSumario); mostrar(v, v >= vista ? 1 : -1); } });
  livro.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ir]');
    if (b) { var v = vistaDaPagina(+b.dataset.ir); mostrar(v, 1); }
  });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); ir(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); ir(-1); }
  });

  // deslizar o dedo para folhear
  var x0 = null, y0 = 0, t0 = 0;
  palco.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); });
  palco.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0, dy = e.clientY - y0, dt = Date.now() - t0;
    x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && dt < 900) ir(dx < 0 ? 1 : -1);
  });
  palco.addEventListener('pointercancel', function () { x0 = null; });

  // girar o celular ou mudar o tamanho da janela: remonta mantendo a seção
  var tm;
  window.addEventListener('resize', function () {
    if (!dlg.open) return;
    clearTimeout(tm);
    tm = setTimeout(function () {
      var atual = paginas[vistas[vista][0]];
      var sec = atual && atual.dataset.secao, eraCapa = vista === 0;
      if (!montar()) return;
      var alvo = 0;
      if (!eraCapa && sec) for (var i = 0; i < paginas.length; i++) if (paginas[i].dataset.secao === sec) { alvo = i; break; }
      mostrar(vistaDaPagina(alvo), 0);
    }, 160);
  });
})();

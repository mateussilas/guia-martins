// Página do estabelecimento: voltar, compartilhar, atalhos, cardápio e galeria.
(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  // aviso rápido
  var toast = $('#toast'), tt;
  function avisar(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.hidden = false; toast.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); setTimeout(function () { toast.hidden = true; }, 300); }, 2400);
  }
  function copiar(txt, msg) {
    var ok = function () { avisar(msg); };
    var antigo = function () {
      var t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      var deu = false; try { deu = document.execCommand('copy'); } catch (e) {}
      t.remove(); if (deu) ok(); else avisar('Copie o endereço da barra do navegador.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, antigo);
    else antigo();
  }

  // voltar aos resultados: volta para a lista com os filtros e a rolagem de antes
  $$('[data-voltar]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      try {
        var ref = document.referrer && new URL(document.referrer);
        if (ref && ref.origin === location.origin && history.length > 1 && ref.pathname !== location.pathname) { e.preventDefault(); history.back(); }
      } catch (er) {}
    });
  });

  // compartilhar
  var titulo = ($('h1') || {}).textContent || document.title;
  $$('[data-compartilhar]').forEach(function (b) {
    b.addEventListener('click', function () {
      var dados = { title: titulo, text: titulo + ' em Martins, RN', url: location.href.split('#')[0] };
      if (navigator.share) navigator.share(dados).catch(function () {});
      else copiar(dados.url, 'Link copiado. É só colar onde quiser.');
    });
  });
  $$('[data-copiar]').forEach(function (b) {
    b.addEventListener('click', function () { copiar(b.dataset.copiar, 'Endereço copiado.'); });
  });

  // horário de hoje na visão geral
  var hoje = $('[data-hoje]');
  if (hoje) {
    var linha = $('.horarios .hoje dd');
    if (linha) hoje.textContent = linha.textContent;
  }

  // atalhos das seções: destaca a seção que está na tela
  var links = $$('[data-atalho]'), trilho = $('.est-atalhos-in');
  var alvos = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  function marcar(i) {
    links.forEach(function (a, k) { if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var a = links[i];
    if (a && trilho && trilho.scrollWidth > trilho.clientWidth) trilho.scrollTo({ left: a.offsetLeft - 20, behavior: suave });
  }
  if ('IntersectionObserver' in window && alvos.length) {
    var vis = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
      var melhor = -1, ratio = 0;
      alvos.forEach(function (el, i) { if (el && vis[el.id] > ratio) { ratio = vis[el.id]; melhor = i; } });
      if (melhor >= 0) marcar(melhor);
    }, { rootMargin: '-140px 0px -45% 0px', threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    alvos.forEach(function (el) { if (el) io.observe(el); });
  }

  // abas do cardápio
  var abas = $$('[data-cm]'), abasBox = $('.menu-abas');
  var secoes = abas.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  if (abas.length && 'IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = secoes.indexOf(e.target);
        abas.forEach(function (a, k) { a.classList.toggle('ativo', k === i); });
        var a = abas[i];
        if (a && abasBox && abasBox.scrollWidth > abasBox.clientWidth) abasBox.scrollTo({ left: a.offsetLeft - 20, behavior: suave });
      });
    }, { rootMargin: '-150px 0px -60% 0px' });
    secoes.forEach(function (s) { if (s) io2.observe(s); });
  }

  // contador da galeria no celular
  var gal = $('#galeria-est'), cont = $('#est-contador');
  if (gal && cont) {
    var fotos = $$('.est-foto', gal);
    gal.addEventListener('scroll', function () {
      var x = gal.scrollLeft, i = 0, d = Infinity;
      fotos.forEach(function (f, k) { var dd = Math.abs(f.offsetLeft - gal.offsetLeft - x); if (dd < d) { d = dd; i = k; } });
      cont.textContent = (i + 1) + ' de ' + fotos.length;
    }, { passive: true });
  }

  // foto de item do cardápio em tela cheia
  $$('[data-ampliar]').forEach(function (b) {
    b.addEventListener('click', function () {
      var lb = $('#lightbox'), img = $('#lb-img');
      if (!lb || !img) return;
      img.removeAttribute('srcset'); img.src = b.dataset.ampliar; img.alt = b.getAttribute('aria-label').replace('Ampliar foto de ', '');
      $('#lb-txt').textContent = img.alt; $('#lb-num').textContent = '';
      lb.classList.add('so-uma'); lb.showModal();
      lb.addEventListener('close', function f() { lb.classList.remove('so-uma'); lb.removeEventListener('close', f); });
    });
  });
})();

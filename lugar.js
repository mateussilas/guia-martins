// Página do lugar: status, galeria, fotos em tela cheia, cardápio-livro e mapa.
(function () {
  var main = document.querySelector('.lugar');
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // status de horário
  var stEl = $('#status');
  var h = [];
  try { h = JSON.parse(stEl.dataset.h || '[]'); } catch (e) {}
  var st = window.GM.status(h, main.dataset.h24 === '1');
  $$('.status-linha').forEach(function (el) {
    if (!st) { el.hidden = true; return; }
    el.classList.add(st.aberto ? 'aberto' : 'fechado');
    $('.status-txt', el).textContent = st.txt;
    var sub = $('.status-sub', el);
    if (sub) sub.textContent = st.sub;
    else if (st.sub) $('.status-txt', el).textContent = st.txt + ', ' + st.sub;
  });
  var hoje = window.GM.DIAS[window.GM.agora().dia];
  var linhaHoje = $('.horarios [data-dia="' + hoje + '"]');
  if (linhaHoje) { linhaHoje.classList.add('hoje'); $('dt', linhaHoje).textContent += ' (hoje)'; }

  // contador da galeria no celular
  var trilho = $('#trilho'), contador = $('#contador');
  if (trilho && contador) {
    var total = $$('.slide', trilho).length;
    trilho.addEventListener('scroll', function () {
      var i = Math.round(trilho.scrollLeft / trilho.clientWidth);
      contador.textContent = (i + 1) + ' de ' + total;
    }, { passive: true });
  }

  function swipe(el, prox, ant) {
    var x0 = null, moveu = false;
    el.addEventListener('pointerdown', function (e) { x0 = e.clientX; moveu = false; });
    el.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { moveu = true; (dx < 0 ? prox : ant)(); }
    });
    return function () { return moveu; };
  }

  // fotos em tela cheia
  var fotos = [];
  try { fotos = JSON.parse($('#fotos').textContent); } catch (e) {}
  var lb = $('#lightbox'), lbImg = $('#lb-img'), lbNum = $('#lb-num'), lbTxt = $('#lb-txt'), fi = 0;
  function mostrar(i) {
    if (!fotos.length) return;
    fi = (i + fotos.length) % fotos.length;
    var f = fotos[fi];
    lbImg.src = f.src; lbImg.srcset = f.srcset; lbImg.sizes = '100vw'; lbImg.alt = f.alt;
    lbNum.textContent = (fi + 1) + ' de ' + fotos.length;
    lbTxt.textContent = f.alt;
  }
  if (fotos.length) {
    $$('[data-foto]').forEach(function (b) {
      b.addEventListener('click', function () { mostrar(+b.dataset.foto); lb.showModal(); });
    });
    $('[data-prox]', lb).addEventListener('click', function () { mostrar(fi + 1); });
    $('[data-ant]', lb).addEventListener('click', function () { mostrar(fi - 1); });
    swipe($('.lb-palco', lb), function () { mostrar(fi + 1); }, function () { mostrar(fi - 1); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') mostrar(fi + 1); if (e.key === 'ArrowLeft') mostrar(fi - 1); });
  }
  $$('[data-fechar]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });

  // cardápio em forma de livro
  var livro = $('#livro');
  if (livro && $('#abrir-livro')) {
    var folhas = $$('.folha', livro), n = folhas.length, pag = 0, label = $('#pagina');
    function virar(p) {
      pag = Math.max(0, Math.min(n - 1, p));
      folhas.forEach(function (f, i) {
        var virada = i < pag;
        f.classList.toggle('virada', virada);
        f.style.zIndex = virada ? 100 + i : n - i;
        f.setAttribute('aria-hidden', i !== pag);
      });
      label.textContent = pag === 0 ? 'Capa' : (pag === n - 1 ? 'Contracapa' : 'Página ' + pag + ' de ' + (n - 2));
      $('[data-ant]', livro).disabled = pag === 0;
      $('[data-prox]', livro).disabled = pag === n - 1;
    }
    virar(0);
    $('#abrir-livro').addEventListener('click', function () { virar(0); livro.showModal(); });
    $('[data-prox]', livro).addEventListener('click', function () { virar(pag + 1); });
    $('[data-ant]', livro).addEventListener('click', function () { virar(pag - 1); });
    var bloco = $('#bloco');
    var foiSwipe = swipe(bloco, function () { virar(pag + 1); }, function () { virar(pag - 1); });
    bloco.addEventListener('click', function (e) {
      if (foiSwipe()) return;
      var r = bloco.getBoundingClientRect();
      virar(pag + (e.clientX - r.left > r.width * 0.3 ? 1 : -1));
    });
    livro.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') virar(pag + 1); if (e.key === 'ArrowLeft') virar(pag - 1); });
  }

  // mapa do lugar
  function mapa() {
    if (!window.L) { setTimeout(mapa, 120); return; }
    var lat = +main.dataset.lat, lng = +main.dataset.lng;
    if (!isFinite(lat) || !isFinite(lng)) return;
    var m = L.map('mapa-lugar', { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false }).setView([lat, lng], 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    L.marker([lat, lng], { icon: L.divIcon({ html: '<div class="pin-simples"></div>', className: '', iconSize: [0, 0] }), title: main.dataset.nome }).addTo(m);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); mapa(); } }, { rootMargin: '300px' });
    io.observe($('#mapa-lugar'));
  } else mapa();
})();

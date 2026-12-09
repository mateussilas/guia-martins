// Página do lugar: status, galeria, fotos em tela cheia e mapa.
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

  // fotos em tela cheia (galeria principal e, nas pousadas, as fotos de cada quarto)
  var principal = [], quartos = [];
  try { principal = JSON.parse($('#fotos').textContent); } catch (e) {}
  try { quartos = JSON.parse(($('#fotos-quartos') || {}).textContent || '[]'); } catch (e) {}
  var fotos = principal;
  var lb = $('#lightbox'), lbImg = $('#lb-img'), lbNum = $('#lb-num'), lbTxt = $('#lb-txt'), fi = 0;
  function mostrar(i) {
    if (!fotos.length) return;
    fi = (i + fotos.length) % fotos.length;
    var f = fotos[fi];
    lbImg.src = f.src; lbImg.srcset = f.srcset; lbImg.sizes = '100vw'; lbImg.alt = f.alt;
    lbNum.textContent = fotos.length > 1 ? (fi + 1) + ' de ' + fotos.length : '';
    lbTxt.textContent = f.alt;
  }
  function abrirFotos(lista, i) {
    if (!lista || !lista.length) return;
    fotos = lista; mostrar(i);
    lb.classList.toggle('so-uma', lista.length < 2);
    lb.showModal();
  }
  if (lb && (principal.length || quartos.length)) {
    $$('[data-foto]').forEach(function (b) { b.addEventListener('click', function () { abrirFotos(principal, +b.dataset.foto); }); });
    $$('[data-quarto]').forEach(function (b) { b.addEventListener('click', function () { abrirFotos(quartos[+b.dataset.quarto], +b.dataset.qi); }); });
    $('[data-prox]', lb).addEventListener('click', function () { mostrar(fi + 1); });
    $('[data-ant]', lb).addEventListener('click', function () { mostrar(fi - 1); });
    swipe($('.lb-palco', lb), function () { mostrar(fi + 1); }, function () { mostrar(fi - 1); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') mostrar(fi + 1); if (e.key === 'ArrowLeft') mostrar(fi - 1); });
    lb.addEventListener('close', function () { lb.classList.remove('so-uma'); });
  }
  $$('[data-fechar]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });

  // mapa do lugar
  // a biblioteca do mapa (pesada) só é baixada quando o mapa chega perto da tela
  var pedindoL = false;
  function mapa() {
    if (!window.L) {
      if (pedindoL) return;
      pedindoL = true;
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/vendor/leaflet.css'; document.head.appendChild(css);
      var js = document.createElement('script'); js.src = '/vendor/leaflet.js'; js.async = true;
      js.onload = mapa; js.onerror = function () { pedindoL = false; };
      document.head.appendChild(js);
      return;
    }
    var lat = +main.dataset.lat, lng = +main.dataset.lng;
    if (!isFinite(lat) || !isFinite(lng)) return;
    var m = L.map('mapa-lugar', { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false }).setView([lat, lng], 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    L.marker([lat, lng], { icon: L.divIcon({ html: '<div class="pin-simples"></div>', className: '', iconSize: [0, 0] }), title: main.dataset.nome }).addTo(m);
    if (window.GM && window.GM.ondeEstou) window.GM.ondeEstou(m, [lat, lng]);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); mapa(); } }, { rootMargin: '300px' });
    io.observe($('#mapa-lugar'));
  } else mapa();
})();

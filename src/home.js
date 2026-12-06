// Página inicial: prato que gira, categorias, busca, abertos agora, lista e mapa.
(function () {
  var dados = JSON.parse(document.getElementById('dados').textContent);
  var porSlug = {};
  dados.lugares.forEach(function (l) { porSlug[l.slug] = l; });
  var CAT = {};
  dados.cats.forEach(function (c) { CAT[c.id] = c; });

  var estado = { cat: 'todos', q: '', abertos: false, modo: 'lista' };
  var params = new URLSearchParams(location.search);
  if (params.get('cat') && (CAT[params.get('cat')] || params.get('cat') === 'todos')) estado.cat = params.get('cat');
  if (params.get('q')) estado.q = params.get('q');

  var $ = function (s) { return document.querySelector(s); };
  var itens = Array.prototype.slice.call(document.querySelectorAll('#grade .cartao-item'));
  var botoes = Array.prototype.slice.call(document.querySelectorAll('.cat'));
  var pratos = Array.prototype.slice.call(document.querySelectorAll('.prato'));
  var ordem = pratos.map(function (p) { return p.dataset.prato; });
  var q = $('#q'), linha = $('#linha'), nomePrato = $('#prato-nome'), contagem = $('#contagem');
  var chave = $('#abertos'), vazio = $('#vazio'), grade = $('#grade'), mapaEl = $('#mapa-geral');
  if (estado.q) q.value = estado.q;

  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  dados.lugares.forEach(function (l) { l._busca = norm(l.busca); l._st = window.GM.status(l.h, l.h24); });

  // selos de aberto/fechado nos cartões
  itens.forEach(function (li) {
    var st = porSlug[li.dataset.slug]._st, selo = li.querySelector('[data-status]');
    if (!st || !selo) return;
    selo.hidden = false;
    selo.textContent = st.aberto ? 'Aberto agora' : 'Fechado';
    selo.classList.toggle('fechado', !st.aberto);
  });

  function visiveis() {
    var termo = norm(estado.q.trim());
    return dados.lugares.filter(function (l) {
      if (estado.cat !== 'todos' && l.cat !== estado.cat) return false;
      if (estado.abertos && !(l._st && l._st.aberto)) return false;
      return !termo || l._busca.indexOf(termo) >= 0;
    });
  }

  function frase() {
    var naCat = dados.lugares.filter(function (l) { return estado.cat === 'todos' || l.cat === estado.cat; });
    var n = naCat.length, o = naCat.filter(function (l) { return l._st && l._st.aberto; }).length;
    var ab = o === 0 ? 'Nenhum aberto agora.' : (o === 1 ? '1 aberto agora.' : o + ' abertos agora.');
    if (estado.cat === 'todos') return n + ' lugares para comer, beber e ficar na serra. ' + ab;
    var c = CAT[estado.cat];
    if (estado.cat === 'pousada') return n + (n === 1 ? ' lugar oferece ' : ' lugares oferecem ') + c.frase + ' em Martins.';
    return n + (n === 1 ? ' lugar serve ' : ' lugares servem ') + c.frase + '. ' + ab;
  }

  var mapa = null, marcadores = {};
  function atualizar(trocouCat) {
    var vis = visiveis(), set = {};
    vis.forEach(function (l) { set[l.slug] = 1; });
    itens.forEach(function (li) { li.hidden = !set[li.dataset.slug]; });
    contagem.textContent = vis.length;
    vazio.hidden = vis.length > 0;
    grade.hidden = estado.modo !== 'lista' || vis.length === 0;
    mapaEl.hidden = estado.modo !== 'mapa' || vis.length === 0;
    linha.textContent = frase();
    botoes.forEach(function (b) { var on = b.dataset.cat === estado.cat; b.classList.toggle('ativo', on); b.setAttribute('aria-pressed', on); });
    if (trocouCat) {
      var ai = ordem.indexOf(estado.cat);
      pratos.forEach(function (p, i) { p.classList.toggle('ativo', i === ai); p.classList.toggle('antes', i < ai); });
      nomePrato.textContent = estado.cat === 'todos' ? 'Mesa posta na serra' : CAT[estado.cat].prato;
      var ativo = document.querySelector('.cat.ativo'), faixa = document.querySelector('.cats');
      if (ativo && faixa && faixa.scrollWidth > faixa.clientWidth) faixa.scrollTo({ left: faixa.scrollLeft + ativo.getBoundingClientRect().left - faixa.getBoundingClientRect().left - faixa.clientWidth / 2 + ativo.offsetWidth / 2, behavior: 'smooth' });
    }
    if (estado.modo === 'mapa') desenharMapa(vis);
    var p = new URLSearchParams();
    if (estado.cat !== 'todos') p.set('cat', estado.cat);
    if (estado.q) p.set('q', estado.q);
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash);
  }

  function desenharMapa(vis) {
    if (!window.L) { setTimeout(function () { desenharMapa(vis); }, 120); return; }
    if (!mapa) {
      mapa = L.map(mapaEl, { scrollWheelZoom: false, zoomControl: true }).setView([-6.0862, -37.9100], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
    }
    setTimeout(function () { mapa.invalidateSize(); }, 30);
    Object.keys(marcadores).forEach(function (k) { mapa.removeLayer(marcadores[k]); delete marcadores[k]; });
    var pts = [];
    vis.forEach(function (l) {
      if (!isFinite(l.lat) || !isFinite(l.lng)) return;
      var li = document.querySelector('.cartao-item[data-slug="' + l.slug + '"]');
      var arte = li ? li.querySelector('.cartao-arte svg') : null;
      var tile = li && li.querySelector('.cartao-arte') ? li.querySelector('.cartao-arte').style.getPropertyValue('--tile') : '#E3E9DD';
      var html = '<div class="pin-mapa' + (l._st && !l._st.aberto ? ' fechado' : '') + '"><a href="' + l.url + '"><span class="mini" style="--tile:' + tile + '">' + (arte ? arte.outerHTML : '') + '</span>' + l.nome.replace(/</g, '&lt;') + '</a><i></i></div>';
      marcadores[l.slug] = L.marker([l.lat, l.lng], { icon: L.divIcon({ html: html, className: '', iconSize: [0, 0] }), title: l.nome, keyboard: false }).addTo(mapa);
      pts.push([l.lat, l.lng]);
    });
    if (pts.length > 1) mapa.fitBounds(pts, { padding: [70, 70], maxZoom: 17 });
    else if (pts.length === 1) mapa.setView(pts[0], 16);
  }

  botoes.forEach(function (b) { b.addEventListener('click', function () { estado.cat = b.dataset.cat; atualizar(true); }); });
  q.addEventListener('input', function () { estado.q = q.value; atualizar(false); });
  chave.addEventListener('click', function () { estado.abertos = !estado.abertos; chave.setAttribute('aria-checked', estado.abertos); atualizar(false); });
  document.querySelectorAll('[data-modo]').forEach(function (b) {
    b.addEventListener('click', function () {
      estado.modo = b.dataset.modo;
      document.querySelectorAll('[data-modo]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      atualizar(false);
    });
  });
  document.querySelectorAll('[data-abrir-mapa]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); document.querySelector('[data-modo="mapa"]').click(); document.getElementById('lugares').scrollIntoView({ behavior: 'smooth' }); });
  });
  $('#limpar').addEventListener('click', function () { estado = { cat: 'todos', q: '', abertos: false, modo: estado.modo }; q.value = ''; chave.setAttribute('aria-checked', 'false'); atualizar(true); });

  // entrada animada só na primeira visita da sessão
  var primeira = true;
  try { primeira = !sessionStorage.getItem('entrou'); sessionStorage.setItem('entrou', '1'); } catch (e) {}
  if (primeira) { document.body.classList.add('entrada'); setTimeout(function () { document.body.classList.remove('entrada'); }, 1800); }
  atualizar(true);
})();

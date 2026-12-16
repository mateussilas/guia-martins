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
  if (!grade) { previaMapa(); return; }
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
    if (estado.cat === 'todos') return n + (n === 1 ? ' lugar' : ' lugares') + (dados.lugares.some(function (l) { return l.cat === 'pousada'; }) ? ' para comer, beber e ficar na serra. ' : ' para comer e beber na serra. ') + ab;
    var c = CAT[estado.cat];
    if (estado.cat === 'pousada') return n + (n === 1 ? ' lugar oferece ' : ' lugares oferecem ') + c.frase + ' em Martins.';
    return n + (n === 1 ? ' lugar serve ' : ' lugares servem ') + c.frase + '. ' + ab;
  }

  // a busca também procura nos passeios; categoria vazia vira convite para quem tem negócio
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  (dados.pontos || []).forEach(function (p) { p._busca = norm(p.busca); });
  function buscaPasseios(termo) {
    var t = norm(termo);
    return t.length < 2 ? [] : (dados.pontos || []).filter(function (p) { return p._busca.indexOf(t) >= 0; });
  }
  function mensagemVazia(termo, nPasseios) {
    var nCat = dados.lugares.filter(function (l) { return l.cat === estado.cat; }).length;
    if (termo) return '<p>Nenhum lugar para comer ou ficar com “<b>' + esc(termo) + '</b>”.</p>' +
      (nPasseios ? '<p>Mas encontramos ' + (nPasseios === 1 ? '1 passeio' : nPasseios + ' passeios') + ' logo abaixo.</p>' : '<p>Tente outra palavra ou veja os passeios da cidade.</p>') +
      '<div class="vazio-acoes"><button type="button" class="btn btn-pri" id="limpar">Ver todos os lugares</button>' + (nPasseios ? '' : '<a class="btn btn-sec" href="/passeios/">Ver os passeios</a>') + '</div>';
    if (estado.cat !== 'todos' && !nCat && CAT[estado.cat]) {
      var nome = (CAT[estado.cat].nome || 'lugares deste tipo').toLowerCase();
      return '<p class="vazio-tit">Ainda não há ' + esc(nome) + ' no guia.</p><p>Tem um negócio assim em Martins? Apareça aqui para quem visita a cidade.</p>' +
        '<div class="vazio-acoes">' + (dados.cadastro ? '<a class="btn btn-ouro" href="' + esc(dados.cadastro) + '" target="_blank" rel="noopener">Quero aparecer no guia</a>' : '') + '<button type="button" class="btn btn-sec" id="limpar">Ver o que já tem</button></div>';
    }
    return '<p>Nenhum lugar com esses filtros.</p><button type="button" class="btn btn-pri" id="limpar">Ver todos os lugares</button>';
  }
  var caixaPasseios = null;
  function mostrarPasseios(termo, achados) {
    if (!caixaPasseios) { caixaPasseios = document.createElement('div'); caixaPasseios.className = 'achados'; caixaPasseios.setAttribute('aria-live', 'polite'); vazio.parentNode.insertBefore(caixaPasseios, vazio.nextSibling); }
    caixaPasseios.hidden = !achados.length;
    if (!achados.length) { caixaPasseios.innerHTML = ''; return; }
    caixaPasseios.innerHTML = '<p class="achados-tit">Passeios com “' + esc(termo) + '”</p><ul>' + achados.map(function (p) {
      return '<li><a href="' + esc(p.url) + '"><b>' + esc(p.nome) + '</b><span>' + esc(p.tipo || 'Passeio') + '</span></a></li>';
    }).join('') + '</ul>';
  }

  var mapa = null, marcadores = {};
  function atualizar(trocouCat) {
    var vis = visiveis(), set = {};
    vis.forEach(function (l) { set[l.slug] = 1; });
    itens.forEach(function (li) { li.hidden = !set[li.dataset.slug]; });
    contagem.textContent = vis.length;
    var termo = estado.q.trim(), achados = buscaPasseios(termo);
    if (!vis.length) vazio.innerHTML = mensagemVazia(termo, achados.length);
    vazio.hidden = vis.length > 0;
    mostrarPasseios(termo, achados);
    grade.hidden = estado.modo !== 'lista' || vis.length === 0;
    mapaEl.hidden = estado.modo !== 'mapa' || vis.length === 0;
    if (linha) linha.textContent = frase();
    var vivo = document.querySelector('.ponto-vivo');
    if (vivo) vivo.classList.toggle('desligado', !dados.lugares.some(function (l) { return (estado.cat === 'todos' || l.cat === estado.cat) && l._st && l._st.aberto; }));
    botoes.forEach(function (b) { var on = b.dataset.cat === estado.cat; b.classList.toggle('ativo', on); b.setAttribute('aria-pressed', on); });
    if (trocouCat) {
      var ai = ordem.indexOf(estado.cat);
      pratos.forEach(function (p, i) { p.classList.toggle('ativo', i === ai); p.classList.toggle('antes', i < ai); });
      if (nomePrato) nomePrato.textContent = estado.cat === 'todos' ? 'Mesa posta na serra' : CAT[estado.cat].prato;
      var ativo = document.querySelector('.cat.ativo'), faixa = document.querySelector('.cats');
      if (ativo && faixa && faixa.scrollWidth > faixa.clientWidth) faixa.scrollTo({ left: faixa.scrollLeft + ativo.getBoundingClientRect().left - faixa.getBoundingClientRect().left - faixa.clientWidth / 2 + ativo.offsetWidth / 2, behavior: 'smooth' });
    }
    if (estado.modo === 'mapa') desenharMapa(vis);
    var p = new URLSearchParams();
    if (estado.cat !== 'todos') p.set('cat', estado.cat);
    if (estado.q) p.set('q', estado.q);
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash);
  }

  // a biblioteca do mapa (pesada) só é baixada quando um mapa vai aparecer
  var filaL = null;
  function comL(fn) {
    if (window.L) return fn();
    if (filaL) return filaL.push(fn);
    filaL = [fn];
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/vendor/leaflet.css'; document.head.appendChild(css);
    var js = document.createElement('script'); js.src = '/vendor/leaflet.js'; js.async = true;
    js.onload = function () { var f = filaL; filaL = null; f.forEach(function (x) { x(); }); };
    js.onerror = function () { filaL = null; };
    document.head.appendChild(js);
  }

  function desenharMapa(vis) {
    if (!window.L) { comL(function () { desenharMapa(vis); }); return; }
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
  var tBusca;
  q.addEventListener('input', function () { estado.q = q.value; atualizar(false); clearTimeout(tBusca); tBusca = setTimeout(function () { if (window.GM && GM.busca) GM.busca(q.value); }, 2500); });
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
  function irParaLista() {
    var alvo = document.getElementById('lugares');
    if (alvo) alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // cartões de categoria, menu e rodapé filtram sem recarregar a página
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-filtro]');
    if (!a || !CAT[a.dataset.filtro]) return;
    e.preventDefault();
    estado.cat = a.dataset.filtro; estado.modo = estado.modo || 'lista';
    var menu = document.getElementById('menu');
    if (menu && menu.open) menu.close();
    atualizar(true); irParaLista();
  });
  // busca: sugestões e envio
  document.querySelectorAll('[data-sugestao]').forEach(function (b) {
    b.addEventListener('click', function () { if (window.GM && GM.busca) GM.busca(b.dataset.sugestao); q.value = b.dataset.sugestao; estado.q = q.value; estado.cat = 'todos'; atualizar(true); irParaLista(); });
  });
  var form = q.form;
  if (form) form.addEventListener('submit', function (e) { e.preventDefault(); estado.q = q.value; atualizar(false); if (window.GM && GM.busca) GM.busca(q.value); q.blur(); irParaLista(); });

  // prévia do mapa: carrega só quando aparece na tela
  previaMapa();
  function previaMapa() {
  var previa = document.getElementById('mapa-previa');
  if (previa) {
    var feito = false;
    var montar = function () {
      if (feito) return;
      if (!window.L) { comL(montar); return; }
      feito = true;
      var pts = JSON.parse(document.getElementById('dados-previa').textContent);
      var m = L.map(previa, { zoomControl: false, attributionControl: true, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, tap: false }).setView([-6.0862, -37.91], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      var lim = [];
      pts.forEach(function (p) {
        L.marker([p.lat, p.lng], { icon: L.divIcon({ html: '<span class="pin-ponto pin-' + p.g + '"></span>', className: '', iconSize: [0, 0] }), keyboard: false, interactive: false }).addTo(m);
        lim.push([p.lat, p.lng]);
      });
      if (lim.length > 1) m.fitBounds(lim, { padding: [36, 36], maxZoom: 16 });
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); montar(); } }, { rootMargin: '300px' });
      io.observe(previa);
    } else montar();
  }
  }

  vazio.addEventListener('click', function (e) { if (!e.target.closest('#limpar')) return; estado = { cat: 'todos', q: '', abertos: false, modo: estado.modo }; q.value = ''; chave.setAttribute('aria-checked', 'false'); atualizar(true); });

  // entrada animada só na primeira visita da sessão
  var primeira = true;
  try { primeira = !sessionStorage.getItem('entrou'); sessionStorage.setItem('entrou', '1'); } catch (e) {}
  if (primeira) { document.body.classList.add('entrada'); setTimeout(function () { document.body.classList.remove('entrada'); }, 1800); }
  atualizar(true);
})();

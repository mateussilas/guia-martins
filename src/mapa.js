// Mapa geral: onde comer, ficar e visitar.
// Com o mapa afastado, os pontos aparecem só como ícones (sem nomes amontoados);
// ao tocar num ponto, um cartão mostra o nome, a situação e os botões.
// "Como chegar" traça a rota pelas ruas, da localização do visitante até o ponto.
(function () {
  var pts = JSON.parse(document.getElementById('dados-mapa').textContent);
  var g = 'todos', mapa = null, camada = null, loc = null, caixa = document.getElementById('mapa-cheio');
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var ZOOM_NOMES = 17;

  // coordenada exata do lugar (antes do ajuste visual de pontos repetidos)
  pts.forEach(function (p) { p.lat0 = p.lat; p.lng0 = p.lng; });
  // pontos com a mesma coordenada ficam lado a lado, em vez de um em cima do outro
  var vistos = {};
  pts.forEach(function (p) {
    var k = p.lat.toFixed(5) + ',' + p.lng.toFixed(5);
    var n = vistos[k] = (vistos[k] || 0) + 1;
    if (n > 1) { var a = n * 2.1; p.lat += Math.sin(a) * 0.00011 * n; p.lng += Math.cos(a) * 0.00011 * n; }
  });

  // ---------- links de navegação externa (origem = localização atual do aparelho) ----------
  function linkGoogle(p, modo) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + p.lat0 + ',' + p.lng0 + '&travelmode=' + (modo === 'pe' ? 'walking' : 'driving') + '&dir_action=navigate';
  }
  function linkWaze(p) { return 'https://waze.com/ul?ll=' + p.lat0 + ',' + p.lng0 + '&navigate=yes'; }

  // ---------- cartão do ponto selecionado ----------
  var card = document.createElement('div');
  card.className = 'mapa-card';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Ponto selecionado no mapa');
  caixa.insertAdjacentElement('afterend', card);
  function fecharCard() {
    pararRota();
    card.hidden = true;
    card.classList.remove('em-rota');
    document.querySelectorAll('.pin-mapa.sel').forEach(function (x) { x.classList.remove('sel'); });
  }
  function abrirCard(p, el) {
    fecharCard();
    if (el) el.classList.add('sel');
    var st = window.GM.status(p.h, p.h24);
    card.innerHTML = '<button type="button" class="mapa-card-x" aria-label="Fechar">×</button>' +
      '<div class="mapa-card-topo"><span class="mini" style="--tile:' + p.tile + '">' + p.arte + '</span><div><p class="mapa-card-sub">' + esc(p.sub || '') + '</p><p class="mapa-card-nome">' + esc(p.nome) + '</p>' +
      (st ? '<p class="mapa-card-st' + (st.aberto ? '' : ' fechado') + '"><i></i>' + esc(st.txt) + (st.sub ? ' · ' + esc(st.sub) : '') + '</p>' : '') + '</div></div>' +
      (p.ok
        ? '<div class="mapa-card-acoes"><a class="btn btn-sec" href="' + p.url + '">Ver página</a><button type="button" class="btn btn-pri" data-rota>Como chegar</button></div>'
        : '<p class="rota-conferir">A localização deste lugar ainda está sendo conferida. A rota fica disponível depois da conferência.</p><div class="mapa-card-acoes um"><a class="btn btn-pri" href="' + p.url + '">Ver página</a></div>');
    card.hidden = false;
    card.querySelector('.mapa-card-x').addEventListener('click', fecharCard);
    var br = card.querySelector('[data-rota]');
    if (br) br.addEventListener('click', function () { if (window.GM && GM.m) GM.m('rota', p.url); iniciarRota(p, 'carro'); });
    (br || card.querySelector('.btn-pri')).focus({ preventScroll: true });
  }

  // ---------- rota ----------
  var R = null; // {p, modo, linha, fundo, de, quando, pedido}
  function fmtDist(m) {
    if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + ' m';
    var k = m / 1000;
    return (k < 100 ? k.toFixed(1).replace('.', ',') : Math.round(k)) + ' km';
  }
  function fmtTempo(s) {
    var min = Math.round(s / 60);
    if (min < 1) return 'menos de 1 min';
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), r = min % 60;
    return h + ' h' + (r ? ' ' + r + ' min' : '');
  }
  function limparLinha() {
    if (R && R.linha) { mapa.removeLayer(R.linha); mapa.removeLayer(R.fundo); R.linha = R.fundo = null; }
  }
  function pararRota() { if (R) { limparLinha(); R = null; } }

  function painel(p, modo, corpo) {
    card.classList.add('em-rota');
    card.innerHTML = '<button type="button" class="mapa-card-x" aria-label="Fechar rota">×</button>' +
      '<p class="rota-nome"><span>Rota até</span>' + esc(p.nome) + '</p>' +
      '<div class="rota-modos" role="group" aria-label="Como você vai">' +
      '<button type="button" data-modo="carro" aria-pressed="' + (modo === 'carro') + '">Carro</button>' +
      '<button type="button" data-modo="pe" aria-pressed="' + (modo === 'pe') + '">A pé</button></div>' +
      '<div class="rota-corpo" aria-live="polite">' + corpo + '</div>';
    card.querySelector('.mapa-card-x').addEventListener('click', fecharCard);
    card.querySelectorAll('[data-modo]').forEach(function (b) {
      b.addEventListener('click', function () { if (b.dataset.modo !== modo) iniciarRota(p, b.dataset.modo); });
    });
  }
  function botoesExternos(p, modo) {
    return '<a class="btn btn-pri rota-nav" href="' + linkGoogle(p, modo) + '" target="_blank" rel="noopener">Iniciar navegação no Google Maps</a>' +
      (modo === 'carro' ? '<a class="btn btn-sec" href="' + linkWaze(p) + '" target="_blank" rel="noopener">Waze</a>' : '');
  }
  function aviso(p, modo, txt, tentar) {
    painel(p, modo, '<p class="rota-msg">' + txt + '</p><div class="rota-acoes">' +
      (tentar ? '<button type="button" class="btn btn-sec" data-tentar>Tentar de novo</button>' : '') +
      botoesExternos(p, modo) + '<a class="btn btn-sec" href="' + p.url + '">Ver página do lugar</a></div>');
    var t = card.querySelector('[data-tentar]');
    if (t) t.addEventListener('click', function () { iniciarRota(p, modo); });
  }

  function iniciarRota(p, modo) {
    pararRota();
    var meu = R = { p: p, modo: modo };
    if (!loc) { aviso(p, modo, 'Este aparelho não informa a localização, então não dá para traçar a rota aqui. Você pode abrir o destino direto no aplicativo de mapas.', false); return; }
    painel(p, modo, '<p class="rota-msg carregando"><i></i>Obtendo sua localização…</p>');
    loc.ligar({ quieto: true }).then(function (pos) {
      if (R !== meu) return;
      calcular(meu, pos, true);
    }, function (motivo) {
      if (R !== meu) return;
      if (motivo === 'negado') aviso(p, modo, '<b>Você não permitiu o acesso à localização.</b> Sem ela não dá para traçar a rota aqui no mapa. Para liberar, toque no cadeado ao lado do endereço do site e permita a localização. Ou abra o destino no aplicativo de mapas:', false);
      else aviso(p, modo, '<b>Não foi possível achar sua localização agora.</b> Verifique se o GPS está ligado e tente de novo, de preferência em um lugar aberto.', true);
    });
  }

  function calcular(meu, pos, ajustar) {
    var p = meu.p, modo = meu.modo;
    meu.de = [pos.lat, pos.lng]; meu.quando = Date.now();
    if (ajustar) painel(p, modo, '<p class="rota-msg carregando"><i></i>Calculando a rota pelas ruas…</p>');
    var pedido = meu.pedido = {};
    fetch('/api/rota', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ de: [pos.lat, pos.lng], para: [p.lat0, p.lng0], modo: modo })
    }).then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (R !== meu || meu.pedido !== pedido) return;
        if (x.s !== 200 || !x.j || !x.j.linha) { falhaRota(meu, x.j && x.j.erro, ajustar); return; }
        desenharRota(meu, x.j, ajustar);
      }, function () {
        if (R !== meu || meu.pedido !== pedido) return;
        falhaRota(meu, 'rede', ajustar);
      });
  }
  function falhaRota(meu, erro, ajustar) {
    if (!ajustar && meu.linha) return; // recálculo em segundo plano: mantém a rota anterior
    var p = meu.p, modo = meu.modo;
    var txt = {
      sem_rota: '<b>Não encontramos um caminho pelas ruas até este ponto.</b>',
      muito_longe: '<b>Você está muito longe de Martins para calcular a rota aqui.</b>',
      muitas_rotas: '<b>Muitas rotas foram pedidas deste aparelho.</b> Espere alguns minutos e tente de novo.',
      rede: '<b>Sem conexão com a internet no momento.</b>'
    }[erro] || '<b>Não foi possível calcular a rota agora.</b> O serviço de rotas não respondeu.';
    aviso(p, modo, txt + ' Você ainda pode abrir o destino no aplicativo de mapas.', erro !== 'muito_longe');
  }

  function desenharRota(meu, d, ajustar) {
    var p = meu.p, modo = meu.modo;
    limparLinha();
    meu.fundo = L.polyline(d.linha, { color: '#ffffff', weight: 10, opacity: 0.9, interactive: false }).addTo(mapa);
    meu.linha = L.polyline(d.linha, { color: '#1A73E8', weight: 6, opacity: 0.95, interactive: false, className: 'rota-linha' }).addTo(mapa);
    var obs = d.aviso_destino_m > 60 ? '<p class="rota-obs">O caminho pelas ruas termina a cerca de ' + fmtDist(d.aviso_destino_m) + ' do ponto exato.</p>' : '';
    painel(p, modo,
      '<div class="rota-res"><span class="rota-tempo">' + fmtTempo(d.duracao_s) + '</span><span class="rota-dist">' + fmtDist(d.distancia_m) + (modo === 'pe' ? ' a pé' : ' de carro') + '</span></div>' +
      '<p class="rota-obs">Estimativa pelas ruas' + (modo === 'carro' ? ', sem trânsito' : '') + ' · <span class="rota-fonte">rotas OSRM, © OpenStreetMap</span></p>' + obs +
      '<div class="rota-acoes">' + botoesExternos(p, modo) + '<button type="button" class="btn btn-sec" data-ver>Ver percurso</button></div>');
    card.querySelector('[data-ver]').addEventListener('click', function () { enquadrar(meu); });
    if (ajustar) enquadrar(meu);
  }
  function enquadrar(meu) {
    if (!meu.linha) return;
    var b = meu.linha.getBounds();
    if (meu.de) b.extend(meu.de);
    b.extend([meu.p.lat, meu.p.lng]);
    // o painel cobre a parte de baixo do mapa: a rota é enquadrada no espaço que sobra
    var alturaPainel = card.offsetHeight || 0;
    mapa.fitBounds(b, {
      paddingTopLeft: [40, 70],
      paddingBottomRight: [40, Math.min(alturaPainel + 30, caixa.clientHeight * 0.62)],
      maxZoom: 17
    });
  }
  // conforme a pessoa anda, a rota é refeita (no máximo a cada 25 s e após 120 m)
  function aoMover(pos) {
    if (!R || !R.linha || !R.de) return;
    var dLat = (pos.lat - R.de[0]) * 111320, dLng = (pos.lng - R.de[1]) * 111320 * Math.cos(pos.lat * Math.PI / 180);
    if (Math.sqrt(dLat * dLat + dLng * dLng) < 120 || Date.now() - R.quando < 25000) return;
    calcular(R, pos, false);
  }

  function nomes() { if (mapa) caixa.classList.toggle('pins-compactos', mapa.getZoom() < ZOOM_NOMES); }

  var marcadores = {};
  function desenhar(ajustar) {
    if (!window.L) { setTimeout(function () { desenhar(ajustar); }, 120); return; }
    if (!mapa) {
      mapa = L.map('mapa-cheio', { zoomControl: true }).setView([-6.0890, -37.9115], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
      mapa.on('zoomend', nomes);
      mapa.on('click', function () { if (!R) fecharCard(); });
      if (window.GM.ondeEstou) loc = window.GM.ondeEstou(mapa) || null;
      if (loc) loc.aoMover(aoMover);
    }
    fecharCard();
    if (camada) mapa.removeLayer(camada);
    camada = L.layerGroup().addTo(mapa);
    marcadores = {};
    var lim = [];
    pts.forEach(function (p) {
      if (g !== 'todos' && p.g !== g) return;
      var st = window.GM.status(p.h, p.h24);
      var html = '<div class="pin-mapa' + (st && !st.aberto ? ' fechado' : '') + (st ? '' : ' sem-status') + '"><span class="pin-rot"><span class="mini" style="--tile:' + p.tile + '">' + p.arte + '</span><span class="pin-nome">' + esc(p.nome) + '</span></span><i></i></div>';
      var m = L.marker([p.lat, p.lng], { icon: L.divIcon({ html: html, className: '', iconSize: [0, 0] }), title: p.nome, alt: p.nome, keyboard: true, riseOnHover: true }).addTo(camada);
      m.on('click', function (e) {
        if (e.originalEvent) L.DomEvent.stopPropagation(e.originalEvent);
        abrirCard(p, m.getElement() && m.getElement().querySelector('.pin-mapa'));
      });
      marcadores[p.url] = m;
      lim.push([p.lat, p.lng]);
    });
    if (ajustar && lim.length > 1) mapa.fitBounds(lim, { padding: [50, 50], maxZoom: 17 });
    else if (ajustar && lim.length === 1) mapa.setView(lim[0], 17);
    nomes();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) fecharCard(); });
  document.querySelectorAll('.pilula[data-g]').forEach(function (b) {
    b.addEventListener('click', function () {
      g = b.dataset.g;
      document.querySelectorAll('.pilula[data-g]').forEach(function (x) { var on = x === b; x.classList.toggle('ativo', on); x.setAttribute('aria-pressed', on); });
      desenhar(true);
    });
  });
  desenhar(true);

  // vindo do botão "Como chegar" de uma página: /mapa/?destino=/passeios/slug/
  (function () {
    var dest = new URLSearchParams(location.search).get('destino');
    if (!dest) return;
    var p = pts.filter(function (x) { return x.url === dest; })[0];
    if (!p) return;
    function abrir() {
      if (!mapa) { setTimeout(abrir, 120); return; }
      var m = marcadores[p.url];
      abrirCard(p, m && m.getElement() && m.getElement().querySelector('.pin-mapa'));
      if (p.ok) iniciarRota(p, 'carro'); // a rota enquadra origem e destino
      else mapa.setView([p.lat, p.lng], 17);
    }
    abrir();
  })();
})();

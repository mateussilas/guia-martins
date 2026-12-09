// Mapa geral: onde comer, ficar e visitar.
// Com o mapa afastado, os pontos aparecem só como ícones (sem nomes amontoados);
// ao tocar num ponto, um cartão mostra o nome, a situação e os botões.
(function () {
  var pts = JSON.parse(document.getElementById('dados-mapa').textContent);
  var g = 'todos', mapa = null, camada = null, caixa = document.getElementById('mapa-cheio');
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var ZOOM_NOMES = 17;

  // pontos com a mesma coordenada ficam lado a lado, em vez de um em cima do outro
  var vistos = {};
  pts.forEach(function (p) {
    var k = p.lat.toFixed(5) + ',' + p.lng.toFixed(5);
    var n = vistos[k] = (vistos[k] || 0) + 1;
    if (n > 1) { var a = n * 2.1; p.lat += Math.sin(a) * 0.00011 * n; p.lng += Math.cos(a) * 0.00011 * n; }
  });

  // cartão do ponto selecionado
  var card = document.createElement('div');
  card.className = 'mapa-card';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Ponto selecionado no mapa');
  caixa.insertAdjacentElement('afterend', card);
  function fecharCard() { card.hidden = true; document.querySelectorAll('.pin-mapa.sel').forEach(function (x) { x.classList.remove('sel'); }); }
  function abrirCard(p, el) {
    fecharCard();
    if (el) el.classList.add('sel');
    var st = window.GM.status(p.h, p.h24);
    card.innerHTML = '<button type="button" class="mapa-card-x" aria-label="Fechar">×</button>' +
      '<div class="mapa-card-topo"><span class="mini" style="--tile:' + p.tile + '">' + p.arte + '</span><div><p class="mapa-card-sub">' + esc(p.sub || '') + '</p><p class="mapa-card-nome">' + esc(p.nome) + '</p>' +
      (st ? '<p class="mapa-card-st' + (st.aberto ? '' : ' fechado') + '"><i></i>' + esc(st.txt) + (st.sub ? ' · ' + esc(st.sub) : '') + '</p>' : '') + '</div></div>' +
      '<div class="mapa-card-acoes"><a class="btn btn-pri" href="' + p.url + '">Ver página</a><a class="btn btn-sec" href="https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lng + '" target="_blank" rel="noopener">Como chegar</a></div>';
    card.hidden = false;
    card.querySelector('.mapa-card-x').addEventListener('click', fecharCard);
    card.querySelector('.btn-pri').focus({ preventScroll: true });
  }

  function nomes() { if (mapa) caixa.classList.toggle('pins-compactos', mapa.getZoom() < ZOOM_NOMES); }

  function desenhar(ajustar) {
    if (!window.L) { setTimeout(function () { desenhar(ajustar); }, 120); return; }
    if (!mapa) {
      mapa = L.map('mapa-cheio', { zoomControl: true }).setView([-6.0862, -37.9100], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
      mapa.on('zoomend', nomes);
      mapa.on('click', fecharCard);
      if (window.GM.ondeEstou) window.GM.ondeEstou(mapa);
    }
    fecharCard();
    if (camada) mapa.removeLayer(camada);
    camada = L.layerGroup().addTo(mapa);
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
})();

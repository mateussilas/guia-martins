// Mapa geral: onde comer, ficar e visitar.
(function () {
  var pts = JSON.parse(document.getElementById('dados-mapa').textContent);
  var g = 'todos', mapa = null, camada = null;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };

  function desenhar(ajustar) {
    if (!window.L) { setTimeout(function () { desenhar(ajustar); }, 120); return; }
    if (!mapa) {
      mapa = L.map('mapa-cheio', { zoomControl: true }).setView([-6.0862, -37.9100], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(mapa);
    }
    if (camada) mapa.removeLayer(camada);
    camada = L.layerGroup().addTo(mapa);
    var lim = [];
    pts.forEach(function (p) {
      if (g !== 'todos' && p.g !== g) return;
      var st = window.GM.status(p.h, p.h24);
      var html = '<div class="pin-mapa' + (st && !st.aberto ? ' fechado' : '') + (st ? '' : ' sem-status') + '"><a href="' + p.url + '"><span class="mini" style="--tile:' + p.tile + '">' + p.arte + '</span>' + esc(p.nome) + '</a><i></i></div>';
      L.marker([p.lat, p.lng], { icon: L.divIcon({ html: html, className: '', iconSize: [0, 0] }), title: p.nome, keyboard: false }).addTo(camada);
      lim.push([p.lat, p.lng]);
    });
    if (ajustar && lim.length > 1) mapa.fitBounds(lim, { padding: [60, 60], maxZoom: 17 });
    else if (ajustar && lim.length === 1) mapa.setView(lim[0], 16);
  }
  document.querySelectorAll('.pilula[data-g]').forEach(function (b) {
    b.addEventListener('click', function () {
      g = b.dataset.g;
      document.querySelectorAll('.pilula[data-g]').forEach(function (x) { var on = x === b; x.classList.toggle('ativo', on); x.setAttribute('aria-pressed', on); });
      desenhar(true);
    });
  });
  desenhar(true);
})();

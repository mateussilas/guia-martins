// Comum a todas as páginas: tema, topo, horário de Martins e app instalável.
(function () {
  var root = document.documentElement;
  var meta = document.getElementById('theme-color');

  function setTema(t, salvar) {
    root.dataset.theme = t;
    if (meta) meta.content = t === 'dark' ? '#0F1C17' : '#F5F0E6';
    if (salvar) { try { localStorage.setItem('tema', t); } catch (e) {} }
    document.dispatchEvent(new CustomEvent('tema', { detail: t }));
  }
  document.querySelectorAll('.tema').forEach(function (b) {
    b.addEventListener('click', function () { setTema(root.dataset.theme === 'dark' ? 'light' : 'dark', true); });
  });

  // menu do celular
  var menu = document.getElementById('menu'), abrir = document.querySelector('.btn-menu');
  if (menu && abrir && menu.showModal) {
    abrir.addEventListener('click', function () { menu.showModal(); abrir.setAttribute('aria-expanded', 'true'); });
    menu.addEventListener('close', function () { abrir.setAttribute('aria-expanded', 'false'); });
    menu.addEventListener('click', function (e) {
      if (e.target === menu || e.target.closest('[data-fechar-menu]')) menu.close();
      else if (e.target.closest('a')) setTimeout(function () { if (menu.open) menu.close(); }, 0);
    });
  }

  var topo = document.querySelector('.topo');
  if (topo) {
    var onScroll = function () { topo.classList.toggle('rolou', window.scrollY > 4); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Horário de Martins (America/Fortaleza, UTC-3), independente do aparelho de quem visita.
  var DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  var NOME = { dom: 'domingo', seg: 'segunda', ter: 'terça', qua: 'quarta', qui: 'quinta', sex: 'sexta', sab: 'sábado' };
  function agora() {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Fortaleza', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    return { dia: wd, min: (parseInt(p.hour, 10) % 24) * 60 + parseInt(p.minute, 10) };
  }
  function mins(s) { var a = String(s || '').split(':'); return (+a[0] || 0) * 60 + (+a[1] || 0); }
  function faixas(h, dia) { // faixas [ini, fim] em minutos para o dia (fim pode passar de 1440)
    var out = [];
    (h || []).forEach(function (x) {
      if ((x.dias || []).indexOf(DIAS[dia]) < 0) return;
      var a = mins(x.abre), f = mins(x.fecha);
      if (f <= a) f += 1440;
      out.push([a, f]);
    });
    return out.sort(function (a, b) { return a[0] - b[0]; });
  }
  function hhmm(m) { m = m % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function status(h, h24) {
    if (h24) return { aberto: true, txt: 'Aberto agora', sub: 'aberto 24 horas' };
    if (!h || !h.length) return null;
    var n = agora();
    var hoje = faixas(h, n.dia), ontem = faixas(h, (n.dia + 6) % 7);
    for (var i = 0; i < ontem.length; i++) if (ontem[i][1] > 1440 && n.min < ontem[i][1] - 1440) return { aberto: true, txt: 'Aberto agora', sub: 'fecha às ' + hhmm(ontem[i][1]) };
    for (var j = 0; j < hoje.length; j++) if (n.min >= hoje[j][0] && n.min < hoje[j][1]) return { aberto: true, txt: 'Aberto agora', sub: 'fecha às ' + hhmm(hoje[j][1]) };
    for (var k = 0; k < hoje.length; k++) if (hoje[k][0] > n.min) return { aberto: false, txt: 'Fechado', sub: 'abre hoje às ' + hhmm(hoje[k][0]) };
    for (var d = 1; d <= 7; d++) {
      var f = faixas(h, (n.dia + d) % 7);
      if (f.length) return { aberto: false, txt: 'Fechado', sub: 'abre ' + (d === 1 ? 'amanhã' : NOME[DIAS[(n.dia + d) % 7]]) + ' às ' + hhmm(f[0][0]) };
    }
    return { aberto: false, txt: 'Fechado', sub: '' };
  }
  window.GM = { status: status, agora: agora, DIAS: DIAS };
  // teclado do celular aberto: as barras fixas de baixo saem da frente dos campos
  var campo = function (el) { return el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|file)$/.test(el.type))); };
  document.addEventListener('focusin', function (e) { if (campo(e.target)) root.classList.add('teclado'); });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!campo(document.activeElement)) root.classList.remove('teclado'); }, 60); });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
})();

// "Onde estou" nos mapas: mostra a posição da pessoa junto do local.
// A localização fica só no aparelho: não é guardada nem enviada a lugar nenhum.
(function () {
  var MARTINS = [-6.0862, -37.91];
  function km(a, b) {
    var R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
    var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function dist(k) {
    if (k < 1) return Math.max(10, Math.round(k * 1000 / 10) * 10) + ' m';
    return (k < 10 ? k.toFixed(1).replace('.', ',') : Math.round(k)) + ' km';
  }
  var ICONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/><circle cx="12" cy="12" r="7"/></svg>';

  // alvo: [lat, lng] do local da página, ou nada no mapa geral
  window.GM = window.GM || {};
  window.GM.ondeEstou = function (mapa, alvo) {
    if (!window.L || !mapa || !('geolocation' in navigator)) return;
    var caixa = mapa.getContainer();
    var aviso = document.createElement('div');
    aviso.className = 'onde-aviso';
    aviso.setAttribute('role', 'status');
    aviso.setAttribute('aria-live', 'polite');
    aviso.hidden = true;
    caixa.appendChild(aviso);
    L.DomEvent.disableClickPropagation(aviso);
    var tAviso = 0;
    function avisar(txt, some) {
      clearTimeout(tAviso);
      aviso.textContent = txt; aviso.hidden = !txt;
      if (some) tAviso = setTimeout(function () { aviso.hidden = true; }, 6000);
    }

    var eu = null, raio = null, vigia = null, ligado = false, primeira = true, bt = null;
    // quieto: usado pela rota (sem avisos nem zoom automático, quem desenha a rota cuida disso)
    var quieto = false, ultima = null, espera = [], ouvintes = [];
    function desligar() {
      ligado = false; quieto = false; ultima = null;
      if (vigia !== null) navigator.geolocation.clearWatch(vigia);
      vigia = null;
      if (eu) mapa.removeLayer(eu);
      if (raio) mapa.removeLayer(raio);
      eu = raio = null;
      bt.classList.remove('ativo', 'buscando');
      bt.setAttribute('aria-pressed', 'false');
      avisar('');
    }
    function posicao(p) {
      if (!ligado) return;
      var aqui = [p.coords.latitude, p.coords.longitude];
      ultima = { lat: aqui[0], lng: aqui[1], precisao: p.coords.accuracy };
      bt.classList.remove('buscando');
      if (!eu) {
        raio = L.circle(aqui, { radius: p.coords.accuracy, className: 'onde-raio', interactive: false }).addTo(mapa);
        eu = L.marker(aqui, { icon: L.divIcon({ html: '<span class="onde-ponto"></span>', className: '', iconSize: [0, 0] }), interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(mapa);
      } else { eu.setLatLng(aqui); raio.setLatLng(aqui).setRadius(p.coords.accuracy); }
      var pend = espera; espera = [];
      pend.forEach(function (x) { x.ok(ultima); });
      ouvintes.forEach(function (f) { try { f(ultima); } catch (e) {} });
      if (quieto) { primeira = false; return; }
      var ref = alvo || MARTINS, k = km(aqui, ref);
      if (alvo) {
        avisar(k > 60 ? 'Você está a ' + dist(k) + ' daqui. Use "Como chegar" para ver a rota.' : 'Você está a ' + dist(k) + ' daqui, em linha reta.');
      } else {
        avisar(k > 30 ? 'Você está a ' + dist(k) + ' de Martins.' : 'O ponto azul é você.');
      }
      if (primeira) {
        primeira = false;
        if (k <= 60) {
          if (alvo) mapa.fitBounds([aqui, alvo], { padding: [56, 56], maxZoom: 17 });
          else mapa.setView(aqui, Math.max(mapa.getZoom(), 16));
        }
      }
    }
    function erro(e) {
      if (!ligado) return;
      var negado = e && e.code === 1;
      var eraQuieto = quieto, pend = espera; espera = [];
      desligar();
      pend.forEach(function (x) { x.falha(negado ? 'negado' : 'falhou'); });
      if (!eraQuieto) avisar(negado ? 'A localização está bloqueada. Para usar, permita a localização para este site no navegador.' : 'Não foi possível achar sua localização agora. Tente de novo em um lugar aberto.', true);
    }

    var Ctrl = L.Control.extend({
      options: { position: 'topleft' },
      onAdd: function () {
        var div = L.DomUtil.create('div', 'leaflet-bar onde-ctrl');
        bt = L.DomUtil.create('button', 'onde-bt', div);
        bt.type = 'button';
        bt.innerHTML = ICONE;
        bt.title = 'Mostrar onde estou';
        bt.setAttribute('aria-label', 'Mostrar onde estou');
        bt.setAttribute('aria-pressed', 'false');
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.on(bt, 'click', function () {
          if (ligado && !quieto) { desligar(); return; }
          if (ligado) { quieto = false; return; }
          iniciar();
        });
        return div;
      }
    });
    function iniciar() {
      ligado = true; primeira = true;
      bt.classList.add('ativo', 'buscando');
      bt.setAttribute('aria-pressed', 'true');
      if (!quieto) avisar('Procurando sua localização…');
      vigia = navigator.geolocation.watchPosition(posicao, erro, { enableHighAccuracy: true, timeout: 20000, maximumAge: 15000 });
    }
    mapa.addControl(new Ctrl());
    // usado pela rota: pede a localização e devolve a primeira posição
    return {
      ligar: function (opc) {
        return new Promise(function (ok, falha) {
          if (ligado && ultima) { ok(ultima); return; }
          espera.push({ ok: ok, falha: falha });
          if (!ligado) { quieto = !!(opc && opc.quieto); iniciar(); }
        });
      },
      aoMover: function (f) { ouvintes.push(f); },
      ultima: function () { return ultima; }
    };
  };
})();

// Métricas: só somas por dia (visitas, páginas vistas, cliques). Sem cookies, sem guardar quem é a pessoa.
// No painel dá para marcar "não contar as minhas visitas" neste aparelho.
(function () {
  window.GM = window.GM || {};
  window.GM.m = function () {};
  var nao = false;
  try { nao = localStorage.getItem('gm_nao_contar') === '1'; } catch (e) {}
  if (nao || navigator.webdriver || (location.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname))) return;
  var pag = location.pathname;
  function enviar(d) {
    var s = JSON.stringify(d);
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/m', s)) return; } catch (e) {}
    try { fetch('/api/m', { method: 'POST', body: s, keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (e) {}
  }
  // visita nova = primeira página aberta nesta aba; "u" = primeira vez nesta página durante a visita
  var nova = false, unica = false;
  try {
    if (!sessionStorage.getItem('gm_v')) { sessionStorage.setItem('gm_v', '1'); nova = true; }
    var vistas = (sessionStorage.getItem('gm_p') || '').split('|');
    if (vistas.indexOf(pag) < 0) { unica = true; vistas.push(pag); sessionStorage.setItem('gm_p', vistas.slice(-60).join('|')); }
  } catch (e) { nova = true; unica = true; }
  var ref = '';
  try { if (document.referrer) { var r = new URL(document.referrer); if (r.host !== location.host) ref = r.hostname; } } catch (e) {}
  var q = new URLSearchParams(location.search);
  enviar({ t: 'pv', p: pag, n: nova ? 1 : 0, u: unica ? 1 : 0, r: ref, s: q.get('utm_source') || q.get('origem') || '' });

  window.GM.m = function (acao, alvo) { enviar({ t: 'c', p: pag, a: acao, x: alvo || '' }); };
  var ultimaBusca = '';
  window.GM.busca = function (termo) {
    termo = String(termo || '').trim().toLowerCase();
    if (termo.length < 2 || termo === ultimaBusca) return;
    ultimaBusca = termo; enviar({ t: 'b', p: pag, q: termo.slice(0, 40) });
  };

  var CONTATO = /wa\.me\/5584921873347/;
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[href], [data-compartilhar], [data-copiar]');
    if (!el) return;
    if (el.hasAttribute('data-compartilhar')) return window.GM.m('compartilhar');
    if (el.hasAttribute('data-copiar')) return window.GM.m('copiar_endereco');
    var h = el.getAttribute('href') || '';
    if (CONTATO.test(h)) return window.GM.m('contato_guia');
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h)) return window.GM.m('whatsapp');
    if (/^tel:/.test(h)) return window.GM.m('ligar');
    if (/instagram\.com/.test(h)) return window.GM.m('instagram');
    if (/^\/mapa\/\?destino=/.test(h)) return window.GM.m('rota', decodeURIComponent(h.split('destino=')[1] || ''));
    if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|maps\.google/.test(h)) return window.GM.m('rota_google');
    if (/^https?:\/\//.test(h)) { try { if (new URL(h).host !== location.host) window.GM.m('site_externo'); } catch (er) {} }
  }, true);
})();

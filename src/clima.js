// Tempo em Martins: preenche os blocos [data-clima] com /api/clima.
// Sem biblioteca. Se o serviço falhar, os blocos continuam escondidos.
(function () {
  'use strict';
  var alvos = document.querySelectorAll('[data-clima]');
  if (!alvos.length || !window.fetch) return;

  var ICO = {
    sol: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    lua: '<path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1z"/>',
    solnuvem: '<path d="M8.5 6.2V4.4M3.9 9.6H2.4M5.2 6.3L4 5.1M12.9 6.3l1.2-1.2"/><path d="M5.4 12.4a3.6 3.6 0 0 1 6.5-3.1"/><path d="M8.6 19.5h9.2a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6 1.3 3 3 0 0 0 .1 5.9z"/>',
    nuvem: '<path d="M7.4 18.8h10.2a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.5 3.3 3.3 0 0 0 .2 6.5z"/>',
    neblina: '<path d="M7.4 13.8h10.2a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.5"/><path d="M4 17h16M6 20.5h12"/>',
    chuva: '<path d="M7.4 15.2h10.2a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.5 3.3 3.3 0 0 0 .2 6.5z"/><path d="M8.5 18l-1 2.6M12.5 18l-1 2.6M16.5 18l-1 2.6"/>',
    trovoada: '<path d="M7.4 15.2h10.2a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8 1.5 3.3 3.3 0 0 0 .2 6.5z"/><path d="M12.8 15.4l-2 3.4h3l-2 3.4"/>',
    nascer: '<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4v5M9.5 6.5L12 4l2.5 2.5M4.6 12.4l1.3.8M19.4 12.4l-1.3.8"/>',
    por: '<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4v5M9.5 6.5L12 9l2.5-2.5M4.6 12.4l1.3.8M19.4 12.4l-1.3.8"/>'
  };
  var svg = function (n) { return '<svg class="tm-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICO[n] + '</svg>'; };

  // códigos de tempo da OMM usados pelo Open-Meteo
  function tempo(c, dia) {
    if (c === 0) return [dia === false ? 'lua' : 'sol', 'Céu limpo'];
    if (c === 1) return [dia === false ? 'lua' : 'sol', dia === false ? 'Poucas nuvens' : 'Predomínio de sol'];
    if (c === 2) return ['solnuvem', 'Parcialmente nublado'];
    if (c === 3) return ['nuvem', 'Nublado'];
    if (c === 45 || c === 48) return ['neblina', 'Neblina'];
    if (c >= 51 && c <= 57) return ['chuva', 'Garoa'];
    if (c === 61 || c === 80) return ['chuva', 'Chuva fraca'];
    if (c === 65 || c === 82) return ['chuva', 'Chuva forte'];
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return ['chuva', 'Chuva'];
    if (c >= 95) return ['trovoada', 'Trovoada'];
    if (c >= 71 && c <= 86) return ['chuva', 'Chuva'];
    return ['nuvem', 'Nublado'];
  }

  var SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  function nomeDia(iso, i) {
    if (i === 0) return 'Hoje';
    if (i === 1) return 'Amanhã';
    var p = iso.split('-');
    return SEM[new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
  }
  function agoraHM() {
    try { return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Fortaleza' }).format(new Date()); }
    catch (e) { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  }
  var hm = function (s) { return s ? s.replace(':', 'h') : ''; };
  var grau = function (n) { return n === null || n === undefined ? '–' : n + '°'; };

  // próximo evento do sol: pôr do sol de hoje, ou nascer de amanhã
  function proxSol(d) {
    var h = agoraHM(), hoje = d.dias[0], am = d.dias[1];
    if (hoje && hoje.nascer && h < hoje.nascer) return { t: 'nascer', txt: 'Nascer do sol às ' + hm(hoje.nascer) };
    if (hoje && hoje.por && h < hoje.por) return { t: 'por', txt: 'Pôr do sol às ' + hm(hoje.por) };
    if (am && am.nascer) return { t: 'nascer', txt: 'Nascer do sol amanhã às ' + hm(am.nascer) };
    return null;
  }

  function linha(el, d) {
    var a = d.agora, tp = tempo(a.codigo, a.dia), s = proxSol(d);
    el.innerHTML = svg(tp[0]) + '<span><strong>' + grau(a.temp) + ' agora em Martins</strong> · ' + tp[1] + (s ? ' · ' + s.txt : '') + '</span>';
  }

  function previsao(el, d) {
    var a = d.agora, tp = tempo(a.codigo, a.dia), hoje = d.dias[0] || {};
    var dias = d.dias.map(function (x, i) {
      var t = tempo(x.codigo, true);
      return '<li><span class="tm-dia">' + nomeDia(x.data, i) + '</span>' + svg(t[0]) +
        '<span class="tm-mm"><b>' + grau(x.max) + '</b> ' + grau(x.min) + '</span>' +
        '<span class="tm-chuva">' + (x.chuva ? 'Chuva ' + x.chuva + '%' : 'Sem chuva') + '</span>' +
        '<span class="sr">' + t[1] + '</span></li>';
    }).join('');
    el.innerHTML =
      '<div class="tm-agora">' +
        '<p class="tm-rotulo">Tempo em Martins agora</p>' +
        '<div class="tm-grande">' + svg(tp[0]) + '<span class="tm-temp">' + grau(a.temp) + '</span><span class="tm-desc">' + tp[1] + '<small>Sensação de ' + grau(a.sensacao) + ' · umidade ' + (a.umidade === null ? '–' : a.umidade + '%') + ' · vento ' + (a.vento === null ? '–' : a.vento + ' km/h') + '</small></span></div>' +
        '<p class="tm-sol"><span>' + svg('nascer') + 'Nascer do sol <b>' + hm(hoje.nascer) + '</b></span><span>' + svg('por') + 'Pôr do sol <b>' + hm(hoje.por) + '</b></span></p>' +
      '</div>' +
      '<ul class="tm-dias" aria-label="Previsão para os próximos dias">' + dias + '</ul>' +
      '<p class="tm-fonte">Previsão <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · atualizada às ' + hm(a.hora || '') + '</p>';
  }

  function cartao(el, d) {
    var a = d.agora, tp = tempo(a.codigo, a.dia), hoje = d.dias[0] || {};
    el.innerHTML = '<h3>Tempo na serra</h3>' +
      '<div class="tm-grande tm-medio">' + svg(tp[0]) + '<span class="tm-temp">' + grau(a.temp) + '</span><span class="tm-desc">' + tp[1] + '<small>Hoje: máxima ' + grau(hoje.max) + ', mínima ' + grau(hoje.min) + (hoje.chuva ? ' · chuva ' + hoje.chuva + '%' : '') + '</small></span></div>' +
      '<p class="tm-sol"><span>' + svg('nascer') + 'Nascer do sol <b>' + hm(hoje.nascer) + '</b></span><span>' + svg('por') + 'Pôr do sol <b>' + hm(hoje.por) + '</b></span></p>' +
      '<p class="tm-fonte">Previsão <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · atualizada às ' + hm(a.hora || '') + '</p>';
  }

  function pintar(d) {
    if (!d || !d.agora || !d.dias || !d.dias.length) return;
    Array.prototype.forEach.call(alvos, function (el) {
      var m = el.getAttribute('data-clima');
      try {
        if (m === 'linha') linha(el, d);
        else if (m === 'previsao') previsao(el, d);
        else if (m === 'cartao') cartao(el, d);
        el.hidden = false;
      } catch (e) { /* deixa escondido */ }
    });
  }

  var CH = 'gm_clima';
  try {
    var c = JSON.parse(sessionStorage.getItem(CH) || 'null');
    if (c && Date.now() - c.em < 10 * 60 * 1000) { pintar(c.d); return; }
  } catch (e) { /* sem armazenamento */ }
  fetch('/api/clima').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || d.erro) return;
    try { sessionStorage.setItem(CH, JSON.stringify({ em: Date.now(), d: d })); } catch (e) { /* ok */ }
    pintar(d);
  }).catch(function () { /* fica escondido */ });
})();

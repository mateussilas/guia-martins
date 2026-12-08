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

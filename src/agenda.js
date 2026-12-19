// Agenda: esconde o que já terminou (o site só é reconstruído quando algo é publicado)
// e abre o cartaz do evento em tela cheia.
(function () {
  'use strict';
  var agora;
  try {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    var v = {}; p.forEach(function (x) { v[x.type] = x.value; });
    agora = v.year + '-' + v.month + '-' + v.day + 'T' + (v.hour === '24' ? '00' : v.hour) + ':' + v.minute;
  } catch (e) { return; }
  var evs = document.querySelectorAll('.ev[data-fim]');
  Array.prototype.forEach.call(evs, function (li) { if (li.getAttribute('data-fim') < agora) li.hidden = true; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-mes]'), function (m) {
    if (!m.querySelector('.ev:not([hidden])')) m.hidden = true;
  });
  var vazio = document.getElementById('ev-vazio');
  if (vazio && evs.length && !document.querySelector('.ev-lista .ev:not([hidden])')) vazio.hidden = false;
  var sec = document.getElementById('agenda');
  if (sec && !sec.querySelector('.ev:not([hidden])')) sec.hidden = true;

  var dlg = document.getElementById('ev-dlg');
  if (dlg && dlg.showModal) {
    var im = dlg.querySelector('img');
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cartaz]');
      if (b) { im.src = b.getAttribute('data-cartaz'); dlg.showModal(); return; }
      if (e.target === dlg || e.target.closest('[data-fechar]')) dlg.close();
    });
  }
})();

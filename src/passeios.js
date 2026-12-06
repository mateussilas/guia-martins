// Passeios: selos de aberto/fechado e filtros da lista.
(function () {
  var el = document.getElementById('dados-pontos');
  if (!el) return;
  var dados = JSON.parse(el.textContent), porSlug = {};
  dados.forEach(function (p) { p._st = window.GM.status(p.h, p.h24); porSlug[p.slug] = p; });

  document.querySelectorAll('.cartao-item[data-tipo]').forEach(function (li) {
    var p = porSlug[li.dataset.slug], selo = li.querySelector('[data-status]');
    if (!p || !p._st || !selo) return;
    selo.hidden = false;
    selo.textContent = p._st.aberto ? (p.h24 ? 'Acesso livre' : 'Aberto agora') : 'Fechado';
    selo.classList.toggle('fechado', !p._st.aberto);
  });

  var pilulas = document.querySelectorAll('.pilula[data-tipo]');
  if (!pilulas.length) return;
  var itens = Array.prototype.slice.call(document.querySelectorAll('#grade .cartao-item'));
  var estado = { tipo: 'todos', abertos: false, gratis: false };
  var q = new URLSearchParams(location.search).get('tipo');
  if (q && document.querySelector('.pilula[data-tipo="' + q + '"]')) estado.tipo = q;
  var ab = document.getElementById('abertos'), gr = document.getElementById('gratis');

  function atualizar() {
    var n = 0;
    itens.forEach(function (li) {
      var p = porSlug[li.dataset.slug];
      var ok = (estado.tipo === 'todos' || li.dataset.tipo === estado.tipo) &&
        (!estado.abertos || (p && p._st && p._st.aberto)) &&
        (!estado.gratis || li.dataset.gratis === '1');
      li.hidden = !ok; if (ok) n++;
    });
    document.getElementById('contagem').textContent = n;
    document.getElementById('vazio').hidden = n > 0;
    document.getElementById('grade').hidden = n === 0;
    pilulas.forEach(function (b) { var on = b.dataset.tipo === estado.tipo; b.classList.toggle('ativo', on); b.setAttribute('aria-pressed', on); });
    history.replaceState(null, '', location.pathname + (estado.tipo !== 'todos' ? '?tipo=' + estado.tipo : ''));
  }
  pilulas.forEach(function (b) { b.addEventListener('click', function () { estado.tipo = b.dataset.tipo; atualizar(); }); });
  ab.addEventListener('click', function () { estado.abertos = !estado.abertos; ab.setAttribute('aria-checked', estado.abertos); atualizar(); });
  gr.addEventListener('click', function () { estado.gratis = !estado.gratis; gr.setAttribute('aria-checked', estado.gratis); atualizar(); });
  document.getElementById('limpar').addEventListener('click', function () {
    estado = { tipo: 'todos', abertos: false, gratis: false };
    ab.setAttribute('aria-checked', 'false'); gr.setAttribute('aria-checked', 'false'); atualizar();
  });
  atualizar();
})();

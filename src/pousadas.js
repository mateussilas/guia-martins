// Pousadas: filtros por tipo de hospedagem e por estrutura.
(function () {
  var grade = document.getElementById('pz-grade');
  if (!grade) return;
  var itens = Array.prototype.slice.call(grade.querySelectorAll('.pz-item'));
  var tipos = Array.prototype.slice.call(document.querySelectorAll('[data-pz-tipo]'));
  var coms = Array.prototype.slice.call(document.querySelectorAll('[data-pz-com]'));
  var vazio = document.getElementById('pz-vazio'), cont = document.getElementById('pz-contagem');
  var estado = { tipo: 'todos', com: [] };
  function atualizar() {
    var n = 0;
    itens.forEach(function (li) {
      var tem = ' ' + li.dataset.com + ' ';
      var ok = (estado.tipo === 'todos' || li.dataset.tipo === estado.tipo) && estado.com.every(function (c) { return tem.indexOf(' ' + c + ' ') >= 0; });
      li.hidden = !ok; if (ok) n++;
    });
    cont.textContent = n;
    grade.hidden = n === 0;
    vazio.hidden = n > 0;
    if (!n && !vazio.firstChild) {
      vazio.innerHTML = '<p>Nenhuma hospedagem com esses filtros.</p><button type="button" class="btn btn-pri">Ver todas</button>';
      vazio.querySelector('button').addEventListener('click', function () { estado = { tipo: 'todos', com: [] }; marcar(); atualizar(); });
    }
  }
  function marcar() {
    tipos.forEach(function (b) { var on = b.dataset.pzTipo === estado.tipo; b.classList.toggle('ativo', on); b.setAttribute('aria-pressed', on); });
    coms.forEach(function (b) { b.setAttribute('aria-pressed', estado.com.indexOf(b.dataset.pzCom) >= 0); });
  }
  tipos.forEach(function (b) { b.addEventListener('click', function () { estado.tipo = b.dataset.pzTipo; marcar(); atualizar(); }); });
  coms.forEach(function (b) {
    b.addEventListener('click', function () {
      var c = b.dataset.pzCom, i = estado.com.indexOf(c);
      if (i >= 0) estado.com.splice(i, 1); else estado.com.push(c);
      marcar(); atualizar();
    });
  });
})();

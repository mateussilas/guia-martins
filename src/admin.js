// Moderação de comentários das avaliações.
(function () {
  var senha = '';
  try { senha = sessionStorage.getItem('adm') || ''; } catch (e) {}
  var st = 'pendente';
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var $ = function (id) { return document.getElementById(id); };
  function api(method, body) {
    return fetch('/api/admin' + (method === 'GET' ? '?status=' + st : ''), { method: method, headers: { 'x-senha': senha, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); });
  }
  function carregar() {
    api('GET').then(function (x) {
      if (x.s === 401) { $('painel').hidden = true; $('entrar').hidden = false; $('msg-entrar').textContent = 'Senha incorreta.'; return; }
      if (x.s !== 200) { $('info').textContent = 'O banco de avaliações ainda não está ligado.'; return; }
      $('entrar').hidden = true; $('painel').hidden = false;
      var itens = x.j.itens;
      $('info').textContent = itens.length ? itens.length + (st === 'pendente' ? ' comentário(s) aguardando.' : ' comentário(s) aprovados.') : (st === 'pendente' ? 'Nenhum comentário aguardando.' : 'Nenhum comentário aprovado ainda.');
      $('lista-admin').innerHTML = itens.map(function (c) {
        return '<li class="av-com" data-id="' + c.id + '"><div class="av-com-topo"><b>' + esc(c.nome || 'Visitante') + ' · ' + c.nota + ' estrela(s)</b><a href="/' + esc(c.alvo) + '/" target="_blank" rel="noopener">' + esc(c.alvo) + '</a></div><p>' + esc(c.texto) + '</p><span class="av-data">' + new Date(c.criado).toLocaleString('pt-BR') + '</span>' +
          '<div class="av-acoes">' + (st === 'pendente' ? '<button class="btn btn-pri" data-a="aprovar">Aprovar</button><button class="btn btn-sec" data-a="ocultar">Não publicar</button>' : '<button class="btn btn-sec" data-a="ocultar">Retirar do site</button>') + '<button class="btn btn-sec" data-a="apagar">Apagar nota e comentário</button></div></li>';
      }).join('');
    });
  }
  $('lista-admin').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    var li = b.closest('li'), a = b.dataset.a;
    if (a === 'apagar' && !b.dataset.ok) { b.dataset.ok = '1'; b.textContent = 'Confirmar: apagar de vez'; return; }
    b.disabled = true;
    api('POST', { id: +li.dataset.id, acao: a }).then(function () { carregar(); });
  });
  document.querySelectorAll('[data-st]').forEach(function (b) {
    b.addEventListener('click', function () { st = b.dataset.st; document.querySelectorAll('[data-st]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); carregar(); });
  });
  $('entrar').addEventListener('submit', function (e) {
    e.preventDefault(); senha = $('senha').value;
    try { sessionStorage.setItem('adm', senha); } catch (er) {}
    carregar();
  });
  if (senha) carregar();
})();

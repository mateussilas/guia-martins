// Avaliações: estrelas nos cards, resumo e formulário na página de cada lugar.
(function () {
  var API = '/api/avaliacoes';
  var fmt = function (n) { return String(n).replace('.', ','); };
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8z"/></svg>';
  function estrelas(media, cls) {
    var h = '<span class="estrelas ' + (cls || '') + '" aria-hidden="true">';
    for (var i = 1; i <= 5; i++) {
      var f = Math.max(0, Math.min(1, media - (i - 1)));
      h += '<span class="estrela"><span class="estrela-cheia" style="width:' + Math.round(f * 100) + '%">' + STAR + '</span>' + STAR + '</span>';
    }
    return h + '</span>';
  }
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  // ---- notas nos cards ----
  var cards = document.querySelectorAll('.cartao-item');
  if (cards.length) {
    fetch(API + '?resumo=1').then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
      if (!res) return;
      cards.forEach(function (li) {
        var alvo = (li.dataset.tipo ? 'passeios/' : 'lugar/') + li.dataset.slug, a = res[alvo];
        if (!a || !a.total) return;
        var nome = li.querySelector('.cartao-nome'), velha = li.querySelector('.cartao-nota'), info = li.querySelector('.cartao-info');
        var s = document.createElement('span');
        s.className = 'cartao-nota';
        s.innerHTML = STAR + '<b>' + fmt(a.media) + '</b> (' + a.total + ')';
        s.setAttribute('aria-label', 'Nota ' + fmt(a.media) + ' de 5, ' + a.total + (a.total === 1 ? ' avaliação' : ' avaliações'));
        if (velha) velha.replaceWith(s); else if (info) info.insertBefore(s, info.firstChild); else if (nome) nome.insertAdjacentElement('afterend', s);
      });
    }).catch(function () {});
  }

  // ---- página do lugar ----
  var sec = document.getElementById('avaliacoes');
  if (!sec) return;
  var alvo = sec.dataset.alvo, linha = document.getElementById('nota-linha');
  var chaveLocal = 'avaliou:' + alvo + ':' + new Date().toISOString().slice(0, 7);
  var jaAvaliou = false;
  try { jaAvaliou = !!localStorage.getItem(chaveLocal); } catch (e) {}

  function render(d) {
    sec.hidden = false;
    var resumo = sec.querySelector('.av-resumo'), lista = sec.querySelector('.av-lista');
    var ex = sec.dataset.exemplo ? sec.dataset.exemplo.split('|') : null;
    if (d.total) document.querySelectorAll('[data-nota-exemplo]').forEach(function (e) { e.hidden = true; });
    if (!d.total) {
      resumo.innerHTML = (ex ? '<div class="av-media av-exemplo"><span class="av-num">' + ex[0] + '</span>' + estrelas(+ex[0].replace(',', '.'), 'grandes') +
        '<span class="av-total">Nota de exemplo, só para demonstração</span></div>' : '') +
        '<p class="av-vazio">' + (ex ? 'Ainda não há avaliações reais.' : 'Ainda não há avaliações.') + ' Seja a primeira pessoa a avaliar.</p>';
    } else {
      var barras = '';
      for (var i = 5; i >= 1; i--) {
        var n = d.distribuicao[i - 1], p = d.total ? Math.round(n / d.total * 100) : 0;
        barras += '<div class="av-barra"><span>' + i + '</span><span class="av-trilho"><span style="width:' + p + '%"></span></span><span class="av-n">' + n + '</span></div>';
      }
      resumo.innerHTML = '<div class="av-media"><span class="av-num">' + fmt(d.media) + '</span>' + estrelas(d.media, 'grandes') +
        '<span class="av-total">' + d.total + (d.total === 1 ? ' avaliação' : ' avaliações') + '</span></div><div class="av-barras" aria-hidden="true">' + barras + '</div>';
      if (linha) {
        linha.hidden = false;
        linha.innerHTML = estrelas(d.media) + '<b>' + fmt(d.media) + '</b><span>(' + d.total + (d.total === 1 ? ' avaliação' : ' avaliações') + ')</span>';
        linha.setAttribute('aria-label', 'Nota ' + fmt(d.media) + ' de 5, ver avaliações');
      }
    }
    lista.innerHTML = (d.comentarios || []).map(function (c) {
      var data = new Date(c.criado).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      return '<li class="av-com"><div class="av-com-topo"><b>' + esc(c.nome || 'Visitante') + '</b>' + estrelas(c.nota) + '</div><p>' + esc(c.texto) + '</p><span class="av-data">' + esc(data) + '</span></li>';
    }).join('');
    var bt = sec.querySelector('[data-avaliar]');
    if (jaAvaliou) { bt.disabled = true; bt.textContent = 'Você já avaliou este mês'; }
  }
  function carregar() {
    fetch(API + '?alvo=' + encodeURIComponent(alvo), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) render(d); }).catch(function () {});
  }
  carregar();

  // ---- formulário ----
  var dlg = document.getElementById('avaliar'), form = dlg.querySelector('form'), msg = dlg.querySelector('.av-msg');
  var rotulos = ['', 'Péssimo', 'Ruim', 'Regular', 'Bom', 'Excelente'], rot = dlg.querySelector('.av-rotulo');
  sec.querySelector('[data-avaliar]').addEventListener('click', function () { msg.textContent = ''; dlg.showModal(); });
  dlg.querySelectorAll('[data-fechar]').forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
  form.querySelectorAll('input[name=nota]').forEach(function (r) {
    r.addEventListener('change', function () { rot.textContent = rotulos[+r.value]; if (msg.textContent === 'Escolha de 1 a 5 estrelas.') msg.textContent = ''; });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(form), nota = +fd.get('nota');
    if (!nota) { msg.textContent = 'Escolha de 1 a 5 estrelas.'; return; }
    var bt = form.querySelector('[type=submit]'); bt.disabled = true; msg.textContent = 'Enviando…';
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ alvo: alvo, nota: nota, nome: fd.get('nome'), texto: fd.get('texto'), site: fd.get('site') }) })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        bt.disabled = false;
        if (x.s === 200) {
          try { localStorage.setItem(chaveLocal, '1'); } catch (e) {}
          jaAvaliou = true;
          form.hidden = true;
          dlg.querySelector('.av-obrigado').hidden = false;
          dlg.querySelector('.av-obrigado p').textContent = x.j.moderacao ? 'Sua nota já está valendo. O comentário aparece aqui depois de aprovado.' : 'Sua nota já está valendo.';
          carregar();
        } else if (x.s === 409) { msg.textContent = 'Você já avaliou este lugar este mês.'; }
        else if (x.s === 429) { msg.textContent = 'Muitas avaliações seguidas deste aparelho. Tente de novo mais tarde.'; }
        else { msg.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.'; }
      }).catch(function () { bt.disabled = false; msg.textContent = 'Sem conexão. Tente de novo quando o sinal voltar.'; });
  });
})();

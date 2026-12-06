// Gera o site estático em dist/ a partir de content/ e public/.
// Rode com: npm run build
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as PS from './passeios.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIST = path.join(ROOT, 'dist');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const DISHES = rd('scripts/dishes.json');
const SITE = rd('content/config/site.json');
const CATCFG = rd('content/config/categorias.json');
const VERSION = Date.now().toString(36);

// ---------- categorias ----------
const CATS = [
  { id: 'regional', label: 'Regional', prato: 'Carne de sol com macaxeira', frase: 'comida regional', cor: '#C9D8B4', tipo: 'Restaurant' },
  { id: 'pizza', label: 'Pizza', prato: 'Pizza de carne de sol com nata', frase: 'pizza', cor: '#F0CBAA', tipo: 'Restaurant' },
  { id: 'burger', label: 'Burger', prato: 'Smash da serra', frase: 'hambúrguer', cor: '#F2D77F', tipo: 'Restaurant' },
  { id: 'cafe', label: 'Café', prato: 'Café coado e tapioca', frase: 'café', cor: '#DCC7AE', tipo: 'CafeOrCoffeeShop' },
  { id: 'doces', label: 'Doces', prato: 'Sorvete de cajá e tapioca', frase: 'doces e sorvetes', cor: '#EDC6D5', tipo: 'IceCreamShop' },
  { id: 'petiscos', label: 'Petiscos', prato: 'Bolinho de macaxeira', frase: 'petiscos', cor: '#B3D3C3', tipo: 'BarOrPub' },
  { id: 'pousada', label: 'Hospedagem', prato: 'Pousadas, hotéis e casas', frase: 'hospedagem', cor: '#F2DEA3', tipo: 'LodgingBusiness' }
];
const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
const catFoto = Object.fromEntries((CATCFG.categorias || []).map((c) => [c.id, c.foto || '']));
const LABEL_CAT = { regional: 'Comida regional', pizza: 'Pizzaria', burger: 'Hamburgueria', cafe: 'Café', doces: 'Doces e sorvetes', petiscos: 'Bar e petiscos', pousada: 'Hospedagem' };
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const DIAS_NOME = { dom: 'Domingo', seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', sab: 'Sábado' };

// ---------- utilidades ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const brl = (v) => 'R$\u00a0' + new Intl.NumberFormat('pt-BR', { minimumFractionDigits: Number.isInteger(+v) ? 0 : 2, maximumFractionDigits: 2 }).format(+v || 0);
const dish = (k, cls = '') => (DISHES[k] || DISHES.todos).replace('<svg ', `<svg class="dish ${cls}" `);
const write = (rel, data) => { const f = path.join(DIST, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const slugOf = (f) => path.basename(f, '.json').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wa = (n, msg) => n ? `https://wa.me/${String(n).replace(/\D/g, '')}?text=${encodeURIComponent(msg)}` : '';
const ICON = {
  sol: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  lua: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  busca: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  voltar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  prox: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  fechar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.8A8 8 0 1 1 21 12z"/></svg>',
  rota: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l18-8-8 18-2-8-8-2z"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  insta: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg>',
  livro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
  relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>'
};

// ---------- imagens ----------
const imgCache = new Map();
async function img(src) {
  if (!src) return null;
  if (imgCache.has(src)) return imgCache.get(src);
  const file = path.join(ROOT, 'public', src.replace(/^\//, ''));
  if (!fs.existsSync(file)) { console.warn('  ! imagem não encontrada:', src); return null; }
  const base = path.basename(src).replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-');
  const meta = await sharp(file).rotate().metadata();
  const ratio = (meta.height || 1) / (meta.width || 1);
  const out = {};
  for (const w of [480, 960, 1600]) {
    const rel = `img/${base}-${w}.webp`;
    if (!fs.existsSync(path.join(DIST, rel))) {
      fs.mkdirSync(path.join(DIST, 'img'), { recursive: true });
      await sharp(file).rotate().resize({ width: Math.min(w, meta.width || w), withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(DIST, rel));
    }
    out[w] = '/' + rel;
  }
  const og = `img/${base}-og.jpg`;
  if (!fs.existsSync(path.join(DIST, og))) await sharp(file).rotate().resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80 }).toFile(path.join(DIST, og));
  const r = { s: out[480], m: out[960], l: out[1600], og: '/' + og, w: 1600, h: Math.round(1600 * ratio), srcset: `${out[480]} 480w, ${out[960]} 960w, ${out[1600]} 1600w` };
  imgCache.set(src, r);
  return r;
}
const picture = (i, alt, sizes, cls = '', eager = false) =>
  `<img class="${cls}" src="${i.m}" srcset="${i.srcset}" sizes="${sizes}" width="${i.w}" height="${i.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

// ---------- leitura dos lugares ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const files = fs.readdirSync(path.join(ROOT, 'content/lugares')).filter((f) => f.endsWith('.json')).sort();
const lugares = [];
for (const f of files) {
  const d = rd('content/lugares/' + f);
  if (d.publicado === false) continue;
  d.slug = slugOf(f);
  d.cat = CAT[d.categoria] ? d.categoria : 'regional';
  d.catLabel = d.cat === 'pousada' && d.tipo_hospedagem ? d.tipo_hospedagem : LABEL_CAT[d.cat];
  d.cardapio = (d.cardapio || []).filter((s) => s && s.secao && (s.itens || []).length);
  d.fotos = (d.fotos || []).filter((x) => x && x.imagem);
  d.horarios = (d.horarios || []).filter((x) => x && x.abre && x.fecha);
  const precos = d.cardapio.flatMap((s) => s.itens.map((i) => +i.preco).filter((n) => n > 0));
  d.desde = precos.length ? Math.min(...precos) : null;
  d.casa = d.cardapio.flatMap((s) => s.itens).find((i) => i.destaque) || (d.cardapio[0] && d.cardapio[0].itens[0]) || null;
  d.fotosOk = [];
  for (const ft of d.fotos) { const r = await img(ft.imagem); if (r) d.fotosOk.push({ ...r, legenda: ft.legenda || d.nome }); }
  d.logoOk = d.logo ? await img(d.logo) : null;
  lugares.push(d);
}
const temExemplo = lugares.some((l) => l.exemplo);
for (const c of CATS) c.fotoOk = catFoto[c.id] ? await img(catFoto[c.id]) : null;
const TODOS = { id: 'todos', label: 'Tudo', prato: 'Mesa posta na serra', fotoOk: catFoto.todos ? await img(catFoto.todos) : null };
const pontos = await PS.carregarPontos({ ROOT, rd, img, slugOf });
console.log(`  ${pontos.length} pontos turísticos`);
console.log(`  ${lugares.length} lugares`);

// ---------- layout ----------
const URL_BASE = (SITE.url || '').replace(/\/$/, '');
function layout({ title, desc, body, canonical = '/', og = '/og.jpg', jsonld = '', scripts = '', bodyClass = '' }) {
  return `<!doctype html>
<html lang="pt-BR" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${URL_BASE}${canonical}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(SITE.nome)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${URL_BASE}${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#EEF2EA" id="theme-color">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preload" href="/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=${VERSION}">
<link rel="stylesheet" href="/passeios.css?v=${VERSION}">
<link rel="stylesheet" href="/avaliacoes.css?v=${VERSION}">
<script>(function(){try{var s=localStorage.getItem('tema');var h=+new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hour12:false,timeZone:'America/Fortaleza'}).format(new Date());var t=s||((h>=18||h<6)?'dark':'light');document.documentElement.dataset.theme=t;document.getElementById('theme-color').content=t==='dark'?'#12232E':'#EEF2EA';}catch(e){}})();</script>
${jsonld ? `<script type="application/ld+json">${jsonld}</script>` : ''}
</head>
<body class="${bodyClass}">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
${body}
<script src="/app.js?v=${VERSION}" defer></script>
<script src="/avaliacoes.js?v=${VERSION}" defer></script>
${scripts}
</body>
</html>`;
}

const topo = (voltar = false, ativa = 'inicio', voltarHref = '/') => `<header class="topo">
  <div class="wrap topo-in">
    ${voltar ? `<a class="btn-icone" href="${voltarHref}" aria-label="Voltar">${ICON.voltar}</a>` : ''}
    <a class="marca" href="/" aria-label="${esc(SITE.nome)}, página inicial"><span class="marca-prato" aria-hidden="true">${dish('todos')}</span><span>${esc(SITE.nome)}</span></a>
    <nav class="topo-nav" aria-label="Principal">
      <a href="/#lugares" ${ativa === 'inicio' ? 'aria-current="page"' : ''}>Comer e ficar</a>
      <a href="/passeios/" ${ativa === 'passeios' ? 'aria-current="page"' : ''}>Passeios</a>
      <a href="/mapa/" ${ativa === 'mapa' ? 'aria-current="page"' : ''}>Mapa</a>
      <a href="/#cadastro">Cadastre seu negócio</a>
    </nav>
    <button class="btn-icone tema" type="button" aria-label="Mudar tema claro ou escuro">${ICON.lua}${ICON.sol}</button>
  </div>
</header>
${PS.abasCelular(ativa, ICON)}`;

const rodape = () => `<footer class="rodape">
  <div class="wrap rodape-in">
    <div>
      <p class="rodape-marca">${esc(SITE.nome)}</p>
      <p>${esc(SITE.slogan)}</p>
    </div>
    <div class="rodape-links">
      <a href="/#lugares">Onde comer e ficar</a>
      <a href="/passeios/">O que visitar</a>
      <a href="/mapa/">Mapa</a>
      <a href="/#cadastro">Cadastre seu negócio</a>
      ${SITE.instagram ? `<a href="https://instagram.com/${esc(SITE.instagram.replace('@', ''))}" rel="noopener" target="_blank">Instagram</a>` : ''}
    </div>
  </div>
  <div class="wrap rodape-fino">
    ${temExemplo || pontos.some((p) => p.exemplo) ? '<p>Alguns lugares e passeios mostram dados de exemplo (nomes, preços, horários e contatos).</p>' : ''}
    ${SITE.creditos_fotos ? `<p>${esc(SITE.creditos_fotos)}</p>` : ''}
    <p>Mapas © colaboradores do OpenStreetMap.</p>
  </div>
</footer>`;

// ---------- cartão ----------
function cartao(l, i) {
  const f = l.fotosOk[0];
  const media = f
    ? picture(f, l.fotosOk[0].legenda, '(min-width: 1100px) 360px, (min-width: 700px) 45vw, 100vw', 'cartao-foto')
    : `<span class="cartao-arte" style="--tile:${CAT[l.cat].cor}">${dish(l.cat)}</span>`;
  return `<li class="cartao-item" data-slug="${l.slug}" data-cat="${l.cat}" style="--i:${i}">
  <a class="cartao" href="/lugar/${l.slug}/">
    <span class="cartao-media">${media}<span class="selo" data-status hidden></span></span>
    <span class="cartao-corpo">
      <span class="cartao-nome">${esc(l.nome)}</span>
      <span class="cartao-meta">${esc(l.catLabel)}, ${esc(l.bairro)}</span>
      ${l.desde ? `<span class="cartao-preco">${l.cat === 'pousada' ? 'diárias a partir de' : 'a partir de'} ${brl(l.desde)}</span>` : ''}
    </span>
  </a>
</li>`;
}

// ---------- página inicial ----------
function home() {
  const dados = lugares.map((l) => ({
    slug: l.slug, nome: l.nome, cat: l.cat, bairro: l.bairro, lat: +l.latitude, lng: +l.longitude,
    h: l.horarios, h24: !!l.aberto_24h, url: `/lugar/${l.slug}/`,
    busca: [l.nome, l.catLabel, l.bairro, l.descricao, ...l.cardapio.flatMap((s) => [s.secao, ...s.itens.map((i) => i.nome)])].join(' ')
  }));
  const catsJson = CATS.map((c) => ({ id: c.id, prato: c.prato, frase: c.frase }));
  const pratos = [TODOS, ...CATS].map((c, i) => {
    const foto = c.fotoOk;
    const arte = foto ? `<img class="prato-foto" src="${foto.m}" width="960" height="960" alt="" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>` : dish(c.id);
    return `<div class="prato${i === 0 ? ' ativo' : ''}" data-prato="${c.id}" aria-hidden="true">${arte}</div>`;
  }).join('');
  const chips = [TODOS, ...CATS].map((c, i) =>
    `<button type="button" class="cat${i === 0 ? ' ativo' : ''}" data-cat="${c.id}" aria-pressed="${i === 0}"><span class="cat-prato">${c.fotoOk ? `<img src="${c.fotoOk.s}" alt="" width="96" height="96" loading="lazy">` : dish(c.id)}</span><span class="cat-nome">${esc(c.label)}</span></button>`).join('');

  const body = `${topo()}
<main id="conteudo">
  <section class="hero">
    <div class="wrap hero-in">
      <div class="hero-texto">
        <p class="hero-local">${esc(SITE.cidade)}</p>
        <h1>O que vai ser hoje?</h1>
        <p class="hero-linha" id="linha" aria-live="polite">${lugares.length} lugares para comer, beber e ficar na serra.</p>
        <form class="busca" role="search" onsubmit="return false">
          <label class="sr" for="q">Buscar lugar ou prato</label>
          ${ICON.busca}
          <input id="q" type="search" name="q" autocomplete="off" placeholder="Tapioca, pizza, carne de sol…" enterkeyhint="search">
        </form>
      </div>
      <div class="palco" aria-hidden="true">
        <svg class="serra" viewBox="0 0 600 420" preserveAspectRatio="xMidYMax slice"><circle class="astro" cx="462" cy="104" r="40"/><path class="serra-1" d="M0 210 C80 168 140 156 214 176 C292 196 340 120 430 118 C506 116 556 146 600 162 L600 420 L0 420 Z"/><path class="serra-2" d="M0 300 C108 266 200 278 300 258 C400 238 490 274 600 254 L600 420 L0 420 Z"/><ellipse class="sombra" cx="300" cy="378" rx="170" ry="20"/></svg>
        <div class="pratos">${pratos}</div>
        <p class="prato-nome" id="prato-nome">Mesa posta na serra</p>
      </div>
    </div>
  </section>

  <section class="cats-faixa" aria-label="Escolha o que comer">
    <div class="wrap"><div class="cats" role="group" aria-label="Categorias">${chips}</div></div>
  </section>

  <section class="lugares" id="lugares" aria-labelledby="titulo-lugares">
    <div class="wrap">
      <div class="lugares-topo">
        <h2 id="titulo-lugares">Lugares em Martins <span class="contagem" id="contagem">${lugares.length}</span></h2>
        <div class="controles">
          <button type="button" class="chave" id="abertos" role="switch" aria-checked="false"><span class="chave-trilho"><span class="chave-bola"></span></span>Abertos agora</button>
          <div class="segmento" role="group" aria-label="Modo de visualização">
            <button type="button" data-modo="lista" aria-pressed="true">Lista</button>
            <button type="button" data-modo="mapa" aria-pressed="false" id="mapa">Mapa</button>
          </div>
        </div>
      </div>
      <ul class="grade" id="grade">${lugares.map(cartao).join('')}</ul>
      <div class="mapa-geral" id="mapa-geral" hidden></div>
      <div class="vazio" id="vazio" hidden>
        <p>Nenhum lugar com esses filtros.</p>
        <button type="button" class="btn btn-pri" id="limpar">Ver todos os lugares</button>
      </div>
    </div>
  </section>

  ${PS.secaoHome(pontos, H)}

  <section class="cadastro" id="cadastro">
    <div class="wrap cadastro-in">
      <div>
        <h2>Tem restaurante, pousada ou café em Martins?</h2>
        <p>Coloque seu cardápio, suas fotos e seu contato aqui e seja encontrado por quem visita a serra.</p>
      </div>
      <a class="btn btn-pri btn-grande" href="${wa(SITE.whatsapp_contato, `Olá! Quero colocar meu negócio no ${SITE.nome}.`)}" target="_blank" rel="noopener">${ICON.wa}Cadastrar meu negócio</a>
    </div>
  </section>
</main>
${rodape()}
<script id="dados" type="application/json">${JSON.stringify({ lugares: dados, cats: catsJson }).replace(/</g, '\\u003c')}</script>`;

  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.nome, url: URL_BASE + '/', inLanguage: 'pt-BR' });
  return layout({
    title: `${SITE.nome}: onde comer e ficar em Martins, RN`,
    desc: `${SITE.slogan}. Cardápios com preços, fotos, horários, WhatsApp e rota de ${lugares.length} lugares.`,
    body, jsonld, bodyClass: 'pg-home',
    scripts: `<link rel="stylesheet" href="/vendor/leaflet.css"><script src="/vendor/leaflet.js" defer></script><script src="/home.js?v=${VERSION}" defer></script>${pontos.length ? `<script src="/passeios.js?v=${VERSION}" defer></script>` : ''}`
  });
}

// ---------- página do lugar ----------
function horariosTexto(l) {
  if (l.aberto_24h) return [{ dia: 'Todos os dias', txt: 'Aberto 24 horas' }];
  return DIAS.map((d) => {
    const hs = l.horarios.filter((h) => (h.dias || []).includes(d));
    return { dia: DIAS_NOME[d], d, txt: hs.length ? hs.map((h) => `${h.abre} às ${h.fecha}`).join(', ') : 'Fechado' };
  });
}

function lugarPage(l) {
  const c = CAT[l.cat];
  const fotos = l.fotosOk;
  const slides = fotos.length
    ? fotos.map((f, i) => `<button type="button" class="slide" data-foto="${i}" aria-label="Ampliar foto ${i + 1} de ${fotos.length}: ${esc(f.legenda)}">${picture(f, f.legenda, '(min-width: 900px) 60vw, 100vw', '', i === 0)}</button>`).join('')
    : `<div class="slide slide-arte" style="--tile:${c.cor}">${dish(l.cat)}</div>`;
  const lbData = JSON.stringify(fotos.map((f) => ({ src: f.l, srcset: f.srcset, w: f.w, h: f.h, alt: f.legenda }))).replace(/</g, '\\u003c');
  const hor = horariosTexto(l);
  const end = [l.endereco, l.bairro && !String(l.endereco || '').includes(l.bairro) ? l.bairro : '', SITE.cidade].filter(Boolean).join(', ');
  const rota = `https://www.google.com/maps/dir/?api=1&destination=${l.latitude},${l.longitude}`;
  const acoes = [
    l.whatsapp ? `<a class="acao acao-pri" href="${wa(l.whatsapp, `Olá! Vi vocês no ${SITE.nome}.`)}" target="_blank" rel="noopener">${ICON.wa}<span>WhatsApp</span></a>` : '',
    `<a class="acao" href="${rota}" target="_blank" rel="noopener">${ICON.rota}<span>Como chegar</span></a>`,
    (l.telefone || l.whatsapp) ? `<a class="acao" href="tel:+${String(l.telefone || l.whatsapp).replace(/\D/g, '')}">${ICON.tel}<span>Ligar</span></a>` : '',
    l.instagram ? `<a class="acao" href="https://instagram.com/${esc(l.instagram.replace('@', ''))}" target="_blank" rel="noopener">${ICON.insta}<span>Instagram</span></a>` : ''
  ].filter(Boolean).join('');
  const nItens = l.cardapio.reduce((a, s) => a + s.itens.length, 0);
  const folhas = [
    `<div class="folha capa" style="--tile:${c.cor}"><div class="folha-in"><span class="capa-moldura"></span>${l.logoOk ? `<img class="capa-logo" src="${l.logoOk.s}" alt="" width="120" height="120">` : `<span class="capa-prato">${dish(l.cat)}</span>`}<span class="capa-nome">${esc(l.nome)}</span><span class="capa-traco"></span><span class="capa-sub">${l.cat === 'pousada' ? 'Diárias' : 'Cardápio'}</span><span class="capa-local">${esc(SITE.cidade)}</span></div></div>`,
    ...l.cardapio.map((s, i) => `<div class="folha papel"><div class="folha-in"><span class="papel-moldura"></span><span class="papel-topo">${esc(l.nome)}</span><h3>${esc(s.secao)}</h3><span class="ornamento"><i></i><b></b><i></i></span><ul class="pratos-lista">${s.itens.map((it) => `<li><div class="linha-prato"><span class="nome-prato">${esc(it.nome)}</span><span class="pontos"></span><span class="preco">${brl(it.preco)}</span></div>${it.descricao ? `<p>${esc(it.descricao)}</p>` : ''}</li>`).join('')}</ul><span class="folio">${i + 1}</span></div></div>`),
    `<div class="folha papel fim"><div class="folha-in"><span class="papel-moldura"></span><span class="fim-titulo">Bom apetite</span><p>${hor.filter((h) => h.txt !== 'Fechado').slice(0, 3).map((h) => esc(`${h.dia}: ${h.txt}`)).join('<br>')}</p><p>${esc(end)}</p>${l.exemplo ? '<p class="fim-nota">Preços de exemplo.</p>' : '<p class="fim-nota">Preços sujeitos a alteração.</p>'}</div></div>`
  ].join('');
  const lista = l.cardapio.map((s) => `<h3>${esc(s.secao)}</h3><ul>${s.itens.map((it) => `<li><span><strong>${esc(it.nome)}</strong>${it.descricao ? `<small>${esc(it.descricao)}</small>` : ''}</span><span class="preco">${brl(it.preco)}</span></li>`).join('')}</ul>`).join('');

  const body = `${topo(true)}
<main id="conteudo" class="lugar" data-lat="${+l.latitude}" data-lng="${+l.longitude}" data-nome="${esc(l.nome)}" data-h24="${l.aberto_24h ? 1 : 0}">
  <section class="galeria ${fotos.length >= 3 ? 'galeria-mosaico' : ''}" aria-label="Fotos de ${esc(l.nome)}">
    <div class="galeria-trilho" id="trilho">${slides}</div>
    ${fotos.length > 1 ? `<span class="galeria-contador" id="contador">1 de ${fotos.length}</span>` : ''}
    ${fotos.length > 5 ? `<button type="button" class="btn galeria-todas" data-foto="0">Ver as ${fotos.length} fotos</button>` : ''}
  </section>

  <div class="wrap lugar-grade">
    <div class="lugar-principal">
      <p class="lugar-cat">${esc(l.catLabel)}, ${esc(l.bairro)}</p>
      <h1>${esc(l.nome)}</h1>
      ${PS.notaLinha()}
      <p class="status-linha" id="status" data-h='${esc(JSON.stringify(l.horarios))}'><span class="ponto"></span><span class="status-txt">Horário</span><span class="status-sub"></span></p>
      ${l.descricao ? `<p class="lugar-desc">${esc(l.descricao)}</p>` : ''}
      <div class="acoes">${acoes}</div>

      ${l.casa ? `<div class="casa"><span class="casa-arte" style="--tile:${c.cor}">${dish(l.cat)}</span><span class="casa-txt"><span class="casa-rotulo">${l.cat === 'pousada' ? 'Destaque' : 'Prato da casa'}</span><span class="casa-nome">${esc(l.casa.nome)}</span><span class="casa-preco">${brl(l.casa.preco)}</span></span></div>` : ''}

      ${l.cardapio.length ? `<section class="bloco" aria-labelledby="t-cardapio">
        <h2 id="t-cardapio">${l.cat === 'pousada' ? 'Preços' : 'Cardápio'}</h2>
        <button type="button" class="capa-botao" id="abrir-livro">
          <span class="mini-livro" aria-hidden="true"><span>${esc(l.nome)}</span></span>
          <span class="capa-botao-txt"><span class="capa-botao-titulo">${l.cat === 'pousada' ? 'Ver diárias e preços' : 'Abrir o cardápio'}</span><span class="capa-botao-sub">${l.cardapio.length} ${l.cardapio.length === 1 ? 'seção' : 'seções'}, ${nItens} itens. ${l.cat === 'pousada' ? 'Folheie como um livro.' : 'Folheie como um cardápio de verdade.'}</span></span>
          ${ICON.livro}
        </button>
        <details class="cardapio-lista"><summary>${l.cat === 'pousada' ? 'Ver preços em lista' : 'Ver cardápio em lista'}</summary>${lista}</details>
      </section>` : ''}

      <section class="bloco" aria-labelledby="t-horario">
        <h2 id="t-horario">Horário</h2>
        <dl class="horarios">${hor.map((h) => `<div${h.d ? ` data-dia="${h.d}"` : ''}><dt>${h.dia}</dt><dd>${esc(h.txt)}</dd></div>`).join('')}</dl>
      </section>

      ${PS.blocoAvaliacoes('lugar/' + l.slug, l.nome, esc)}

      <section class="bloco" aria-labelledby="t-local">
        <h2 id="t-local">Onde fica</h2>
        <div class="mapa-lugar" id="mapa-lugar" role="img" aria-label="Mapa com a localização de ${esc(l.nome)}"></div>
        <p class="endereco">${ICON.pin}${esc(end)}</p>
        <a class="btn btn-sec" href="${rota}" target="_blank" rel="noopener">${ICON.rota}Abrir rota no Google Maps</a>
      </section>
      ${l.exemplo ? '<p class="aviso-exemplo">Este lugar mostra dados de exemplo.</p>' : ''}
    </div>
    <aside class="lugar-lado" aria-label="Contato rápido">
      <div class="lado-card">
        <p class="lado-nome">${esc(l.nome)}</p>
        <p class="status-linha" data-espelho><span class="ponto"></span><span class="status-txt"></span></p>
        <div class="acoes acoes-col">${acoes}</div>
      </div>
    </aside>
  </div>
</main>

<dialog class="livro" id="livro" aria-label="Cardápio de ${esc(l.nome)}">
  <div class="livro-topo"><span>${esc(l.nome)}</span><button type="button" class="btn-icone claro" data-fechar aria-label="Fechar cardápio">${ICON.fechar}</button></div>
  <div class="livro-palco"><div class="livro-bloco" id="bloco">${folhas}</div></div>
  <div class="livro-ctrl"><button type="button" class="btn-icone claro grande" data-ant aria-label="Página anterior">${ICON.voltar}</button><span id="pagina" aria-live="polite">Capa</span><button type="button" class="btn-icone cheio grande" data-prox aria-label="Próxima página">${ICON.prox}</button></div>
</dialog>

<dialog class="lightbox" id="lightbox" aria-label="Fotos de ${esc(l.nome)}">
  <div class="livro-topo"><span id="lb-txt"></span><button type="button" class="btn-icone claro" data-fechar aria-label="Fechar fotos">${ICON.fechar}</button></div>
  <div class="lb-palco"><img id="lb-img" alt=""></div>
  <div class="livro-ctrl"><button type="button" class="btn-icone claro grande" data-ant aria-label="Foto anterior">${ICON.voltar}</button><span id="lb-num"></span><button type="button" class="btn-icone cheio grande" data-prox aria-label="Próxima foto">${ICON.prox}</button></div>
</dialog>
${rodape()}
<script id="fotos" type="application/json">${lbData}</script>`;

  const ld = {
    '@context': 'https://schema.org', '@type': c.tipo, name: l.nome, description: l.descricao || undefined,
    address: { '@type': 'PostalAddress', streetAddress: l.endereco || undefined, addressLocality: 'Martins', addressRegion: 'RN', addressCountry: 'BR' },
    geo: { '@type': 'GeoCoordinates', latitude: +l.latitude, longitude: +l.longitude },
    telephone: l.telefone || (l.whatsapp ? '+' + l.whatsapp : undefined),
    image: fotos.map((f) => URL_BASE + f.l), url: `${URL_BASE}/lugar/${l.slug}/`,
    servesCuisine: c.tipo === 'LodgingBusiness' ? undefined : c.frase,
    hasMenu: l.cardapio.length && c.tipo !== 'LodgingBusiness' ? { '@type': 'Menu', hasMenuSection: l.cardapio.map((s) => ({ '@type': 'MenuSection', name: s.secao, hasMenuItem: s.itens.map((it) => ({ '@type': 'MenuItem', name: it.nome, description: it.descricao || undefined, offers: { '@type': 'Offer', price: +it.preco, priceCurrency: 'BRL' } })) })) } : undefined
  };
  return layout({
    title: `${l.nome}: cardápio, preços e fotos | ${SITE.nome}`,
    desc: `${l.catLabel} em ${l.bairro}, Martins RN. ${l.descricao || ''} Veja o cardápio com preços, fotos, horário, WhatsApp e como chegar.`.trim(),
    body, canonical: `/lugar/${l.slug}/`, og: fotos[0] ? fotos[0].og : '/og.jpg', jsonld: JSON.stringify(ld), bodyClass: 'pg-lugar',
    scripts: `<link rel="stylesheet" href="/vendor/leaflet.css"><script src="/vendor/leaflet.js" defer></script><script src="/lugar.js?v=${VERSION}" defer></script>`
  });
}

const H = { picture, esc, brl, layout, topo, rodape, ICON, SITE, URL_BASE, VERSION, DIAS, DIAS_NOME, wa, CAT, dish };

// ---------- montar ----------
// estáticos
const cp = (from, to) => { fs.mkdirSync(path.dirname(path.join(DIST, to)), { recursive: true }); fs.copyFileSync(from, path.join(DIST, to)); };
for (const f of ['styles.css', 'passeios.css', 'app.js', 'home.js', 'lugar.js', 'passeios.js', 'mapa.js', 'avaliacoes.js', 'avaliacoes.css', 'admin.js', 'sw.js']) cp(path.join(ROOT, 'src', f), f);
cp(path.join(ROOT, 'node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'), 'fonts/geist-latin-wght-normal.woff2');
cp(path.join(ROOT, 'node_modules/@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2'), 'fonts/geist-latin-ext-wght-normal.woff2');
for (const v of ['400-normal', '400-italic', '500-normal', '600-normal']) cp(path.join(ROOT, `node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-${v}.woff2`), `fonts/eb-garamond-latin-${v}.woff2`);
cp(path.join(ROOT, 'node_modules/leaflet/dist/leaflet.css'), 'vendor/leaflet.css');
cp(path.join(ROOT, 'node_modules/leaflet/dist/leaflet.js'), 'vendor/leaflet.js');
// versão no service worker
write('sw.js', fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8').replace('__VERSAO__', VERSION));

// ícones
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#1F4D37"/><g transform="translate(76 76) scale(1.8)">${DISHES.todos.replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g></svg>`;
write('icons/icon.svg', iconSvg);
const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1F4D37"/><g transform="translate(116 116) scale(1.4)">${DISHES.todos.replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g></svg>`;
for (const [n, s, svg] of [['icon-192.png', 192, iconSvg], ['icon-512.png', 512, iconSvg], ['apple-touch-icon.png', 180, maskSvg], ['maskable-512.png', 512, maskSvg]]) {
  write('icons/' + n, await sharp(Buffer.from(svg)).resize(s, s).png().toBuffer());
}
// imagem de compartilhamento padrão
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#EEF2EA"/><path d="M0 420 C160 340 280 320 430 360 C580 400 680 250 860 245 C1010 240 1110 300 1200 330 L1200 630 L0 630 Z" fill="#CBDABF"/><path d="M0 520 C220 470 400 490 600 450 C800 410 980 480 1200 440 L1200 630 L0 630 Z" fill="#A9C59A"/><g transform="translate(760 110) scale(1.9)">${DISHES.regional.replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g><text x="80" y="230" font-family="Geist, Arial, sans-serif" font-weight="700" font-size="84" fill="#16231B">${esc(SITE.nome)}</text><text x="80" y="300" font-family="Geist, Arial, sans-serif" font-size="34" fill="#55625A">Onde comer e ficar em Martins, RN</text></svg>`;
write('og.jpg', await sharp(Buffer.from(ogSvg)).jpeg({ quality: 85 }).toBuffer());

write('manifest.webmanifest', JSON.stringify({
  name: SITE.nome, short_name: SITE.nome.slice(0, 12), description: SITE.slogan, lang: 'pt-BR', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#EEF2EA', theme_color: '#1F4D37',
  icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
}, null, 2));

write('index.html', home());
for (const l of lugares) write(`lugar/${l.slug}/index.html`, lugarPage(l));
write('passeios/index.html', PS.paginaLista(pontos, H));
for (const p of pontos) write(`passeios/${p.slug}/index.html`, PS.paginaPonto(p, H));
write('mapa/index.html', PS.paginaMapa(lugares, pontos, H));
write('admin/index.html', PS.paginaAdmin(H));
write('404.html', layout({ title: `Página não encontrada | ${SITE.nome}`, desc: 'Página não encontrada.', body: `${topo(true)}<main id="conteudo" class="wrap nao-achou"><h1>Essa página não existe.</h1><p>O endereço pode ter mudado. Veja todos os lugares na página inicial.</p><a class="btn btn-pri" href="/">Ver todos os lugares</a></main>${rodape()}` }));
write('offline.html', layout({ title: `Sem conexão | ${SITE.nome}`, desc: 'Sem conexão.', body: `${topo(true)}<main id="conteudo" class="wrap nao-achou"><h1>Você está sem internet.</h1><p>As páginas que você já abriu continuam disponíveis. Tente de novo quando o sinal voltar.</p><a class="btn btn-pri" href="/">Tentar de novo</a></main>` }));
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${URL_BASE}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${URL_BASE}/</loc></url>\n${lugares.map((l) => `<url><loc>${URL_BASE}/lugar/${l.slug}/</loc></url>`).join('\n')}\n<url><loc>${URL_BASE}/passeios/</loc></url>\n<url><loc>${URL_BASE}/mapa/</loc></url>\n${pontos.map((p) => `<url><loc>${URL_BASE}/passeios/${p.slug}/</loc></url>`).join('\n')}\n</urlset>\n`);
write('_headers', `/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/vendor/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n`);
console.log('  pronto: dist/');

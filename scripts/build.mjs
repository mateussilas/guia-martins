// Gera o site estático em dist/ a partir de content/ e public/.
// Rode com: npm run build
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as PS from './passeios.mjs';
import * as PZ from './pousadas.mjs';
import { paginasLegais } from './legais.mjs';
import { carregarEventos, paginaAgenda, blocoHome, arquivosIcs } from './agenda.mjs';
import { criarFicha, precoItem, COMODIDADES } from './ficha.mjs';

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
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  compartilhar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6M12 3v12M7.5 7.5 12 3l4.5 4.5"/></svg>',
  livro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
  relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h11"/></svg>',
  garfo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.2 0-3.5 2.6-3.5 6.5S15 15 17 15"/></svg>',
  cama: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v15M3 15h18v5M21 15v-3a2 2 0 0 0-2-2H10v5M5.5 10.5h3"/></svg>',
  seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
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
  const larg = meta.autoOrient ? meta.autoOrient.width : (meta.orientation >= 5 ? meta.height : meta.width) || 1600;
  const alt = meta.autoOrient ? meta.autoOrient.height : (meta.orientation >= 5 ? meta.width : meta.height) || 1600;
  const ratio = alt / larg;
  // o nome leva uma impressão digital do arquivo: foto trocada = nome novo,
  // então ninguém fica preso numa versão antiga guardada no navegador
  const dig = crypto.createHash('sha1').update(fs.readFileSync(file)).update('q86').digest('hex').slice(0, 8);
  // tamanhos gerados: nunca maiores que a foto original (sem ampliar e borrar)
  const ws = [480, 960, 1600, 2400].filter((w) => w < larg);
  ws.push(Math.min(larg, 2400));
  const out = {};
  for (const w of ws) {
    const rel = `img/${base}-${dig}-${w}.webp`;
    if (!fs.existsSync(path.join(DIST, rel))) {
      fs.mkdirSync(path.join(DIST, 'img'), { recursive: true });
      await sharp(file).rotate().resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 86, smartSubsample: true, effort: 5 }).toFile(path.join(DIST, rel));
    }
    out[w] = '/' + rel;
  }
  const og = `img/${base}-${dig}-og.jpg`;
  if (!fs.existsSync(path.join(DIST, og))) await sharp(file).rotate().resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(DIST, og));
  const ate = (lim) => out[ws.filter((w) => w <= lim).pop() || ws[0]];
  const maior = ws[ws.length - 1];
  const r = { s: out[ws[0]], m: ate(960), l: ate(1600), og: '/' + og, w: maior, h: Math.round(maior * ratio), srcset: ws.map((w) => `${out[w]} ${w}w`).join(', ') };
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
  // "a partir de": desconsidera bebidas quando há outros itens com preço
  const naoBebida = d.cardapio.filter((s) => !/bebida|drink|suco|refrigerante/i.test(s.secao));
  const precos = (naoBebida.length ? naoBebida : d.cardapio).flatMap((s) => s.itens.map(precoItem).filter((n) => n > 0));
  d.especialidades = (d.especialidades || []).map((x) => String(x || '').trim()).filter(Boolean);
  d.comodidades = (d.comodidades || []).filter((x) => COMODIDADES[x]);
  for (const s of d.cardapio) for (const it of s.itens) it.fotoOk = it.foto ? await img(it.foto) : null;
  d.desde = precos.length ? Math.min(...precos) : null;
  d.casa = d.cardapio.flatMap((s) => s.itens).find((i) => i.destaque) || (d.cardapio[0] && d.cardapio[0].itens[0]) || null;
  d.fotosOk = [];
  for (const ft of d.fotos) { const r = await img(ft.imagem); if (r) d.fotosOk.push({ ...r, legenda: ft.legenda || d.nome }); }
  d.logoOk = d.logo ? await img(d.logo) : null;
  // hospedagem: quartos com fotos; a diária mínima dos quartos vale como "a partir de"
  d.quartosOk = d.cat === 'pousada' ? await PZ.carregarQuartos(d, img) : [];
  const diarias = d.quartosOk.map((q) => q.diaria).filter((n) => n > 0);
  if (diarias.length) d.desde = Math.min(...diarias);
  lugares.push(d);
}
// Lugares de exemplo: com "mostrar_exemplos": false em site.json, saem das listas, contagens, busca e mapa.
// As páginas deles continuam existindo (sem indexação) só para mostrar a donos de negócio como fica.
const EXEMPLOS_OCULTOS = SITE.mostrar_exemplos === false ? lugares.filter((l) => l.exemplo) : [];
for (const l of EXEMPLOS_OCULTOS) lugares.splice(lugares.indexOf(l), 1);
// página de exemplo de pousada para apresentar o guia a quem tem hospedagem (link curto: /exemplo-pousada)
const EXEMPLO_POUSADA = [...lugares, ...EXEMPLOS_OCULTOS].find((l) => l.exemplo && l.cat === 'pousada') || null;
const temExemplo = lugares.some((l) => l.exemplo);
for (const c of CATS) c.fotoOk = catFoto[c.id] ? await img(catFoto[c.id]) : null;
const TODOS = { id: 'todos', label: 'Tudo', prato: 'Mesa posta na serra', fotoOk: catFoto.todos ? await img(catFoto.todos) : null };
const pontos = await PS.carregarPontos({ ROOT, rd, img, slugOf });
const eventos = await carregarEventos({ ROOT, img, slugOf, pontos });
console.log(`  ${pontos.length} pontos turísticos`);
console.log(`  ${lugares.length} lugares`);

// ---------- layout ----------
const URL_BASE = (SITE.url || '').replace(/\/$/, '');
// Perguntas frequentes da página inicial (texto visível + dados para o Google).
// Só fatos conferidos em fontes públicas; números arredondados de propósito.
const FAQ = [
  ['Onde fica Martins?', 'Martins fica no Alto Oeste do Rio Grande do Norte, no alto de uma serra a cerca de 700 metros de altitude. Está a uns 370 km de Natal e a uns 115 km de Mossoró.'],
  ['Como chegar a Martins?', 'O jeito mais prático é de carro. Saindo de Natal, a viagem leva de cinco a seis horas: BR-304, depois BR-226 e, no fim, a RN-117, que sobe a serra. Saindo de Mossoró, são cerca de duas horas.'],
  ['Faz frio em Martins?', 'Por causa da altitude, Martins é bem mais fresca que o resto do sertão. As madrugadas costumam ficar perto de 18 °C e as tardes perto de 28 °C. No inverno esfria mais e às vezes aparece neblina, então vale levar um casaco para a noite.'],
  ['Qual a melhor época para visitar Martins?', 'De junho a agosto, quando faz mais frio e venta mais. Nesse período costuma acontecer o Festival Gastronômico e Cultural de Martins, geralmente em julho. Se for nessa época, reserve a hospedagem com antecedência.'],
  ['O que fazer em Martins?', 'Caminhar pelo centro histórico, com a <a href="/passeios/igreja-matriz-de-nossa-senhora-da-conceicao/">Igreja Matriz</a>, o <a href="/passeios/museu-historico-de-martins/">Museu Histórico</a> e a <a href="/passeios/casa-amarela/">Casa Amarela</a>; entrar na <a href="/passeios/casa-de-pedra/">Casa de Pedra</a>, uma caverna de mármore; fazer a <a href="/passeios/trilha-da-cachoeira-da-umarizeira/">trilha da Cachoeira da Umarizeira</a>; ver o <a href="/passeios/por-do-sol-do-diadema/">pôr do sol no Diadema</a>; conhecer o <a href="/passeios/memorial-manoel-lino-de-paiva/">Memorial Manoel Lino de Paiva</a> e aproveitar a comida da serra. Veja todos em <a href="/passeios/">Passeios</a>, com horário, entrada e rota.'],
  ['Martins tem cachoeira?', 'Tem. A <a href="/passeios/trilha-da-cachoeira-da-umarizeira/">Cachoeira da Umarizeira</a> fica no fim de uma trilha de cerca de 3 km pela mata da serra, com poços naturais e vista para o vale.'],
  ['Onde comer e onde ficar em Martins?', respostaComerFicar()],
  ['Como colocar meu negócio no Guia Martins?', 'Fale com a gente pelo botão <a href="#cadastro">Cadastrar meu negócio</a>, aqui embaixo. Restaurantes, cafés, pousadas e passeios de Martins ganham uma página com fotos, cardápio, localização e contato.']
];
const semTags = (h) => h.replace(/<[^>]+>/g, '');
// responde só com o que já existe no guia (sem prometer o que ainda não foi cadastrado)
function respostaComerFicar() {
  const nComer = lugares.filter((l) => l.cat !== 'pousada').length, nFicar = lugares.filter((l) => l.cat === 'pousada').length;
  const comer = nComer ? `Para comer, o guia mostra ${nComer === 1 ? 'o lugar já cadastrado' : `os ${nComer} lugares cadastrados`} com cardápio, preços, horário e contato direto pelo WhatsApp: veja em <a href="/#lugares">Estabelecimentos</a>.` : 'Os restaurantes e cafés de Martins estão chegando ao guia.';
  const ficar = nFicar ? ` Para dormir, veja as <a href="/pousadas/">pousadas</a>, com fotos dos quartos e contato direto.` : ' As pousadas estão sendo cadastradas e aparecem aqui em breve.';
  return comer + ficar + ' Tudo também aparece no <a href="/mapa/">mapa</a>.';
}
// Bloco "em breve" para seções ainda sem estabelecimentos reais
function emBreve({ ic = '', rot, titulo, txt, acoes = '', id = '' }) {
  return `<div class="em-breve">
        <span class="em-breve-ico" aria-hidden="true">${ic}</span>
        <p class="sobretitulo">${rot}</p>
        <h2${id ? ` id="${id}"` : ''}>${titulo}</h2>
        <p class="em-breve-txt">${txt}</p>
        ${acoes ? `<div class="em-breve-acoes">${acoes}</div>` : ''}
      </div>`;
}

function layout({ title, desc, body, canonical = '/', og = '/og.jpg', jsonld = '', scripts = '', bodyClass = '', noindex = false }) {
  return `<!doctype html>
<html lang="pt-BR" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="google-site-verification" content="-7zQ1MN8xdl16eMcGkWWloD14x-6POCKtnZMlu1kZuo">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex, follow">\n' : ''}<link rel="canonical" href="${URL_BASE}${canonical}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(SITE.nome)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${URL_BASE}${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F5F0E6" id="theme-color">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icons/icon-96.png" sizes="96x96" type="image/png">
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preload" href="/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/eb-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=${VERSION}">
<link rel="stylesheet" href="/passeios.css?v=${VERSION}">
<link rel="stylesheet" href="/avaliacoes.css?v=${VERSION}">
<link rel="stylesheet" href="/serra.css?v=${VERSION}">
<script>(function(){try{var s=localStorage.getItem('tema');var h=+new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hour12:false,timeZone:'America/Fortaleza'}).format(new Date());var t=s||((h>=18||h<6)?'dark':'light');document.documentElement.dataset.theme=t;document.getElementById('theme-color').content=t==='dark'?'#0F1C17':'#F5F0E6';}catch(e){}})();</script>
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

// ---------- identidade Serra Contemporânea ----------
const MARCA = '<svg class="marca-sinal" viewBox="0 0 32 32" aria-hidden="true"><circle class="marca-sol" cx="22.5" cy="9" r="3.8"/><path class="marca-serra" d="M1.5 27 11.6 12.4l5.8 7.9 3.7-4.8L30.5 27z"/></svg>';
const marcaHTML = (cls = '') => `<a class="marca ${cls}" href="/" aria-label="${esc(SITE.nome)}, página inicial">${MARCA}<span class="marca-txt"><em>Guia</em> Martins</span></a>`;
const STAR = '<svg class="estrela-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4-4.7-4.5 6.4-.8z"/></svg>';
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const NOME_CAT = { regional: 'Restaurantes', pizza: 'Pizzarias', burger: 'Hamburguerias', cafe: 'Cafeterias', doces: 'Docerias', petiscos: 'Bares e petiscos', pousada: 'Pousadas' };
// Fotos ilustrativas de uso livre (Wikimedia Commons), baixadas e recortadas na montagem.
// Se não der para baixar, o site usa as ilustrações de sempre.
const IL = {};
const ilCfg = fs.existsSync(path.join(ROOT, 'content/config/fotos-ilustrativas.json')) ? rd('content/config/fotos-ilustrativas.json').fotos || [] : [];
for (const f of ilCfg) {
  const rel = `/fotos/_commons/${f.id}.jpg`, dest = path.join(ROOT, 'public', rel);
  try {
    if (!fs.existsSync(dest)) {
      const r = await fetch('https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f.arquivo), { headers: { 'User-Agent': 'GuiaMartins/1.0 (https://guia-martins.pages.dev)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      const m = await sharp(buf).metadata();
      const [x, y, w, h] = f.recorte || [0, 0, 1, 1];
      const box = { left: Math.round(x * m.width), top: Math.round(y * m.height), width: Math.round(w * m.width), height: Math.round(h * m.height) };
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      await sharp(buf).extract(box).resize({ width: f.largura || 1600, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(dest);
    }
    const r2 = await img(rel);
    if (r2) IL[f.id] = { ...r2, legenda: f.legenda, credito: `${f.legenda}: foto de ${f.autor} (${f.licenca}), Wikimedia Commons` };
  } catch (e) { console.warn('  ! foto ilustrativa não baixada:', f.arquivo, e.message); }
}
const temCapa = SITE.foto_capa || (fs.existsSync(path.join(ROOT, 'public/fotos/capa-serra.jpg')) ? '/fotos/capa-serra.jpg' : '');
const CAPA = temCapa ? await img(temCapa) : (IL.capa || null);
// Imagem ilustrativa dos lugares sem foto própria: public/fotos/ilustra-<slug>.jpg, senão a foto da categoria.
// Quando dois lugares da mesma categoria ficariam com a mesma imagem, o segundo usa a foto "Tudo".
const ILUSTRA = {};
{
  const usadas = {};
  for (const l of [...lugares, ...EXEMPLOS_OCULTOS]) {
    if (l.fotosOk.length) continue;
    const prop = `/fotos/ilustra-${l.slug}.jpg`;
    if (fs.existsSync(path.join(ROOT, 'public', prop))) { ILUSTRA[l.slug] = await img(prop); continue; }
    const n = usadas[l.cat] = (usadas[l.cat] || 0) + 1;
    ILUSTRA[l.slug] = n === 1 ? CAT[l.cat].fotoOk : (TODOS.fotoOk || CAT[l.cat].fotoOk);
  }
}

// Paisagem ilustrada da serra (usada enquanto não houver foto de capa)
const SERRA_ARTE = `<svg class="serra-arte" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14302A"/><stop offset=".45" stop-color="#3E5A49"/><stop offset=".72" stop-color="#B59468"/><stop offset=".86" stop-color="#E2C48F"/></linearGradient>
    <radialGradient id="brilho" cx="1170" cy="520" r="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F3DDA8" stop-opacity=".75"/><stop offset=".35" stop-color="#E2C48F" stop-opacity=".28"/><stop offset="1" stop-color="#E2C48F" stop-opacity="0"/></radialGradient>
    <linearGradient id="nevoa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5F0E6" stop-opacity="0"/><stop offset=".5" stop-color="#F5F0E6" stop-opacity=".22"/><stop offset="1" stop-color="#F5F0E6" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#ceu)"/>
  <rect width="1600" height="900" fill="url(#brilho)"/>
  <circle cx="1170" cy="505" r="46" fill="#F6E3B4" opacity=".95"/>
  <path fill="#7E8F78" opacity=".75" d="M0 560C120 524 222 476 342 502C462 528 526 446 646 434C766 422 826 484 946 474C1066 464 1126 404 1246 414C1366 424 1484 470 1600 452V900H0Z"/>
  <rect y="500" width="1600" height="150" fill="url(#nevoa)"/>
  <path fill="#56705E" d="M0 640C140 602 262 562 402 590C542 618 622 560 762 546C902 532 982 600 1122 590C1262 580 1382 534 1600 562V900H0Z"/>
  <rect y="590" width="1600" height="130" fill="url(#nevoa)" opacity=".7"/>
  <path fill="#33503F" d="M0 722C180 684 302 652 462 682C622 712 722 662 882 652C1042 642 1182 702 1342 692C1462 684 1540 662 1600 666V900H0Z"/>
  <path fill="#193D32" d="M0 802C222 772 422 792 622 772C822 752 1002 802 1202 788C1382 774 1500 792 1600 782V900H0Z"/>
</svg>`;

// Arte de paisagem para passeios sem foto
const arteSerraPonto = (tp, i = 0) => {
  const sx = [300, 110, 250, 150, 320][i % 5], sy = [150, 120, 190, 160, 110][i % 5];
  return `<span class="ed-arte"><svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="400" height="500" fill="#2A4A3D"/><circle cx="${sx}" cy="${sy}" r="70" fill="#C5A66B" opacity=".16"/><circle cx="${sx}" cy="${sy}" r="26" fill="#C5A66B" opacity=".9"/><path fill="#3C5D4D" d="M0 300C60 270 110 250 170 268C230 286 270 236 330 232C362 230 384 244 400 250V500H0Z"/><path fill="#2E4D3F" d="M0 360C80 336 150 330 220 350C290 370 340 340 400 336V500H0Z"/><path fill="#193D32" d="M0 420C100 404 190 418 280 404C330 396 370 402 400 400V500H0Z"/></svg>${PS.iconeTipo(tp, 'ed-ic')}</span>`;
};

function faixaPreco(l) {
  const precos = l.cardapio.flatMap((s) => s.itens.map(precoItem).filter((n) => n > 0));
  if (!precos.length) return null;
  const media = precos.reduce((a, b) => a + b, 0) / precos.length;
  const lim = l.cat === 'pousada' ? [150, 300, 500] : [25, 50, 90];
  const n = media <= lim[0] ? 1 : media <= lim[1] ? 2 : media <= lim[2] ? 3 : 4;
  return { n, txt: ['Econômico', 'Preço moderado', 'Preço alto', 'Sofisticado'][n - 1] };
}
// Nota de exemplo, só para lugares marcados como dados de exemplo. Avaliações reais substituem.
function notaExemplo(slug) {
  let h = 0; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { media: (4.3 + (h % 7) / 10).toFixed(1).replace('.', ','), total: 12 + (h % 58) };
}

const topo = (voltar = false, ativa = 'inicio', voltarHref = '/', sobre = false) => `<header class="topo${sobre ? ' topo-sobre' : ''}">
  <div class="wrap topo-in">
    ${voltar ? `<a class="btn-icone" href="${voltarHref}" aria-label="Voltar">${ICON.voltar}</a>` : ''}
    ${marcaHTML()}
    <nav class="topo-nav" aria-label="Principal">
      <a href="/#lugares" ${ativa === 'inicio' ? 'aria-current="page"' : ''}>Onde comer e ficar</a>
      ${lugares.length ? '<a href="/#categorias">Categorias</a>' : ''}
      <a href="/pousadas/" ${ativa === 'pousadas' ? 'aria-current="page"' : ''}>Pousadas</a>
      <a href="/passeios/" ${ativa === 'passeios' ? 'aria-current="page"' : ''}>Passeios</a>
      ${eventos.length ? `<a href="/agenda/" ${ativa === 'agenda' ? 'aria-current="page"' : ''}>Agenda</a>` : ''}
      <a href="/mapa/" ${ativa === 'mapa' ? 'aria-current="page"' : ''}>Mapa</a>
    </nav>
    <a class="btn-negocio" href="/#cadastro">Para estabelecimentos</a>
    <button class="btn-icone tema" type="button" aria-label="Mudar tema claro ou escuro">${ICON.lua}${ICON.sol}</button>
    <button class="btn-icone btn-menu" type="button" aria-label="Abrir menu" aria-controls="menu" aria-expanded="false">${ICON.menu}</button>
  </div>
</header>
<dialog class="menu" id="menu" aria-label="Menu">
  <div class="menu-topo">${marcaHTML()}<button class="btn-icone" type="button" data-fechar-menu aria-label="Fechar menu">${ICON.fechar}</button></div>
  <nav class="menu-links" aria-label="Seções">
    <a href="/#lugares"><span>Onde comer e ficar</span><small>${lugares.length ? plural(lugares.length, 'lugar', 'lugares') : 'Em breve'}</small></a>
    <a href="/pousadas/"><span>Pousadas</span><small>${lugares.some((l) => l.cat === 'pousada') ? plural(lugares.filter((l) => l.cat === 'pousada').length, 'hospedagem', 'hospedagens') : 'Em breve'}</small></a>
    <a href="/passeios/"><span>Passeios</span><small>${plural(pontos.length, 'ponto turístico', 'pontos turísticos')}</small></a>
    ${eventos.length ? `<a href="/agenda/"><span>Agenda</span><small>${plural(eventos.length, 'evento', 'eventos')} na programação</small></a>` : ''}
    <a href="/mapa/"><span>Mapa</span><small>Tudo em um só mapa</small></a>
  </nav>
  <p class="menu-rot">Categorias</p>
  <div class="menu-cats">${CATS.map((c) => c.id === 'pousada' ? `<a href="/pousadas/">${esc(NOME_CAT[c.id])}</a>` : `<a href="/?cat=${c.id}#lugares" data-filtro="${c.id}">${esc(NOME_CAT[c.id])}</a>`).join('')}${pontos.some((p) => p.tp === 'mirante') ? '<a href="/passeios/?tipo=mirante">Mirantes</a>' : ''}</div>
  <a class="btn btn-ouro btn-grande menu-cta" href="/#cadastro">Cadastrar meu estabelecimento</a>
</dialog>
${PS.abasCelular(ativa, ICON, lugares.some((l) => l.cat === 'pousada'))}`;

const rodape = () => {
  const tiposP = PS.TIPOS.filter((t) => pontos.some((p) => p.tp === t.id)).slice(0, 4);
  return `<footer class="rodape">
  <div class="wrap">
    <div class="rodape-grade">
      <div class="rodape-sobre">
        ${marcaHTML('marca-clara')}
        <p>${esc(SITE.slogan)}. Cardápios com preços, fotos, horários e o caminho até a porta.</p>
        <p class="rodape-local">${ICON.pin}Martins, Rio Grande do Norte</p>
      </div>
      <nav aria-label="Comer e ficar"><p class="rodape-tit">Comer e ficar</p>${CATS.map((c) => c.id === 'pousada' ? `<a href="/pousadas/">${esc(NOME_CAT[c.id])}</a>` : `<a href="/?cat=${c.id}#lugares" data-filtro="${c.id}">${esc(NOME_CAT[c.id])}</a>`).join('')}</nav>
      <nav aria-label="Passeios"><p class="rodape-tit">Passeios</p><a href="/passeios/">Todos os passeios</a>${tiposP.map((t) => `<a href="/passeios/?tipo=${t.id}">${esc(t.plural)}</a>`).join('')}</nav>
      <nav aria-label="O guia"><p class="rodape-tit">O guia</p>${eventos.length ? '<a href="/agenda/">Agenda de eventos</a>' : ''}<a href="/mapa/">Mapa de Martins</a><a href="/#cadastro">Cadastre seu negócio</a>${SITE.whatsapp_contato ? `<a href="${wa(SITE.whatsapp_contato, `Olá! Vim pelo ${SITE.nome}.`)}" target="_blank" rel="noopener">Fale com a gente</a>` : ''}${SITE.instagram ? `<a href="https://instagram.com/${esc(SITE.instagram.replace('@', ''))}" rel="noopener" target="_blank">Instagram</a>` : ''}</nav>
    </div>
    <div class="rodape-fino">
      <p>© ${new Date().getFullYear()} ${esc(SITE.nome)} · <a href="/sobre/">Sobre</a> · <a href="/privacidade/">Privacidade</a> · <a href="/termos/">Termos de uso</a></p>
      ${temExemplo || pontos.some((p) => p.exemplo) ? '<p>Alguns lugares e passeios mostram dados de exemplo (nomes, preços, notas, horários e contatos).</p>' : ''}
      ${SITE.creditos_fotos && SITE.mostrar_exemplos !== false ? `<p>${esc(SITE.creditos_fotos)}</p>` : ''}
      ${Object.values(IL).length ? `<p>Fotos ilustrativas: ${Object.values(IL).map((f) => esc(f.credito)).join('; ')}.</p>` : ''}
      ${Object.keys(ILUSTRA).length ? '<p>Lugares sem foto própria mostram imagens ilustrativas da categoria, marcadas como tal.</p>' : ''}
      <p>Mapas © colaboradores do OpenStreetMap.</p>
    </div>
  </div>
</footer>`;
};

// ---------- cartão ----------
function cartao(l, i) {
  const propria = l.fotosOk[0], f = propria || ILUSTRA[l.slug];
  const media = f
    ? picture(f, propria ? propria.legenda : '', '(min-width: 1500px) 420px, (min-width: 1000px) 31vw, (min-width: 640px) 46vw, 100vw', 'cartao-foto') + (propria ? '' : '<span class="tag-ilustra">Imagem ilustrativa</span>')
    : `<span class="cartao-arte" style="--tile:${CAT[l.cat].cor}">${dish(l.cat)}</span>`;
  const fx = faixaPreco(l), nota = l.exemplo ? notaExemplo(l.slug) : null;
  const desde = l.desde ? `${l.cat === 'pousada' ? 'Diárias a partir de' : 'A partir de'} ${brl(l.desde)}` : '';
  return `<li class="cartao-item" data-slug="${l.slug}" data-cat="${l.cat}" style="--i:${i}">
  <a class="cartao" href="/lugar/${l.slug}/">
    <span class="cartao-media">${media}<span class="selo" data-status hidden></span></span>
    <span class="cartao-corpo">
      <span class="cartao-cat">${esc(l.catLabel)}</span>
      <span class="cartao-nome">${esc(l.nome)}</span>
      <span class="cartao-info">
        ${nota ? `<span class="cartao-nota" data-exemplo title="Nota de exemplo, só para demonstração" aria-label="Nota de exemplo: ${nota.media} de 5">${STAR}<b>${nota.media}</b><small class="nota-ex">exemplo</small></span>` : ''}
        ${fx ? `<span class="faixa" role="img" aria-label="Faixa de preço: ${esc(fx.txt)}" title="${esc(fx.txt + (desde ? '. ' + desde : ''))}">${'$'.repeat(fx.n)}</span>` : ''}
        <span class="cartao-local">${ICON.pin}${esc(l.bairro || 'Martins')}</span>
      </span>
      ${desde ? `<span class="cartao-preco">${desde}</span>` : ''}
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
  const catsJson = CATS.map((c) => ({ id: c.id, prato: c.prato, frase: c.frase, nome: NOME_CAT[c.id] }));
  const nCat = (id) => lugares.filter((l) => l.cat === id).length;
  // a busca da página inicial também encontra os passeios
  const pontosBusca = pontos.map((p) => ({ nome: p.nome, url: `/passeios/${p.slug}/`, tipo: p.tipoLabel, busca: [p.nome, p.tipoLabel, p.bairro, p.resumo].join(' ') }));
  // "Mais buscados": só termos que encontram alguma coisa no guia
  const normB = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const textoGuia = normB([...dados.map((d) => d.busca), ...pontosBusca.map((p) => p.busca)].join(' '));
  const sugestoes = ['Carne de sol', 'Pizza', 'Hambúrguer', 'X-Tudo', 'Tapioca', 'Café', 'Igreja', 'Museu', 'Caverna', 'Trilha']
    .filter((t) => textoGuia.includes(normB(t))).slice(0, 3);

  // chips de filtro
  // só categorias com algum lugar (sem chip "0")
  const chips = [TODOS, ...CATS.filter((c) => nCat(c.id))].map((c, i) =>
    `<button type="button" class="cat${i === 0 ? ' ativo' : ''}" data-cat="${c.id}" aria-pressed="${i === 0}">${esc(c.id === 'todos' ? 'Tudo' : NOME_CAT[c.id])}<span>${c.id === 'todos' ? lugares.length : nCat(c.id)}</span></button>`).join('');

  // cartões de categoria
  const mirantes = pontos.filter((p) => p.tp === 'mirante');
  const fotoPonto = (lista) => (lista.find((p) => p.fotosOk.length) || {}).fotosOk?.[0] || null;
  const catCards = [
    ...['regional', 'pizza', 'burger', 'cafe', 'doces', 'pousada'].map((id) => ({ id, nome: NOME_CAT[id], href: id === 'pousada' ? '/pousadas/' : `/?cat=${id}#lugares`, filtro: id === 'pousada' ? '' : id, foto: CAT[id].fotoOk, arte: `<span class="cartao-arte" style="--tile:${CAT[id].cor}">${dish(id)}</span>`, n: nCat(id) ? plural(nCat(id), 'lugar', 'lugares') : 'Em breve' })),
    { id: 'mirante', nome: 'Mirantes', href: '/passeios/?tipo=mirante', foto: fotoPonto(mirantes) || IL.mirantes, arte: arteSerraPonto('mirante', 0), n: mirantes.length ? plural(mirantes.length, 'mirante', 'mirantes') : 'Em breve' },
    { id: 'passeios', nome: 'Passeios', href: '/passeios/', foto: fotoPonto(pontos) || IL.passeios, arte: arteSerraPonto('museu', 2), n: pontos.length ? plural(pontos.length, 'passeio', 'passeios') : 'Em breve' }
  ].map((c, i) => `<li><a class="cat-card" href="${c.href}"${c.filtro ? ` data-filtro="${c.filtro}"` : ''} style="--i:${i}">
      <span class="cat-card-media">${c.foto ? `<img src="${c.foto.m}" srcset="${c.foto.srcset}" sizes="(min-width: 1000px) 320px, 46vw" width="${c.foto.w}" height="${c.foto.h}" alt="" loading="lazy" decoding="async">` : c.arte}</span>
      <span class="cat-card-txt"><span class="cat-card-nome">${esc(c.nome)}</span><span class="cat-card-n">${c.n}</span></span>
      <span class="cat-card-seta" aria-hidden="true">${ICON.seta}</span>
    </a></li>`).join('');

  // passeios em destaque
  const ed = pontos.slice(0, 5).map((p, i) => {
    const f = p.fotosOk[0];
    const ent = p.entrada_gratuita ? 'Entrada gratuita' : (+p.entrada_valor > 0 ? `Entrada ${brl(p.entrada_valor)}` : '');
    return `<li class="cartao-item ed-item${i === 0 ? ' ed-grande' : ''}" data-slug="${p.slug}" data-tipo="${p.tp}">
      <a class="ed-card" href="/passeios/${p.slug}/">
        <span class="ed-media">${f ? picture(f, f.legenda, i === 0 ? '(min-width: 1000px) 600px, 100vw' : '(min-width: 1000px) 300px, 70vw', 'ed-foto') : arteSerraPonto(p.tp, i)}<span class="selo" data-status hidden></span></span>
        <span class="ed-txt">
          <span class="ed-tipo">${esc(p.tipoLabel)}</span>
          <span class="cartao-nome ed-nome">${esc(p.nome)}</span>
          ${i === 0 && p.resumo ? `<span class="ed-resumo">${esc(p.resumo)}</span>` : ''}
          <span class="ed-meta">${[ent, p.tempo_visita ? 'visita de ' + esc(p.tempo_visita.charAt(0).toLowerCase() + p.tempo_visita.slice(1)) : ''].filter(Boolean).join(' · ')}</span>
        </span>
      </a>
    </li>`;
  }).join('');
  const dadosPontos = pontos.map((p) => ({ slug: p.slug, h: p.horarios, h24: !!p.acesso_livre }));

  // mapa
  const prev = [
    ...lugares.map((l) => ({ g: l.cat === 'pousada' ? 'ficar' : 'comer', nome: l.nome, lat: +l.latitude, lng: +l.longitude })),
    ...pontos.map((p) => ({ g: 'visitar', nome: p.nome, lat: +p.latitude, lng: +p.longitude }))
  ].filter((x) => isFinite(x.lat) && isFinite(x.lng));
  const nG = (g) => prev.filter((x) => x.g === g).length;
  const exemploPag = lugares.find((l) => l.fotosOk.length) || lugares[0] || EXEMPLOS_OCULTOS.find((l) => l.fotosOk.length) || EXEMPLOS_OCULTOS[0];

  const body = `${topo(false, 'inicio', '/', true)}
<main id="conteudo">
  <section class="hero-serra ${CAPA ? 'com-foto' : 'sem-foto'}" aria-labelledby="hero-titulo">
    <div class="hero-fundo" aria-hidden="true">${SERRA_ARTE}</div>
    ${CAPA ? `<figure class="hero-foto"><img src="${CAPA.l}" srcset="${CAPA.srcset}" sizes="(min-width: 900px) 64vw, 100vw" width="${CAPA.w}" height="${CAPA.h}" alt="${esc(CAPA.legenda || 'Serra de Martins')}" fetchpriority="high" decoding="async">${CAPA.credito ? `<figcaption>${esc(CAPA.legenda)} · foto ilustrativa</figcaption>` : ''}</figure>
    <svg class="hero-frente" viewBox="0 0 1600 200" preserveAspectRatio="none" aria-hidden="true"><path fill="#33503F" opacity=".75" d="M0 92C180 54 302 22 462 52C622 82 722 32 882 22C1042 12 1182 72 1342 62C1462 54 1540 32 1600 36V200H0Z"/><path fill="#193D32" d="M0 152C222 122 422 142 622 122C822 102 1002 152 1202 138C1382 124 1500 142 1600 132V200H0Z"/></svg>` : ''}
    <div class="wrap hero-conteudo">
      <p class="sobretitulo"><span>Martins, RN</span><span aria-hidden="true">·</span><span>Serra de Martins</span></p>
      <h1 id="hero-titulo">Martins tem muito <em>para você descobrir.</em></h1>
      <p class="hero-sub">Os melhores lugares, sabores e experiências da serra em um só lugar.</p>
      ${lugares.length ? `      <form class="busca-serra" role="search" action="/" method="get">
        <label class="sr" for="q">Buscar prato, lugar ou bairro</label>
        ${ICON.busca}
        <input id="q" type="search" name="q" autocomplete="off" placeholder="Comida, passeio, lugar…" enterkeyhint="search">
        <button class="busca-btn" type="submit" aria-label="Buscar"><span>Buscar</span>${ICON.seta}</button>
      </form>
      <div class="sugestoes"><span>Mais buscados</span>${sugestoes.map((t) => `<button type="button" data-sugestao="${esc(t)}">${esc(t)}</button>`).join('')}${pontos.some((p) => p.tp === 'mirante') ? '<a href="/passeios/?tipo=mirante">Mirantes</a>' : ''}</div>
      <p class="hero-status"><span class="ponto-vivo" aria-hidden="true"></span><span id="linha" aria-live="polite">${plural(lugares.length, 'lugar', 'lugares')} ${lugares.some((l) => l.cat === 'pousada') ? 'para comer, beber e ficar na serra' : 'para comer e beber na serra'}.</span></p>` : `<div class="hero-acoes"><a class="btn btn-ouro btn-grande" href="/passeios/">Ver os passeios ${ICON.seta}</a><a class="btn btn-linha btn-grande" href="/mapa/">Abrir o mapa</a></div>`}
      <p class="hero-clima" data-clima="linha" hidden></p>
    </div>
  </section>

  ${lugares.length ? `  <section class="secao cats-sec" id="categorias" aria-labelledby="t-cats">
    <div class="wrap">
      <div class="cabeca">
        <p class="sobretitulo">Explore por categoria</p>
        <h2 id="t-cats">Do café da manhã <em>ao pôr do sol</em></h2>
      </div>
      <ul class="cat-cards">${catCards}</ul>
    </div>
  </section>` : ''}

  ${lugares.length ? `  <section class="secao lugares" id="lugares" aria-labelledby="titulo-lugares">
    <div class="wrap">
      <div class="cabeca cabeca-linha">
        <div>
          <p class="sobretitulo">${lugares.some((l) => l.cat === 'pousada') ? 'Onde comer e ficar' : 'Onde comer'}</p>
          <h2 id="titulo-lugares">Estabelecimentos <span class="contagem" id="contagem">${lugares.length}</span></h2>
        </div>
        <div class="controles">
          <button type="button" class="chave" id="abertos" role="switch" aria-checked="false"><span class="chave-trilho"><span class="chave-bola"></span></span>Abertos agora</button>
          <div class="segmento" role="group" aria-label="Modo de visualização">
            <button type="button" data-modo="lista" aria-pressed="true">Lista</button>
            <button type="button" data-modo="mapa" aria-pressed="false" id="mapa">Mapa</button>
          </div>
        </div>
      </div>
      <div class="cats" role="group" aria-label="Filtrar por categoria">${chips}</div>
      <ul class="grade" id="grade">${lugares.map(cartao).join('')}</ul>
      <div class="mapa-geral" id="mapa-geral" hidden></div>
      <div class="vazio" id="vazio" hidden></div>
    </div>
  </section>` : `  <section class="secao lugares" id="lugares" aria-labelledby="titulo-lugares">
    <div class="wrap">
      ${emBreve({ ic: ICON.garfo || '', rot: 'Onde comer e ficar', titulo: 'Restaurantes, cafés e pousadas <em>em breve</em>', id: 'titulo-lugares',
        txt: 'Estamos cadastrando os melhores lugares da serra. Logo eles aparecem aqui, com cardápio e preços, fotos, avaliações e contato direto pelo WhatsApp.',
        acoes: `<a class="btn btn-pri btn-grande" href="/passeios/">Ver os passeios ${ICON.seta}</a><a class="btn btn-sec btn-grande" href="${wa(SITE.whatsapp_contato, `Olá! Quero colocar meu negócio no ${SITE.nome}.`)}" target="_blank" rel="noopener">Tenho um negócio</a>` })}
    </div>
  </section>`}

  ${blocoHome(eventos, { esc, ICON })}
  ${pontos.length ? `<section class="secao passeios-ed" id="passeios" aria-labelledby="t-passeios">
    <div class="wrap">
      <div class="cabeca cabeca-linha">
        <div>
          <p class="sobretitulo">Passeios e paisagens</p>
          <h2 id="t-passeios">A serra <em>vista de perto</em></h2>
          <p class="cabeca-txt">Igrejas, museus, mirantes e trilhas, com horário de visita, entrada e como chegar.</p>
        </div>
        <a class="link-seta" href="/passeios/">Ver todos os passeios ${ICON.seta}</a>
      </div>
      <ul class="ed-grade">${ed}</ul>
      <div class="clima-bloco clima-escuro" data-clima="previsao" hidden></div>
    </div>
    <script id="dados-pontos" type="application/json">${JSON.stringify(dadosPontos).replace(/</g, '\\u003c')}</script>
  </section>` : ''}

  <section class="secao mapa-sec" aria-labelledby="t-mapa">
    <div class="wrap mapa-sec-in">
      <div class="mapa-sec-txt">
        <p class="sobretitulo">Mapa</p>
        <h2 id="t-mapa">Tudo pertinho, <em>no mesmo mapa</em></h2>
        <p>Restaurantes, pousadas e passeios de Martins num só lugar, com a rota até a porta pelo celular.</p>
        <ul class="legenda">
          ${nG('comer') ? `<li><i class="lg lg-comer"></i>Comer<b>${nG('comer')}</b></li>` : ''}
          ${nG('ficar') ? `<li><i class="lg lg-ficar"></i>Ficar<b>${nG('ficar')}</b></li>` : ''}
          <li><i class="lg lg-visitar"></i>Visitar<b>${nG('visitar')}</b></li>
        </ul>
        <a class="btn btn-pri btn-grande" href="/mapa/">Abrir o mapa completo ${ICON.seta}</a>
      </div>
      <a class="mapa-quadro" href="/mapa/" aria-label="Abrir o mapa completo de Martins">
        <span class="mapa-previa" id="mapa-previa"></span>
        <span class="mapa-quadro-rot">${ICON.pin}${plural(prev.length, 'ponto', 'pontos')} no mapa</span>
      </a>
    </div>
    <script id="dados-previa" type="application/json">${JSON.stringify(prev).replace(/</g, '\\u003c')}</script>
  </section>

  <section class="secao faq-sec" id="perguntas" aria-labelledby="t-faq">
    <div class="wrap faq-in">
      <div class="cabeca">
        <p class="sobretitulo">Antes de subir a serra</p>
        <h2 id="t-faq">Perguntas <em>frequentes</em></h2>
        <p class="cabeca-txt">O básico para planejar a visita a Martins.</p>
      </div>
      <div class="faq-lista">${FAQ.map(([q, r], i) => `<details class="faq"${i === 0 ? ' open' : ''}><summary><h3>${q}</h3><span class="faq-ico" aria-hidden="true"></span></summary><p>${r}</p></details>`).join('')}</div>
    </div>
  </section>

  <section class="negocio" id="cadastro" aria-labelledby="t-negocio">
    <div class="wrap">
      <div class="negocio-in">
        <svg class="negocio-serra" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 230C120 200 220 160 340 180C460 200 540 120 660 110C780 100 860 170 980 160C1080 152 1140 120 1200 128"/><path d="M0 268C160 246 300 226 460 244C620 262 740 212 900 206C1020 202 1120 232 1200 226"/></svg>
        <div class="negocio-txt">
          <p class="sobretitulo">Para estabelecimentos</p>
          <h2 id="t-negocio">Seu negócio no guia de quem <em>chega à serra.</em></h2>
          <p>Restaurantes, cafés, pousadas e passeios de Martins ganham uma página completa, pronta para ser encontrada por quem visita a cidade.</p>
        </div>
        <ul class="negocio-lista">
          <li><b>Cardápio com preços</b><span>Em formato de livro, fácil de ler no celular.</span></li>
          <li><b>Fotos e localização</b><span>Galeria de fotos e rota até a porta.</span></li>
          <li><b>Contato direto</b><span>WhatsApp, telefone e Instagram a um toque.</span></li>
        </ul>
        <div class="negocio-acoes">
          <a class="btn btn-ouro btn-grande" href="${wa(SITE.whatsapp_contato, `Olá! Quero colocar meu negócio no ${SITE.nome}.`)}" target="_blank" rel="noopener">${ICON.wa}Cadastrar meu negócio</a>
          ${exemploPag ? `<a class="btn btn-linha btn-grande" href="/lugar/${exemploPag.slug}/">Ver uma página de exemplo</a>` : ''}
          ${EXEMPLO_POUSADA ? `<a class="btn btn-linha btn-grande" href="/exemplo-pousada">Ver exemplo de pousada</a>` : ''}
        </div>
      </div>
    </div>
  </section>
</main>
${rodape()}
<script id="dados" type="application/json">${JSON.stringify({ lugares: dados, cats: catsJson, pontos: pontosBusca, cadastro: SITE.whatsapp_contato ? wa(SITE.whatsapp_contato, `Olá! Quero colocar meu negócio no ${SITE.nome}.`) : '' }).replace(/</g, '\\u003c')}</script>`;

  const jsonld = JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.nome, alternateName: ['Guia de Martins', 'Guia Martins RN'], url: URL_BASE + '/', inLanguage: 'pt-BR' },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: semTags(r) } })) }
  ]);
  return layout({
    title: `${SITE.nome}: o que fazer, onde comer e onde ficar em Martins, RN`,
    desc: `${SITE.nome}: o guia de ${SITE.cidade}. Onde comer, onde ficar e o que fazer na serra, com cardápios e preços, pousadas, passeios e mapa.`,
    body, jsonld, bodyClass: 'pg-home', og: CAPA ? CAPA.og : '/og.jpg',
    scripts: `<script src="/home.js?v=${VERSION}" defer></script><script src="/clima.js?v=${VERSION}" defer></script>${eventos.length ? `<script src="/agenda.js?v=${VERSION}" defer></script>` : ''}${pontos.length ? `<script src="/passeios.js?v=${VERSION}" defer></script>` : ''}`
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
  return FICHA.lugar(l);
}

const H = { picture, esc, brl, layout, topo, rodape, ICON, SITE, URL_BASE, VERSION, DIAS, DIAS_NOME, wa, CAT, dish, marcaHTML, emBreve };
const FICHA = criarFicha({ ...H, PS, PZ, SERRA_ARTE, faixaPreco, notaExemplo, cartao, ILUSTRA, arteSerraPonto, horariosTexto, lugares });

// ---------- montar ----------
// estáticos
const cp = (from, to) => { fs.mkdirSync(path.dirname(path.join(DIST, to)), { recursive: true }); fs.copyFileSync(from, path.join(DIST, to)); };
for (const f of ['styles.css', 'passeios.css', 'app.js', 'home.js', 'lugar.js', 'passeios.js', 'mapa.js', 'avaliacoes.js', 'avaliacoes.css', 'serra.css', 'estabelecimento.css', 'estabelecimento.js', 'cardapio.js', 'clima.js', 'agenda.js', 'pousadas.css', 'pousadas.js', 'sw.js']) cp(path.join(ROOT, 'src', f), f);
for (const f of ['painel.js', 'painel.css']) cp(path.join(ROOT, 'src', 'painel', f), 'painel/' + f);
cp(path.join(ROOT, 'node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'), 'fonts/geist-latin-wght-normal.woff2');
cp(path.join(ROOT, 'node_modules/@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2'), 'fonts/geist-latin-ext-wght-normal.woff2');
for (const v of ['400-normal', '400-italic', '500-normal', '600-normal']) cp(path.join(ROOT, `node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-${v}.woff2`), `fonts/eb-garamond-latin-${v}.woff2`);
cp(path.join(ROOT, 'node_modules/leaflet/dist/leaflet.css'), 'vendor/leaflet.css');
cp(path.join(ROOT, 'node_modules/leaflet/dist/leaflet.js'), 'vendor/leaflet.js');
// versão no service worker
write('sw.js', fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8').replace('__VERSAO__', VERSION));

// ícones
const sinal = (cor) => `<circle cx="22.5" cy="9" r="3.8" fill="#C5A66B"/><path d="M1.5 27 11.6 12.4l5.8 7.9 3.7-4.8L30.5 27z" fill="${cor}"/>`;
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#193D32"/><g transform="translate(96 92) scale(10)">${sinal('#F5F0E6')}</g></svg>`;
write('icons/icon.svg', iconSvg);
const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#193D32"/><g transform="translate(144 140) scale(7)">${sinal('#F5F0E6')}</g></svg>`;
for (const [n, s, svg] of [['icon-48.png', 48, iconSvg], ['icon-96.png', 96, iconSvg], ['icon-192.png', 192, iconSvg], ['icon-512.png', 512, iconSvg], ['apple-touch-icon.png', 180, maskSvg], ['maskable-512.png', 512, maskSvg]]) {
  write('icons/' + n, await sharp(Buffer.from(svg)).resize(s, s).png().toBuffer());
}
// imagem de compartilhamento padrão
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#F5F0E6"/><path d="M0 430C160 360 280 340 430 372C580 404 680 270 860 262C1010 256 1110 310 1200 336V630H0Z" fill="#8FA38D"/><path d="M0 520C220 470 400 492 600 452C800 412 980 482 1200 442V630H0Z" fill="#193D32"/><circle cx="960" cy="200" r="46" fill="#C5A66B"/><text x="80" y="220" font-family="Georgia, serif" font-size="92" fill="#193D32">${esc(SITE.nome)}</text><text x="82" y="290" font-family="Geist, Arial, sans-serif" font-size="32" fill="#333B36">Onde comer, ficar e passear em Martins, RN</text></svg>`;
write('og.jpg', await sharp(Buffer.from(ogSvg)).jpeg({ quality: 85 }).toBuffer());

write('manifest.webmanifest', JSON.stringify({
  name: SITE.nome, short_name: SITE.nome.slice(0, 12), description: SITE.slogan, lang: 'pt-BR', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#F5F0E6', theme_color: '#193D32',
  icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
}, null, 2));

write('index.html', home());
for (const l of [...lugares, ...EXEMPLOS_OCULTOS]) write(`lugar/${l.slug}/index.html`, lugarPage(l));
write('passeios/index.html', PS.paginaLista(pontos, H));
write('agenda/index.html', paginaAgenda(eventos, H));
for (const [f, c] of arquivosIcs(eventos, H)) write(f, c);
write('pousadas/index.html', PZ.paginaPousadas(lugares.filter((l) => l.cat === 'pousada').sort((a, b) => (a.exemplo ? 1 : 0) - (b.exemplo ? 1 : 0) || a.nome.localeCompare(b.nome, 'pt-BR')), { ...H, ILUSTRA, notaExemplo }));
for (const p of pontos) write(`passeios/${p.slug}/index.html`, FICHA.ponto(p, pontos));
write('mapa/index.html', PS.paginaMapa(lugares, pontos, H));
// painel administrativo (a antiga moderação em /admin/ redireciona para cá)
write('painel/index.html', `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#193D32">
<title>Painel | ${esc(SITE.nome)}</title>
<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/painel/painel.css?v=${VERSION}">
</head>
<body>
<div id="app" class="pn-login"><noscript>O painel precisa de JavaScript ativado.</noscript></div>
<script src="/painel/painel.js?v=${VERSION}" defer></script>
</body>
</html>
`);
write('_redirects', (EXEMPLO_POUSADA ? `/exemplo-pousada /lugar/${EXEMPLO_POUSADA.slug}/ 302\n/exemplo-pousada/ /lugar/${EXEMPLO_POUSADA.slug}/ 302\n` : '') + '/admin /painel/ 301\n/admin/ /painel/ 301\n/admin/* /painel/ 301\n/passeios/museu-da-serra/ /passeios/museu-historico-de-martins/ 301\n/passeios/museu-da-serra /passeios/museu-historico-de-martins/ 301\n/passeios/capela-do-alto/ /passeios/ 301\n/passeios/capela-do-alto /passeios/ 301\n/passeios/casarao-do-centro/ /passeios/ 301\n/passeios/casarao-do-centro /passeios/ 301\n/passeios/mirante-da-pedra-grande/ /passeios/ 301\n/passeios/mirante-da-pedra-grande /passeios/ 301\n/passeios/trilha-das-pedras/ /passeios/ 301\n/passeios/trilha-das-pedras /passeios/ 301\n');
// catálogo público resumido, usado pela visão geral do painel
write('_dados/catalogo.json', JSON.stringify({
  gerado: new Date().toISOString(),
  lugares: lugares.map((l) => ({ slug: l.slug, nome: l.nome, cat: l.cat, catLabel: l.catLabel, exemplo: !!l.exemplo })),
  pontos: pontos.map((p) => ({ slug: p.slug, nome: p.nome, exemplo: !!p.exemplo }))
}));
write('404.html', layout({ title: `Página não encontrada | ${SITE.nome}`, desc: 'Página não encontrada.', body: `${topo(true)}<main id="conteudo" class="wrap nao-achou"><h1>Essa página não existe.</h1><p>O endereço pode ter mudado. Veja todos os lugares na página inicial.</p><a class="btn btn-pri" href="/">Ver todos os lugares</a></main>${rodape()}` }));
// Sobre, Privacidade e Termos de Uso (links no rodapé)
const LEG = paginasLegais({ SITE, esc, wa, layout, topo, rodape, comPousadas: lugares.some((l) => l.cat === 'pousada') });
write('sobre/index.html', LEG.sobre);
write('privacidade/index.html', LEG.privacidade);
write('termos/index.html', LEG.termos);
write('offline.html', layout({ title: `Sem conexão | ${SITE.nome}`, desc: 'Sem conexão.', body: `${topo(true)}<main id="conteudo" class="wrap nao-achou"><h1>Você está sem internet.</h1><p>As páginas que você já abriu continuam disponíveis. Tente de novo quando o sinal voltar.</p><a class="btn btn-pri" href="/">Tentar de novo</a></main>` }));
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /painel/\nDisallow: /_dados/\nDisallow: /api/\nSitemap: ${URL_BASE}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${URL_BASE}/</loc></url>\n${lugares.filter((l) => !l.exemplo).map((l) => `<url><loc>${URL_BASE}/lugar/${l.slug}/</loc></url>`).join('\n')}\n<url><loc>${URL_BASE}/pousadas/</loc></url>\n<url><loc>${URL_BASE}/passeios/</loc></url>\n<url><loc>${URL_BASE}/mapa/</loc></url>\n${eventos.length ? `<url><loc>${URL_BASE}/agenda/</loc></url>\n` : ''}<url><loc>${URL_BASE}/sobre/</loc></url>\n<url><loc>${URL_BASE}/privacidade/</loc></url>\n<url><loc>${URL_BASE}/termos/</loc></url>\n${pontos.filter((p) => !p.exemplo).map((p) => `<url><loc>${URL_BASE}/passeios/${p.slug}/</loc></url>`).join('\n')}\n</urlset>\n`);
write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Content-Security-Policy: frame-ancestors 'self'; object-src 'none'; base-uri 'self'\n  Permissions-Policy: camera=(), microphone=(), payment=(), usb=()\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/vendor/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n/painel/*\n  ! Content-Security-Policy\n  ! Permissions-Policy\n  X-Frame-Options: DENY\n  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'\n  Referrer-Policy: no-referrer\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n/_dados/*\n  X-Robots-Tag: noindex\n  Cache-Control: no-store\n`);
console.log('  pronto: dist/');

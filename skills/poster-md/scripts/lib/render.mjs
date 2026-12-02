// Render an event to one self-contained HTML page per poster.
// The output is print-ready: @page matches the format. An inline script
// fits the text: it shrinks the details until every region fits, then finds
// the largest headline that fits its box by binary search (lib/fit.mjs).
// It sets data-fit="ok" on <html> when everything fits.

import { esc, escLines, langDir, baseLang, displayUrl } from './text.mjs';
import { FORMATS, FORMAT_IDS, DEFAULT_FORMAT, pxSize, shapeOf } from './formats.mjs';
import { describeWhen } from './when.mjs';
import { fitSize } from './fit.mjs';
import { qrSvg } from './qr.mjs';
import { hash, dice, HEX, onColour } from './art.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME, PREVIEW_THEMES } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d9d9d6;min-height:100vh;padding:32px 16px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.sheet{direction:ltr;width:fit-content;margin:0 auto;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.1),0 18px 44px rgba(0,0,0,.22)}
.poster{position:relative;width:var(--w);height:var(--h);overflow:hidden;--u:calc(var(--w) / 100);--s:1;transform-origin:0 0;
  font-size:calc(var(--u) * 2.2 * var(--s));line-height:1.3;overflow-wrap:break-word;font-kerning:normal;font-variant-ligatures:common-ligatures}
.p-art{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.p-art>svg{position:absolute;inset:0;display:block;width:100%;height:100%}
.p-frame{position:absolute;inset:0;overflow:hidden;display:grid;min-width:0}
.p-frame>*{min-width:0}
.p-head{min-height:0;min-width:0;overflow:hidden;display:flex}
.p-title{flex:1 1 auto;min-width:0;margin:0;font-size:calc(var(--u) * 10);overflow-wrap:normal;word-break:normal;hyphens:manual;text-wrap:balance}
.fit{min-height:0;overflow:hidden}
.p-lineup{list-style:none}
.qr-svg{display:block;width:100%;height:auto}
.poster :where(time){font:inherit}
.poster:lang(ja) .p-title,.poster:lang(zh) .p-title,.poster:lang(ko) .p-title{word-break:auto-phrase;line-break:strict}
.poster:lang(ar) *,.poster:lang(fa) *,.poster:lang(ur) *,.poster:lang(he) *{letter-spacing:0!important}
.board{display:flex;flex-wrap:wrap;gap:40px 32px;justify-content:center;align-items:flex-start}
.board figure{display:flex;flex-direction:column;align-items:center;gap:12px;width:var(--fig,360px);max-width:100%}
.board figure .sheet{margin:0}
.board figcaption{font:500 14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d1f23;text-align:center}
.board figcaption span{color:#55595f;font-weight:400}
[data-view=native] body{padding:0;background:none;min-height:0}
[data-view=native] .sheet{box-shadow:none;margin:0}
@media print{
  html,body{width:var(--page-w);height:var(--page-h)}
  body{background:none;padding:0;min-height:0}
  .sheet{box-shadow:none;margin:0;width:auto!important;height:auto!important;overflow:visible}
  .poster{transform:none!important}
}`;

// The fit script. fitSize is the tested function from lib/fit.mjs, inlined as is.
const FIT_SCRIPT = `(function(){
var fitSize=${fitSize.toString()};
var native=location.hash==='#native';
if(native)document.documentElement.setAttribute('data-view','native');
function num(el,n,d){var v=parseFloat(getComputedStyle(el).getPropertyValue(n));return isNaN(v)?d:v;}
// Tolerance: a quarter of a poster unit. Tight line-heights let the inline
// content area poke out by a pixel or two without any glyph being cut.
var tol=1;
function over(el){return el.scrollHeight>el.clientHeight+tol||el.scrollWidth>el.clientWidth+tol;}
// The title must fit inside the head box. Overflow toward the top or the start
// side does not show in scrollHeight, so compare the title's own size instead.
function headFits(head,t){var cs=getComputedStyle(head);
  var h=head.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
  return t.scrollHeight<=h+tol&&t.scrollWidth<=t.clientWidth+1&&head.scrollWidth<=head.clientWidth+tol;}
function fitPoster(p){
  var frame=p.querySelector('.p-frame'),head=p.querySelector('.p-head'),t=p.querySelector('.p-title');
  if(!frame||!head||!t)return false;
  var regions=[frame].concat([].slice.call(p.querySelectorAll('.fit')));
  function bad(){for(var i=0;i<regions.length;i++){if(over(regions[i]))return true;}return false;}
  var u=p.offsetWidth/100,lo=num(p,'--hmin',5)*u,hi=num(p,'--hmax',30)*u;
  tol=Math.max(1,u*0.25);
  t.style.fontSize=lo+'px';
  var s=1;p.style.setProperty('--s','1');
  while(bad()&&s>0.5){s=Math.round((s-0.04)*100)/100;p.style.setProperty('--s',String(s));}
  var r=fitSize(lo,hi,function(v){t.style.fontSize=v+'px';return headFits(head,t)&&!bad();},Math.max(0.5,u*0.1));
  t.style.fontSize=r.size+'px';
  var ok=r.ok&&!bad()&&headFits(head,t);
  p.setAttribute('data-scale',String(s));
  p.setAttribute('data-head',(r.size/u).toFixed(2));
  p.setAttribute('data-fit',ok?'ok':'overflow');
  return ok;
}
function view(){
  document.querySelectorAll('.sheet').forEach(function(sh){
    var p=sh.querySelector('.poster');if(!p)return;
    var k=1;
    if(!native){var par=sh.parentElement,cs=getComputedStyle(par);
      var avail=par.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
      k=Math.min(1,avail/p.offsetWidth);}
    sh.style.width=k<1?p.offsetWidth*k+'px':'';sh.style.height=k<1?p.offsetHeight*k+'px':'';
    p.style.transform=k<1?'scale('+k+')':'';
  });
}
function fit(){var bad=0;document.querySelectorAll('.poster').forEach(function(p){if(!fitPoster(p))bad++;});
  document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');view();}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
addEventListener('load',fit);addEventListener('beforeprint',fit);addEventListener('resize',view);
})();`;

const SCRIPT_FONTS = {
  ja: { sans: 'Noto+Sans+JP:wght@400;700;900', serif: 'Noto+Serif+JP:wght@400;700;900' },
  zh: { sans: 'Noto+Sans+SC:wght@400;700;900', serif: 'Noto+Serif+SC:wght@400;700;900' },
  ko: { sans: 'Noto+Sans+KR:wght@400;700;900', serif: 'Noto+Serif+KR:wght@400;700;900' },
  ar: { sans: 'Noto+Kufi+Arabic:wght@400;700;900', serif: 'Noto+Naskh+Arabic:wght@400;700' },
  fa: { sans: 'Noto+Kufi+Arabic:wght@400;700;900', serif: 'Noto+Naskh+Arabic:wght@400;700' },
  ur: { sans: 'Noto+Kufi+Arabic:wght@400;700;900', serif: 'Noto+Naskh+Arabic:wght@400;700' },
  he: { sans: 'Noto+Sans+Hebrew:wght@400;700;900', serif: 'Noto+Serif+Hebrew:wght@400;700;900' },
};

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickFormat(id) {
  const format = FORMATS[id];
  if (!format) throw new Error(`unknown format "${id}"; use one of: ${FORMAT_IDS.join(', ')}`);
  return { id, ...format };
}

function fontLink(themes, lang) {
  const script = SCRIPT_FONTS[baseLang(lang)];
  const families = [...new Set(themes.flatMap((t) => [...(t.fonts || []), ...(script ? [script[t.script || 'sans']] : [])]))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=block">`;
}

/**
 * Everything a theme may place, already escaped. Themes only arrange these
 * strings; they never see raw user text, so they cannot forget to escape it.
 */
export function buildParts(doc, id = 'p0') {
  const lang = doc.lang || 'en';
  const w = describeWhen(doc, lang);
  const when = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, typeof v === 'string' ? esc(v) : v]));
  const lineup = (doc.lineup || []).map((x) => (typeof x === 'string' ? { name: esc(x.trim()), role: '' } : { name: esc(x.name.trim()), role: esc((x.role || '').trim()) }));
  const words = String(doc.title).replace(/\r\n?/g, '\n').split(/([ \t]+|\n)/).filter((x) => x && !/^[ \t]+$/.test(x));
  const seed = hash(`${doc.title}|${doc.start}`);
  const qrOn = !!doc.url && doc.qr !== false;
  return {
    id,
    lang: esc(lang),
    title: escLines(doc.title),
    titleWords: words.map((x) => (x === '\n' ? { br: true } : { html: esc(x) })),
    subtitle: esc(doc.subtitle || ''),
    kicker: esc(doc.kicker || ''),
    venue: esc(doc.venue || ''),
    address: esc(doc.address || ''),
    price: esc(doc.price || ''),
    organiser: esc(doc.organiser || ''),
    url: esc(displayUrl(doc.url || '')),
    qr: qrOn ? qrSvg(doc.url, { title: displayUrl(doc.url) }) : '',
    lineup,
    when,
    /** A fresh seeded random source; call it once per drawing for stable output. */
    dice: (salt = 0) => dice((seed + salt * 7919) >>> 0),
  };
}

/** <time datetime=…> around already-escaped text. */
export function timeTag(when, inner) {
  return `<time datetime="${when.iso}">${inner}</time>`;
}

/** One poster in its sheet. */
function poster(doc, theme, format, id) {
  const p = buildParts(doc, id);
  const px = pxSize(format);
  const shape = shapeOf(format);
  const accent = typeof doc.colour === 'string' && HEX.test(doc.colour) ? doc.colour.toLowerCase() : null;
  const vars = [`--w:${format.w}${format.unit}`, `--h:${format.h}${format.unit}`];
  if (accent) vars.push(`--accent:${accent}`, `--on-accent:${onColour(accent)}`);
  // H: the poster height in units, where the width is 100 (for art viewBoxes).
  const H = Math.round((10000 * format.h) / format.w) / 100;
  const ctx = { shape, H, px, format: format.id, kind: format.kind, accent, timeTag: (inner) => timeTag(p.when, inner) };
  // The sheet is always left to right, so the scaled preview anchors at its
  // left edge; the poster itself takes the page's direction back.
  return `<div class="sheet"><article class="poster theme-${theme.id}" dir="${langDir(doc.lang || 'en')}" data-theme="${theme.id}" data-format="${format.id}" data-shape="${shape}" data-px="${px.w}x${px.h}" style="${vars.join(';')}">
${theme.render(p, ctx)}
</article></div>`;
}

function page({ doc, themes, format, body, webfonts, title }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title || doc.title)}</title>
${webfonts ? fontLink(themes, lang) : ''}
<style>
@page{size:${format.w}${format.unit} ${format.h}${format.unit};margin:0}
:root{--page-w:${format.w}${format.unit};--page-h:${format.h}${format.unit}}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Render one print-ready poster. Options override the document's theme and format. */
export function renderPoster(doc, { theme, format, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const f = pickFormat(format || doc.format || DEFAULT_FORMAT);
  return page({ doc, themes: [t], format: f, body: poster(doc, t, f, 'p0'), webfonts });
}

/** The themes the preview shows by default: the document's theme first, three in all. */
export function previewThemes(doc) {
  if (!doc.theme || !THEMES[doc.theme]) return PREVIEW_THEMES;
  return [doc.theme, ...PREVIEW_THEMES.filter((t) => t !== doc.theme)].slice(0, 3);
}

/**
 * Several posters side by side on one screen page, scaled down: either one
 * format in several themes (the pick step), or one theme in several formats.
 */
export function renderBoard(doc, { themes, formats, webfonts = true, width = 360 } = {}) {
  const ts = (themes || previewThemes(doc)).map(pickTheme);
  const fs = (formats || [doc.format || DEFAULT_FORMAT]).map(pickFormat);
  const items = [];
  for (const t of ts) for (const f of fs) items.push({ t, f });
  const body = `<div class="board" style="--fig:${Number(width) || 360}px">
${items
  .map(({ t, f }, i) => `<figure>${poster(doc, t, f, `p${i}`)}<figcaption>${esc(t.id)} <span>· ${esc(t.label)} · ${esc(f.label)}</span></figcaption></figure>`)
  .join('\n')}
</div>`;
  return page({ doc, themes: ts, format: fs[0], body, webfonts, title: `${doc.title} · ${ts.length > 1 ? 'themes' : 'formats'}` });
}

/** Back-compatible name for the pick step: one format, several themes. */
export function renderPreview(doc, { themes, format, webfonts = true } = {}) {
  return renderBoard(doc, { themes, formats: [format || doc.format || DEFAULT_FORMAT], webfonts });
}

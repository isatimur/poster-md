// Bauhaus: a seeded field of geometric tiles in red, yellow, blue and black
// on warm grey paper, a heavy geometric sans set lowercase (after Herbert
// Bayer's universal alphabet), a black band and a round price badge.

import { u, us, join, tag, timeLine } from './kit.mjs';

const INK = '#141414';
const PAPER = '#e9e6df';
const YELLOW = '#f2b51d';
const BLUE = '#1f4f9e';
// Colour classes (bh-c0 is the accent), so the user's colour reaches the SVG through CSS.
const COLOURS = [0, 1, 2, 3, 4];

/** One 100 x 100 tile: a background and one shape in another colour. */
function tile(d, x, y) {
  const bg = d.pick(COLOURS);
  let fg = d.pick(COLOURS);
  while (fg === bg) fg = d.pick(COLOURS);
  const kind = d.pick(['quarter', 'quarter', 'half', 'circle', 'ring', 'triangle', 'bars', 'square', 'quarter2']);
  const rot = d.pick([0, 90, 180, 270]);
  let shape;
  switch (kind) {
    case 'quarter':
      shape = `<path d="M0 0L100 0A100 100 0 0 1 0 100Z" transform="rotate(${rot} 50 50)"/>`;
      break;
    case 'quarter2':
      shape = `<path d="M0 100A100 100 0 0 1 100 0V100Z" transform="rotate(${rot} 50 50)"/>`;
      break;
    case 'half':
      shape = `<path d="M0 50A50 50 0 0 1 100 50Z" transform="rotate(${rot} 50 50)"/>`;
      break;
    case 'circle':
      shape = '<circle cx="50" cy="50" r="38"/>';
      break;
    case 'ring':
      shape = `<circle cx="50" cy="50" r="31" class="bh-s${fg}" stroke-width="16"/>`;
      break;
    case 'triangle':
      shape = `<path d="M0 100L50 0L100 100Z" transform="rotate(${rot} 50 50)"/>`;
      break;
    case 'bars':
      shape = `<g transform="rotate(${rot} 50 50)"><rect x="0" y="12" width="100" height="14"/><rect x="0" y="43" width="100" height="14"/><rect x="0" y="74" width="100" height="14"/></g>`;
      break;
    default:
      shape = '<rect x="22" y="22" width="56" height="56"/>';
  }
  return `<g transform="translate(${x} ${y})"><rect width="100" height="100" class="bh-c${bg}"/><g class="bh-c${fg}">${shape}</g></g>`;
}

function field(p, cols, rows) {
  const d = p.dice(7);
  let out = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out += tile(d, c * 100, r * 100);
  // One big circle across the grid ties the tiles into a single composition.
  const cx = d.int(1, cols - 1) * 100;
  const cy = d.int(1, rows - 1) * 100;
  out += `<circle cx="${cx}" cy="${cy}" r="${d.pick([90, 100, 120])}" class="bh-s3" stroke-width="6"/>`;
  return out;
}

export default {
  id: 'bauhaus',
  label: 'Bauhaus',
  mood: 'A field of circles, quarter-circles and bars in red, yellow and blue, with a heavy geometric sans set lowercase.',
  fonts: ['Jost:ital,wght@0,300..900;1,400'],
  script: 'sans',
  css: `
.theme-bauhaus{--accent:#d8352a;--on-accent:#ffffff;--hmin:5;--hmax:24;background:${PAPER};color:${INK};
  font-family:"Jost","Futura","Century Gothic","Avenir Next","Noto Sans JP","Noto Kufi Arabic",sans-serif}
.theme-bauhaus .bh-c0{fill:var(--accent)}
.theme-bauhaus .bh-c1{fill:${YELLOW}}
.theme-bauhaus .bh-c2{fill:${BLUE}}
.theme-bauhaus .bh-c3{fill:${INK}}
.theme-bauhaus .bh-c4{fill:${PAPER}}
.theme-bauhaus .bh-s0,.theme-bauhaus .bh-s1,.theme-bauhaus .bh-s2,.theme-bauhaus .bh-s3,.theme-bauhaus .bh-s4{fill:none}
.theme-bauhaus .bh-s0{stroke:var(--accent)}
.theme-bauhaus .bh-s1{stroke:${YELLOW}}
.theme-bauhaus .bh-s2{stroke:${BLUE}}
.theme-bauhaus .bh-s3{stroke:${INK}}
.theme-bauhaus .bh-s4{stroke:${PAPER}}
.theme-bauhaus .p-frame{grid-template-rows:minmax(0,1.25fr) auto minmax(${u(20)},1fr) auto auto auto}
.theme-bauhaus .bh-art{position:relative;min-height:0}
.theme-bauhaus .bh-art>svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.theme-bauhaus .bh-band{display:flex;flex-wrap:wrap;gap:${u(0.4)} ${u(3)};background:${INK};color:${PAPER};padding:${u(1.5)} ${u(32)} ${u(1.5)} ${u(6)};
  font-size:${us(1.7)};font-weight:500;letter-spacing:.16em;text-transform:uppercase;line-height:1.25}
.theme-bauhaus:is(:lang(ar),:lang(he),:lang(fa),:lang(ur)) .bh-band{padding:${u(1.5)} ${u(6)} ${u(1.5)} ${u(32)}}
.theme-bauhaus .bh-band span+span{color:${YELLOW}}
.theme-bauhaus .p-head{padding:${u(3)} ${u(6)} ${u(1)};align-items:flex-end}
.theme-bauhaus .p-title{font-weight:800;text-transform:lowercase;letter-spacing:-.035em;line-height:.9}
.theme-bauhaus .bh-sub{padding:0 ${u(6)} ${u(2.6)};font-size:${us(2.6)};font-weight:400;line-height:1.2;max-width:${u(86)}}
.theme-bauhaus .bh-info{display:grid;grid-template-columns:auto 1fr 1fr;gap:${u(2)} ${u(4)};padding:${u(2.6)} ${u(6)} ${u(5)};border-top:${u(0.6)} solid ${INK};font-size:${us(1.9)};line-height:1.28;align-items:start}
.theme-bauhaus .bh-date{line-height:1.25}
.theme-bauhaus .bh-date time{display:flex;align-items:flex-end;gap:${u(1)};margin-bottom:${u(1.4)}}
.theme-bauhaus .bh-day{font-weight:300;font-size:${us(14)};line-height:.8;letter-spacing:-.05em;color:var(--accent)}
.theme-bauhaus .bh-month{font-weight:700;font-size:${us(2.6)};text-transform:lowercase;line-height:1}
.theme-bauhaus .bh-soft{display:block;font-weight:400}
.theme-bauhaus .bh-venue{display:block;font-weight:700;font-size:${us(2.5)};line-height:1.1;margin-bottom:${u(0.6)}}
.theme-bauhaus .p-lineup li{display:flex;gap:.55em;align-items:baseline;padding-block:.12em}
.theme-bauhaus .p-lineup li::before{content:"";flex:none;width:.62em;height:.62em;border-radius:50%;background:var(--accent);transform:translateY(-.02em)}
.theme-bauhaus .p-lineup li:nth-child(3n+2)::before{background:${YELLOW};border-radius:0}
.theme-bauhaus .p-lineup li:nth-child(3n)::before{background:${BLUE};border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%)}
.theme-bauhaus .p-lineup b{font-weight:600}
.theme-bauhaus .p-lineup span{font-weight:400;opacity:.72}
.theme-bauhaus .bh-badge{position:absolute;inset-inline-end:${u(6)};bottom:${u(-9)};width:${u(22)};height:${u(22)};border-radius:50%;background:${YELLOW};color:${INK};
  display:grid;place-items:center;text-align:center;padding:${u(3)};font-weight:700;font-size:${us(2.5)};line-height:1.08;transform:rotate(-10deg);box-shadow:0 0 0 ${u(0.6)} ${INK};z-index:1}
.theme-bauhaus .bh-foot{display:grid;grid-template-columns:1fr auto;gap:${u(3)};align-items:end;padding:0 ${u(6)} ${u(5)}}
.theme-bauhaus .bh-url{font-size:${us(1.7)};font-weight:500;letter-spacing:.02em;overflow-wrap:anywhere}
.theme-bauhaus .bh-qr{width:${u(12)};border:${u(0.6)} solid ${INK}}
.theme-bauhaus .bh-qr rect{fill:#ffffff}
.theme-bauhaus .bh-qr path{fill:${INK}}
.theme-bauhaus[data-shape=square] .p-frame{grid-template-rows:minmax(0,.7fr) auto minmax(${u(16)},1fr) auto auto auto}
.theme-bauhaus[data-shape=square] .bh-day{font-size:${us(10)}}
.theme-bauhaus[data-shape=square] .bh-badge{width:${u(17)};height:${u(17)};bottom:${u(-6)};font-size:${us(2)};padding:${u(2.2)}}
.theme-bauhaus[data-shape=square] .bh-info{padding-bottom:${u(3)}}
.theme-bauhaus[data-shape=square] .bh-foot{padding-bottom:${u(4)}}
.theme-bauhaus[data-shape=square] .bh-qr{width:${u(10)}}
.theme-bauhaus[data-shape=tall] .bh-band{padding-top:${u(13)}}
.theme-bauhaus[data-shape=tall] .p-frame{grid-template-rows:auto minmax(0,1.3fr) minmax(${u(20)},1fr) auto auto auto}
.theme-bauhaus[data-shape=tall] .bh-info{grid-template-columns:auto 1fr}
.theme-bauhaus[data-shape=tall] .bh-info .bh-lineup{grid-column:1/-1}
.theme-bauhaus[data-shape=tall] .bh-foot{padding-bottom:${u(16)}}
`,
  render(p, ctx) {
    const rows = ctx.shape === 'square' ? 2 : ctx.shape === 'tall' ? 5 : 3;
    const art = field(p, 4, rows + 1);
    const w = p.when;
    const day = w.multiDay ? `${w.day}–${w.endDay}` : w.day;
    const band = `<div class="bh-band">${tag('span', '', p.organiser) || '<span></span>'}${tag('span', '', p.kicker)}</div>`;
    const badge = p.price ? `<div class="bh-badge fit" dir="auto">${p.price}</div>` : '';
    const artCell = `<div class="bh-art"><svg viewBox="0 0 400 ${(rows + 1) * 100}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${art}</svg>${badge}</div>`;
    const when = `<div class="bh-date">${ctx.timeTag(`<span class="bh-day">${day}</span><span class="bh-month" dir="auto">${w.multiDay ? w.dateShort : w.month}</span>`)}<span class="bh-soft" dir="auto">${w.multiDay ? '' : w.weekday}</span><span class="bh-soft" dir="auto">${timeLine(w)}</span></div>`;
    const where = `<div class="bh-where">${tag('span', 'bh-venue', p.venue)}${tag('span', 'bh-soft', p.address)}</div>`;
    const lineup = p.lineup.length
      ? `<div class="bh-lineup"><ul class="p-lineup">${p.lineup.map((x) => `<li dir="auto"><span><b>${x.name}</b>${x.role ? ` <span>${x.role}</span>` : ''}</span></li>`).join('')}</ul></div>`
      : '';
    const foot = p.url || p.qr ? `<div class="bh-foot">${tag('div', 'bh-url', p.url) || '<div></div>'}${p.qr ? `<div class="bh-qr">${p.qr}</div>` : ''}</div>` : '';
    return join(
      '<div class="p-frame">',
      ctx.shape === 'tall' ? band + artCell : artCell + band,
      `<div class="p-head"><h1 class="p-title" dir="auto">${p.title}</h1></div>`,
      tag('p', 'bh-sub', p.subtitle),
      `<div class="bh-info fit">${when}${where}${lineup}</div>`,
      foot,
      '</div>',
    );
  },
};

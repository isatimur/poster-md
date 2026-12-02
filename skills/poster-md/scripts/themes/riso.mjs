// Risograph: two inks, fluorescent pink and medium blue, overprinted on
// off-white stock. Where they cross they multiply into purple. The pink plate
// sits a little off register, and a grain filter thins the ink like a real drum.

import { u, us, join, tag, timeLine } from './kit.mjs';
import { n2 } from '../lib/art.mjs';

const BLUE = '#3255a4';
const STOCK = '#f4f1ea';

function grain(id, px) {
  const k = px.w / 1080;
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<filter id="${id}-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${n2(1.1 / k)}" numOctaves="2" seed="4" result="n"/>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 0 0 0 2.25" result="m"/>
<feComposite in="SourceGraphic" in2="m" operator="in"/>
</filter></defs></svg>`;
}

/** Halftone dots that fade along y, in a 100 x 60 box. */
function fade(d, x0, x1, y0, y1, step) {
  let out = '';
  for (let y = y0; y <= y1; y += step) {
    const t = (y - y0) / (y1 - y0);
    const r = n2((step / 2) * (0.15 + 0.85 * (1 - t)));
    const off = (Math.round((y - y0) / step) % 2) * (step / 2);
    for (let x = x0 + off; x <= x1; x += step) out += `<circle cx="${n2(x)}" cy="${n2(y)}" r="${r}"/>`;
  }
  return out;
}

/** The two plates of the art: pink first, blue second. Drawn in a 100 x 60 box. */
function plates(p) {
  const d = p.dice(8);
  const sunX = d.between(56, 80);
  const sunY = d.between(22, 34);
  const sunR = d.between(19, 25);
  const pink = `<circle cx="${n2(sunX)}" cy="${n2(sunY)}" r="${n2(sunR)}"/>${fade(d, d.between(-4, 6), d.between(40, 52), 4, 44, 2.4)}`;
  let blue = '';
  const waves = d.int(4, 6);
  const amp = d.between(2, 4.5);
  const len = d.between(22, 34);
  for (let i = 0; i < waves; i++) {
    const y = 30 + i * d.between(4.6, 6.2);
    let path = `M-5 ${n2(y)}`;
    for (let x = -5; x < 110; x += len / 2) path += ` q${n2(len / 4)} ${n2(i % 2 ? amp : -amp)} ${n2(len / 2)} 0`;
    blue += `<path d="${path}" fill="none" stroke="currentColor" stroke-width="${n2(d.between(1.6, 2.8))}"/>`;
  }
  blue += `<rect x="${n2(d.between(6, 18))}" y="${n2(d.between(8, 14))}" width="${n2(d.between(10, 16))}" height="${n2(d.between(10, 16))}" transform="rotate(${n2(d.between(-12, 12))} 15 15)"/>`;
  return { pink, blue };
}

export default {
  id: 'riso',
  label: 'Risograph two-colour',
  mood: 'Fluorescent pink and medium blue overprinted on off-white stock, slightly off register, with grain and halftone.',
  fonts: ['Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800', 'DM+Mono:wght@400;500'],
  script: 'sans',
  css: `
.theme-riso{--accent:#ff48b0;--on-accent:#111111;--hmin:5;--hmax:24;background:${STOCK};color:${BLUE};
  font-family:"DM Mono","IBM Plex Mono",ui-monospace,"Noto Sans JP","Noto Kufi Arabic",monospace}
.theme-riso .p-frame{padding:${u(5.5)} ${u(6)} ${u(5)};grid-template-rows:auto minmax(0,1fr) minmax(${u(22)},1.05fr) auto auto auto}
.theme-riso .rs-ink{filter:var(--rs-grain)}
.theme-riso .rs-pink{fill:var(--accent);color:var(--accent);mix-blend-mode:multiply}
.theme-riso .rs-blue{fill:${BLUE};color:${BLUE};mix-blend-mode:multiply}
.theme-riso .rs-top{display:flex;justify-content:space-between;gap:${u(3)};font-size:${us(1.6)};font-weight:500;letter-spacing:.08em;text-transform:uppercase;
  border-bottom:${u(0.7)} solid var(--accent);padding-bottom:${u(1.2)};mix-blend-mode:multiply}
.theme-riso .rs-art{position:relative;min-height:0;margin:${u(2)} ${u(-6)} 0}
.theme-riso .rs-art svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:hidden}
.theme-riso .p-head{align-items:flex-end;padding-block:${u(1.6)} ${u(1.2)}}
.theme-riso .p-title{position:relative;font-family:"Bricolage Grotesque","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;font-weight:800;font-stretch:78%;
  font-variation-settings:"opsz" 96;letter-spacing:-.025em;line-height:.9;color:${BLUE}}
.theme-riso .rs-t{position:relative;mix-blend-mode:multiply}
.theme-riso .rs-ghost{position:absolute;inset:0;color:var(--accent);mix-blend-mode:multiply;transform:translate(-.05em,-.035em)}
.theme-riso .p-title:dir(rtl) .rs-ghost{transform:translate(.05em,-.035em)}
.theme-riso .rs-sub{font-family:"Bricolage Grotesque","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;font-size:${us(3)};font-weight:500;line-height:1.12;max-width:${u(80)};padding-bottom:${u(2.4)}}
.theme-riso .rs-info{display:grid;grid-template-columns:auto 1fr 1fr;gap:${u(2)} ${u(3.4)};font-size:${us(1.8)};line-height:1.35;padding-bottom:${u(2.4)};align-items:start}
.theme-riso .rs-date{position:relative;padding:${u(1.6)} ${u(2)} ${u(1.4)};text-align:center;line-height:1}
.theme-riso .rs-date::before{content:"";position:absolute;inset:0;background:var(--accent);mix-blend-mode:multiply;filter:var(--rs-grain);transform:rotate(-2.5deg)}
.theme-riso .rs-date time{position:relative;display:block;mix-blend-mode:multiply}
.theme-riso .rs-date b{display:block;font-family:"Bricolage Grotesque","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;font-weight:800;font-stretch:75%;font-size:${us(10)};line-height:.85;letter-spacing:-.03em}
.theme-riso .rs-date span{display:block;font-weight:500;text-transform:uppercase;letter-spacing:.08em;font-size:${us(1.7)};margin-top:${u(0.6)}}
.theme-riso .rs-venue{display:block;font-family:"Bricolage Grotesque","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;font-weight:700;font-size:${us(2.7)};line-height:1.05;margin-bottom:${u(0.6)}}
.theme-riso .rs-soft{display:block}
.theme-riso .p-lineup{counter-reset:rs}
.theme-riso .p-lineup li{counter-increment:rs;display:grid;grid-template-columns:auto 1fr;gap:.6em;padding-block:.16em;border-bottom:${u(0.2)} dotted ${BLUE}}
.theme-riso .p-lineup li::before{content:counter(rs,decimal-leading-zero);color:var(--accent);mix-blend-mode:multiply;font-weight:500}
.theme-riso .p-lineup b{font-weight:500}
.theme-riso .p-lineup span{opacity:.75}
.theme-riso .rs-foot{display:grid;grid-template-columns:1fr auto;gap:${u(1)} ${u(3)};align-items:end;border-top:${u(0.7)} solid var(--accent);padding-top:${u(1.6)}}
.theme-riso .rs-price{font-family:"Bricolage Grotesque","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;font-weight:800;font-size:${us(3.6)};line-height:1;letter-spacing:-.02em}
.theme-riso .rs-url{font-size:${us(1.6)};margin-top:${u(1)};overflow-wrap:anywhere}
.theme-riso .rs-qr{grid-row:1/3;grid-column:2;width:${u(12)}}
.theme-riso .rs-qr rect{fill:${STOCK}}
.theme-riso .rs-qr path{fill:${BLUE}}
.theme-riso[data-shape=square] .p-frame{padding:${u(5)};grid-template-rows:auto minmax(0,.55fr) minmax(${u(18)},1fr) auto auto auto}
.theme-riso[data-shape=square] .rs-art{margin-inline:${u(-5)}}
.theme-riso[data-shape=square] .rs-date b{font-size:${us(8)}}
.theme-riso[data-shape=square] .rs-qr{width:${u(10)}}
.theme-riso[data-shape=tall] .p-frame{padding:${u(13)} ${u(7)} ${u(16)}}
.theme-riso[data-shape=tall] .rs-art{margin-inline:${u(-7)}}
.theme-riso[data-shape=tall] .rs-info{grid-template-columns:auto 1fr}
.theme-riso[data-shape=tall] .rs-info .rs-lineup{grid-column:1/-1}
`,
  render(p, ctx) {
    const { pink, blue } = plates(p);
    const w = p.when;
    const day = w.multiDay ? `${w.day}–${w.endDay}` : w.day;
    const date = `<div class="rs-date">${ctx.timeTag(`<span dir="auto">${w.multiDay ? `${w.weekdayShort}–${w.endWeekdayShort}` : w.weekdayShort}</span><b dir="auto">${day}</b><span dir="auto">${w.monthShort}</span>`)}</div>`;
    const where = `<div class="rs-where">${tag('span', 'rs-venue', p.venue)}${tag('span', 'rs-soft', p.address)}<span class="rs-soft" dir="auto">${timeLine(w)}</span></div>`;
    const lineup = p.lineup.length
      ? `<div class="rs-lineup"><ul class="p-lineup">${p.lineup.map((x) => `<li dir="auto"><span><b>${x.name}</b>${x.role ? ` <span>${x.role}</span>` : ''}</span></li>`).join('')}</ul></div>`
      : '';
    const foot = p.price || p.url || p.qr
      ? `<div class="rs-foot fit">${tag('div', 'rs-price', p.price) || '<div></div>'}${p.qr ? `<div class="rs-qr">${p.qr}</div>` : ''}${tag('div', 'rs-url', p.url)}</div>`
      : '';
    return join(
      grain(p.id, ctx.px),
      `<div class="p-frame" style="--rs-grain:url(#${p.id}-grain)">`,
      `<div class="rs-top">${tag('span', '', p.organiser) || '<span></span>'}${tag('span', '', p.kicker)}</div>`,
      `<div class="rs-art" aria-hidden="true"><svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><g class="rs-ink rs-pink" transform="translate(0.55 -0.35) rotate(0.35 50 30)">${pink}</g><g class="rs-ink rs-blue">${blue}</g></svg></div>`,
      `<div class="p-head"><h1 class="p-title rs-ink" dir="auto"><span class="rs-ghost" aria-hidden="true">${p.title}</span><span class="rs-t">${p.title}</span></h1></div>`,
      tag('p', 'rs-sub', p.subtitle),
      `<div class="rs-info fit">${date}${where}${lineup}</div>`,
      foot,
      '</div>',
    );
  },
};

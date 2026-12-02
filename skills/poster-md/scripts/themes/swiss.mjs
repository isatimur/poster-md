// Swiss International: a strict twelve-column grid, a heavy grotesque set
// tight, black on white, and one signal colour. The art is a seeded
// construction of concentric arcs or rotated bars, after the 1950s concert posters.

import { u, us, join, tag, timeLine } from './kit.mjs';
import { n2 } from '../lib/art.mjs';

const INK = '#111111';

function arcs(p, H) {
  const d = p.dice(1);
  const cx = d.between(64, 84);
  const cy = d.between(H * 0.42, H * 0.55);
  let r = d.between(3, 6);
  let out = `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" class="sw-ac-fill"/>`;
  const rings = d.int(8, 11);
  for (let i = 0; i < rings; i++) {
    const w = d.pick([0.5, 0.9, 1.5, 2.4, 3.4, 4.6]);
    r += d.between(1, 2.6) + w / 2;
    const a0 = d.between(0, 360);
    const span = d.between(80, 300);
    const a1 = a0 + span;
    const rad = (a) => (a * Math.PI) / 180;
    const x0 = cx + r * Math.cos(rad(a0));
    const y0 = cy + r * Math.sin(rad(a0));
    const x1 = cx + r * Math.cos(rad(a1));
    const y1 = cy + r * Math.sin(rad(a1));
    const cls = i % 3 === 1 || (i === rings - 1 && d.chance(0.5)) ? 'sw-ac' : 'sw-ink';
    out += `<path d="M${n2(x0)} ${n2(y0)}A${n2(r)} ${n2(r)} 0 ${span > 180 ? 1 : 0} 1 ${n2(x1)} ${n2(y1)}" class="${cls}" stroke-width="${w}"/>`;
    r += w / 2;
  }
  return out;
}

function bars(p, H) {
  const d = p.dice(2);
  const angle = d.pick([-30, -24, 30, 36, -45]);
  const cx = d.between(58, 78);
  const cy = d.between(H * 0.5, H * 0.62);
  let y = -24;
  let out = '';
  const count = d.int(7, 10);
  for (let i = 0; i < count; i++) {
    const h = d.pick([1.2, 2, 3.2, 5, 7.5]);
    const len = d.between(26, 78);
    const x = d.between(-38, 10);
    const cls = i === 2 || i === count - 3 ? 'sw-ac-fill' : 'sw-ink-fill';
    out += `<rect x="${n2(cx + x)}" y="${n2(cy + y)}" width="${n2(len)}" height="${h}" class="${cls}"/>`;
    y += h + d.between(0.8, 2.6);
  }
  return `<g transform="rotate(${angle} ${n2(cx)} ${n2(cy)})">${out}</g>`;
}

function disc(p, H) {
  const d = p.dice(3);
  const r = d.between(24, 30);
  const cx = d.between(64, 76);
  const cy = d.between(H * 0.4, H * 0.5);
  return `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" class="sw-ac-fill"/>
<circle cx="${n2(cx - r * 0.42)}" cy="${n2(cy + r * 0.38)}" r="${n2(r * 0.62)}" class="sw-ink-ring" stroke-width="0.7"/>
<line x1="${n2(cx - r * 1.4)}" y1="${n2(cy + r * 1.02)}" x2="100" y2="${n2(cy + r * 1.02)}" class="sw-ink" stroke-width="0.5"/>`;
}

export default {
  id: 'swiss',
  label: 'Swiss International',
  mood: 'Twelve-column grid, heavy grotesque set tight, black on white with one signal colour and a construction of arcs or bars.',
  fonts: ['Archivo:ital,wdth,wght@0,62..125,100..900'],
  script: 'sans',
  css: `
.theme-swiss{--accent:#e3241b;--on-accent:#ffffff;--hmin:5;--hmax:24;background:#ffffff;color:${INK};
  font-family:"Archivo","Helvetica Neue",Helvetica,Arial,"Noto Sans JP","Noto Kufi Arabic",sans-serif}
.theme-swiss .sw-ink{fill:none;stroke:${INK}}
.theme-swiss .sw-ac{fill:none;stroke:var(--accent)}
.theme-swiss .sw-ink-ring{fill:none;stroke:${INK}}
.theme-swiss .sw-ink-fill{fill:${INK}}
.theme-swiss .sw-ac-fill{fill:var(--accent)}
.theme-swiss .p-frame{padding:${u(5.5)} ${u(6)} ${u(5)};grid-template-rows:auto minmax(0,1fr) minmax(${u(22)},1.1fr) auto auto auto}
.theme-swiss .sw-art{position:relative;min-height:0;margin-block-start:${u(2.4)};margin-inline-end:${u(-6)}}
.theme-swiss .sw-art svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.theme-swiss:is(:lang(ar),:lang(he),:lang(fa),:lang(ur)) .sw-art svg{transform:scaleX(-1)}
.theme-swiss .sw-top{display:grid;grid-template-columns:repeat(12,1fr);column-gap:${u(2)};border-top:${u(1.1)} solid ${INK};padding-top:${u(1.3)};
  font-size:${us(1.55)};font-weight:600;line-height:1.2;letter-spacing:.005em}
.theme-swiss .sw-top .sw-org{grid-column:1/7}
.theme-swiss .sw-top .sw-kick{grid-column:7/10}
.theme-swiss .sw-top .sw-d{grid-column:10/13;text-align:end;font-variant-numeric:tabular-nums}
.theme-swiss .p-head{align-items:flex-end;padding-block:${u(2)} ${u(1.6)}}
.theme-swiss .p-title{font-weight:800;font-stretch:96%;letter-spacing:-.048em;line-height:.86;color:${INK}}
.theme-swiss .sw-sub{font-size:${us(3)};line-height:1.12;font-weight:400;letter-spacing:-.012em;max-width:${u(76)};padding-bottom:${u(3.2)}}
.theme-swiss .sw-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(${u(24)},1fr));column-gap:${u(2)};row-gap:${u(2)};
  border-top:${u(0.35)} solid ${INK};padding-top:${u(1.6)};padding-bottom:${u(2.6)};font-size:${us(1.9)};line-height:1.22}
.theme-swiss .sw-big{display:block;font-weight:800;font-size:${us(11)};line-height:.78;letter-spacing:-.055em;color:var(--accent);margin-bottom:${u(1.4)};font-variant-numeric:tabular-nums}
.theme-swiss .sw-strong{display:block;font-weight:700}
.theme-swiss .sw-soft{display:block;color:#5b5b5b}
.theme-swiss .sw-venue{display:block;font-weight:700;font-size:${us(2.6)};line-height:1.05;letter-spacing:-.02em;margin-bottom:${u(0.8)}}
.theme-swiss .p-lineup li{padding-block:${u(0.45)};border-bottom:${u(0.15)} solid #c9c9c9}
.theme-swiss .p-lineup li:first-child{padding-top:0}
.theme-swiss .p-lineup b{display:block;font-weight:700}
.theme-swiss .p-lineup span{display:block;color:#5b5b5b;font-size:.86em}
.theme-swiss .sw-foot{display:grid;grid-template-columns:repeat(12,1fr);column-gap:${u(2)};align-items:end;border-top:${u(0.35)} solid ${INK};padding-top:${u(1.6)}}
.theme-swiss .sw-price{grid-column:1/6;font-weight:800;font-size:${us(3.4)};line-height:1;letter-spacing:-.03em}
.theme-swiss .sw-url{grid-column:6/10;font-size:${us(1.6)};font-weight:600;line-height:1.2;overflow-wrap:anywhere}
.theme-swiss .sw-qr{grid-column:10/13;justify-self:end;width:${u(12)}}
.theme-swiss .sw-qr rect{fill:#ffffff}
.theme-swiss .sw-qr path{fill:${INK}}
.theme-swiss[data-shape=square] .p-frame{padding:${u(5)};grid-template-rows:auto minmax(0,.8fr) minmax(${u(18)},1.2fr) auto auto auto}
.theme-swiss[data-shape=square] .sw-art{margin-inline-end:${u(-5)}}
.theme-swiss[data-shape=square] .sw-big{font-size:${us(8)}}
.theme-swiss[data-shape=square] .sw-qr{width:${u(10)}}
.theme-swiss[data-shape=square] .sw-sub{padding-bottom:${u(2)}}
.theme-swiss[data-shape=tall] .p-frame{padding:${u(14)} ${u(7)} ${u(17)}}
.theme-swiss[data-shape=tall] .sw-info{grid-template-columns:1fr 1fr}
.theme-swiss[data-shape=tall] .sw-info .sw-lineup{grid-column:1/-1}
.theme-swiss[data-shape=tall] .p-lineup{columns:2;column-gap:${u(2)}}
.theme-swiss[data-shape=tall] .p-lineup li{break-inside:avoid}
`,
  render(p, ctx) {
    // The art has its own row, drawn in a 100 x 70 box, cropped to fit the row.
    const art = [arcs, bars, disc][p.dice(9).int(0, 2)](p, 70);
    const w = p.when;
    const big = w.multiDay ? `${w.day}–${w.endDay}` : w.day;
    const when = `<div class="sw-when">${ctx.timeTag(`<span class="sw-big">${big}</span><span class="sw-strong" dir="auto">${w.dateLong}</span>`)}${tag('span', 'sw-soft', timeLine(w))}</div>`;
    const where = p.venue || p.address ? `<div class="sw-where">${tag('span', 'sw-venue', p.venue)}${tag('span', 'sw-soft', p.address)}</div>` : '';
    const lineup = p.lineup.length
      ? `<div class="sw-lineup"><ul class="p-lineup">${p.lineup.map((x) => `<li dir="auto"><b>${x.name}</b>${x.role ? `<span>${x.role}</span>` : ''}</li>`).join('')}</ul></div>`
      : '';
    const foot = p.price || p.url || p.qr
      ? `<div class="sw-foot fit">${tag('div', 'sw-price', p.price)}${tag('div', 'sw-url', p.url)}${p.qr ? `<div class="sw-qr">${p.qr}</div>` : ''}</div>`
      : '';
    return join(
      '<div class="p-frame">',
      `<div class="sw-top">${tag('span', 'sw-org', p.organiser) || '<span class="sw-org"></span>'}${tag('span', 'sw-kick', p.kicker) || '<span class="sw-kick"></span>'}<span class="sw-d" dir="auto">${w.dateShort}</span></div>`,
      `<div class="sw-art" aria-hidden="true"><svg viewBox="0 0 100 70" preserveAspectRatio="xMaxYMid slice" xmlns="http://www.w3.org/2000/svg">${art}</svg></div>`,
      `<div class="p-head"><h1 class="p-title" dir="auto">${p.title}</h1></div>`,
      tag('p', 'sw-sub', p.subtitle),
      `<div class="sw-info fit">${when}${where}${lineup}</div>`,
      foot,
      '</div>',
    );
  },
};

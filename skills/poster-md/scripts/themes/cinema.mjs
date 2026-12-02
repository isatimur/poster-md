// Cinema one-sheet: key art of a low striped sun over layered hills at dusk,
// a projector beam and film grain; a tracked serif title in caps; the
// condensed billing block under it; the date in tall condensed capitals.

import { u, us, join, tag, timeLine } from './kit.mjs';
import { n2 } from '../lib/art.mjs';

const NIGHT = '#0c0a09';
const CREAM = '#f1e8d6';
const MUTED = '#a99f8f';

/** One ridge line across the poster, as a closed path down to the bottom. */
function ridge(d, y, rough, H) {
  let path = `M-2 ${n2(y + d.between(-rough, rough))}`;
  for (let x = 6; x <= 108; x += d.between(6, 11)) path += ` L${n2(x)} ${n2(y + d.between(-rough, rough))}`;
  return `${path} L102 ${n2(H)} L-2 ${n2(H)}Z`;
}

function keyArt(p, ctx) {
  const { H, shape } = ctx;
  const id = p.id;
  const d = p.dice(11);
  const horizon = H * (shape === 'square' ? 0.44 : shape === 'tall' ? 0.47 : 0.5);
  const sunX = d.between(36, 64);
  const sunR = shape === 'square' ? d.between(15, 19) : d.between(20, 26);
  const sunY = horizon - sunR * d.between(0.15, 0.45);
  // Stripes cut the lower half of the sun, wider toward the horizon.
  let stripes = '';
  let sy = sunY - sunR * 0.42;
  for (let i = 0; sy < sunY + sunR; i++) {
    const h = n2(sunR * (0.012 + i * 0.016));
    stripes += `<rect x="0" y="${n2(sy)}" width="100" height="${h}" fill="#000"/>`;
    sy += h + sunR * Math.max(0.05, 0.13 - i * 0.012);
  }
  let stars = '';
  for (let i = 0; i < 46; i++) {
    const x = d.between(2, 98);
    const y = d.between(H * 0.02, horizon - sunR * 1.2);
    stars += `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(d.between(0.08, 0.26))}" opacity="${n2(d.between(0.25, 0.9))}"/>`;
  }
  const hills = [
    { y: horizon + 1.5, rough: 3.2, cls: 'cn-h1' },
    { y: horizon + 6, rough: 2.6, cls: 'cn-h2' },
    { y: horizon + 12, rough: 2, cls: 'cn-h3' },
  ].map((h) => `<path d="${ridge(d, h.y, h.rough, H)}" class="${h.cls}"/>`).join('');
  const beamX = d.pick([-4, 104]);
  const beam = `<path d="M${beamX} -2 L${n2(sunX - 18)} ${n2(horizon)} L${n2(sunX + 18)} ${n2(horizon)}Z" fill="url(#${id}-beam)"/>`;
  return `<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="cn-s0"/><stop offset=".55" class="cn-s1"/><stop offset="1" class="cn-s2"/></linearGradient>
<linearGradient id="${id}-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="cn-u0"/><stop offset="1" class="cn-u1"/></linearGradient>
<linearGradient id="${id}-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NIGHT}" stop-opacity="0"/><stop offset="1" stop-color="${NIGHT}"/></linearGradient>
<mask id="${id}-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="${H}"><rect width="100" height="${H}" fill="#fff"/>${stripes}</mask>
<filter id="${id}-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${n2(1.6 / (ctx.px.w / 1080))}" numOctaves="2" seed="7"/><feColorMatrix type="saturate" values="0"/></filter>
</defs>
<rect width="100" height="${n2(horizon + 2)}" fill="url(#${id}-sky)"/>
<g class="cn-star">${stars}</g>
<circle cx="${n2(sunX)}" cy="${n2(sunY)}" r="${n2(sunR * 1.9)}" class="cn-halo"/>
<circle cx="${n2(sunX)}" cy="${n2(sunY)}" r="${n2(sunR)}" fill="url(#${id}-sun)" mask="url(#${id}-cut)"/>
${beam}
${hills}
<rect y="${n2(horizon + 6)}" width="100" height="${n2(H * 0.22)}" fill="url(#${id}-fade)"/>
<rect width="100" height="${H}" filter="url(#${id}-grain)" class="cn-grain"/>
</svg>`;
}

const SERIF = '"Cormorant","Cormorant Garamond",Garamond,"Times New Roman","Noto Serif JP","Noto Naskh Arabic",serif';
const TALL = '"League Gothic","Oswald","Arial Narrow","Noto Serif JP","Noto Naskh Arabic",sans-serif';

export default {
  id: 'cinema',
  label: 'Cinema one-sheet',
  mood: 'A film poster at dusk: striped sun over layered hills, projector beam and grain, a tracked serif title and a condensed billing block.',
  fonts: ['Cormorant:ital,wght@0,500;0,600;0,700;1,500', 'League+Gothic'],
  script: 'serif',
  css: `
.theme-cinema{--accent:#e8a33d;--on-accent:#111111;--hmin:5;--hmax:18;background:${NIGHT};color:${CREAM};
  --cn-hi:color-mix(in oklab,var(--accent) 62%,#ffffff);font-family:${SERIF}}
.theme-cinema .cn-s0{stop-color:${NIGHT}}
.theme-cinema .cn-s1{stop-color:color-mix(in oklab,var(--accent) 26%,${NIGHT})}
.theme-cinema .cn-s2{stop-color:color-mix(in oklab,var(--accent) 70%,${NIGHT})}
.theme-cinema .cn-u0{stop-color:color-mix(in oklab,var(--accent) 45%,#fff3d6)}
.theme-cinema .cn-u1{stop-color:var(--accent)}
.theme-cinema .cn-halo{fill:var(--accent);opacity:.16}
.theme-cinema .cn-star{fill:${CREAM}}
.theme-cinema .cn-h1{fill:color-mix(in oklab,var(--accent) 14%,#1a1512)}
.theme-cinema .cn-h2{fill:color-mix(in oklab,var(--accent) 7%,#120f0d)}
.theme-cinema .cn-h3{fill:${NIGHT}}
.theme-cinema .cn-grain{opacity:.15;mix-blend-mode:screen}
.theme-cinema .p-frame{padding:${u(5)} ${u(7)} ${u(4.5)};text-align:center;
  grid-template-rows:auto minmax(0,1fr) minmax(${u(14)},.62fr) auto auto auto auto}
.theme-cinema .cn-top{display:flex;justify-content:center;flex-wrap:wrap;gap:${u(0.4)} ${u(4)};font-size:${us(1.55)};font-weight:600;letter-spacing:.32em;text-transform:uppercase;color:${CREAM}}
.theme-cinema .cn-top span+span::before{content:"";display:inline-block;width:${u(3)};height:1px;background:currentColor;vertical-align:middle;margin-inline-end:${u(4)};opacity:.6}
.theme-cinema .p-head{align-items:flex-end;justify-content:center;padding-bottom:${u(1)}}
.theme-cinema .p-title{font-weight:600;text-transform:uppercase;letter-spacing:.06em;line-height:.94;color:${CREAM};text-align:center;
  text-shadow:0 0 .35em rgba(0,0,0,.55)}
.theme-cinema .cn-sub{font-style:italic;font-weight:500;font-size:${us(2.7)};line-height:1.18;color:${CREAM};max-width:${u(76)};margin:0 auto ${u(3)}}
.theme-cinema .cn-bill{font-family:${TALL};text-transform:uppercase;color:${MUTED};line-height:1.02;padding-block:${u(2)} ${u(2.4)};
  border-block:1px solid color-mix(in oklab,${CREAM} 22%,transparent)}
.theme-cinema .cn-bill .p-lineup{font-size:${us(3.9)};letter-spacing:.02em}
.theme-cinema .cn-bill li{display:inline;white-space:nowrap}
.theme-cinema .cn-bill li+li::before{content:"·";margin:0 .35em;color:var(--cn-hi)}
.theme-cinema .cn-bill b{font-weight:400;color:${CREAM}}
.theme-cinema .cn-bill small{font-size:.48em;letter-spacing:.14em;margin-inline-end:.4em;vertical-align:.32em}
.theme-cinema .cn-when{padding-top:${u(2.6)}}
.theme-cinema .cn-date{display:block;font-family:${TALL};text-transform:uppercase;font-size:${us(8.4)};line-height:.92;letter-spacing:.015em;color:var(--cn-hi)}
.theme-cinema .cn-line{display:block;margin-top:${u(1)};font-size:${us(2.2)};font-weight:600;letter-spacing:.04em;color:${CREAM}}
.theme-cinema .cn-soft{color:${MUTED};font-weight:500}
.theme-cinema .cn-foot{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:${u(3)};margin-top:${u(3)};text-align:start}
.theme-cinema .cn-price{font-family:${TALL};text-transform:uppercase;font-size:${us(3.6)};line-height:1.2;letter-spacing:.03em;color:${CREAM}}
.theme-cinema .cn-url{grid-column:3;text-align:end;font-size:${us(1.75)};font-weight:600;letter-spacing:.05em;color:${MUTED};overflow-wrap:anywhere}
.theme-cinema .cn-qr{grid-column:2;width:${u(11)};padding:${u(0.8)};background:${CREAM}}
.theme-cinema .cn-qr rect{fill:${CREAM}}
.theme-cinema .cn-qr path{fill:${NIGHT}}
.theme-cinema[data-shape=square] .p-frame{padding:${u(4.5)} ${u(6)} ${u(4)};grid-template-rows:auto minmax(0,1fr) minmax(${u(11)},.75fr) auto auto auto auto}
.theme-cinema[data-shape=square] .cn-date{font-size:${us(6.4)}}
.theme-cinema[data-shape=square] .cn-bill{padding-block:${u(1.4)} ${u(1.6)}}
.theme-cinema[data-shape=square] .cn-bill .p-lineup{font-size:${us(3.2)}}
.theme-cinema[data-shape=square] .cn-sub{margin-bottom:${u(2)}}
.theme-cinema[data-shape=square] .cn-qr{width:${u(9)}}
.theme-cinema[data-shape=square] .cn-foot{margin-top:${u(2)}}
.theme-cinema[data-shape=tall] .p-frame{padding:${u(14)} ${u(7)} ${u(17)}}
.theme-cinema[data-shape=tall] .cn-bill .p-lineup{font-size:${us(4.4)}}
`,
  render(p, ctx) {
    const w = p.when;
    const date = w.multiDay ? w.dateShort : `${w.weekday} ${w.day} ${w.month}`;
    const top = p.organiser || p.kicker ? `<div class="cn-top">${tag('span', '', p.organiser)}${tag('span', '', p.kicker)}</div>` : '<div></div>';
    const bill = p.lineup.length
      ? `<div class="cn-bill fit"><ul class="p-lineup">${p.lineup.map((x) => `<li dir="auto">${x.role ? `<small>${x.role}</small>` : ''}<b>${x.name}</b></li>`).join('')}</ul></div>`
      : '';
    const place = [p.venue && `<span dir="auto">${p.venue}</span>`, p.address && `<span class="cn-soft" dir="auto">${p.address}</span>`].filter(Boolean).join(' · ');
    const when = `<div class="cn-when fit">${ctx.timeTag(`<span class="cn-date" dir="auto">${date}</span>`)}<span class="cn-line" dir="auto">${timeLine(w)}</span>${place ? `<span class="cn-line">${place}</span>` : ''}</div>`;
    const foot = p.price || p.url || p.qr
      ? `<div class="cn-foot fit">${tag('div', 'cn-price', p.price) || '<div></div>'}${p.qr ? `<div class="cn-qr">${p.qr}</div>` : ''}${tag('div', 'cn-url', p.url)}</div>`
      : '';
    return join(
      `<div class="p-art" aria-hidden="true">${keyArt(p, ctx)}</div>`,
      '<div class="p-frame">',
      top,
      '<div></div>',
      `<div class="p-head"><h1 class="p-title" dir="auto">${p.title}</h1></div>`,
      tag('p', 'cn-sub', p.subtitle),
      bill,
      when,
      foot,
      '</div>',
    );
  },
};

// Punk xerox: a gig flyer run off on a tired photocopier. Ransom-note
// headline cut from black strips, typewriter details, a highlighter slab,
// a halftone blob and tape. SVG filters add toner dropout and rough edges.

import { u, us, join, tag, timeLine } from './kit.mjs';
import { n2 } from '../lib/art.mjs';

const INK = '#0d0d0d';
const PAPER = '#efeeea';

/** Halftone dots: radius grows toward a centre, like a blown-up photo. */
function halftone(p, H) {
  const d = p.dice(4);
  const cx = d.between(70, 92);
  const cy = d.between(H * 0.12, H * 0.24);
  const R = d.between(26, 34);
  const step = 2.6;
  let out = '';
  for (let y = cy - R; y <= cy + R; y += step) {
    for (let x = cx - R; x <= cx + R; x += step) {
      const ox = (Math.round((y - cy) / step) % 2) * (step / 2);
      const dist = Math.hypot(x + ox - cx, y - cy) / R;
      if (dist >= 1) continue;
      const r = n2((step / 2) * 1.05 * (1 - dist ** 1.6));
      if (r < 0.18) continue;
      out += `<circle cx="${n2(x + ox)}" cy="${n2(y)}" r="${r}"/>`;
    }
  }
  return `<g class="xx-dots">${out}</g>`;
}

function tape(p, H) {
  const d = p.dice(5);
  const strip = (x, y, a) => `<rect x="${n2(x)}" y="${n2(y)}" width="22" height="6" transform="rotate(${n2(a)} ${n2(x + 11)} ${n2(y + 3)})" class="xx-tape"/>`;
  return strip(d.between(-6, 4), d.between(-1.5, 1.5), d.between(-38, -28)) + strip(d.between(82, 88), H - d.between(5, 8), d.between(-40, -30));
}

function filters(id, px) {
  const k = px.w / 1080;
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<filter id="${id}-rough" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${n2(0.04 / k)}" numOctaves="2" seed="3" result="warp"/>
<feDisplacementMap in="SourceGraphic" in2="warp" scale="${n2(3.2 * k)}" xChannelSelector="R" yChannelSelector="G" result="moved"/>
<feTurbulence type="fractalNoise" baseFrequency="${n2(0.75 / k)}" numOctaves="1" seed="11" result="dust"/>
<feColorMatrix in="dust" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -14 0 0 0 10.2" result="holes"/>
<feComposite in="moved" in2="holes" operator="in"/>
</filter>
<filter id="${id}-toner" x="0" y="0" width="100%" height="100%">
<feTurbulence type="fractalNoise" baseFrequency="${n2(1.5 / k)}" numOctaves="2" seed="5"/>
<feColorMatrix type="matrix" values="0 0 0 0 0.05 0 0 0 0 0.05 0 0 0 0 0.05 16 0 0 0 -10.6"/>
</filter>
</defs></svg>`;
}

const WORD_STYLES = ['xw-a', 'xw-b', 'xw-a', 'xw-c', 'xw-a', 'xw-b', 'xw-d'];

export default {
  id: 'xerox',
  label: 'Punk xerox',
  mood: 'A gig flyer off a tired photocopier: ransom-note headline, typewriter details, highlighter, halftone and tape.',
  fonts: ['Anton', 'Special+Elite', 'Bodoni+Moda:ital,opsz,wght@1,6..96,900', 'Permanent+Marker'],
  script: 'sans',
  css: `
.theme-xerox{--accent:#ff2e93;--on-accent:#111111;--hmin:6;--hmax:22;background:${PAPER};color:${INK};
  font-family:"Special Elite","Courier New","Noto Sans JP","Noto Kufi Arabic",monospace}
.theme-xerox .p-art{background:radial-gradient(120% 90% at 50% 45%,transparent 55%,rgba(0,0,0,.2) 100%),linear-gradient(90deg,rgba(0,0,0,.55),rgba(0,0,0,0) ${u(2.2)}),linear-gradient(180deg,rgba(0,0,0,0) 97%,rgba(0,0,0,.35))}
.theme-xerox .xx-dots{fill:${INK}}
.theme-xerox .xx-tape{fill:rgba(214,208,186,.82);stroke:rgba(0,0,0,.08);stroke-width:.2}
.theme-xerox .xx-toner{position:absolute;inset:0;width:100%;height:100%;opacity:.55}
.theme-xerox .p-frame{padding:${u(7)} ${u(6.5)} ${u(6)};grid-template-rows:auto minmax(${u(30)},1.25fr) auto auto auto;row-gap:${u(1.6)}}
.theme-xerox .xx-top{display:flex;justify-content:space-between;align-items:flex-start;gap:${u(3)};font-size:${us(1.9)};text-transform:uppercase;letter-spacing:.06em}
.theme-xerox .xx-kick{background:${INK};color:${PAPER};padding:.3em .55em .2em;transform:rotate(-2deg);display:inline-block}
.theme-xerox .xx-org{text-align:end;max-width:50%;background:${PAPER};padding:.3em .55em .2em;transform:rotate(1.5deg)}
.theme-xerox .p-head{align-items:center}
.theme-xerox .p-title{font-family:"Anton","Impact","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;font-weight:400;text-transform:uppercase;line-height:1.02;letter-spacing:.005em;text-wrap:wrap}
.theme-xerox .xw{display:inline-block;padding:.02em .1em 0;margin:0 .03em .06em;line-height:.98;vertical-align:middle}
.theme-xerox .xw-a{background:${INK};color:${PAPER}}
.theme-xerox .xw-b{background:#fbfbf8;color:${INK};box-shadow:inset 0 0 0 .045em ${INK}}
.theme-xerox .xw-c{background:var(--accent);color:var(--on-accent);mix-blend-mode:multiply}
.theme-xerox .xw-d{font-family:"Bodoni Moda","Didot",Georgia,serif;font-style:italic;font-weight:900;text-transform:none;background:#fbfbf8;color:${INK};padding-inline:.14em}
.theme-xerox .xw-s{font-family:"Special Elite","Courier New",monospace;font-size:.42em;text-transform:lowercase;background:none;color:${INK};padding:0;vertical-align:.9em}
.theme-xerox .xx-rough{filter:var(--xx-rough)}
.theme-xerox .xx-sub{font-size:${us(2.3)};line-height:1.3;background:#fbfbf8;padding:.35em .6em;max-width:${u(78)};box-shadow:${u(0.5)} ${u(0.5)} 0 ${INK};transform:rotate(.6deg);justify-self:start}
.theme-xerox .xx-line{font-family:"Anton","Impact","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;text-transform:uppercase;font-size:${us(4.6)};line-height:1.2;text-align:center;letter-spacing:.01em;padding-block:${u(0.4)}}
.theme-xerox .xx-line li{display:inline}
.theme-xerox .xx-line li+li::before{content:"+";color:var(--accent);margin:0 .28em;-webkit-text-stroke:.03em ${INK}}
.theme-xerox .xx-line small{font-family:"Special Elite","Courier New",monospace;font-size:.36em;text-transform:lowercase;letter-spacing:0;margin-inline-start:.35em;vertical-align:.25em;white-space:nowrap}
.theme-xerox .xx-bottom{display:grid;grid-template-columns:auto 1fr auto;gap:${u(2.2)} ${u(3)};align-items:center}
.theme-xerox .xx-slab{position:relative;font-family:"Anton","Impact","Arial Narrow","Noto Sans JP","Noto Kufi Arabic",sans-serif;text-transform:uppercase;line-height:.92;text-align:center;
  padding:${u(1.6)} ${u(2.4)} ${u(1.2)};transform:rotate(-4deg);background:var(--accent);color:${INK};mix-blend-mode:multiply}
.theme-xerox .xx-slab b{display:block;font-weight:400;font-size:${us(11)};letter-spacing:-.01em}
.theme-xerox .xx-slab span{display:block;font-size:${us(3)};letter-spacing:.04em}
.theme-xerox .xx-where{font-size:${us(2.1)};line-height:1.32}
.theme-xerox .xx-venue{display:block;font-size:1.35em;text-decoration:underline;text-decoration-thickness:.08em;text-underline-offset:.16em;margin-bottom:.2em}
.theme-xerox .xx-price{grid-column:1/3;font-family:"Permanent Marker","Comic Sans MS",cursive;font-size:${us(3.6)};line-height:1.05;justify-self:start;position:relative;padding:.25em .6em;transform:rotate(-2deg)}
.theme-xerox .xx-price svg{position:absolute;inset:-.1em -.15em;width:calc(100% + .3em);height:calc(100% + .2em);overflow:visible}
.theme-xerox .xx-price path{fill:none;stroke:${INK};stroke-width:.06em;stroke-linecap:round}
.theme-xerox .xx-qr{grid-column:3;grid-row:1/3;width:${u(14)};padding:${u(0.8)};background:#ffffff;box-shadow:${u(0.5)} ${u(0.5)} 0 ${INK};align-self:end}
.theme-xerox .xx-qr rect{fill:#ffffff}
.theme-xerox .xx-qr path{fill:${INK}}
.theme-xerox .xx-url{grid-column:1/-1;font-size:${us(1.7)};letter-spacing:.04em;overflow-wrap:anywhere}
.theme-xerox[data-shape=square] .p-frame{padding:${u(5.5)};grid-template-rows:auto minmax(${u(22)},1fr) auto auto auto}
.theme-xerox[data-shape=square] .xx-slab b{font-size:${us(6.5)}}
.theme-xerox[data-shape=square] .xx-line{font-size:${us(3.8)}}
.theme-xerox[data-shape=square] .xx-qr{width:${u(11)}}
.theme-xerox[data-shape=tall] .p-frame{padding:${u(14)} ${u(7)} ${u(17)}}
`,
  render(p, ctx) {
    const H = ctx.H;
    const d = p.dice(6);
    const rough = `url(#${p.id}-rough)`;
    let wi = d.int(0, 3);
    const words = p.titleWords
      .map((w) => {
        if (w.br) return '<br>';
        const plain = w.html.replace(/&[a-z#0-9]+;/gi, 'x');
        const small = [...plain].length <= 3 && p.titleWords.length > 2 && /^[\p{Ll}\p{Lu}]+$/u.test(plain) && plain === plain.toLowerCase();
        const cls = small ? 'xw-s' : WORD_STYLES[wi++ % WORD_STYLES.length];
        const rot = n2(d.between(-3.2, 3.2));
        return `<span class="xw ${cls}" style="transform:rotate(${rot}deg)">${w.html}</span>`;
      })
      .join(' ');
    const w = p.when;
    const slab = `<div class="xx-slab xx-rough">${ctx.timeTag(`<span dir="auto">${w.multiDay ? `${w.weekdayShort} – ${w.endWeekdayShort}` : w.weekdayShort}</span><b dir="auto">${w.multiDay ? `${w.day}–${w.endDay}` : w.day}</b><span dir="auto">${w.monthShort}</span>`)}</div>`;
    const where = `<div class="xx-where">${tag('span', 'xx-venue', p.venue)}${p.address ? `<span dir="auto">${p.address}</span><br>` : ''}<span dir="auto">${timeLine(w)}</span></div>`;
    const price = p.price
      ? `<div class="xx-price" dir="auto"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M8 22C6 8 40 2 70 4S98 14 96 24 60 40 34 38 2 32 10 14 40 2 58 6"/></svg>${p.price}</div>`
      : '';
    const lineup = p.lineup.length
      ? `<ul class="p-lineup xx-line fit xx-rough">${p.lineup.map((x) => `<li dir="auto">${x.name}${x.role ? `<small>${x.role}</small>` : ''}</li>`).join('')}</ul>`
      : '';
    return join(
      filters(p.id, ctx.px),
      `<div class="p-art" aria-hidden="true"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="${H}" filter="url(#${p.id}-toner)" class="xx-toner-r" fill="#000" opacity=".5"/><g filter="${rough}">${halftone(p, H)}</g>${tape(p, H)}</svg></div>`,
      `<div class="p-frame" style="--xx-rough:${rough}">`,
      `<div class="xx-top">${tag('span', 'xx-kick', p.kicker) || '<span></span>'}${tag('span', 'xx-org', p.organiser)}</div>`,
      `<div class="p-head"><h1 class="p-title xx-rough" dir="auto">${words}</h1></div>`,
      tag('p', 'xx-sub', p.subtitle),
      lineup,
      `<div class="xx-bottom fit">${slab}${where}${p.qr ? `<div class="xx-qr">${p.qr}</div>` : ''}${price}${tag('div', 'xx-url', p.url)}</div>`,
      '</div>',
    );
  },
};

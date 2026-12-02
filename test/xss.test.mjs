// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and format;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPoster, renderBoard } from '../skills/poster-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/poster-md/scripts/themes/index.mjs';
import { FORMAT_IDS } from '../skills/poster-md/scripts/lib/formats.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '<b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const TEXT_FIELDS = ['title', 'subtitle', 'kicker', 'venue', 'address', 'price', 'organiser'];
const base = { title: 'T', start: '2027-05-01T20:00', timezone: 'Europe/Lisbon', url: 'https://x.example/t' };

/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  // Themes use <b> for names, so look for the attack's own tags only.
  assert.doesNotMatch(html, /<(img|iframe)\b|<b on/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<svg[^>]*onload/i, `${label}: injected svg`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

test('attack strings in every text field, theme and format are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of TEXT_FIELDS) {
      const doc = { ...base, [field]: attack };
      for (const theme of THEME_IDS) {
        for (const format of FORMAT_IDS) assertSafe(renderPoster(doc, { theme, format }), `${field}/${theme}/${format}: ${attack}`);
      }
    }
  }
});

test('attack strings in lineup names and roles are escaped', () => {
  for (const attack of ATTACKS) {
    const doc = { ...base, lineup: [attack, { name: attack, role: attack }] };
    for (const theme of THEME_IDS) assertSafe(renderPoster(doc, { theme }), `lineup/${theme}: ${attack}`);
  }
});

test('a URL with quotes cannot break out of the page', () => {
  const doc = { ...base, url: 'https://x.example/"><script>alert(1)</script>' };
  for (const theme of THEME_IDS) assertSafe(renderPoster(doc, { theme }), `url/${theme}`);
});

test('the lang and colour attributes cannot break out of their quotes', () => {
  const html = renderPoster({ ...base, lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
  assertSafe(renderPoster({ ...base, colour: '#fff;}</style><script>alert(1)</script>' }), 'colour');
  assertSafe(renderPoster({ ...base, start: '2027-05-01T20:00', timezone: '"><script>' }), 'timezone');
});

test('boards escape too', () => {
  const doc = { ...base, title: ATTACKS[0], subtitle: ATTACKS[1], kicker: ATTACKS[2], venue: ATTACKS[3], lineup: [ATTACKS[4]] };
  assertSafe(renderBoard(doc, { themes: THEME_IDS }), 'board themes');
  assertSafe(renderBoard(doc, { themes: ['xerox'], formats: FORMAT_IDS }), 'board formats');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = { ...base, title: text(12), subtitle: text(30), kicker: text(6), venue: text(8), price: text(5), organiser: text(6), lineup: [text(6), { name: text(6), role: text(6) }] };
    const theme = THEME_IDS[i % THEME_IDS.length];
    const format = FORMAT_IDS[i % FORMAT_IDS.length];
    try {
      assertSafe(renderPoster(doc, { theme, format }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});

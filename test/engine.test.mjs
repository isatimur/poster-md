// Engine tests: validation, dates and zones, rendering in every theme and
// format, direction, and agreement between the schema and the engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, FIELDS } from '../skills/poster-md/scripts/lib/validate.mjs';
import { renderPoster, renderBoard, renderPreview, buildParts } from '../skills/poster-md/scripts/lib/render.mjs';
import { textDir, langDir, displayUrl, escLines } from '../skills/poster-md/scripts/lib/text.mjs';
import { describeWhen, isoOf, parseStart } from '../skills/poster-md/scripts/lib/when.mjs';
import { FORMATS, FORMAT_IDS, PRINT_IDS, SOCIAL_IDS, pxSize, shapeOf } from '../skills/poster-md/scripts/lib/formats.mjs';
import { THEMES, THEME_IDS, PREVIEW_THEMES } from '../skills/poster-md/scripts/themes/index.mjs';
import { onColour, hash } from '../skills/poster-md/scripts/lib/art.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = { title: 'Seed swap', start: '2027-03-14T10:00', timezone: 'Europe/Lisbon', venue: 'Fernhill Allotments' };

test('at least five examples, all valid, every theme used, one Japanese and one Arabic', () => {
  assert.ok(examples.length >= 5);
  const docs = examples.map(load);
  examples.forEach((f, i) => assert.deepEqual(validate(docs[i]).errors, [], f));
  for (const id of THEME_IDS) assert.ok(docs.some((d) => d.theme === id), `no example uses theme ${id}`);
  assert.ok(docs.some((d) => d.lang === 'ja'));
  assert.ok(docs.some((d) => d.lang === 'ar'));
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ start: '2027-01-01' }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x' }).errors.join(), /"start" is required/);
  assert.match(validate({ ...base, body: 'x' }).errors.join(), /unknown field "body"/);
  assert.match(validate({ ...base, title: 'x'.repeat(91) }).errors.join(), /91 characters; the limit is 90/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, format: 'a4' }).errors.join(), /"format" is "a4"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /hex colour/);
  assert.match(validate({ ...base, url: 'tickets.example' }).errors.join(), /starts with https/);
  assert.match(validate({ ...base, qr: true }).errors.join(), /no "url"/);
  assert.match(validate({ ...base, url: `https://x.example/${'a'.repeat(200)}` }).errors.join(), /200 characters|too long for the QR/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: dates, times and zones', () => {
  assert.match(validate({ ...base, start: '14/03/2027' }).errors.join(), /use "YYYY-MM-DD"/);
  assert.match(validate({ ...base, start: '2027-02-30' }).errors.join(), /not a real date/);
  assert.match(validate({ ...base, start: '2027-03-14T25:00' }).errors.join(), /not a real date/);
  assert.match(validate({ ...base, timezone: 'Mars/Olympus' }).errors.join(), /IANA zone/);
  assert.match(validate({ ...base, start: '2027-03-14T22:00', end: '02:00' }).errors.join(), /before "start"/);
  assert.deepEqual(validate({ ...base, start: '2027-03-14T22:00', end: '2027-03-15T02:00' }).errors, []);
  const noZone = validate({ title: 'T', start: '2027-03-14T22:00', venue: 'V' });
  assert.match(noZone.warnings.join(), /no "timezone"/);
  assert.match(validate({ title: 'T', start: '2027-03-14' }).warnings.join(), /no "venue"/);
});

test('validate: lineup', () => {
  assert.deepEqual(validate({ ...base, lineup: ['A', { name: 'B', role: 'drums' }] }).errors, []);
  assert.match(validate({ ...base, lineup: 'A, B' }).errors.join(), /must be a list/);
  assert.match(validate({ ...base, lineup: [''] }).errors.join(), /is empty/);
  assert.match(validate({ ...base, lineup: [{ role: 'x' }] }).errors.join(), /name is required/);
  assert.match(validate({ ...base, lineup: [{ name: 'x', age: 3 }] }).errors.join(), /unknown field "age"/);
  assert.match(validate({ ...base, lineup: Array(13).fill('A') }).errors.join(), /13 entries/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, kicker: '🌱'.repeat(40) }).errors, []);
  assert.equal(validate({ ...base, kicker: '🌱'.repeat(41) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/poster-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/poster-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/poster-md.schema.json to skills/poster-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.format.enum, FORMAT_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(Object.keys(schema.properties).sort(), [...FIELDS].sort());
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('dates: names come from the language, the zone gives the offset', () => {
  const w = describeWhen({ start: '2027-03-13T21:30', end: '2027-03-14T01:30', timezone: 'Europe/Lisbon' }, 'en');
  assert.equal(w.weekday, 'Saturday');
  assert.equal(w.month, 'March');
  assert.equal(w.multiDay, false, 'a night past midnight is one night');
  assert.equal(w.timeRange, '9:30 PM – 1:30 AM');
  assert.equal(w.zone, 'GMT');
  assert.equal(w.iso, '2027-03-13T21:30+00:00');
  const summer = describeWhen({ start: '2027-07-24T15:00', timezone: 'Europe/Lisbon' }, 'en');
  assert.equal(summer.zone, 'GMT+1');
  assert.equal(isoOf(parseStart('2027-07-24T15:00'), 'Asia/Tokyo'), '2027-07-24T15:00+09:00');
  assert.equal(isoOf(parseStart('2027-07-24'), 'Asia/Tokyo'), '2027-07-24');
  const ja = describeWhen({ start: '2027-07-24T15:00', timezone: 'Asia/Tokyo' }, 'ja');
  assert.match(ja.weekday, /土曜日/);
  const pt = describeWhen({ start: '2027-05-01' }, 'pt');
  assert.equal(pt.month, 'maio');
  assert.equal(pt.time, '');
  const weekend = describeWhen({ start: '2027-10-08T18:00', end: '2027-10-10T18:00' }, 'en');
  assert.equal(weekend.multiDay, true);
  assert.equal(weekend.endDay, '10');
});

test('formats: three print sizes and three social sizes', () => {
  assert.deepEqual(PRINT_IDS, ['a3', 'a2', 'tabloid']);
  assert.deepEqual(SOCIAL_IDS, ['square', 'portrait', 'story']);
  assert.deepEqual(pxSize('square'), { w: 1080, h: 1080 });
  assert.deepEqual(pxSize('story'), { w: 1080, h: 1920 });
  assert.deepEqual(pxSize('a3'), { w: 1123, h: 1587 });
  assert.equal(shapeOf('square'), 'square');
  assert.equal(shapeOf('portrait'), 'page');
  assert.equal(shapeOf('a2'), 'page');
  assert.equal(shapeOf('story'), 'tall');
});

test('render: every theme in every format, with the right page size', () => {
  for (const theme of THEME_IDS) {
    for (const format of FORMAT_IDS) {
      const html = renderPoster(base, { theme, format });
      const f = FORMATS[format];
      assert.ok(html.includes(`@page{size:${f.w}${f.unit} ${f.h}${f.unit};margin:0}`), `${theme}/${format}: @page`);
      assert.equal((html.match(/<article class="poster /g) || []).length, 1);
      assert.match(html, new RegExp(`theme-${theme}" dir="ltr" data-theme="${theme}" data-format="${format}"`));
      assert.match(html, /data-fit="pending"/);
      assert.match(html, /<h1 class="p-title[^"]*" dir="auto">/);
      assert.match(html, /<time datetime="2027-03-14T10:00\+00:00">/);
    }
  }
});

test('render: options override the document; unknown theme or format throws', () => {
  assert.match(renderPoster({ ...base, theme: 'riso' }), /theme-riso/);
  assert.match(renderPoster({ ...base, theme: 'riso' }, { theme: 'cinema' }), /class="poster theme-cinema"/);
  assert.throws(() => renderPoster(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderPoster(base, { format: 'a4' }), /unknown format/);
  assert.doesNotMatch(renderPoster(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderPoster(base), /fonts\.googleapis/);
});

test('render: the colour hint becomes the accent, with readable text on it', () => {
  assert.match(renderPoster({ ...base, colour: '#FFE600' }), /--accent:#ffe600;--on-accent:#111111/);
  assert.match(renderPoster({ ...base, colour: '#1f4fd8' }), /--accent:#1f4fd8;--on-accent:#ffffff/);
  assert.doesNotMatch(renderPoster(base), /style="[^"]*--accent/);
  assert.equal(onColour('#ffffff'), '#111111');
});

test('render: QR code only when there is a URL and qr is not false', () => {
  const url = 'https://tickets.example/seed-swap';
  assert.doesNotMatch(renderPoster(base), /class="qr-svg"|<svg[^>]*role="img"/);
  const withQr = renderPoster({ ...base, url });
  assert.match(withQr, /tickets\.example\/seed-swap/);
  assert.match(withQr, /<title>tickets\.example\/seed-swap<\/title>/);
  const noQr = renderPoster({ ...base, url, qr: false });
  assert.doesNotMatch(noQr, /<title>tickets/);
  assert.match(noQr, /tickets\.example\/seed-swap/);
  assert.equal(displayUrl('https://www.x.example/a/'), 'x.example/a');
});

test('render: the same event always draws the same art', () => {
  for (const theme of THEME_IDS) assert.equal(renderPoster(base, { theme }), renderPoster(base, { theme }));
  assert.notEqual(hash('a'), hash('b'));
  assert.notEqual(renderPoster(base, { theme: 'bauhaus' }), renderPoster({ ...base, title: 'Bean swap' }, { theme: 'bauhaus' }));
});

test('render: the fit script inlines the tested fitSize', () => {
  const html = renderPoster(base);
  assert.match(html, /var fitSize=function fitSize\(lo, hi, fits, step\)/);
  assert.equal((html.match(/<script>/g) || []).length, 1);
});

test('board: the pick step shows three themes; pack shows every format', () => {
  const html = renderPreview(base);
  assert.equal((html.match(/<figure>/g) || []).length, 3);
  for (const id of PREVIEW_THEMES) assert.match(html, new RegExp(`${id} <span>· `));
  const own = renderPreview({ ...base, theme: 'xerox' });
  assert.match(own, /<figure><div class="sheet"><article class="poster theme-xerox"/, 'the document theme comes first');
  assert.equal((renderBoard(base, { themes: ['swiss'], formats: FORMAT_IDS }).match(/<figure>/g) || []).length, 6);
  const ids = [...renderBoard(base, { themes: THEME_IDS }).matchAll(/id="(p\d+)-/g)].map((m) => m[1]);
  assert.ok(new Set(ids).size >= 3, 'each poster on a board has its own SVG ids');
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const ar = { title: 'شوارع بظلّ أكثر', start: '2027-06-10T18:30', timezone: 'Asia/Amman', venue: 'مكتبة الحيّ', lang: 'ar' };
  assert.deepEqual(validate(ar).errors, []);
  for (const theme of THEME_IDS) {
    const html = renderPoster(ar, { theme });
    assert.match(html, /<html lang="ar" dir="rtl"/);
    assert.match(html, /<article class="poster [^"]*" dir="rtl"/);
    assert.ok(html.includes('شوارع'), theme);
    assert.match(html, /Noto\+Kufi\+Arabic|Noto\+Naskh\+Arabic/);
  }
  const ja = renderPoster({ title: '星降る夜のレコード市', start: '2027-07-24', venue: '喫茶ほしぞら', lang: 'ja' }, { theme: 'riso' });
  assert.match(ja, /星降る夜のレコード市/);
  assert.match(ja, /Noto\+Sans\+JP/);
  assert.match(renderPoster({ ...base, title: 'Ёлка · Café Øst' }), /Ёлка · Café Øst/);
  assert.equal(escLines('One\nTwo'), 'One<br>Two');
});

test('parts: themes only ever see escaped text', () => {
  const p = buildParts({ ...base, title: '<b>x</b>', lineup: ['<i>a</i>', { name: '<u>', role: '"r"' }] });
  assert.equal(p.title, '&lt;b&gt;x&lt;/b&gt;');
  assert.equal(p.lineup[0].name, '&lt;i&gt;a&lt;/i&gt;');
  assert.equal(p.lineup[1].role, '&quot;r&quot;');
  assert.ok(p.titleWords.every((w) => w.br || !/[<>]/.test(w.html)));
});

test('every theme has an id, label, mood, fonts and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
  const fonts = THEME_IDS.map((id) => THEMES[id].fonts[0]);
  assert.equal(new Set(fonts).size, fonts.length, 'each theme has its own type');
});

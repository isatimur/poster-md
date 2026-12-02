// The QR encoder comes from menu-md (https://github.com/isatimur/menu-md).
// It is checked here the same way: an independent decoder, jsQR (a dev
// dependency), must read back the exact text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { qrMatrix, qrSvg } from '../skills/poster-md/scripts/lib/qr.mjs';

let jsQR = null;
try {
  jsQR = (await import('jsqr')).default;
} catch {
  /* jsqr not installed: the decode tests skip */
}

function decode(matrix, scale = 4) {
  const quiet = 4;
  const n = (matrix.length + quiet * 2) * scale;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (!dark) return;
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const i = (((y + quiet) * scale + dy) * n + (x + quiet) * scale + dx) * 4;
        px[i] = px[i + 1] = px[i + 2] = 0;
      }
    }
  }));
  return jsQR(px, n, n);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exampleUrls = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8')).url).filter(Boolean);

const SAMPLES = [
  'https://x.co',
  'https://isatimur.github.io/poster-md/',
  'Café · poster · 日本語 · مرحبا',
  `https://tickets.example/${'a'.repeat(120)}`,
  `https://tickets.example/${'b'.repeat(189)}`,
  ...exampleUrls,
];

for (const text of SAMPLES) {
  test(`QR decodes back to the same text (${text.length} chars)`, { skip: !jsQR && 'jsqr not installed' }, () => {
    const result = decode(qrMatrix(text));
    assert.ok(result, 'decoder found no QR code');
    assert.equal(result.data, text);
  });
}

test('QR picks the smallest version that fits', () => {
  assert.equal(qrMatrix('https://x.co').length, 21); // version 1
  assert.equal(qrMatrix(`https://tickets.example/${'b'.repeat(189)}`).length, 57); // version 10
});

test('QR rejects text longer than version 10 holds', () => {
  assert.throws(() => qrMatrix('x'.repeat(214)), /too long/);
});

test('QR SVG has a quiet zone, a light tile and an escaped title', () => {
  const svg = qrSvg('https://x.co', { title: '<x>&"' });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 29 29"'));
  assert.ok(svg.includes('fill="#fff"'));
  assert.ok(svg.includes('<title>&#60;x&#62;&#38;&#34;</title>'));
});

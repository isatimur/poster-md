// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<format>.html  every example, in its own theme, in every format
//   site/examples/<example>-formats.html   the six formats on one page
//   site/shots/<example>-a3.jpg            the A3 poster of every example
//   site/shots/<SHOWCASE>-<format>.jpg     one event in every format, for the formats section
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPoster, renderBoard } from '../skills/poster-md/scripts/lib/render.mjs';
import { validate } from '../skills/poster-md/scripts/lib/validate.mjs';
import { FORMAT_IDS, pxSize } from '../skills/poster-md/scripts/lib/formats.mjs';

const SITE_URL = 'https://isatimur.github.io/poster-md/';
// The event the site shows in all six formats.
const SHOWCASE = 'night-shift-hackathon';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
for (const d of [exDir, shotDir]) {
  rmSync(d, { recursive: true, force: true });
  mkdirSync(d, { recursive: true });
}

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const pages = [];
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const format of FORMAT_IDS) {
    const out = path.join(exDir, `${name}-${format}.html`);
    writeFileSync(out, renderPoster(doc, { format }));
    pages.push({ out, name, format });
  }
  writeFileSync(path.join(exDir, `${name}-formats.html`), renderBoard(doc, { themes: [doc.theme], formats: FORMAT_IDS, width: 300 }));
  pages.push({ out: path.join(exDir, `${name}-formats.html`), name, format: 'board' });
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openPoster } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const wanted = pages.filter((p) => p.format === 'a3' || (p.name === SHOWCASE && p.format !== 'board'));
  for (const p of wanted) {
    const px = pxSize(p.format);
    // About 760 px wide: sharp on the site, small on the wire.
    const scale = Math.round((760 / px.w) * 100) / 100;
    const page = await browser.newPage({ viewport: { width: px.w, height: px.h }, deviceScaleFactor: scale });
    await openPoster(page, p.out);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${p.out}: the text does not fit the poster`);
    const target = path.join(shotDir, `${p.name}-${p.format}.jpg`);
    await (await page.$('.poster')).screenshot({ path: target, type: 'jpeg', quality: 84 });
    console.log(`shot site/shots/${path.basename(target)}`);
    await page.close();
  }
  await browser.close();
}

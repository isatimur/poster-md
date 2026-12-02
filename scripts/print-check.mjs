// Prove the layout: render every example in every theme and every format.
// Print formats (A3, A2, US Tabloid) print to PDF in Chromium and must give
// exactly one page; social formats must fit their pixel size. Every poster
// must fit (data-fit="ok") with the details at a readable scale.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openPoster, countPdfPages } from './load-playwright.mjs';
import { renderPoster } from '../skills/poster-md/scripts/lib/render.mjs';
import { validate } from '../skills/poster-md/scripts/lib/validate.mjs';
import { FORMATS, FORMAT_IDS, pxSize } from '../skills/poster-md/scripts/lib/formats.mjs';
import { THEME_IDS } from '../skills/poster-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// A poster is one page.
const EXPECTED_PAGES = 1;
// Below this the fit script has shrunk the details too far to read.
const MIN_SCALE = 0.7;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of examples) {
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    for (const format of FORMAT_IDS) {
      const name = `${path.basename(file, '.json')}-${theme}-${format}`;
      const html = path.join(outDir, `${name}.html`);
      writeFileSync(html, renderPoster(doc, { theme, format }));
      const px = pxSize(format);
      await page.setViewportSize({ width: px.w, height: px.h });
      await openPoster(page, html);
      const fit = await page.evaluate(() => {
        const p = document.querySelector('.poster');
        return { fit: document.documentElement.dataset.fit, scale: Number(p?.dataset.scale || 0), w: p?.offsetWidth, h: p?.offsetHeight };
      });
      let pages = EXPECTED_PAGES;
      if (FORMATS[format].kind === 'print') {
        await page.emulateMedia({ media: 'print' });
        await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
        const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
        await page.emulateMedia({ media: 'screen' });
        pages = countPdfPages(pdf);
      }
      const sized = Math.abs(fit.w - px.w) <= 1 && Math.abs(fit.h - px.h) <= 1;
      const ok = pages === EXPECTED_PAGES && fit.fit === 'ok' && fit.scale >= MIN_SCALE && sized;
      total++;
      if (!ok) failures++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page${pages === 1 ? '' : 's'}, ${fit.w}x${fit.h}px, fit=${fit.fit}, scale=${fit.scale}`);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts fit: print formats on ${EXPECTED_PAGES} page, details at scale ${MIN_SCALE} or more (output in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);

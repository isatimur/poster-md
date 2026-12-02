// Optional PDF and PNG export. Uses Playwright only when it is already
// installed; the engine never depends on it.

import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** Find Playwright: PLAYWRIGHT_PATH, a local install, or a global one. Null when absent. */
export function findPlaywright() {
  const require = createRequire(path.join(process.cwd(), 'noop.js'));
  const globalModules = path.join(path.dirname(path.dirname(process.execPath)), 'lib', 'node_modules');
  const candidates = [
    process.env.PLAYWRIGHT_PATH,
    'playwright',
    path.join(globalModules, 'playwright'),
    path.join(globalModules, '@playwright/cli/node_modules/playwright'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      /* try the next one */
    }
  }
  return null;
}

const MISSING =
  'needs Playwright, which is not installed. Open the HTML file in a browser instead, ' +
  'or run: npm i -D playwright && npx playwright install chromium';

/** Count pages in a PDF buffer. */
export function countPdfPages(buf) {
  return (buf.toString('latin1').match(/\/Type\s*\/Page(?![a-z])/g) || []).length;
}

/** Open a rendered poster at its native size and wait for fonts and the fit script. */
async function open(browser, htmlFile) {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.resolve(htmlFile)).href + '#native', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.documentElement.dataset.fit !== 'pending');
  return page;
}

/** Print an HTML file to PDF at the page size from its @page rule. */
export async function htmlToPdf(htmlFile, pdfFile) {
  const pw = findPlaywright();
  if (!pw) throw new Error(`PDF export ${MISSING}. To print from the browser: margins none, background graphics on.`);
  const browser = await pw.chromium.launch();
  try {
    const page = await open(browser, htmlFile);
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const buf = await page.pdf({ path: pdfFile, preferCSSPageSize: true, printBackground: true });
    return { pages: countPdfPages(buf) };
  } finally {
    await browser.close();
  }
}

/**
 * Save PNG images of rendered posters, one per HTML file, at the poster's own
 * pixel size times scale. jobs: [{ html, png }]. Returns [{ png, w, h, fit }].
 */
export async function htmlToPng(jobs, { scale = 1 } = {}) {
  const pw = findPlaywright();
  if (!pw) throw new Error(`PNG export ${MISSING}`);
  const browser = await pw.chromium.launch();
  const done = [];
  try {
    for (const { html, png } of jobs) {
      const page = await browser.newPage({ deviceScaleFactor: scale, viewport: { width: 400, height: 400 } });
      await page.goto(pathToFileURL(path.resolve(html)).href + '#native', { waitUntil: 'networkidle' });
      const [w, h] = (await page.getAttribute('.poster', 'data-px')).split('x').map(Number);
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      await page.waitForFunction(() => document.documentElement.dataset.fit !== 'pending');
      const fit = await page.evaluate(() => document.documentElement.dataset.fit);
      await (await page.$('.poster')).screenshot({ path: png });
      done.push({ png, w: w * scale, h: h * scale, fit });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return done;
}

export { open as openPoster };

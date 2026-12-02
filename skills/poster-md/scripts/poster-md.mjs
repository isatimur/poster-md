#!/usr/bin/env node
// poster-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderPoster, renderBoard } from './lib/render.mjs';
import { FORMATS, FORMAT_IDS, PRINT_IDS, SOCIAL_IDS, DEFAULT_FORMAT, pxSize } from './lib/formats.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `poster-md ${VERSION}: describe your event, get a poster and the matching social posts

Usage:
  poster-md validate <event.json>
  poster-md render   <event.json> [--theme <id>] [--format <id>] [--out poster.html]
  poster-md pack     <event.json> [--theme <id>] [--out <folder>] [--no-png]
  poster-md preview  <event.json> [--themes a,b,c] [--format <id>] [--out previews.html]
  poster-md png      <poster.html> [--out poster.png] [--scale 2]   (needs Playwright)
  poster-md pdf      <poster.html> [--out poster.pdf]               (needs Playwright)
  poster-md themes   [--json]
  poster-md formats
  poster-md help | --version

render   One poster in one format.
pack     Every format from one event: three print posters and three social
         posts, as HTML, plus PNG images when Playwright is installed.
preview  Three themes side by side (or the ones you name), to pick from.

Themes:  ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Formats: ${FORMAT_IDS.join(', ')} (default ${DEFAULT_FORMAT})
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'no-png']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the event JSON file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Validate and print warnings; throw with every error listed. */
function checked(file) {
  const doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: party.json -> party.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

async function loadExport() {
  return import('./lib/pdf.mjs');
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      checked(file);
      process.stdout.write(`ok: ${file} is valid\n`);
      return;
    }
    case 'render': {
      const doc = checked(file);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const format = option(args.format, FORMAT_IDS, 'format') || doc.format || DEFAULT_FORMAT;
      const out = typeof args.out === 'string' ? args.out : nextTo(file, `-${format}.html`);
      write(out, renderPoster(doc, { theme, format, webfonts }));
      process.stdout.write(`wrote ${out}: theme ${theme}, ${FORMATS[format].label}\n`);
      return;
    }
    case 'pack': {
      const doc = checked(file);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const dir = typeof args.out === 'string' ? args.out : nextTo(file, `-${theme}`);
      const jobs = FORMAT_IDS.map((format) => ({ format, html: path.join(dir, `${format}.html`), png: path.join(dir, `${format}.png`) }));
      for (const j of jobs) write(j.html, renderPoster(doc, { theme, format: j.format, webfonts }));
      write(path.join(dir, 'all-formats.html'), renderBoard(doc, { themes: [theme], formats: FORMAT_IDS, webfonts, width: 300 }));
      process.stdout.write(`wrote ${dir}/: theme ${theme}\n  print:  ${PRINT_IDS.map((f) => `${f}.html`).join(', ')}\n  social: ${SOCIAL_IDS.map((f) => `${f}.html`).join(', ')}\n  board:  all-formats.html\n`);
      if (args['no-png']) return;
      const { findPlaywright, htmlToPng } = await loadExport();
      if (!findPlaywright()) {
        process.stdout.write('PNG images skipped: Playwright is not installed. Open the HTML files and screenshot them, or install Playwright and run again.\n');
        return;
      }
      const shots = await htmlToPng(jobs);
      for (const s of shots) {
        process.stdout.write(`  png:    ${path.basename(s.png)} ${s.w}x${s.h}${s.fit === 'ok' ? '' : ' (the text did not fit; shorten it)'}\n`);
      }
      return;
    }
    case 'preview': {
      const doc = checked(file);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      for (const t of themes || []) option(t, THEME_IDS, 'themes');
      const format = option(args.format, FORMAT_IDS, 'format');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      const html = renderBoard(doc, { themes, formats: [format || doc.format || DEFAULT_FORMAT], webfonts });
      write(out, html);
      const n = (html.match(/<figure>/g) || []).length;
      process.stdout.write(`wrote ${out}: ${n} theme preview${n === 1 ? '' : 's'}\n`);
      return;
    }
    case 'png': {
      if (!file) throw new UsageError('Missing the poster HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const scale = args.scale === undefined ? 1 : Number(args.scale);
      if (!(scale > 0 && scale <= 4)) throw new UsageError('--scale needs a number from 0.1 to 4');
      const { htmlToPng } = await loadExport();
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.png';
      const [s] = await htmlToPng([{ html: file, png: out }], { scale });
      process.stdout.write(`wrote ${out}: ${s.w}x${s.h}\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the poster HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await loadExport();
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(9)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    case 'formats': {
      for (const id of FORMAT_IDS) {
        const f = FORMATS[id];
        const px = pxSize(f);
        const size = f.unit === 'mm' ? `${f.w} x ${f.h} mm` : `${px.w} x ${px.h} px`;
        process.stdout.write(`${id.padEnd(9)} ${f.kind.padEnd(7)} ${f.label} (${size})\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

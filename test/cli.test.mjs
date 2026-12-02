// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/poster-md/scripts/poster-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'poster-md.mjs');
const ENGINE = path.join(root, 'skills', 'poster-md', 'scripts', 'poster-md.mjs');
const example = path.join(root, 'examples', 'blue-hour-jazz.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'poster-md-cli-'));
// No PLAYWRIGHT_PATH: the CLI must work, and say so, without Playwright.
const env = { ...process.env, PLAYWRIGHT_PATH: path.join(tmp, 'no-playwright-here') };
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp, env });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const event = { title: 'Seed swap', start: '2027-03-14T10:00', timezone: 'Europe/Lisbon', venue: 'Fernhill' };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /pack/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.deepEqual(list.map((t) => t.id), ['swiss', 'xerox', 'bauhaus', 'riso', 'cinema']);
  const formats = run(['formats']).stdout;
  for (const id of ['a3', 'a2', 'tabloid', 'square', 'portrait', 'story']) assert.match(formats, new RegExp(`^${id}`, 'm'));
  assert.match(formats, /1080 x 1920 px/);
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { title: '', start: '2027-02-30', theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(event))]);
  assert.equal(bom.status, 0, bom.stderr);
  assert.match(run(['validate', write('nozone.json', { title: 'T', start: '2027-03-14T20:00', venue: 'V' })]).stderr, /warning: no "timezone"/);
});

test('render writes one poster; theme and format flags apply', () => {
  const out = path.join(tmp, 'out', 'poster.html');
  const r = run(['render', example, '--theme', 'cinema', '--format', 'story', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme cinema, Story 1080×1920/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="poster theme-cinema"/);
  assert.match(html, /@page\{size:1080px 1920px/);
});

test('render defaults the output next to the input file', () => {
  const input = write('party.json', event);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'party-a3.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('pack writes every format, and says when PNG needs Playwright', () => {
  const dir = path.join(tmp, 'pack');
  const r = run(['pack', write('pack.json', event), '--theme', 'riso', '--out', dir]);
  assert.equal(r.status, 0, r.stderr);
  for (const f of ['a3', 'a2', 'tabloid', 'square', 'portrait', 'story', 'all-formats']) assert.ok(fs.existsSync(path.join(dir, `${f}.html`)), f);
  assert.match(r.stdout, /PNG images skipped: Playwright is not installed/);
  assert.equal((fs.readFileSync(path.join(dir, 'all-formats.html'), 'utf8').match(/<figure>/g) || []).length, 6);
  const quiet = run(['pack', path.join(tmp, 'pack.json'), '--out', path.join(tmp, 'pack2'), '--no-png']);
  assert.doesNotMatch(quiet.stdout, /PNG/);
});

test('preview renders three themes, or the ones named', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 theme previews/);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure>/g) || []).length, 3);
  assert.equal(run(['preview', example, '--themes', 'xerox,bauhaus', '--format', 'square', '--out', out]).status, 0);
  const html = fs.readFileSync(out, 'utf8');
  assert.equal((html.match(/<figure>/g) || []).length, 2);
  assert.match(html, /data-format="square"/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--format', 'a4']).status, 2);
  assert.equal(run(['render', example, '--format']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'swiss,neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
  assert.equal(run(['png']).status, 2);
});

test('pdf and png: a missing file exits 1; no Playwright exits 1 with the fix', () => {
  for (const cmd of ['pdf', 'png']) {
    const r = run([cmd, 'nope.html']);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no such file/);
  }
  const html = path.join(tmp, 'party-a3.html');
  for (const cmd of ['pdf', 'png']) {
    const r = run([cmd, html]);
    if (r.status === 0) continue; // Playwright found through a global install
    assert.equal(r.status, 1);
    assert.match(r.stderr, /needs Playwright[\s\S]*npm i -D playwright/);
  }
});

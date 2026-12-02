// Validate an event document. Zero dependencies: this mirrors schema/poster-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { FORMAT_IDS } from './formats.mjs';
import { charCount } from './text.mjs';
import { parseStart, parseEnd, validZone, START, END } from './when.mjs';
import { HEX } from './art.mjs';

export const LIMITS = { title: 90, subtitle: 140, kicker: 40, venue: 80, address: 140, price: 60, url: 200, organiser: 80 };
export const LINEUP = { maxItems: 12, name: 60, role: 60 };
export const REQUIRED = ['title', 'start'];
const TEXT = ['$schema', 'title', 'subtitle', 'kicker', 'start', 'end', 'timezone', 'venue', 'address', 'price', 'url', 'organiser', 'colour', 'theme', 'format', 'lang'];
export const FIELDS = ['$schema', 'title', 'subtitle', 'kicker', 'start', 'end', 'timezone', 'venue', 'address', 'lineup', 'price', 'url', 'qr', 'organiser', 'colour', 'theme', 'format', 'lang'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const URL_RE = /^https?:\/\/[^\s<>"']+$/i;
const LONG_TITLE = 48;

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of REQUIRED) {
    if (typeof doc[key] !== 'string' || doc[key].trim() === '') errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of TEXT) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) {
      errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
    }
  }

  // Date and time.
  const start = typeof doc.start === 'string' && doc.start ? parseStart(doc.start) : null;
  if (typeof doc.start === 'string' && doc.start && !start) {
    errors.push(START.test(doc.start)
      ? `"start" is "${doc.start}", which is not a real date or time`
      : `"start" is "${doc.start}"; use "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm", such as "2027-03-14T20:00"`);
  }
  if (typeof doc.end === 'string' && start) {
    const end = parseEnd(doc.end, start);
    if (!end) {
      errors.push(END.test(doc.end)
        ? `"end" is "${doc.end}", which is not a real date or time`
        : `"end" is "${doc.end}"; use "HH:mm" for the same day, or "YYYY-MM-DDTHH:mm"`);
    } else {
      const a = Date.UTC(start.y, start.mo - 1, start.d, start.hh ?? 0, start.mi ?? 0);
      const b = Date.UTC(end.y, end.mo - 1, end.d, end.hh ?? 0, end.mi ?? 0);
      // "02:00" after a "22:00" start means the next morning; only a full date can say so.
      if (b < a) errors.push(`"end" (${doc.end}) is before "start" (${doc.start}); for a night that runs past midnight, give the full date: "YYYY-MM-DDTHH:mm"`);
    }
  }
  if (typeof doc.timezone === 'string' && !validZone(doc.timezone)) {
    errors.push(`"timezone" is "${doc.timezone}"; use an IANA zone name such as "Europe/Lisbon", "Asia/Tokyo" or "America/New_York"`);
  }
  if (start && start.hh !== null && doc.timezone === undefined) {
    warnings.push('no "timezone": the poster shows the time without a zone. Add one, such as "Europe/Lisbon", when people may join from elsewhere.');
  }

  // Lineup.
  if (doc.lineup !== undefined) {
    if (!Array.isArray(doc.lineup)) errors.push('"lineup" must be a list of names, or of { "name", "role" } objects');
    else {
      if (doc.lineup.length > LINEUP.maxItems) errors.push(`"lineup" has ${doc.lineup.length} entries; the limit is ${LINEUP.maxItems}`);
      doc.lineup.forEach((item, i) => {
        const at = `"lineup"[${i}]`;
        if (typeof item === 'string') {
          if (!item.trim()) errors.push(`${at} is empty`);
          else if (charCount(item) > LINEUP.name) errors.push(`${at} has ${charCount(item)} characters; the limit is ${LINEUP.name}`);
          return;
        }
        if (!item || typeof item !== 'object' || Array.isArray(item)) return void errors.push(`${at} must be text or { "name", "role" }`);
        for (const k of Object.keys(item)) if (k !== 'name' && k !== 'role') errors.push(`${at} has unknown field "${k}" (allowed: name, role)`);
        if (typeof item.name !== 'string' || !item.name.trim()) errors.push(`${at}.name is required and must be non-empty text`);
        else if (charCount(item.name) > LINEUP.name) errors.push(`${at}.name has ${charCount(item.name)} characters; the limit is ${LINEUP.name}`);
        if (item.role !== undefined && typeof item.role !== 'string') errors.push(`${at}.role must be text`);
        else if (typeof item.role === 'string' && charCount(item.role) > LINEUP.role) errors.push(`${at}.role has ${charCount(item.role)} characters; the limit is ${LINEUP.role}`);
      });
    }
  }

  // Link, QR, colour.
  if (typeof doc.url === 'string' && !URL_RE.test(doc.url)) {
    errors.push(`"url" is "${doc.url}"; use a full web address that starts with https://`);
  } else if (typeof doc.url === 'string' && new TextEncoder().encode(doc.url).length > 213 && doc.qr !== false) {
    errors.push('"url" is too long for the QR code (213 bytes); use a shorter link or set "qr": false');
  }
  if (doc.qr !== undefined && typeof doc.qr !== 'boolean') errors.push('"qr" must be true or false');
  if (doc.qr === true && !doc.url) errors.push('"qr" is true but there is no "url" to encode');
  if (typeof doc.colour === 'string' && !HEX.test(doc.colour)) {
    errors.push(`"colour" is "${doc.colour}"; use a hex colour such as "#e2231a"`);
  }

  // Choices.
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) {
    errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  }
  if (typeof doc.format === 'string' && !FORMAT_IDS.includes(doc.format)) {
    errors.push(`"format" is "${doc.format}"; use one of: ${FORMAT_IDS.join(', ')}`);
  }
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) {
    errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR", "ja" or "ar"`);
  }

  if (typeof doc.title === 'string' && charCount(doc.title) > LONG_TITLE) {
    warnings.push(`the title has ${charCount(doc.title)} characters; a long title prints smaller. Move detail to "subtitle".`);
  }
  if (doc.venue === undefined) warnings.push('no "venue": the poster does not say where. Add one unless the place is a secret.');
  return { errors, warnings };
}

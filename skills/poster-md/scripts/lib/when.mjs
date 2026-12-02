// Event date and time. "start" and "end" are wall-clock times at the venue;
// "timezone" (IANA, such as Europe/Lisbon) names the zone, so the poster can
// show "GMT+1" and the page can carry an exact ISO time with its offset.
// Every name (weekday, month) comes from Intl in the poster's language.

export const START = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/;
export const END = /^(?:(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?|(\d{2}):(\d{2}))$/;

/** Parse "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm". Null when the text or the date is not real. */
export function parseStart(text) {
  const m = START.exec(String(text ?? ''));
  if (!m) return null;
  return checkParts({ y: +m[1], mo: +m[2], d: +m[3], hh: m[4] === undefined ? null : +m[4], mi: m[5] === undefined ? null : +m[5] });
}

/** Parse an end: a full date or date-time, or "HH:mm" on the start day. */
export function parseEnd(text, start) {
  const m = END.exec(String(text ?? ''));
  if (!m || !start) return null;
  if (m[6] !== undefined) return checkParts({ y: start.y, mo: start.mo, d: start.d, hh: +m[6], mi: +m[7] });
  return checkParts({ y: +m[1], mo: +m[2], d: +m[3], hh: m[4] === undefined ? null : +m[4], mi: m[5] === undefined ? null : +m[5] });
}

function checkParts(p) {
  const dt = new Date(Date.UTC(p.y, p.mo - 1, p.d));
  if (dt.getUTCFullYear() !== p.y || dt.getUTCMonth() !== p.mo - 1 || dt.getUTCDate() !== p.d) return null;
  if (p.hh !== null && (p.hh > 23 || p.mi > 59)) return null;
  return p;
}

/** True when Intl knows the IANA zone name. */
export function validZone(zone) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: String(zone) });
    return true;
  } catch {
    return false;
  }
}

const wall = (p) => Date.UTC(p.y, p.mo - 1, p.d, p.hh ?? 0, p.mi ?? 0);

/** Offset of a zone at a UTC instant, in minutes east of UTC. */
export function zoneOffset(zone, utcMs) {
  const name = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' })
    .formatToParts(new Date(utcMs)).find((x) => x.type === 'timeZoneName')?.value || 'GMT';
  const m = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name);
  return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0)) : 0;
}

/** The UTC instant of a wall-clock time in a zone (two passes handle DST edges). */
export function toInstant(p, zone) {
  const w = wall(p);
  let t = w - zoneOffset(zone, w) * 60000;
  t = w - zoneOffset(zone, t) * 60000;
  return t;
}

const pad = (n) => String(n).padStart(2, '0');

/** ISO 8601 text for a <time datetime>: with an offset when the zone is known. */
export function isoOf(p, zone) {
  const date = `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
  if (p.hh === null) return date;
  const local = `${date}T${pad(p.hh)}:${pad(p.mi)}`;
  if (!zone) return local;
  const off = zoneOffset(zone, toInstant(p, zone));
  const sign = off < 0 ? '-' : '+';
  return `${local}${sign}${pad(Math.floor(Math.abs(off) / 60))}:${pad(Math.abs(off) % 60)}`;
}

function fmt(lang, opts, p) {
  let f;
  try {
    f = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...opts });
  } catch {
    f = new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...opts });
  }
  return f.format(new Date(wall(p)));
}

function range(lang, opts, a, b) {
  let f;
  try {
    f = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...opts });
  } catch {
    f = new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...opts });
  }
  return f.formatRange(new Date(wall(a)), new Date(wall(b)));
}

/**
 * Every piece of the date a theme may show, as plain (unescaped) text.
 * { weekday, weekdayShort, day, month, monthShort, year, time, endTime, timeRange,
 *   zone, dateLong, dateShort, multiDay, iso, endIso }
 */
export function describeWhen({ start, end, timezone }, lang = 'en') {
  const s = parseStart(start);
  if (!s) throw new Error(`"start" is "${start}"; use YYYY-MM-DD or YYYY-MM-DDTHH:mm`);
  const e = end ? parseEnd(end, s) : null;
  const zone = timezone && validZone(timezone) ? timezone : null;
  const hasTime = s.hh !== null;
  // A night that ends before 06:00 the next morning is one night, not two days.
  const days = e ? Math.round((Date.UTC(e.y, e.mo - 1, e.d) - Date.UTC(s.y, s.mo - 1, s.d)) / 86400000) : 0;
  const multiDay = days > 1 || (days === 1 && (e.hh === null || e.hh >= 6));
  const timeOpts = { hour: 'numeric', minute: '2-digit' };
  const time = hasTime ? fmt(lang, timeOpts, s) : '';
  const endTime = e && e.hh !== null ? fmt(lang, timeOpts, e) : '';
  let zoneName = '';
  if (zone && hasTime) {
    zoneName = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'shortOffset' })
      .formatToParts(new Date(toInstant(s, zone))).find((x) => x.type === 'timeZoneName')?.value || '';
    // Some ICU versions say "GMT+0"; people write "GMT".
    if (/^GMT[+-]0$/.test(zoneName)) zoneName = 'GMT';
  }
  const dayOpts = { weekday: 'long', day: 'numeric', month: 'long' };
  const dateLong = multiDay ? range(lang, { ...dayOpts, weekday: 'short' }, s, e) : fmt(lang, dayOpts, s);
  return {
    weekday: fmt(lang, { weekday: 'long' }, s),
    weekdayShort: fmt(lang, { weekday: 'short' }, s),
    day: fmt(lang, { day: 'numeric' }, s),
    month: fmt(lang, { month: 'long' }, s),
    monthShort: fmt(lang, { month: 'short' }, s),
    monthNumber: pad(s.mo),
    year: fmt(lang, { year: 'numeric' }, s),
    time,
    endTime,
    timeRange: time && endTime && !multiDay ? `${time} – ${endTime}` : time,
    zone: zoneName,
    dateLong,
    dateShort: multiDay ? range(lang, { day: 'numeric', month: 'short' }, s, e) : fmt(lang, { day: 'numeric', month: 'short' }, s),
    multiDay,
    endWeekdayShort: multiDay ? fmt(lang, { weekday: 'short' }, e) : '',
    endDay: multiDay ? fmt(lang, { day: 'numeric' }, e) : '',
    iso: isoOf(s, zone),
    endIso: e ? isoOf(e, zone) : '',
  };
}

// Small helpers the themes share. Sizes are in poster units: 1u is 1% of the
// poster width, so one design scales from a 1080 px post to an A2 sheet.

/** A length in poster units. */
export const u = (n) => `calc(var(--u) * ${n})`;
/** A text size in poster units that shrinks with the fit scale --s. */
export const us = (n) => `calc(var(--u) * ${n} * var(--s))`;

/** An SVG that fills the art layer, drawn in poster units. */
export const svg = (H, inner, extra = '') => `<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" ${extra}>${inner}</svg>`;

/** Join HTML pieces, dropping empty ones. */
export const join = (...parts) => parts.filter(Boolean).join('');

/** Wrap already-escaped text in a tag when it is not empty. */
export const tag = (name, cls, html, attrs = '') => (html ? `<${name} class="${cls}" dir="auto"${attrs ? ' ' + attrs : ''}>${html}</${name}>` : '');

/** The time line: "8:00 PM – 11:00 PM · GMT+1", already escaped. */
export const timeLine = (w) => [w.timeRange, w.zone].filter(Boolean).join(' · ');

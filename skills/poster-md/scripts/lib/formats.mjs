// Output formats. Print sizes in millimetres, social sizes in CSS pixels.
// One event renders to every format; the theme adapts to the shape.

export const FORMATS = {
  a3: { w: 297, h: 420, unit: 'mm', kind: 'print', label: 'A3 poster' },
  a2: { w: 420, h: 594, unit: 'mm', kind: 'print', label: 'A2 poster' },
  tabloid: { w: 279.4, h: 431.8, unit: 'mm', kind: 'print', label: 'US Tabloid 11×17 in' },
  square: { w: 1080, h: 1080, unit: 'px', kind: 'social', label: 'Square post 1080×1080' },
  portrait: { w: 1080, h: 1350, unit: 'px', kind: 'social', label: 'Portrait post 1080×1350' },
  story: { w: 1080, h: 1920, unit: 'px', kind: 'social', label: 'Story 1080×1920' },
};
export const FORMAT_IDS = Object.keys(FORMATS);
export const PRINT_IDS = FORMAT_IDS.filter((id) => FORMATS[id].kind === 'print');
export const SOCIAL_IDS = FORMAT_IDS.filter((id) => FORMATS[id].kind === 'social');
export const DEFAULT_FORMAT = 'a3';

const MM = 96 / 25.4;

/** Width and height in CSS pixels. */
export function pxSize(format) {
  const f = typeof format === 'string' ? FORMATS[format] : format;
  const k = f.unit === 'mm' ? MM : 1;
  return { w: Math.round(f.w * k), h: Math.round(f.h * k) };
}

/** The layout shape a theme sees: square, page (portrait sheet) or tall (story). */
export function shapeOf(format) {
  const f = typeof format === 'string' ? FORMATS[format] : format;
  const ratio = f.h / f.w;
  if (ratio < 1.12) return 'square';
  if (ratio > 1.65) return 'tall';
  return 'page';
}

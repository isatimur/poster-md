// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import swiss from './swiss.mjs';
import xerox from './xerox.mjs';
import bauhaus from './bauhaus.mjs';
import riso from './riso.mjs';
import cinema from './cinema.mjs';

export const THEMES = Object.fromEntries([swiss, xerox, bauhaus, riso, cinema].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'swiss';
/** The three themes the pick step shows when the user has not named one. */
export const PREVIEW_THEMES = ['swiss', 'riso', 'cinema'];

// Headline fitting. The same function runs in Node tests and, through
// fitSize.toString(), inside every rendered page. Keep it self-contained
// and in plain ES5 so it can be inlined as is.

/**
 * Binary search for the largest size in [lo, hi] for which fits(size) is true.
 * Assumes fits is monotone: if a size fits, every smaller size fits too.
 * Returns { size, ok, tries }. ok is false when even lo does not fit.
 */
export function fitSize(lo, hi, fits, step) {
  step = step || 0.5;
  if (!fits(lo)) return { size: lo, ok: false, tries: 1 };
  if (fits(hi)) return { size: hi, ok: true, tries: 2 };
  var tries = 2;
  while (hi - lo > step) {
    var mid = (lo + hi) / 2;
    tries++;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return { size: lo, ok: true, tries: tries };
}

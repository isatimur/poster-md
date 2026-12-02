// The headline fit: a binary search for the largest size that fits its box.
// The same function runs in the browser, inlined into every poster.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitSize } from '../skills/poster-md/scripts/lib/fit.mjs';

/** A fake text box: a word of n characters at size s is n * s * 0.6 wide. */
const box = (width, chars) => (s) => chars * s * 0.6 <= width;

test('finds the largest size that fits, within one step', () => {
  for (const [width, chars] of [[1000, 10], [800, 23], [300, 4], [1123, 41]]) {
    const r = fitSize(10, 400, box(width, chars), 0.5);
    assert.equal(r.ok, true);
    assert.ok(box(width, chars)(r.size), 'the result fits');
    assert.ok(!box(width, chars)(r.size + 0.5), 'half a step larger does not fit');
  }
});

test('stops at the top of the range when everything fits', () => {
  assert.deepEqual(fitSize(10, 100, () => true), { size: 100, ok: true, tries: 2 });
});

test('reports failure when even the smallest size does not fit', () => {
  assert.deepEqual(fitSize(10, 100, () => false), { size: 10, ok: false, tries: 1 });
});

test('binary search: about log2(range / step) tries, not a linear scan', () => {
  let calls = 0;
  const r = fitSize(5, 1005, (s) => (calls++, s <= 333.3), 0.5);
  assert.ok(Math.abs(r.size - 333.3) <= 0.5);
  assert.ok(calls <= 2 + Math.ceil(Math.log2(1000 / 0.5)), `${calls} calls`);
  assert.equal(r.tries, calls);
});

test('is plain enough to inline into a page as is', () => {
  const src = fitSize.toString();
  assert.doesNotMatch(src, /=>|\blet\b|\bconst\b|import|export/);
  const again = new Function(`return ${src}`)();
  assert.deepEqual(again(1, 64, (s) => s <= 20, 1), fitSize(1, 64, (s) => s <= 20, 1));
});

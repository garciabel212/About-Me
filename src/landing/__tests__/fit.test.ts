import { describe, expect, it } from 'vitest';
import { AGAIN, fitParts, paginate, type Edge } from '../fit';

/** `count` blocks of `height` px, `gap` apart, under a heading that takes `head` px. */
const stack = (count: number, height: number, head = 0, gap = 10): Edge[] =>
  Array.from({ length: count }, (_, i) => ({ top: head + i * (height + gap), bottom: head + i * (height + gap) + height }));

describe('paginate', () => {
  it('keeps a part whole when it fits', () => {
    expect(paginate(stack(3, 100), 400, AGAIN)).toEqual([0]);
  });

  it('splits a part into the fewest pages, as evenly as it can', () => {
    // Six lines, room for four: 3 + 3 reads better than 4 + 2.
    expect(paginate(stack(6, 90), 400, AGAIN)).toEqual([0, 3]);
  });

  it('counts the heading on the first page and the repeated name on the next ones', () => {
    // 300px of heading leaves the first page room for one block; the second page has room for two.
    expect(paginate(stack(3, 100, 300), 410, AGAIN)).toEqual([0, 1]);
    expect(paginate(stack(4, 100, 0, 0), 200 + AGAIN - 1, AGAIN)).toEqual([0, 2, 3]);
  });

  it('gives up when a single block is taller than a page', () => {
    expect(paginate([{ top: 0, bottom: 50 }, { top: 60, bottom: 560 }], 400, AGAIN)).toBeNull();
    expect(paginate(stack(1, 500), 400, AGAIN)).toBeNull();
  });
});

describe('fitParts', () => {
  it('splits only the parts that do not fit', () => {
    const fit = fitParts([
      { key: 'brickell:0', room: 400, blocks: stack(6, 90) },
      { key: 'brickell:1', room: 400, blocks: stack(2, 90) },
    ]);
    expect(fit).toEqual({ holds: true, breaks: { 'brickell:0': [0, 3] } });
  });

  it('keeps room for the repeated name only on parts that have one', () => {
    const pair = { key: 'downtown:1', room: 210, blocks: stack(4, 100, 0, 10) };
    expect(fitParts([{ ...pair, named: false }]).breaks).toEqual({ 'downtown:1': [0, 2] });
    expect(fitParts([{ ...pair, named: true }]).breaks).toEqual({ 'downtown:1': [0, 2, 3] });
  });

  it('keeps a list whole while it fits with its tallest row open, and otherwise gives each row its own part', () => {
    const list = { height: 380, rows: [150, 180, 150] };
    expect(fitParts([{ key: 'downtown:0', room: 400, blocks: [], list }]).breaks).toEqual({});
    expect(fitParts([{ key: 'downtown:0', room: 300, blocks: [], list }])).toEqual({ holds: true, breaks: { 'downtown:0': [0, 1, 2] } });
  });

  it('does not hold scenes at all when something cannot fit, so nothing is ever out of reach', () => {
    const tooShort = [{ key: 'river:0', room: 140, blocks: stack(2, 200) }, { key: 'brickell:0', room: 140, blocks: stack(6, 90) }];
    expect(fitParts(tooShort)).toEqual({ holds: false, breaks: {} });
    expect(fitParts([{ key: 'downtown:0', room: 140, blocks: [], list: { height: 380, rows: [150, 120] } }]).holds).toBe(false);
  });
});

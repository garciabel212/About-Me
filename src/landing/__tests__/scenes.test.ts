import { describe, expect, it } from 'vitest';
import { gapProgress, partAt, partScrollY, pushFor, sceneFrame, slotStates, stepIn, type Hold } from '../scenes';

const hold: Hold = { start: 1000, end: 1000 + 3 * 540, parts: 3 };

describe('partAt', () => {
  it('picks the part under the scroll position', () => {
    expect(partAt(1000, hold, -1)).toBe(0);
    expect(partAt(1541, hold, -1)).toBe(1);
    expect(partAt(999999, hold, -1)).toBe(2);
    expect(partAt(0, hold, -1)).toBe(0);
  });

  it('does not flicker near a threshold', () => {
    expect(partAt(1550, hold, 0)).toBe(0); // 10px past, inside 0.04 * 540 = 21.6
    expect(partAt(1570, hold, 0)).toBe(1);
    expect(partAt(1530, hold, 1)).toBe(1);
    expect(partAt(1510, hold, 1)).toBe(0);
  });

  it('clamps a stale previous part after the part count shrinks', () => {
    expect(partAt(1000, hold, 7)).toBe(0);
  });

  it('round-trips part scroll positions', () => {
    for (let k = 0; k < 3; k += 1) expect(partAt(partScrollY(hold, k), hold, -1)).toBe(k);
    expect(partScrollY(hold, 0)).toBe(1000);
  });
});

describe('slots', () => {
  it('rolls slots: earlier slots after, later before', () => {
    expect(slotStates([0, 0, 0, 0, 0, 1], 3)).toEqual(['active', 'before']);
    expect(slotStates([0, 0, 0, 0, 0, 1], 5)).toEqual(['after', 'active']);
    expect(slotStates([0, 1, 2], 1)).toEqual(['after', 'active', 'before']);
  });

  it('finds the step within a shared slot', () => {
    expect(stepIn([0, 0, 0, 0, 0, 1], 3)).toBe(3);
    expect(stepIn([0, 0, 0, 0, 0, 1], 5)).toBe(0);
  });
});

describe('pushFor', () => {
  it('pushes in across a hold and eases back across the gap, with no jump', () => {
    const next: Hold = { start: 4000, end: 4540, parts: 1 };
    expect(pushFor(1000, [hold, next])).toBe(1);
    expect(pushFor(hold.end, [hold, next])).toBeCloseTo(1.05, 5);
    expect(pushFor(hold.end + 0.01, [hold, next])).toBeCloseTo(1.05, 3);
    expect(pushFor((hold.end + 4000) / 2, [hold, next])).toBeCloseTo(1.025, 3);
    expect(pushFor(4000, [hold, next])).toBeCloseTo(1, 5);
    expect(pushFor(0, [hold, next])).toBe(1);
  });
});

describe('sceneFrame', () => {
  it('after a jump, scenes passed show their last part and scenes ahead their first', () => {
    const holds: Hold[] = [hold, { start: 4000, end: 5080, parts: 2 }, { start: 7000, end: 7540, parts: 1 }];
    const f = sceneFrame(7100, holds, [0, 0, 0]);
    expect(f.held).toBe(2);
    expect(f.active).toEqual([2, 1, 0]);
    expect(sceneFrame(3500, holds, [0, 0, 0]).held).toBe(-1);
    expect(sceneFrame(1000, holds, [-1, -1, -1]).active).toEqual([0, 0, 0]);
  });
});

describe('gapProgress', () => {
  it('measures gap progress from one hold end to the next hold start', () => {
    const next: Hold = { start: 3620, end: 4000, parts: 1 };
    expect(gapProgress(hold.end, hold, next)).toBe(0);
    expect(gapProgress(3620, hold, next)).toBe(1);
    expect(gapProgress(3120, hold, next)).toBeCloseTo(0.5, 5);
    expect(gapProgress(0, hold, next)).toBe(0);
    expect(gapProgress(9999, hold, next)).toBe(1);
  });
});

import { describe, expect, it } from 'vitest';
import { flightTarget, PROBE } from '@/flight/flightTarget';
import { gapProgress, holdSpan, markStops, pageStop, partAt, partScrollY, pushFor, sceneFrame, slotStates, stepIn, type Hold } from '../scenes';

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

describe('held', () => {
  it('counts a scene as held within a pixel, so a link that rounds down still arrives', () => {
    expect(sceneFrame(999.4, [hold], [-1]).held).toBe(0);
    expect(sceneFrame(990, [hold], [-1]).held).toBe(-1);
  });
});

describe('holdSpan', () => {
  // Two scenes on a 900px screen: River holds 0 to 540, Brickell holds 1800 to 3420.
  const frame = (y: number) => {
    const spans = [[0, 1440], [1800, 4320]].map(([top, bottom]) => holdSpan({ top: top - y, bottom: bottom - y }, 900, 900 * PROBE));
    return flightTarget(spans, 900, [40, 114]).frame;
  };

  it('holds the film exactly while its scene holds', () => {
    expect(frame(0)).toBe(40);
    expect(frame(540)).toBe(40);
    expect(frame(1800)).toBe(114);
    expect(frame(3420)).toBe(114);
  });

  it('keeps the camera flying the whole way to the next scene, in step with the light', () => {
    expect(frame(640)).toBeGreaterThan(40.5); // one wheel notch after the hold, it is already moving
    expect(frame(1170)).toBeCloseTo(77, 5); // halfway when the light is halfway
    expect(frame(1700)).toBeLessThan(113.5); // and still moving one notch before it arrives
  });
});

describe('markStops', () => {
  it('spreads the marks from the entry to the exit, so the light ends where it leaves', () => {
    expect(markStops(4, 600)).toEqual([0, 200, 400, 600]);
    expect(markStops(2, 600)).toEqual([0, 600]);
  });

  it('rests at the exit when a scene has one part', () => {
    expect(markStops(1, 600)).toEqual([600]);
  });

  it('sets a mark beside its own line of text when it has one (Expertise’s steps)', () => {
    expect(markStops(6, 600, [130, 180, 230, 280, 330])).toEqual([130, 180, 230, 280, 330, 600]);
  });
});

describe('pageStop', () => {
  const a: Hold = { start: 1000, end: 2620, parts: 3 };
  const b: Hold = { start: 3620, end: 4700, parts: 2 };
  const from = (y: number, dir: 1 | -1, shown = [-1, -1]) => pageStop(y, dir, [a, b], shown);

  it('goes one part at a time, both ways, so no part is ever skipped', () => {
    expect(from(1000, 1)).toBe(partScrollY(a, 1));
    expect(from(partScrollY(a, 1), 1)).toBe(partScrollY(a, 2));
    expect(from(partScrollY(a, 2), -1)).toBe(partScrollY(a, 1));
    expect(from(partScrollY(a, 1), -1)).toBe(partScrollY(a, 0));
  });

  it('counts from the part on the screen, which lags the position a little around a threshold', () => {
    expect(from(1550, 1)).toBe(partScrollY(a, 2));
    expect(from(1550, 1, [0, -1])).toBe(partScrollY(a, 1));
  });

  it('flies from the last part of a scene to the first of the next, and back', () => {
    expect(from(partScrollY(a, 2), 1)).toBe(partScrollY(b, 0));
    expect(from(partScrollY(b, 0), -1)).toBe(partScrollY(a, 2));
  });

  it('between two scenes, goes to the one ahead or back to the one behind', () => {
    expect(from(3000, 1)).toBe(partScrollY(b, 0));
    expect(from(3000, -1)).toBe(partScrollY(a, 2));
  });

  it('leaves the rest of the page to the browser', () => {
    expect(from(partScrollY(b, 1), 1)).toBeNull();
    expect(from(1000, -1)).toBeNull();
    expect(from(6000, 1)).toBeNull();
    expect(from(6000, -1)).toBe(partScrollY(b, 1));
    expect(pageStop(0, 1, [], [])).toBeNull();
  });
});

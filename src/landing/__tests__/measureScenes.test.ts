import { describe, expect, it } from 'vitest';
import { gapNodes, measureScenes, offsetWithin, pointSpan, type SceneBox } from '../measureScenes';

type Fake = { offsetTop: number; offsetLeft: number; offsetWidth?: number; offsetHeight?: number; offsetParent: unknown; style?: { translate: string } };

/** One scene: section at landing `top`, its stage, a text block (swayed), and entry/exit nodes inside it. */
function scene(top: number, height: number, entryTop: number, exitTop: number) {
  // The stage is one small-viewport tall (100svh): on phones that is not window.innerHeight once the address bar hides.
  const stage = { offsetTop: 0, offsetLeft: 0, offsetParent: null, offsetHeight: 900 };
  // The camera sway translates the text block; offsets ignore transforms, so the nodes must not move.
  const body: Fake = { offsetTop: 80, offsetLeft: 56, offsetParent: stage, style: { translate: '7px 5px' } };
  const entry: Fake = { offsetTop: entryTop, offsetLeft: -22, offsetWidth: 12, offsetHeight: 12, offsetParent: body };
  const exit: Fake = { offsetTop: exitTop, offsetLeft: -22, offsetWidth: 12, offsetHeight: 12, offsetParent: body };
  const nodes: Record<string, unknown> = { '.scene__stage': stage, '[data-node="true"]': entry, '[data-node="exit"]': exit };
  return {
    offsetHeight: height,
    getBoundingClientRect: () => ({ top, left: 0 }),
    querySelector: (sel: string) => nodes[sel] ?? null,
  };
}

const landing = (sections: unknown[]) =>
  ({ getBoundingClientRect: () => ({ top: 0, left: 0 }), querySelectorAll: () => sections }) as unknown as HTMLElement;

describe('pointSpan', () => {
  // 300px into an 1800px section whose sticky stage is 700px tall: it holds for 1100px.
  const section = {
    getBoundingClientRect: () => ({ top: -300, bottom: 1500 }),
    querySelector: () => ({ offsetHeight: 700 }),
  } as unknown as Element;

  it('covers the line exactly while the scene holds', () => {
    expect(pointSpan(section, true, 200)).toEqual({ top: 200 - 300, bottom: 200 + 800 });
  });

  it('is the section itself when everything is stacked', () => {
    expect(pointSpan(section, false, 200)).toEqual({ top: -300, bottom: 1500 });
  });
});

describe('offsetWithin', () => {
  it('refuses to guess when the ancestor is not on the offset chain (it would count from the top of the page)', () => {
    const s = scene(0, 0, 34, 0);
    const entry = s.querySelector('[data-node="true"]') as HTMLElement;
    expect(() => offsetWithin(entry, {} as HTMLElement)).toThrow(/not positioned/);
  });

  it('sums layout offsets up to the ancestor and ignores a sway transform on the way', () => {
    const s = scene(0, 0, 34, 0);
    const stage = s.querySelector('.scene__stage') as HTMLElement;
    const entry = s.querySelector('[data-node="true"]') as HTMLElement;
    expect(offsetWithin(entry, stage)).toEqual({ x: 34, y: 114 });
  });
});

describe('measureScenes', () => {
  it('places the entry where it shows when the hold starts and the exit where it shows when the hold ends', () => {
    const [box] = measureScenes(landing([scene(1000, 3000, 34, 614)]), true);
    expect(box.entry).toEqual({ x: 40, y: 1120 });
    expect(box.exit).toEqual({ x: 40, y: 1000 + 2100 + 700, exit: true });
    expect(box).toMatchObject({ top: 1000, height: 3000 });
  });

  it('with motion off (no hold) puts both nodes where the text sits', () => {
    const [box] = measureScenes(landing([scene(1000, 3000, 34, 614)]), false);
    expect(box.exit.y).toBe(1700);
  });

  it('measures relative to the landing, not the page', () => {
    const root = { getBoundingClientRect: () => ({ top: -500, left: 0 }), querySelectorAll: () => [scene(500, 1900, 34, 614)] } as unknown as HTMLElement;
    expect(measureScenes(root, true)[0].entry.y).toBe(1120);
  });
});

describe('gapNodes', () => {
  it('pairs each scene’s exit with the next scene’s entry', () => {
    const box = (i: number): SceneBox => ({ top: i, height: 1, entry: { x: i, y: i * 10 }, exit: { x: i, y: i * 10 + 5, exit: true } });
    const boxes = [0, 1, 2, 3, 4, 5].map(box);
    const gaps = gapNodes(boxes);
    expect(gaps).toHaveLength(5);
    expect(gaps[0]).toEqual([boxes[0].exit, boxes[1].entry]);
    expect(gaps[4]).toEqual([boxes[4].exit, boxes[5].entry]);
  });

  it('bows out into the film when two scenes sit on the same side, instead of dropping in a straight line', () => {
    const at = (x: number, y: number): SceneBox => ({ top: y, height: 900, entry: { x, y }, exit: { x, y: y + 700, exit: true } });
    const [left] = gapNodes([at(39, 0), at(39, 1200)], 1440);
    expect(left).toHaveLength(3);
    expect(left[1].x).toBeGreaterThan(39 + 1440 * 0.15); // toward the middle of the screen
    expect(left[1].y).toBe(950); // halfway down
    const [right] = gapNodes([at(1401, 0), at(1401, 1200)], 1440);
    expect(right[1].x).toBeLessThan(1401 - 1440 * 0.15);
    // Scenes on opposite sides already sweep across the film.
    expect(gapNodes([at(1401, 0), at(39, 1200)], 1440)[0]).toHaveLength(2);
  });
});

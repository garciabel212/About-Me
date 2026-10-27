import { describe, expect, it } from 'vitest';
import { points } from '../points';
import { partsFor } from '../parts';

const byId = (id: string) => points.find((p) => p.id === id)!;
const counts = (compact: boolean) => points.map((p) => partsFor(p, compact).length);

describe('partsFor', () => {
  it('splits each point into the parts the spec lists', () => {
    expect(counts(false)).toEqual([1, 3, 6, 4, 4, 2]);
  });

  it('splits long parts in two on compact screens', () => {
    expect(counts(true)).toEqual([1, 6, 6, 5, 5, 3]);
  });

  it('keeps the five Expertise steps in one rolled slot, then Tools', () => {
    expect(partsFor(byId('downtown'), false).map((p) => p.slot)).toEqual([0, 0, 0, 0, 0, 1]);
  });

  it('gives every other part its own slot, in order', () => {
    expect(partsFor(byId('bay'), false).map((p) => p.slot)).toEqual([0, 1, 2, 3]);
    expect(partsFor(byId('brickell'), true).map((p) => p.slot)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('puts each role deep link on its role part, exactly once', () => {
    for (const compact of [false, true]) {
      const all = points.flatMap((p) => partsFor(p, compact));
      expect(all.filter((p) => p.anchors.includes('exp-globenet'))).toHaveLength(1);
      expect(all.filter((p) => p.anchors.includes('exp-dlsg'))).toHaveLength(1);
    }
    expect(partsFor(byId('brickell'), false).findIndex((p) => p.anchors.includes('exp-globenet'))).toBe(2);
    expect(partsFor(byId('brickell'), true).findIndex((p) => p.anchors.includes('exp-globenet'))).toBe(4);
  });

  it('gives everything that was behind "More" its own part', () => {
    const kinds = points.flatMap((p) => partsFor(p, false)).map((p) => p.content.kind);
    expect(kinds.filter((k) => k === 'responsibilities')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'story')).toHaveLength(4);
    expect(kinds).toContain('tools');
    expect(kinds).toContain('about');
  });

  it('splits only roles, responsibilities, projects with a screenshot, and About', () => {
    const halves = points.flatMap((p) => partsFor(p, true)).filter((p) => 'half' in p.content && p.content.half);
    const split = new Set(halves.map((p) => p.content.kind));
    expect([...split].sort()).toEqual(['about', 'project', 'responsibilities', 'role']);
    const projects = halves.filter((p) => p.content.kind === 'project');
    projects.forEach((p) => expect(p.content.kind === 'project' && p.content.item.image).toBeTruthy());
  });

  it('gives every part a unique id', () => {
    for (const compact of [false, true]) {
      const ids = points.flatMap((p) => partsFor(p, compact)).map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

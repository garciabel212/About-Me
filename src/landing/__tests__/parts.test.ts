import { describe, expect, it } from 'vitest';
import { points } from '../points';
import { partsFor, type Breaks } from '../parts';

const byId = (id: string) => points.find((p) => p.id === id)!;
const kinds = (id: string, breaks?: Breaks) => partsFor(byId(id), breaks).map((p) => p.content.kind);

describe('partsFor', () => {
  it('gives each point the parts the spec lists', () => {
    expect(points.map((p) => partsFor(p).length)).toEqual([1, 3, 6, 4, 4, 2]);
    expect(kinds('brickell')).toEqual(['role', 'responsibilities', 'role']);
    expect(kinds('bay')).toEqual(['project', 'story', 'project', 'story']);
    expect(kinds('sunset')).toEqual(['contact', 'about']);
  });

  it('keeps the five Expertise steps in one slot, lit in turn, then rolls to Tools', () => {
    expect(kinds('downtown')).toEqual(['step', 'step', 'step', 'step', 'step', 'tools']);
    expect(partsFor(byId('downtown')).map((p) => p.slot)).toEqual([0, 0, 0, 0, 0, 1]);
  });

  it('gives every other part its own slot, in order', () => {
    expect(partsFor(byId('bay')).map((p) => p.slot)).toEqual([0, 1, 2, 3]);
  });

  it('shows all of a part’s blocks unless it was split, and then each page only its own', () => {
    const [role, ...rest] = partsFor(byId('brickell'));
    expect([role.from, role.to]).toEqual([0, Infinity]);
    const split = partsFor(byId('brickell'), { [rest[0].key]: [0, 2, 4] });
    expect(split.map((p) => p.content.kind)).toEqual(['role', 'responsibilities', 'responsibilities', 'responsibilities', 'role']);
    expect(split.slice(1, 4).map((p) => [p.from, p.to])).toEqual([[0, 2], [2, 4], [4, Infinity]]);
    expect(split.map((p) => p.slot)).toEqual([0, 1, 2, 3, 4]);
    // The key names what the part is, however it is split, so a new measurement finds the same part again.
    expect(new Set(split.slice(1, 4).map((p) => p.key))).toEqual(new Set([rest[0].key]));
  });

  it('rolls each Expertise step on its own when the list does not fit', () => {
    const key = partsFor(byId('downtown'))[0].key;
    const parts = partsFor(byId('downtown'), { [key]: [0, 1, 2, 3, 4] });
    expect(parts.map((p) => p.slot)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(parts.slice(0, 5).every((p) => p.content.kind === 'step' && p.content.single)).toBe(true);
  });

  it('puts each role deep link on the first page of its role, exactly once', () => {
    const globenet = partsFor(byId('brickell'))[2].key;
    for (const breaks of [undefined, { [globenet]: [0, 2] }]) {
      const parts = partsFor(byId('brickell'), breaks);
      expect(parts.filter((p) => p.anchors.includes('exp-globenet'))).toHaveLength(1);
      expect(parts.filter((p) => p.anchors.includes('exp-dlsg'))).toHaveLength(1);
      expect(parts.findIndex((p) => p.anchors.includes('exp-globenet'))).toBe(2);
    }
  });

  it('gives everything that was behind "More" its own part', () => {
    const all = points.flatMap((p) => partsFor(p)).map((p) => p.content.kind);
    expect(all.filter((k) => k === 'responsibilities')).toHaveLength(1);
    expect(all.filter((k) => k === 'story')).toHaveLength(4);
    expect(all).toContain('tools');
    expect(all).toContain('about');
  });

  it('gives every part a unique id', () => {
    const breaks = Object.fromEntries(points.flatMap((p) => partsFor(p)).map((p) => [p.key, [0, 1]]));
    for (const b of [undefined, breaks]) {
      const ids = points.flatMap((p) => partsFor(p, b)).map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('names a part after what it shows, so text that is still there after a new split keeps its element', () => {
    const ids = (id: string, breaks?: Breaks) => partsFor(byId(id), breaks).map((p) => p.id);
    expect(ids('brickell')).toEqual(['brickell:0.0', 'brickell:1.0', 'brickell:2.0']);
    expect(ids('brickell', { 'brickell:1': [0, 3] })).toEqual(['brickell:0.0', 'brickell:1.0', 'brickell:1.3', 'brickell:2.0']);
    const steps = ['downtown:0.0', 'downtown:0.1', 'downtown:0.2', 'downtown:0.3', 'downtown:0.4', 'downtown:1.0'];
    expect(ids('downtown')).toEqual(steps);
    expect(ids('downtown', { 'downtown:0': [0, 1, 2, 3, 4] })).toEqual(steps);
  });
});

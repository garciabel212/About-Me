import { describe, expect, it } from 'vitest';
import { pathD, pointAt, samplePath } from '../lightCurve';

const nodes = [
  { x: 1130, y: 120 },
  { x: 540, y: 1400 },
  { x: 700, y: 2700 },
  { x: 1160, y: 4000 },
];
const samples = samplePath(nodes);

describe('pathD', () => {
  it('starts at the first node and ends exactly on each following node', () => {
    const d = pathD(nodes);
    expect(d.startsWith('M1130.0 120.0')).toBe(true);
    for (const n of nodes.slice(1)) expect(d).toContain(`${n.x.toFixed(1)} ${n.y.toFixed(1)}`);
    expect(d.match(/C/g)).toHaveLength(nodes.length - 1);
  });

  it('is empty with fewer than two nodes', () => {
    expect(pathD([{ x: 1, y: 1 }])).toBe('');
  });
});

describe('samplePath', () => {
  it('never leaves the horizontal range of each segment, so the S stays on the page', () => {
    for (let i = 0; i + 1 < nodes.length; i += 1) {
      const lo = Math.min(nodes[i].x, nodes[i + 1].x);
      const hi = Math.max(nodes[i].x, nodes[i + 1].x);
      for (const s of samples.filter((p) => p.y >= nodes[i].y && p.y <= nodes[i + 1].y)) {
        expect(s.x).toBeGreaterThanOrEqual(lo - 0.01);
        expect(s.x).toBeLessThanOrEqual(hi + 0.01);
      }
    }
  });

  it('only moves down the page, with growing length', () => {
    for (let i = 1; i < samples.length; i += 1) {
      expect(samples[i].y).toBeGreaterThanOrEqual(samples[i - 1].y);
      expect(samples[i].len).toBeGreaterThan(samples[i - 1].len);
    }
  });
});

describe('pointAt', () => {
  it('finds the point a share of the way along the light, by length', () => {
    const total = samples[samples.length - 1].len;
    expect(pointAt(samples, 0)).toEqual({ x: samples[0].x, y: samples[0].y });
    expect(pointAt(samples, 1)).toEqual({ x: nodes[3].x, y: nodes[3].y });
    const mid = pointAt(samples, 0.5);
    const i = samples.findIndex((s) => s.len >= total / 2);
    expect(Math.hypot(mid.x - samples[i].x, mid.y - samples[i].y)).toBeLessThanOrEqual(Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y) + 1);
  });

  it('clamps outside 0..1 and is safe on an empty path', () => {
    expect(pointAt(samples, -1)).toEqual(pointAt(samples, 0));
    expect(pointAt(samples, 2)).toEqual(pointAt(samples, 1));
    expect(pointAt([], 0.5)).toEqual({ x: 0, y: 0 });
  });
});

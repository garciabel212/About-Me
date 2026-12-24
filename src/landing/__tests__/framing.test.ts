import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { coverDraw } from '@/flight/crop';
import { flight } from '@/flight/flightData';
import { alongFlight, focalDx, TEXT_ZONES } from '../framing';

const laptop = coverDraw(1280, 704, 1440, 900); // 16:10: the film is 196px wider than the screen
const edge = (dx: number, dw: number, at: number) => at * dw + dx;

describe('TEXT_ZONES', () => {
  it('matches the zones the film was composed for (tools/flight/zones.py)', () => {
    const py = readFileSync('tools/flight/zones.py', 'utf8');
    const zones = Object.fromEntries([...py.matchAll(/'(\w+)': \(([\d.]+), [\d.]+, ([\d.]+), [\d.]+\)/g)].map((m) => [m[1], [Number(m[2]), Number(m[3])]]));
    expect(TEXT_ZONES).toEqual(zones);
    expect(Object.keys(TEXT_ZONES)).toEqual(flight.stops.map((s) => s.id));
  });
});

describe('focalDx', () => {
  it('slides the film just enough to clear the landmark from text on the left', () => {
    const dx = focalDx(laptop, 1440, TEXT_ZONES.brickell, { left: 56, right: 616 });
    expect(dx).toBeGreaterThan(laptop.dx);
    expect(edge(dx, laptop.dw, 0.43)).toBeCloseTo(636, 5); // the tower starts 20px after the text
  });

  it('slides it the other way for text on the right', () => {
    const dx = focalDx(laptop, 1440, TEXT_ZONES.bay, { left: 824, right: 1384 });
    expect(dx).toBeLessThan(laptop.dx);
    expect(edge(dx, laptop.dw, 0.57)).toBeCloseTo(804, 5);
  });

  it('keeps the shot centred when the text already clears the landmark', () => {
    const wide = coverDraw(1280, 704, 1920, 1080);
    expect(focalDx(wide, 1920, TEXT_ZONES.brickell, { left: 56, right: 616 })).toBeCloseTo(wide.dx, 5);
  });

  it('never slides past the edge of the film', () => {
    const tablet = coverDraw(1280, 704, 1024, 768);
    expect(focalDx(tablet, 1024, TEXT_ZONES.brickell, { left: 41, right: 640 })).toBe(0);
    expect(focalDx(tablet, 1024, TEXT_ZONES.bay, { left: 380, right: 983 })).toBeCloseTo(1024 - tablet.dw, 5);
    const ultrawide = coverDraw(1280, 704, 2560, 1080);
    expect(focalDx(ultrawide, 2560, TEXT_ZONES.bay, { left: 900, right: 2504 })).toBeCloseTo(0, 5);
  });

  it('puts an open middle behind centred text, wherever that text sits', () => {
    expect(focalDx(laptop, 1440, TEXT_ZONES.downtown, { left: 440, right: 1000 })).toBeCloseTo(laptop.dx, 5);
    const portrait = coverDraw(1280, 704, 800, 1100);
    const dx = focalDx(portrait, 800, TEXT_ZONES.downtown, { left: 32, right: 540 });
    expect(edge(dx, portrait.dw, 0.5)).toBeCloseTo(286, 5);
  });
});

describe('alongFlight', () => {
  it('pans from one stop’s framing to the next as the camera flies', () => {
    const at = (f: number) => alongFlight(f, [40, 114, 189], [-120, -60, -100]);
    expect(at(40)).toBe(-120);
    expect(at(77)).toBeCloseTo(-90, 5);
    expect(at(114)).toBe(-60);
    expect(at(189)).toBe(-100);
    expect(at(0)).toBe(-120);
    expect(at(400)).toBe(-100);
  });
});

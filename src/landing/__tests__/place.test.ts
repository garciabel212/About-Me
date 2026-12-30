import { describe, expect, it } from 'vitest';
import { placeAt, scrollFor, type Stop, type Track } from '../place';

const stop = (key: string, from: number, y: number): Stop => ({ key, from, y });

/** Brickell on a laptop: DLSG, its responsibilities, Globenet; then the flight to Downtown. */
const laptop: Track = {
  held: true,
  stops: [
    stop('river:0', 0, 0), stop('after:river', 0, 100),
    stop('brickell:0', 0, 1000), stop('brickell:1', 0, 1500), stop('brickell:2', 0, 2000), stop('after:brickell', 0, 2500),
    stop('downtown:0', 0, 3500), stop('after:downtown', 0, 4000),
  ],
  end: 4600,
};

/** The same on a phone: the responsibilities take three pages, so everything after them is further down. */
const phone: Track = {
  held: true,
  stops: [
    stop('river:0', 0, 0), stop('after:river', 0, 80),
    stop('brickell:0', 0, 800), stop('brickell:1', 0, 1200), stop('brickell:1', 2, 1600), stop('brickell:1', 4, 2000), stop('brickell:2', 0, 2400), stop('after:brickell', 0, 2800),
    stop('downtown:0', 0, 3600), stop('after:downtown', 0, 4000),
  ],
  end: 4500,
};

/** A phone on its side: nothing holds, everything is stacked, and each block has its own place. */
const stacked: Track = {
  held: false,
  stops: [
    stop('river:0', 0, -60), stop('river:0', 1, 90), stop('after:river', 0, 300),
    stop('brickell:0', 0, 500), stop('brickell:0', 1, 560),
    stop('brickell:1', 0, 700), stop('brickell:1', 1, 740), stop('brickell:1', 2, 780), stop('brickell:1', 3, 820), stop('brickell:1', 4, 860), stop('brickell:1', 5, 900),
    stop('brickell:2', 0, 1000), stop('after:brickell', 0, 1200), stop('downtown:0', 0, 1400), stop('after:downtown', 0, 1700),
  ],
  end: 2000,
};

const move = (y: number, from: Track, to: Track) => scrollFor(to, placeAt(from, y));

describe('keeping the reader’s place', () => {
  it('stays on the same part when the parts before it are split differently', () => {
    expect(move(2100, laptop, phone)).toBeCloseTo(2480, 5); // Globenet, a fifth of the way in, both times
    expect(move(2480, phone, laptop)).toBeCloseTo(2100, 5);
  });

  it('finds the page that now holds the same line', () => {
    expect(move(2040, phone, laptop)).toBeCloseTo(1550, 5); // the last page of the responsibilities: one page here
    const tablet = { ...phone, stops: [stop('brickell:1', 0, 1200), stop('brickell:1', 3, 1600), stop('brickell:2', 0, 2000)] };
    expect(move(2040, phone, tablet)).toBeCloseTo(1640, 5); // line 5 is on the page that starts at line 4
  });

  it('keeps a flight in flight, as far along as it was', () => {
    expect(move(3000, laptop, phone)).toBeCloseTo(3200, 5);
  });

  it('goes to the same block when nothing holds any more', () => {
    expect(move(2100, phone, stacked)).toBe(860); // the third page of the responsibilities starts at the fifth line
    expect(move(1000, laptop, stacked)).toBe(500);
  });

  it('lands inside the part, not on its edge, when scenes hold again', () => {
    expect(move(870, stacked, phone)).toBeCloseTo(2060, 5);
    expect(move(1010, stacked, laptop)).toBeCloseTo(2075, 5);
  });

  it('stays at the very top and at the very end', () => {
    expect(move(0, laptop, stacked)).toBe(0);
    expect(move(0, stacked, phone)).toBe(0);
    expect(move(0, laptop, phone)).toBe(0);
    expect(move(4600, laptop, phone)).toBe(4500);
  });
});

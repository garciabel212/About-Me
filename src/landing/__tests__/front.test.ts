import { describe, expect, it } from 'vitest';
import { coverDraw } from '@/flight/crop';
import { drawFront } from '../front';

/** A 2D context that records what was drawn, in order. */
function recorder() {
  const log: unknown[][] = [];
  const gradient = { addColorStop: () => {} };
  const ctx = {
    log,
    set globalCompositeOperation(v: string) {
      log.push(['op', v]);
    },
    get fillStyle() {
      return '';
    },
    set fillStyle(_: unknown) {},
    clearRect: (...a: unknown[]) => log.push(['clearRect', ...a]),
    drawImage: (...a: unknown[]) => log.push(['drawImage', ...a]),
    fillRect: (...a: unknown[]) => log.push(['fillRect', ...a]),
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
    save: () => {},
    restore: () => {},
    setTransform: () => {},
    scale: () => {},
    translate: () => {},
  };
  return ctx;
}

const frame = { id: 'frame' } as unknown as CanvasImageSource;
const matte = { id: 'matte' } as unknown as CanvasImageSource;
const view = { w: 1440, h: 900 };
// Slid 40px off centre, the way the film frames a stop: the buildings in front must land on the same pixels.
const rect = { ...coverDraw(1920, 1056, 1440, 900), dx: -40 };

describe('drawFront', () => {
  it('draws nothing without a matte', () => {
    const ctx = recorder();
    expect(drawFront(ctx as unknown as CanvasRenderingContext2D, frame, undefined, rect, view)).toBe(false);
    expect(ctx.log).toEqual([['clearRect', 0, 0, 1440, 900]]);
  });

  it('cuts the frame to its matte, then hazes only what is left', () => {
    const ctx = recorder();
    expect(drawFront(ctx as unknown as CanvasRenderingContext2D, frame, matte, rect, view)).toBe(true);
    const drawn = [rect.dx, rect.dy, rect.dw, rect.dh];
    const kinds = ctx.log.map((e) => (e[0] === 'op' ? `op:${e[1]}` : e[0]));
    expect(kinds).toEqual(['clearRect', 'drawImage', 'op:destination-in', 'drawImage', 'op:source-atop', 'fillRect', 'fillRect', 'op:source-over']);
    expect(ctx.log[1]).toEqual(['drawImage', frame, ...drawn]);
    expect(ctx.log[3]).toEqual(['drawImage', matte, ...drawn]);
  });
});

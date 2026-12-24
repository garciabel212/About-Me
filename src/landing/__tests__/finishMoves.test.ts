import { describe, expect, it, vi } from 'vitest';
import { finishMoves } from '../finishMoves';

/** One running animation on an element with these classes; `arriving`: in a one-part scene the light is writing now. */
const running = (classes: string, property: string, arriving = false) => ({
  finish: vi.fn(),
  transitionProperty: property,
  effect: { target: { classList: { contains: (c: string) => classes.split(' ').includes(c) }, closest: () => (arriving ? {} : null) } },
});

function finished(list: ReturnType<typeof running>[]): boolean[] {
  finishMoves({ getAnimations: () => list } as unknown as Element);
  return list.map((a) => a.finish.mock.calls.length === 1);
}

describe('finishMoves', () => {
  it('ends the rolls, the steps, the light on the rail and the backing’s height at once', () => {
    const list = [
      running('scene__part', 'transform'),
      running('scene__part', 'opacity'),
      running('point-steps__step', 'opacity'),
      running('point-steps__detail', ''),
      running('scene__head', 'translate'),
      running('scene__lit', 'transform'),
      running('scene__mark', 'translate'),
      running('point__body', 'transform'),
    ];
    expect(finished(list)).toEqual(list.map(() => true));
  });

  it('leaves the light’s arrival alone, so a font that loads mid-wipe does not cut it short', () => {
    const list = [
      running('scene__text', 'mask-position'),
      running('scene__track', 'transform'),
      running('scene__pulse', ''),
      running('point__body', 'opacity'),
      running('scene__lit', 'transform', true),
      running('scene__head', 'opacity', true),
    ];
    expect(finished(list)).toEqual(list.map(() => false));
  });

  it('ignores an animation that has lost its element', () => {
    const orphan = { finish: vi.fn(), effect: { target: null } };
    finishMoves({ getAnimations: () => [orphan, { finish: orphan.finish, effect: null }] } as unknown as Element);
    expect(orphan.finish).not.toHaveBeenCalled();
  });
});

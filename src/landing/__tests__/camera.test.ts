import { describe, expect, it } from 'vitest';
import { cameraFor, FILM_SELECTOR, filmScale, TEXT_SELECTOR } from '../camera';

type Styled = { style: { translate: string; scale: string } };
const styled = (): Styled => ({ style: { translate: '', scale: '' } });

function fakeRoot() {
  const film = [styled(), styled()];
  const text = [styled()];
  const root = {
    querySelectorAll: (sel: string) => (sel === FILM_SELECTOR ? film : sel === TEXT_SELECTOR ? text : []),
  } as unknown as HTMLElement;
  return { root, film, text };
}

describe('filmScale', () => {
  it('scales for sway headroom only when swaying', () => {
    expect(filmScale(false, 1)).toBe(1);
    expect(filmScale(true, 1)).toBeCloseTo(1.04);
    expect(filmScale(true, 1.05)).toBeCloseTo(1.092);
  });
});

describe('cameraFor', () => {
  it('combines push-in with sway on the film layers', () => {
    const { root, film, text } = fakeRoot();
    const cam = cameraFor(root);
    cam.setPush(1.05);
    expect(film[0].style.scale).toBe('1.0500');
    expect(film[1].style.scale).toBe('1.0500');
    cam.setSway('2px 1px', '-1px 0px');
    expect(film[0].style.scale).toBe('1.0920');
    expect(film[0].style.translate).toBe('2px 1px');
    expect(text[0].style.translate).toBe('-1px 0px');
    cam.setSway(null, null);
    expect(film[0].style.scale).toBe('1.0500');
    expect(film[0].style.translate).toBe('');
    cam.setPush(1);
    expect(film[0].style.scale).toBe('');
  });

  it('returns the same camera for the same root', () => {
    const { root } = fakeRoot();
    expect(cameraFor(root)).toBe(cameraFor(root));
  });
});

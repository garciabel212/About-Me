import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import LightPath, { landingSize } from '../LightPath';

describe('landingSize', () => {
  it('sizes the light from the landing box, never from its own overflow (which once left blank page below the footer)', () => {
    const root = { clientWidth: 1440, offsetHeight: 10332, scrollHeight: 15282 } as unknown as HTMLElement;
    expect(landingSize(root)).toEqual({ w: 1440, h: 10332 });
  });
});

describe('LightPath', () => {
  it('is decorative to assistive tech and renders nothing to draw before nodes are measured', () => {
    const out = renderToStaticMarkup(<LightPath motion />);
    expect(out).toMatch(/^<svg class="light-path" aria-hidden="true"/);
    expect(out).not.toContain('<path');
  });
});

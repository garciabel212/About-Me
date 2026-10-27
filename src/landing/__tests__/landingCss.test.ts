import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('landing.css', () => {
  it('never styles the theme classes on <html> (.light / .dark), which once shrank the whole page to 1200px', () => {
    const css = readFileSync('src/landing/landing.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/(^|[\s,}>~+(])\.(light|dark)(?![\w-])/m);
  });
});

describe('landing class names', () => {
  it('are not also styled by the global stylesheets (Read mode once restyled .method and .facts here)', () => {
    const strip = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const classes = (css: string) => new Set([...css.matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]));
    const landing = classes(strip('src/landing/landing.css'));
    const global = classes(['src/styles/site.css', 'src/styles/evidence.css', 'src/index.css'].map(strip).join('\n'));
    // Shared on purpose: the site-wide screen-reader helper.
    const shared = [...landing].filter((c) => global.has(c) && c !== 'sr-only');
    expect(shared).toEqual([]);
  });

  it('drifts a label with its headline, never toward it, by less than the gap below the headline', () => {
    const css = readFileSync('src/landing/landing.css', 'utf8');
    expect(css).not.toContain('depth-far');
    expect(css).toMatch(/:is\(\.point__headline, \.point__name, \.point__label\) \{ animation: depth-near/);
    const drift = Number(/@keyframes depth-near \{ from \{ translate: 0 (\d+)px/.exec(css)?.[1]);
    const gap = Number(/\.point \.point__headline \{ margin: 0 0 (\d+)px/.exec(css)?.[1]);
    expect(drift).toBeLessThan(gap);
  });
});

describe('scene styles', () => {
  const css = readFileSync('src/landing/landing.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

  it('holds each scene for one scroll length per part', () => {
    expect(css).toMatch(/--part-scroll:\s*60svh/);
    expect(css).toMatch(/\.scene\s*\{[^}]*height:\s*calc\(100svh \+ var\(--parts\) \* var\(--part-scroll\)\)/);
    expect(css).toMatch(/\.scene__stage\s*\{[^}]*position:\s*sticky/);
  });

  it('lands hash links just inside a scene’s hold, not short of it under the header', () => {
    expect(css).toMatch(/\.scene \.point__anchor,\s*\.scene__anchor\s*\{[^}]*scroll-margin-top:\s*0/);
  });

  it('sets body text at 17px or more', () => {
    expect(css).toMatch(/\.point p\s*\{[^}]*clamp\(17px, 1\.32vw, 21px\)/);
  });

  it('rolls parts like credits', () => {
    // A full part height plus the 28px fade band, so a waiting part never peeks in below the one being read.
    expect(css).toMatch(/data-state="before"\][^{]*\{[^}]*translateY\(calc\(100% \+ 48px\)\)/);
    expect(css).toMatch(/data-state="after"\][^{]*\{[^}]*translateY\(calc\(-100% - 48px\)\)/);
    expect(css).toContain('1100ms cubic-bezier(0.65, 0, 0.35, 1)');
  });

  it('lets the light write each scene on arrival, in every engine', () => {
    expect(css).toContain('1000ms cubic-bezier(0.45, 0, 0.25, 1)');
    expect(css).toMatch(/-webkit-mask-image:[^;]*45%/);
    expect(css).toMatch(/[^-]mask-image:[^;]*45%/);
  });

  it('drops the old entrances and "More"', () => {
    expect(css).not.toMatch(/point__rise|point-more|shot-in/);
  });

  it('stacks everything in normal flow with motion off', () => {
    expect(css).toMatch(/\.landing--still \.scene\s*\{[^}]*height:\s*auto/);
    expect(css).toMatch(/\.landing--still \.scene__stage\s*\{[^}]*position:\s*static/);
  });

  it('fades instead of rolling with reduced motion', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*scene__part[\s\S]*opacity 200ms/);
  });
});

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
});

describe('scene styles', () => {
  const css = readFileSync('src/landing/landing.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

  it('holds each scene for one scroll length per part', () => {
    expect(css).toMatch(/--part-scroll:\s*60svh/);
    expect(css).toMatch(/\.scene\s*\{[^}]*height:\s*calc\(100svh \+ var\(--parts\) \* var\(--part-scroll\)\)/);
    expect(css).toMatch(/\.scene__stage\s*\{[^}]*position:\s*sticky/);
  });

  it('lands hash links just inside a scene’s hold, not short of it under the header', () => {
    expect(css).toMatch(/\.point__anchor\s*\{\s*top:\s*2px/);
    expect(css).not.toMatch(/scroll-margin/);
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
    // Relative, not static: the light's nodes are measured from the stage, and an unpositioned one is skipped, which
    // once drew the light straight across the text.
    expect(css).toMatch(/\.landing--still \.scene__stage\s*\{[^}]*position:\s*relative/);
  });

  it('sizes that box in small-viewport units, like the stage', () => {
    expect(css).toMatch(/\.landing__room\s*\{[^}]*height:\s*100svh/);
  });

  it('runs the backing and the light the whole way down stacked text, whatever a held scene left on them', () => {
    // useScenes writes the light's length inline, so only !important beats it.
    expect(css).toMatch(/\.landing--still \.scene__lit\s*\{[^}]*transform:\s*none !important/);
    expect(css).toMatch(/\.landing--still \.point__body::before\s*\{[^}]*transform:\s*none/);
  });

  it('names a project once when its parts are stacked, not again above its story', () => {
    expect(css).toMatch(/\.landing--still \.part-title\[data-repeat\]\s*\{[^}]*clip-path/);
  });

  it('fades text out before the AI disclosure on phones, upright or on their side', () => {
    expect(css).toMatch(/@media \(max-width: 767px\), \(max-height: 520px\)\s*\{\s*\.landing__veil--bottom/);
  });

  it('fades instead of rolling with reduced motion', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*scene__part[\s\S]*opacity 200ms/);
  });

  it('keeps a held scene’s label and headline still (a drift once pushed the label out of its masked box)', () => {
    expect(css).not.toMatch(/depth-near|animation-timeline/);
  });

  it('never lets the page slide sideways: the backing’s soft edge is wider than the gutter', () => {
    // clip, not hidden: hidden would make the landing a scroll container and break the sticky scenes.
    expect(css).toMatch(/\.landing\s*\{[^}]*overflow-x:\s*clip/);
  });

  it('puts the dark backing fully behind the text and feathers it only outside', () => {
    // Wide and eased: a short, strong fade read as the edge of a panel.
    expect(css).toMatch(/--feather:\s*280px/);
    expect(css).toMatch(/\.point__body::before\s*\{[^}]*inset:\s*calc\(-1 \* var\(--feather\)\)/);
  });

  it('brings the backing in with the text, so no dark smudge sits on the empty film', () => {
    expect(css).toMatch(/\.landing\[data-arrive\] \.scene:not\(\[data-arrived\]\) \.point__body::before\s*\{[^}]*opacity:\s*0/);
  });

  it('takes no clicks for links the light has not written yet: they would fire from what looks like empty film', () => {
    expect(css).toMatch(/\.landing\[data-arrive\] \.scene:not\(\[data-arrived\]\) \.scene__text a\s*\{[^}]*pointer-events:\s*none/);
  });

  it('keeps each text block inside the open part of its frame', () => {
    expect(css).toMatch(/--frame-w:\s*max\(100vw, 181\.82vh\)/);
    expect(css).toMatch(/--text-max:\s*min\(560px, calc\(0\.43 \* var\(--frame-w\) - var\(--gutter\) - 12px\)\)/);
    expect(css).toMatch(/\.point__body\s*\{[^}]*max-width:\s*var\(--text-max\)/);
  });

  it('answers the first scroll: a scene with one part barely holds', () => {
    expect(css).toMatch(/\.scene\[data-parts="1"\]\s*\{[^}]*height:\s*112svh/);
  });

  it('gives Email me a blue that reads over the film (the light’s own blue is too dark for text there)', () => {
    expect(css).toMatch(/\.point \.point__primary\s*\{[^}]*color:\s*var\(--accent-text\)/);
  });

  it('underlines links, so they are not told apart by shade alone', () => {
    expect(css).toMatch(/\.point a\s*\{[^}]*text-decoration:\s*underline/);
  });

  it('reserves a screenshot’s space before it loads', () => {
    expect(css).toMatch(/\.work-note__shot img\s*\{[^}]*width:\s*min\(100%, calc\(38svh \* 1\.6\)\);\s*height:\s*auto/);
  });

  it('keeps the examples of steps still to come readable by assistive tech and reachable by keyboard', () => {
    const rule = /\.point-steps__detail\s*\{([^}]*)\}/.exec(css)![1];
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/opacity:\s*0/);
    expect(rule).not.toMatch(/display:\s*none|visibility:\s*hidden/);
  });

  it('drops the wipe’s mask once a scene is written, so nothing clips it afterwards', () => {
    expect(css).toMatch(/\.scene\[data-written\] \.scene__text\s*\{[^}]*mask-image:\s*none/);
  });
});

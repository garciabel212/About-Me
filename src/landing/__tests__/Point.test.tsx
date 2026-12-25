import { describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { contact, method } from '@/data/content';
import PointSection from '../Point';
import { partsFor, type Breaks } from '../parts';
import { points } from '../points';

const html = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const byId = (id: string) => points.find((p) => p.id === id)!;
const render = (id: string, breaks: Breaks = {}) => html(<PointSection point={byId(id)} breaks={breaks} />);
/** Every part of a point that can split, split as a small phone would: the list into single steps, the rest in two. */
const small = (id: string): Breaks =>
  Object.fromEntries(partsFor(byId(id)).map((p) => [p.key, p.content.kind === 'step' ? [0, 1, 2, 3, 4] : [0, 1]]));
const slotsOf = (out: string) => out.split('class="scene__part"').slice(1);
const all = points.map((p) => render(p.id));

describe('PointSection', () => {
  it('renders every point as a focusable, labelled scene with its anchors and one entry and exit node', () => {
    points.forEach((p, i) => {
      const out = all[i];
      expect(out).toMatch(new RegExp(`<section class="point point--${p.placement} scene" data-point="${p.id}" data-parts="\\d+"(?: data-list="")? style="--parts:\\d+" tabindex="-1" aria-labelledby="point-${p.id}-title">`));
      for (const a of p.anchors) expect(out).toContain(`<span class="point__anchor" id="${a}"></span>`);
      expect(out.match(/data-node="true"/g)).toHaveLength(1);
      expect(out.match(/data-node="exit"/g)).toHaveLength(1);
    });
  });

  it('renders each point as a scene with one scroll length per part', () => {
    points.forEach((p, i) => {
      const n = partsFor(p).length;
      expect(all[i]).toContain(`data-parts="${n}"`);
      expect(all[i]).toContain(`--parts:${n}`);
      expect(all[i].match(/class="scene__mark"/g)).toHaveLength(n);
    });
    expect(render('brickell', small('brickell'))).toContain('data-parts="6"');
  });

  it('starts on the first slot with the rest waiting below', () => {
    const out = render('bay');
    expect(out.match(/data-state="active"/g)).toHaveLength(1);
    expect(out.match(/data-state="before"/g)).toHaveLength(3);
    expect(out).toMatch(/<div class="scene__part" data-part="bay:0" data-slot="0" data-state="active">/);
  });

  it('hides nothing behind "More"', () => {
    for (const out of all) expect(out).not.toMatch(/<details|point-more/);
  });

  it('puts /#exp-globenet at Globenet’s part scroll position', () => {
    expect(render('brickell')).toMatch(/<span class="scene__anchor" id="exp-globenet" style="top:calc\(\(2 \+ 0\.15\) \* var\(--part-scroll\)\)"><\/span>/);
    // Wherever the splits put it: two pages each for DLSG and its responsibilities come first here.
    expect(render('brickell', small('brickell'))).toMatch(/id="exp-globenet" style="top:calc\(\(4 \+ 0\.15\) \* var\(--part-scroll\)\)"/);
    expect(render('brickell')).toMatch(/<span class="scene__anchor" id="exp-dlsg" style="top:0"><\/span>/);
    for (const id of ['exp-dlsg', 'exp-globenet']) expect(all.join('').match(new RegExp(`id="${id}"`, 'g'))).toHaveLength(1);
  });

  it('never hides parts from assistive tech', () => {
    const parts = render('beach').match(/<div class="scene__part"[^>]*>/g)!;
    expect(parts).toHaveLength(4);
    parts.forEach((t) => expect(t).not.toContain('aria-hidden'));
  });

  it('makes the intro name the only h1, with contact actions on the first screen', () => {
    expect(all.join('').match(/<h1/g)).toHaveLength(1);
    expect(all[0]).toMatch(/<h1 id="point-river-title" class="point__name">Jose Garcia<\/h1>/);
    expect(all[0]).toContain('>Email me<');
    expect(all[0]).toContain('>Résumé<');
    expect(all[0]).not.toContain('point__label');
  });

  it('labels numbered points like the reference', () => {
    expect(all[1]).toContain('<p class="point__label"><span>01 /</span> Experience</p>');
    expect(all[1]).toMatch(/<h2 id="point-brickell-title" class="point__headline">Technology. People. Results.<\/h2>/);
  });

  it('shows each role with its contributions, and DLSG’s full responsibilities as their own part', () => {
    const slots = slotsOf(render('brickell'));
    expect(slots).toHaveLength(3);
    expect(slots[0]).toContain('Digital Library Systems Group / Image Access');
    expect(slots[0]).toContain('October 2022 to Present');
    expect(slots[0]).toContain('Implementation.');
    expect(slots[1]).toContain('Full responsibilities');
    expect(slots[1].match(/<li data-block/g)).toHaveLength(6);
    expect(slots[2]).toContain('Globenet');
  });

  it('declares the blocks each part can be split at', () => {
    const count = (id: string, slot: number) => (slotsOf(render(id))[slot].match(/data-block=""/g) ?? []).length;
    expect(count('river', 0)).toBe(2); // who I am and how to reach me; the quick facts
    expect(count('brickell', 0)).toBe(5); // title and dates; summary; three contributions
    expect(count('bay', 0)).toBe(1); // no screenshot
    expect(count('bay', 2)).toBe(2); // what it does and the link; the screenshot
    expect(count('bay', 1)).toBe(3); // the problem; the workflow; my part
    expect(count('downtown', 1)).toBe(4); // each group of tools
    expect(count('sunset', 0)).toBe(2);
    expect(count('sunset', 1)).toBe(3); // the bio; education; the other facts and every way to reach me
  });

  it('splits a part into pages without losing or repeating a block, and says again what each page is about', () => {
    for (const p of points) {
      const breaks = small(p.id);
      const pieces = (out: string) => (out.match(/data-block=""/g) ?? []).length;
      if (p.id !== 'downtown') expect(pieces(render(p.id, breaks)), p.id).toBe(pieces(render(p.id)));
    }
    const [, two] = slotsOf(render('brickell', small('brickell')));
    expect(two).not.toContain('Service Engineer');
    expect(two).toContain('<p class="point__meta" id="role-dlsg-1">Digital Library Systems Group / Image Access</p>');
    expect(two).toContain('Implementation.');
  });

  it('rolls each Expertise step on its own when the list does not fit, lit, with all of its examples', () => {
    const slots = slotsOf(render('downtown', { 'downtown:0': [0, 1, 2, 3, 4] }));
    expect(slots).toHaveLength(6);
    method.forEach((s, i) => {
      expect(slots[i].match(/<li class="point-steps__step"/g)).toHaveLength(1);
      expect(slots[i]).toContain('data-on=""');
      for (const p of [...s.work, ...s.projects]) expect(slots[i]).toContain(p.text);
    });
  });

  it('lists every Expertise step with all of its examples, first one lit, then Tools', () => {
    const out = render('downtown');
    expect(out.match(/<li class="point-steps__step"/g)).toHaveLength(5);
    expect(out.match(/<li class="point-steps__step" data-on="">/g)).toHaveLength(1);
    for (const s of method) for (const p of [...s.work, ...s.projects]) expect(out).toContain(p.text);
    expect(out.match(/class="tools__group"/g)).toHaveLength(4);
  });

  it('gives each scene a rail the light travels down, one mark per part, from the entry to the exit', () => {
    const rail = (html: string) => /<span class="scene__rail" aria-hidden="true">([\s\S]*?)<\/span>/.exec(html)![1];
    const tops = (html: string) => [...rail(html).matchAll(/class="scene__mark"[^>]*?style="top:([\d.]+)%/g)].map((m) => Number(m[1]));
    for (const piece of ['scene__track', 'scene__lit', 'scene__head', 'scene__pulse']) expect(rail(render('bay'))).toContain(`class="${piece}"`);
    expect(tops(render('bay'))).toEqual([0, 33.33, 66.67, 100]);
    expect(tops(render('sunset'))).toEqual([0, 100]);
    expect(tops(render('river'))).toEqual([100]); // one part: the light waits at the exit
  });

  it('flags the scene whose parts light up in a list instead of rolling', () => {
    expect(render('downtown')).toMatch(/<section [^>]*data-list=""/);
    expect(render('downtown', small('downtown'))).not.toContain('data-list'); // there each step rolls on its own
    for (const id of ['river', 'brickell', 'bay', 'beach', 'sunset']) expect(render(id)).not.toContain('data-list');
  });

  it('starts every part with its heading, never with a small line above it', () => {
    for (const p of points) {
      for (const out of [render(p.id), render(p.id, small(p.id))]) {
        expect(out, p.id).not.toMatch(/class="(?:point__meta|part-note)"[^>]*>(?:(?!<\/?(?:p|h3|div)\b).)*<\/(?:p|span)>\s*<h3/);
      }
    }
  });

  it('names the project first on its story part, so the heading holds still as the part rolls', () => {
    expect(render('bay')).toContain('<span class="part-title" data-repeat="">Service Map Planner</span><span class="sr-only">: </span><span class="part-note">The problem and my part</span></h3>');
    expect(render('brickell')).toContain('<span class="part-title">Full responsibilities</span><span class="sr-only">: </span><span class="part-note">Digital Library Systems Group / Image Access</span></h3>');
  });

  it('marks the long responsibility lines as a list, and leaves the labelled contributions flush', () => {
    const out = render('brickell');
    expect(out.match(/<ul class="role-note__lines">/g)).toHaveLength(1);
    expect(out.match(/<p data-block="" class="role-note__contribution">/g)).toHaveLength(6);
  });

  it('states each fact about me once in the About part', () => {
    const about = render('sunset').split('data-slot="1"')[1];
    expect(about.match(/Spanish/g)).toHaveLength(1);
    expect(about).toContain('English and Spanish, fluent');
    expect(about).toContain('Florida Atlantic University');
    expect(about).toContain('<dt>Education</dt>');
  });

  it('gives each project a part for the problem and my part', () => {
    const out = render('bay');
    expect(out.match(/The problem and my part/g)).toHaveLength(2);
    expect(out).toContain('My part.');
  });

  it('shows real screenshots with alt text and fixed dimensions, lazily loaded', () => {
    const imgs = [...all[3].matchAll(/<img [^>]*>/g), ...all[4].matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    expect(imgs).toHaveLength(2);
    for (const img of imgs) {
      expect(img).toMatch(/alt="[^"]{20,}"/);
      expect(img).toContain('width="800"');
      expect(img).toContain('height="500"');
      expect(img).toContain('loading="lazy"');
    }
  });

  it('says what a project is and where to read more before its screenshot, the same for every project', () => {
    const aac = slotsOf(render('bay'))[2];
    expect(aac.indexOf('work-note__outcome')).toBeLessThan(aac.indexOf('Read the case study'));
    expect(aac.indexOf('Read the case study')).toBeLessThan(aac.indexOf('<figure'));
  });

  it('links every project to its case study', () => {
    expect(all[3]).toContain('href="/projects/service-map-planner"');
    expect(all[3]).toContain('href="/projects/aac-communication-app"');
    expect(all[4]).toContain('href="/projects/scale-garage-studio"');
    expect(all[4]).toContain('href="/lab"');
  });

  it('closes with the portrait and every contact route, and ends the About part with them too', () => {
    expect(all[5]).toContain('jose-portrait-320.webp');
    for (const s of ['>Email me<', 'linkedin.com', 'github.com', '>Résumé<']) expect(all[5]).toContain(s);
    const about = all[5].split('data-slot="1"')[1];
    expect(about).toContain('mailto:');
    expect(about).toContain(contact.linkedin);
  });
});

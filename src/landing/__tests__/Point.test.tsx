import { describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { contact, method } from '@/data/content';
import PointSection from '../Point';
import { partsFor } from '../parts';
import { points } from '../points';

const html = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const byId = (id: string) => points.find((p) => p.id === id)!;
const render = (id: string) => html(<PointSection point={byId(id)} compact={false} />);
const renderCompact = (id: string) => html(<PointSection point={byId(id)} compact />);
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
      const n = partsFor(p, false).length;
      expect(all[i]).toContain(`data-parts="${n}"`);
      expect(all[i]).toContain(`--parts:${n}`);
      expect(all[i].match(/class="scene__mark"/g)).toHaveLength(n);
    });
    expect(renderCompact('brickell')).toContain('data-parts="7"');
  });

  it('starts on the first slot with the rest waiting below', () => {
    const out = render('bay');
    expect(out.match(/data-state="active"/g)).toHaveLength(1);
    expect(out.match(/data-state="before"/g)).toHaveLength(3);
    expect(out).toMatch(/<div class="scene__part" data-slot="0" data-state="active">/);
  });

  it('hides nothing behind "More"', () => {
    for (const out of all) expect(out).not.toMatch(/<details|point-more/);
  });

  it('puts /#exp-globenet at Globenet’s part scroll position', () => {
    expect(render('brickell')).toMatch(/<span class="scene__anchor" id="exp-globenet" style="top:calc\(\(3 \+ 0\.15\) \* var\(--part-scroll\)\)"><\/span>/);
    expect(renderCompact('brickell')).toMatch(/id="exp-globenet" style="top:calc\(\(5 \+ 0\.15\) \* var\(--part-scroll\)\)"/);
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

  it('shows each role with its contributions, and DLSG’s full responsibilities as their own parts', () => {
    const out = all[1];
    expect(out).toContain('Digital Library Systems Group / Image Access');
    expect(out).toContain('October 2022 to Present');
    const slots = out.split('class="scene__part"');
    expect(slots[1]).toContain('Implementation.');
    expect(slots[2]).toContain('Full responsibilities');
    expect(slots[2]).toContain('Lead onsite and remote implementations');
    expect(slots[2]).not.toContain('Support Account Executives');
    expect(slots[3]).toContain('Support Account Executives with solution demonstrations');
    expect(slots[4]).toContain('Globenet');
  });

  it('rolls each Expertise step on its own on compact screens, lit, with all of its examples', () => {
    const slots = renderCompact('downtown').split('class="scene__part"').slice(1);
    expect(slots).toHaveLength(7);
    method.forEach((s, i) => {
      expect(slots[i].match(/<li class="point-steps__step"/g)).toHaveLength(1);
      expect(slots[i]).toContain('data-on=""');
      for (const p of [...s.work, ...s.projects]) expect(slots[i]).toContain(p.text);
    });
  });

  it('splits a project story on compact screens: the problem, then my part', () => {
    const slots = renderCompact('bay').split('class="scene__part"').slice(1);
    const story = slots.filter((x) => x.includes('The problem and my part'));
    expect(story).toHaveLength(4);
    expect(story[0]).not.toContain('My part.');
    expect(story[1]).toContain('My part.');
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
    expect(renderCompact('downtown')).not.toContain('data-list'); // there each step rolls on its own
    for (const id of ['river', 'brickell', 'bay', 'beach', 'sunset']) expect(render(id)).not.toContain('data-list');
  });

  it('starts every part with its heading, never with a small line above it', () => {
    for (const compact of [false, true]) {
      for (const p of points) {
        const out = html(<PointSection point={p} compact={compact} />);
        expect(out, p.id).not.toMatch(/class="(?:point__meta|part-note)"[^>]*>(?:(?!<\/?(?:p|h3|div)\b).)*<\/(?:p|span)>\s*<h3/);
      }
    }
  });

  it('names the project first on its story part, so the heading holds still as the part rolls', () => {
    expect(render('bay')).toContain('Service Map Planner<span class="sr-only">: </span><span class="part-note">The problem and my part</span></h3>');
    expect(render('brickell')).toContain('Full responsibilities<span class="sr-only">: </span><span class="part-note">Digital Library Systems Group / Image Access</span></h3>');
  });

  it('marks the long responsibility lines as a list, and leaves the labelled contributions flush', () => {
    const out = render('brickell');
    expect(out.match(/<ul class="role-note__lines">/g)).toHaveLength(2);
    expect(out.match(/<ul class="role-note__contributions">/g)).toHaveLength(2);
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

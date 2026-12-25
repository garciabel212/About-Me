import type { Page } from '@playwright/test';
import { flight } from '../../src/flight/flightData';
import { inWindows, test, type Report } from './check';
import type { Landing } from './landing';
import { EVERY, TOO_SHORT } from './windows';

/** The menu entry that is lit while each scene is on screen. */
const MENU: Record<string, string> = { river: 'Overview', brickell: 'Experience', downtown: 'Expertise', bay: 'Projects', beach: 'Projects', sunset: 'Contact' };
/** From this width on, the menu is written out. */
const WIDE = 1100;
/** Kept clear at the bottom of the window (px): the note about the film sits there. */
const CLEAR = 40;

const slides = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

/** Where everything is, now that part `k` of a scene is showing. */
function measure({ id, k }: { id: string; k: number }) {
  const { all, headerBottom } = window.look;
  const scene = document.querySelector(`[data-point="${id}"]`)!;
  const box = (selector: string) => scene.querySelector(selector)?.getBoundingClientRect();
  const middle = (r: DOMRect) => r.top + r.height / 2;
  // The examples of steps still to come are in the page, for screen readers, but out of sight.
  const shown = all('.scene__part[data-state="active"] *', scene).filter((e) => e.getClientRects().length && !e.closest('.point-steps__step:not([data-on]) .point-steps__detail'));
  const text = box('.scene__text')!;
  const label = box('.point__label');
  const mark = all('.scene__mark', scene)[k]?.getBoundingClientRect();
  return {
    held: scene.matches('[data-held]'),
    header: headerBottom(),
    top: text.top + 8,
    bottom: Math.max(...shown.map((e) => e.getBoundingClientRect().bottom)),
    window: innerHeight,
    label: !label || (label.top >= text.top - 0.5 && label.top >= headerBottom()),
    rail: box('.scene__rail')!.top - box('.point__body')!.top,
    light: mark ? middle(box('.scene__head')!) - middle(mark) : NaN,
    lightShows: getComputedStyle(scene.querySelector('.scene__head')!).opacity === '1',
    lit: all('.scene__mark[data-on]', scene).length,
    menu: document.querySelector('header a[aria-current="location"]')?.textContent?.trim() ?? 'nothing',
  };
}

/** Scenes hold and their parts take turns: stop at every one. */
async function walk(landing: Landing, page: Page, report: Report): Promise<void> {
  const wide = page.viewportSize()!.width >= WIDE;
  const scenes = await landing.scenes();
  await report('the landing', scenes.length !== flight.stops.length && `it has ${scenes.length} scenes, and the film stops ${flight.stops.length} times`);
  for (const scene of scenes) {
    let rail = 0;
    for (let k = 0; k < scene.parts; k += 1) {
      await landing.read(scene, k);
      const m = await page.evaluate(measure, { id: scene.id, k });
      const sideways = await page.evaluate(slides);
      if (k === 0) rail = m.rail;
      await report(
        `${scene.id}, part ${k + 1} of ${scene.parts}`,
        !m.held && 'the scene does not hold on screen',
        m.top < m.header - 1 && `the text starts ${Math.round(m.header - m.top)}px under the header`,
        m.bottom > m.window - CLEAR && `the text is cut off: it ends ${Math.round(m.bottom - m.window + CLEAR)}px too low`,
        !m.label && 'the label above the headline is cut off',
        m.lightShows ? !(Math.abs(m.light) <= 1.5) && `the light is ${Math.round(m.light)}px off its mark` : 'the light is not showing',
        m.lit !== k + 1 && `${m.lit} marks are lit instead of ${k + 1}`,
        wide && m.menu !== MENU[scene.id] && `the menu says ${m.menu} instead of ${MENU[scene.id]}`,
        sideways > 0 && `the page slides sideways by ${sideways}px`,
        Math.abs(m.rail - rail) > 1 && `the light's rail moved ${Math.round(m.rail - rail)}px against the text`,
        k === 0 && (await landing.film(scene.id)),
      );
    }
  }
}

/** Everything is on one long page: nothing may wait out of sight for a turn that never comes. */
async function allShows(page: Page, report: Report): Promise<void> {
  const parts = await page.evaluate(() =>
    window.look.all('.scene__part, .point-steps__step, .point-steps__detail').map((el) => {
      const { opacity, transform, position } = getComputedStyle(el);
      return { text: window.look.words(el).slice(0, 40), shows: opacity === '1' && transform === 'none' && position !== 'absolute' && el.offsetHeight > 0 };
    }),
  );
  const sideways = await page.evaluate(slides);
  await report(
    'everything on one page',
    parts.length < 20 && `only ${parts.length} parts and steps are there`,
    ...parts.filter((p) => !p.shows).map((p) => `"${p.text}" is not showing`),
    sideways > 0 && `the page slides sideways by ${sideways}px`,
  );
}

async function endsAtTheFooter(landing: Landing, page: Page, report: Report): Promise<void> {
  await landing.jump(1e7);
  await landing.rest();
  const below = await page.evaluate(() => document.documentElement.scrollHeight - (document.querySelector('.site-footer')!.getBoundingClientRect().bottom + scrollY));
  await report('the end of the page', below > 1 && `there are ${Math.round(below)}px of nothing under the footer`);
}

inWindows(EVERY, (_, name) => {
  test('every part can be read', async ({ landing, page, report }) => {
    await landing.open();
    if (await landing.stacked()) {
      await report('the landing', !TOO_SHORT.includes(name) && 'scenes do not hold here, though the window is tall enough');
      await allShows(page, report);
    } else await walk(landing, page, report);
    await endsAtTheFooter(landing, page, report);
  });
});

inWindows(['1440x900'], () => {
  test.use({ reducedMotion: 'reduce' });
  test('every part can be read with reduced motion', async ({ landing, page, report }) => {
    await landing.open();
    await report('the landing', !(await landing.stacked()) && 'the page still moves, though the visitor asked for less motion');
    await allShows(page, report);
    await endsAtTheFooter(landing, page, report);
  });
});

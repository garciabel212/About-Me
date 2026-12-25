import type { Page } from '@playwright/test';
import { inWindows, test } from './check';
import { SCROLLED, type Landing } from './landing';
import type { Reading } from './look';
import { MORE } from './windows';

/** The scene that tells the same as each section of the Read page. */
const SCENE: Record<string, string> = { overview: 'river', experience: 'brickell', expertise: 'downtown', projects: 'bay', about: 'sunset', contact: 'sunset' };

const shows = ({ layout, topic, part }: Reading) => (layout === 'between' ? 'the film between two scenes' : part || topic || 'nothing');

/** The section of the Read page that is being read. */
const section = () => {
  const line = innerHeight * 0.3;
  return window.look.all('main section[id]').find((s) => s.getBoundingClientRect().top <= line + 2 && s.getBoundingClientRect().bottom > line)?.id ?? 'nothing';
};

inWindows(['1536x730', '390x664', '1440x900', '393x659'], () => {
  test('switching to Cinematic and back stays on the topic', async ({ landing, page, report }) => {
    await landing.open({ view: 'read' });
    for (const [id, scene] of Object.entries(SCENE)) {
      const top = await page.evaluate((s) => document.getElementById(s)!.getBoundingClientRect().top + scrollY, id);
      await landing.scroll(id === 'overview' ? 0 : top - 90);
      await landing.rest({ quiet: SCROLLED });
      await landing.press('Cinematic');
      const cinematic = await landing.reading();
      await report(`from ${id} to Cinematic`, (cinematic.layout !== 'held' || cinematic.topic !== scene) && `it shows ${shows(cinematic)} instead of ${scene}`);
      await landing.press('Read');
      const read = await page.evaluate(section);
      await report(`from ${scene} to Read`, SCENE[read] !== scene && `it shows ${read} instead of ${id}`);
    }
  });

  test('pausing and playing again stays on the part', async ({ landing, report }) => {
    await landing.open();
    for (const [id, k] of [['brickell', 2], ['bay', 2], ['sunset', 1]] as const) {
      await landing.read(await landing.scene(id), k);
      const { part } = await landing.reading();
      await landing.press('Motion');
      const paused = await landing.reading();
      await report(`${part}, paused`, paused.layout !== 'stacked' && 'the page still moves', paused.part !== part && `it shows ${shows(paused)}`);
      await landing.press('Motion');
      const playing = await landing.reading();
      await report(`${part}, playing again`, (playing.layout !== 'held' || playing.part !== part) && `it shows ${shows(playing)}`);
    }
  });
});

const CASE_STUDIES = 'main a[href^="#/projects/"]';

/** Scroll to the n-th link to a case study. Returns what it says. */
async function show(landing: Landing, page: Page, n: number): Promise<string> {
  const link = await page.evaluate(([selector, i]) => {
    const { all, words } = window.look;
    const el = all(selector)[i];
    const scene = el.closest<HTMLElement>('[data-point]');
    // A part that is a list takes a turn for each of its steps.
    const turns = all('.scene__part', scene ?? document.createElement('i')).flatMap((part) => {
      const steps = all('.point-steps__step', part);
      return steps.length ? steps : [part];
    });
    return { says: words(el), scene: scene?.dataset.point, k: turns.findIndex((t) => t.contains(el)), y: el.getBoundingClientRect().top + scrollY - innerHeight / 2 };
  }, [CASE_STUDIES, n] as const);
  if (link.scene) await landing.read(await landing.scene(link.scene), link.k);
  else {
    await landing.scroll(link.y);
    await landing.rest({ quiet: SCROLLED });
  }
  return link.says;
}

inWindows(['1536x730', '390x664', '393x659'], (_, name) => {
  for (const view of ['cinematic', 'read'] as const) {
    // On a pull request: one view on the laptop, the other on the phone.
    const tag = (view === 'cinematic') === (name === '1536x730') ? [] : MORE;
    test(`coming back from a case study returns to the same place, ${view} view`, { tag }, async ({ landing, page, report }) => {
      await landing.open({ view });
      const links = await page.locator(CASE_STUDIES).count();
      await report('the page', links < 2 && `it has ${links} links to a case study`);
      for (let n = 0; n < links; n += 1) {
        const link = await show(landing, page, n);
        const was = { ...(await landing.reading()), y: await page.evaluate(() => scrollY) };
        await landing.follow(page.locator(CASE_STUDIES).nth(n));
        await page.locator('main.case h1').waitFor();
        await landing.rest();
        // By the browser's own button, and by the link on the page, in turn.
        if (n % 2 === 0) await page.goBack();
        else await page.getByRole('link', { name: /^back to/i }).first().click();
        await page.locator('main.home').waitFor();
        await landing.rest();
        const is = { ...(await landing.reading()), y: await page.evaluate(() => scrollY) };
        await report(
          `"${link}", back with ${n % 2 === 0 ? "the browser's button" : 'the link on the page'}`,
          (is.part !== was.part || is.text !== was.text) && `it shows ${shows(is)} "${is.text.slice(0, 30)}" instead of ${shows(was)} "${was.text.slice(0, 30)}"`,
          Math.abs(is.y - was.y) > 4 && `the page is ${Math.round(is.y - was.y)}px from where it was`,
        );
      }
    });
  }
});

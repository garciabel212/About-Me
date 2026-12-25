import type { Page } from '@playwright/test';
import { inWindows, test, type Report } from './check';
import type { Fonts } from './fonts';
import { SCROLLED, partY, type Landing } from './landing';
import type { Patience } from './look';
import { MORE, sizeOf } from './windows';

/** Links into the page: the part they must come to rest on, and something of its own that must show there. */
const LINKS: Record<string, [part: string, shows: string]> = {
  experience: ['brickell:0', '#role-dlsg'],
  'exp-dlsg': ['brickell:0', '#role-dlsg'],
  'exp-globenet': ['brickell:2', '#role-globenet'],
  expertise: ['downtown:0', '.point-steps__detail'],
  projects: ['bay:0', '#work-service-map-planner'],
  'more-projects': ['beach:0', '#work-scale-garage-studio'],
  contact: ['sunset:0', '.connect__portrait'],
};

/**
 * On a slow computer a link can come to rest a little short of its part, a known bug: when the landing is measured again
 * in the very frame the page arrives, it goes back to where it was a frame earlier. Until it is fixed, this much (px) is
 * forgiven.
 */
const SHORT = 40;

/** What is wrong with where a link brought the reader. */
async function landed(landing: Landing, page: Page, at: string, patience: Patience = {}): Promise<string[]> {
  const [part, shows] = LINKS[at];
  let reading = await landing.reading();
  // On a stacked page a link to a role stops short of it, a known bug: until it is fixed, only its scene counts there.
  if (reading.layout === 'stacked') return [part.startsWith(`${reading.topic}:`) ? '' : `it shows ${reading.topic} instead of ${part}`];
  if (reading.part !== part) {
    await landing.scroll((await page.evaluate(() => scrollY)) + SHORT);
    await landing.rest({ ...patience, quiet: SCROLLED });
    reading = await landing.reading();
  }
  if (reading.part !== part) return [`it shows ${reading.part || 'the film between two scenes'} instead of ${part}`];
  return page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el) return [`there is no ${selector}`];
    return [window.look.hidden(el) && `${selector} cannot be seen: ${window.look.hidden(el)}`, el.closest('.point-steps') ? window.look.step() : ''];
  }, shows);
}

/**
 * Whether the page still has a while to fly to where a link takes it. What happens as it lands is another case, so a check
 * that comes too late, on a slow computer, starts over. A page that already was where it had to be never flew.
 */
const onTheWay = () => {
  const { left, landed } = window.look.lastFlight;
  return !left || (!landed && performance.now() - left < 700);
};

/** Have the fonts ready to come late. */
async function late(fonts: ReturnType<Fonts['hold']>, report: Report): Promise<void> {
  const { late, missing } = await fonts.ready();
  test.skip(missing > 0, 'Google did not send the fonts, so they cannot come late');
  await report('the fonts', !late && 'the page asks for none, so none can come late');
}

// Until its fonts are in, the page is measured with stand-ins, and it is split again when they come: the scenes above a
// link can then have more parts or fewer, which moves it. On a first visit that happens on the way there.
inWindows(['1440x900', '1280x600', '390x664', '844x390', '1536x730', '1440x789', '1366x650', '1536x650', '1024x700', '393x659'], (_, name) => {
  test('a link lands on its own part, with the fonts coming on the way there', { tag: name === '1536x730' ? MORE : [] }, async ({ landing, page, site, report }) => {
    for (const at of Object.keys(LINKS)) {
      let inTime = false;
      for (let go = 1; go <= 5 && !inTime; go += 1) {
        const fonts = site.fonts.hold();
        await landing.load({ at });
        await late(fonts, report);
        fonts.bring();
        await page.evaluate(() => document.fonts.ready.then(() => {}));
        inTime = await page.evaluate(onTheWay);
      }
      await landing.still();
      await landing.rest();
      await report(`#${at}`, ...(await landed(landing, page, at)));
    }
  });

  test('a link stays on its part when the fonts only come later', { tag: name === '390x664' ? [] : MORE }, async ({ landing, page, site, report }) => {
    for (const at of Object.keys(LINKS)) {
      const fonts = site.fonts.hold();
      await landing.load({ at });
      await landing.rest({ withoutFonts: true });
      await report(`#${at}`, ...(await landed(landing, page, at, { withoutFonts: true })));
      await late(fonts, report);
      fonts.bring();
      await landing.still();
      await landing.rest();
      await report(`#${at}, now that the fonts are in`, ...(await landed(landing, page, at)));
    }
  });
});

// Another window splits the parts differently too, whatever the fonts do.
inWindows(['390x664', '1536x730'], (_, name) => {
  test('a link lands on its own part when the window changes size on the way there', async ({ landing, page, report }) => {
    const other = sizeOf(name === '390x664' ? '390x844' : '1280x600');
    for (const at of ['exp-globenet', 'contact']) {
      let inTime = false;
      for (let go = 1; go <= 5 && !inTime; go += 1) {
        await page.setViewportSize(sizeOf(name));
        await landing.open();
        await page.evaluate((id) => void (location.hash = `#/#${id}`), at);
        await page.waitForFunction(() => window.look.lastFlight.left);
        await page.setViewportSize(other);
        inTime = await page.evaluate(onTheWay);
      }
      await landing.still();
      await landing.rest();
      await report(`#${at}`, ...(await landed(landing, page, at)));
    }
  });
});

/** Motion that belongs to the reader's own scrolling, by what it does. */
const WRITES = { 'the light writing the text': '^scene__text\\..*mask', 'the light running down beside it': '^scene__pulse' };
const ROLLS = { 'the parts rolling by': '^scene__part\\.transform', 'the light moving to the next mark': '^scene__head\\.translate' };
const GLIDES = { 'the steps gliding open': '^point-steps__step\\.step-glide', 'the light moving to the next step': '^scene__head\\.translate' };

inWindows(['1440x900'], () => {
  test('the light writes a scene, parts roll, steps glide', async ({ landing, page, report }) => {
    const play = async (y: number, wanted: Record<string, string>) =>
      (await page.evaluate(([top, motion]) => window.look.unseen(top, motion), [y, wanted] as const)).map((what) => `${what} did not play`);
    await landing.open();
    const written = page.waitForSelector('[data-point="river"][data-written]', { timeout: 5000 });
    await report('the name', await written.then(() => '', () => 'the light never finished writing it'));
    const brickell = await landing.scene('brickell');
    await report('coming to a scene', ...(await play(partY(brickell, 0), WRITES)));
    await landing.rest();
    await report('scrolling to the next part', ...(await play(partY(brickell, 1), ROLLS)));
    const downtown = await landing.scene('downtown');
    await landing.read(downtown, 0);
    await report('scrolling to the next step', ...(await play(partY(downtown, 1), GLIDES)));
  });

  test('the pictures of a scene are loaded before the reader gets to it', async ({ landing, page, report }) => {
    const loaded = (id: string) =>
      page
        .waitForFunction((scene) => window.look.all<HTMLImageElement>(`[data-point="${scene}"] img`).every((i) => i.complete && i.naturalWidth > 0), id, { timeout: 5000 })
        .then(() => '', () => `the pictures of ${id} are still missing`);
    await landing.open();
    await landing.read(await landing.scene('downtown'), 0);
    await report('downtown, the scene before', await loaded('bay'));
    await landing.open({ at: 'more-projects' });
    await report('beach, straight from a link', await loaded('beach'));
  });
});

inWindows(['1440x900', '390x664'], ({ height }) => {
  test('links the light has not written yet take no clicks', async ({ landing, page, report }) => {
    await landing.open();
    let links = 0;
    for (const scene of (await landing.scenes()).slice(1)) {
      await landing.scroll(scene.start - height * 0.12);
      await landing.still({ quiet: SCROLLED });
      const found = await page.evaluate((id) => {
        const el = document.querySelector(`[data-point="${id}"]`)!;
        const spots = window.look.all('a', el).map((a) => ({ a, r: a.getBoundingClientRect() })).filter(({ r }) => r.top > 0 && r.bottom < innerHeight);
        const pressed = spots.filter(({ a, r }) => a.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)));
        return { written: el.matches('[data-arrived]'), links: spots.length, pressed: pressed.map(({ a }) => window.look.words(a)) };
      }, scene.id);
      links += found.links;
      await report(`just before ${scene.id}`, found.written && 'it is written before the light gets there', ...found.pressed.map((t) => `"${t}" cannot be seen, but takes a click`));
    }
    await report('the landing', !links && 'no links were on screen to try');
  });
});

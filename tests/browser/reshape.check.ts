import type { Page } from '@playwright/test';
import { inWindows, test } from './check';
import { SCROLLED, type Landing } from './landing';
import type { Reading } from './look';
import { MORE, sizeOf } from './windows';

/** Parts in the middle of a scene, where there is something before and after to end up at by mistake. */
const SPOTS = [['brickell', 1], ['downtown', 3], ['bay', 2], ['beach', 1], ['sunset', 1]] as const;

/** When a part is split differently, one text starts somewhere inside the other. */
const sameText = (a: Reading, b: Reading) => a.text.includes(b.text.slice(0, 30)) || b.text.includes(a.text.slice(0, 30));

const SHAPES = [
  { what: 'a phone turned on its side and back', from: '390x664', to: ['780x340', '390x664'], tag: [] },
  { what: 'a window made smaller', from: '1440x900', to: ['1280x600'], tag: [] },
  { what: 'a window made larger', from: '1280x600', to: ['1920x950'], tag: MORE },
  { what: 'a window made half as wide', from: '1536x730', to: ['760x730'], tag: MORE },
  { what: 'a window made as narrow as a phone', from: '1440x900', to: ['390x664', '1440x900'], tag: MORE },
];

for (const { what, from, to, tag } of SHAPES) {
  inWindows([from], () => {
    test(`${what} keeps the reader on their part`, { tag }, async ({ landing, page, report }) => {
      await landing.open();
      for (const [id, k] of SPOTS) {
        await landing.resize(sizeOf(from));
        await landing.read(await landing.scene(id), k);
        const was = await landing.reading();
        for (const size of to) {
          await landing.resize(sizeOf(size));
          await landing.rest();
          const is = await landing.reading();
          const drawn = await page.evaluate(() => window.look.drawn());
          await report(
            `${was.part} "${was.text.slice(0, 30)}", now at ${size}`,
            is.part !== was.part ? `it shows ${is.part || 'the film between two scenes'}` : is.layout === 'held' && !sameText(is, was) && `it shows "${is.text.slice(0, 30)}"`,
            is.layout === 'held' && drawn !== 1 && `${drawn} parts can be seen at once`,
          );
        }
      }
    });
  });
}

/** How the landing is laid out: what a reader gets who opens it at this size. */
const layout = () => {
  const room = document.querySelector<HTMLElement>('.landing__room');
  const stacked = Boolean(document.querySelector('.landing--still'));
  return [
    stacked ? 'stacked' : 'held',
    `${window.look.all('[data-point]').map((s) => s.dataset.parts).join()} parts`,
    room ? `room for ${room.offsetWidth}x${room.offsetHeight}` : 'no room',
    stacked && document.querySelector('[data-held]') ? 'with a scene still held' : '',
  ].join(' ').trim();
};

/** Scroll to the middle of the page, where a scene left over from before would show, and look. */
async function layoutOf(landing: Landing, page: Page): Promise<string> {
  await landing.scroll((await landing.scene('bay')).start + 4);
  await landing.rest({ quiet: SCROLLED });
  return page.evaluate(layout);
}

inWindows(['1440x900'], () => {
  test('after any change of size the landing is laid out as if it had been opened there', async ({ landing, page, report }) => {
    const sizes = ['390x664', '780x340', '1280x600', '1920x950', '760x730', '360x640'];
    await landing.open();
    const after = new Map<string, string>();
    for (const size of sizes) {
      await landing.resize(sizeOf(size));
      after.set(size, await layoutOf(landing, page));
    }
    for (const size of sizes) {
      await page.setViewportSize(sizeOf(size));
      await landing.open();
      const fresh = await layoutOf(landing, page);
      await report(size, after.get(size) !== fresh && `it is ${after.get(size)}, and opened there it is ${fresh}`);
    }
  });

  test('the step being read keeps its examples when the window changes', async ({ landing, page, report }) => {
    await landing.open();
    for (const k of [0, 2, 4]) {
      await landing.resize(sizeOf('1440x900'));
      await landing.read(await landing.scene('downtown'), k);
      for (const size of ['1280x600', '1440x900', '1366x650']) {
        await landing.resize(sizeOf(size));
        await landing.rest();
        await report(`step ${k + 1}, now at ${size}`, await page.evaluate(() => window.look.step()));
      }
    }
  });
});

/** Motion that belongs to a change of layout: seen after a resize, it is something crossing the screen for no reason. */
const DRIFT = '^(scene__part|point-steps__(step|detail)|scene__(head|lit|mark))\\b|^point__body::before\\.transform';

/** Watch the page take its new shape, for longer than it takes to measure itself again. Returns what should not be seen. */
const watch = (page: Page) =>
  page.evaluate(async (drift) => {
    const { frame, moving, drawn } = window.look;
    const seen = new Set<string>();
    let most = 0;
    await frame();
    await frame(); // the new shape itself
    for (const begun = performance.now(); performance.now() - begun < 350; ) {
      await frame();
      moving().filter((m) => new RegExp(drift).test(m)).forEach((m) => seen.add(m));
      most = Math.max(most, drawn());
    }
    return [...[...seen].map((m) => `${m} is moving`), most > 1 ? `${most} parts can be seen at once` : ''];
  }, DRIFT);

/** On a stacked page, how far the light and the dark behind the text reach. */
const unfinished = () =>
  window.look.all('.landing--still [data-point]').flatMap((scene) => {
    const reach = (selector: string, pseudo?: string) => new DOMMatrix(getComputedStyle(scene.querySelector(selector)!, pseudo).transform).d;
    return [['the dark behind the text', reach('.point__body', '::before')] as const, ['the light', reach('.scene__lit')] as const].flatMap(([what, d]) => (Math.abs(d - 1) > 0.01 ? [`${what} only reaches ${Math.round(d * 100)}% down ${scene.dataset.point}`] : []));
  });

inWindows(['390x664'], () => {
  test.use({ isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  test('nothing drifts across the screen when a phone is turned', async ({ landing, page, report }) => {
    await landing.open();
    for (const [id, k] of [['bay', 3], ['downtown', 2], ['brickell', 1]] as const) {
      await landing.read(await landing.scene(id), k);
      await page.setViewportSize(sizeOf('780x340'));
      await report(`${id}, on its side`, ...(await watch(page)));
      await landing.rest();
      await report(`${id}, on its side`, !(await landing.stacked()) && 'it is not stacked', ...(await page.evaluate(unfinished)));
      await page.setViewportSize(sizeOf('390x664'));
      await report(`${id}, upright again`, ...(await watch(page)));
      await landing.rest();
    }
  });
});

inWindows(['1440x900'], () => {
  test('nothing drifts across the screen when a window is dragged or motion is paused', async ({ landing, page, report }) => {
    await landing.open();
    await landing.read(await landing.scene('brickell'), 2);
    for (const [width, height] of [[1400, 860], [1340, 800], [1300, 700], [1280, 640], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await report(`dragged to ${width}x${height}`, ...(await watch(page)));
    }
    const motion = page.getByRole('button', { name: 'Motion' });
    await motion.click();
    await report('paused', ...(await watch(page)), ...(await page.evaluate(unfinished)));
    await motion.click();
    await report('playing again', ...(await watch(page)));
  });
});

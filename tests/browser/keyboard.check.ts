import { inWindows, test } from './check';
import { SCROLLED } from './landing';
import { MORE } from './windows';

inWindows(['1440x900', '1536x730', '1280x720'], () => {
  test('Tab only goes to links that can be seen', async ({ landing, page, report }) => {
    await landing.open();
    let links = 0;
    for (let presses = 0; presses < 80; presses += 1) {
      await page.keyboard.press('Tab');
      await landing.rest({ quiet: SCROLLED });
      const at = await page.evaluate(() => {
        const link = document.activeElement!;
        const scene = link.closest<HTMLElement>('[data-point]');
        return { footer: Boolean(link.closest('footer')), scene: scene?.dataset.point, text: window.look.words(link), hidden: scene ? window.look.hidden(link) : '' };
      });
      if (at.footer) break;
      if (!at.scene) continue;
      links += 1;
      await report(`${at.scene}, "${at.text}"`, at.hidden && `it has the focus, but ${at.hidden}`);
    }
    await report('the landing', links < 16 && `Tab only got to ${links} links`);
  });
});

inWindows(['1440x900'], () => {
  test('focusing a link in a part that is not showing brings it in', async ({ landing, page, report }) => {
    await landing.open();
    for (const link of ['[data-point="bay"] a[href$="aac-communication-app"]', '.point-steps__step:nth-child(4) a']) {
      await page.focus(link);
      await landing.rest({ quiet: SCROLLED });
      const hidden = await page.evaluate((selector) => {
        const el = document.querySelector(selector)!;
        return document.activeElement === el ? window.look.hidden(el) : 'it lost the focus';
      }, link);
      await report(link, hidden);
    }
  });
});

/** Which part of which scene the page has come to rest on: "brickell 2/5". */
const resting = () => {
  const scene = document.querySelector<HTMLElement>('[data-held]');
  return scene ? `${scene.dataset.point} ${window.look.all('.scene__mark[data-on]', scene).length}/${scene.dataset.parts}` : '';
};

// The browser moves by most of a screen on these keys, which is more than a part lasts.
const READING: [name: string, key: string][] = [
  ['1280x600', 'Space'],
  ['1536x730', 'PageUp'],
  ['1440x900', 'Space'],
  ['1440x900', 'Shift+Space'],
  ['1536x730', 'PageDown'],
  ['1920x950', 'Space'],
];
READING.forEach(([name, key], i) =>
  inWindows([name], () => {
    test(`${key} stops at every part`, { tag: i < 2 ? [] : MORE }, async ({ landing, page, report }) => {
      await landing.open();
      if (['PageUp', 'Shift+Space'].includes(key)) {
        await landing.scroll(1e7);
        await landing.rest();
      }
      const parts = (await landing.scenes()).flatMap((s) => Array.from({ length: s.parts }, (_, k) => `${s.id} ${k + 1}/${s.parts}`));
      const seen = new Set([await page.evaluate(resting)]);
      for (let presses = 0; presses < parts.length + 5 && !parts.every((p) => seen.has(p)); presses += 1) {
        await page.keyboard.press(key);
        await landing.still({ quiet: SCROLLED });
        seen.add(await page.evaluate(resting));
      }
      await report(key, ...parts.filter((p) => !seen.has(p)).map((p) => `it never came to rest at ${p}`));
    });
  }),
);

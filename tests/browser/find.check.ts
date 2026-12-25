import { inWindows, test } from './check';
import { SCROLLED } from './landing';

inWindows(['1440x900', '390x664', '1536x730'], () => {
  test('find in page brings its match on screen', async ({ landing, page, report }) => {
    await landing.open();
    for (const words of ['Globenet', 'Salesforce', 'React Three Fiber', 'Florida Atlantic', 'Miami']) {
      await page.evaluate(() => getSelection()!.removeAllRanges());
      await landing.scroll(0);
      await landing.rest({ quiet: SCROLLED });
      // The browser selects a match when its find bar closes, and window.find does the same.
      const found = await page.evaluate((w) => (window as unknown as { find: (text: string) => boolean }).find(w), words);
      await landing.rest();
      const hidden = await page.evaluate(() => {
        const match = getSelection()!.getRangeAt(0);
        return window.look.hidden(match.startContainer.parentElement!, match.getBoundingClientRect());
      });
      await report(`"${words}"`, found ? hidden && `it is found, but ${hidden}` : 'it is not found');
    }
  });
});

// A scene that is leaving still shows, so it can still be used, by hand.
inWindows(['1440x900'], () => {
  test('selecting text in a scene that is leaving does not move the page', async ({ landing, page, report }) => {
    await landing.open();
    const bay = await landing.scene('bay');
    await landing.read(bay, bay.parts - 1);
    await landing.scroll(bay.end + 90);
    await landing.rest({ quiet: SCROLLED });
    const line = await page.evaluate(() => {
      const { left, top } = window.look.all('[data-point="bay"] .scene__part[data-state="active"] p').at(-1)!.getBoundingClientRect();
      return { x: left + 12, y: top + 12, at: scrollY };
    });
    await page.mouse.move(line.x, line.y);
    await page.mouse.down();
    await page.mouse.move(line.x + 160, line.y, { steps: 6 });
    await page.mouse.up();
    await landing.rest();
    const after = await page.evaluate(() => ({ at: scrollY, text: getSelection()!.toString() }));
    await report('the Bay', after.text.length < 4 && 'its text cannot be selected', Math.abs(after.at - line.at) > 1 && `the page moved by ${Math.round(after.at - line.at)}px`);
  });

  test('a link in a scene that has not come to a stop yet can be pressed', async ({ landing, page, report }) => {
    await landing.open();
    const beach = await landing.scene('beach');
    await landing.read(beach, 0);
    await landing.scroll(beach.start - 40);
    await landing.rest({ quiet: SCROLLED });
    const link = await page.evaluate(() => {
      const box = document.querySelector('[data-point="beach"] .scene__part[data-state="active"] a')!.getBoundingClientRect();
      return { x: box.left + 20, y: box.top + box.height / 2 };
    });
    await page.mouse.click(link.x, link.y);
    const opened = await page.waitForURL(/#\/projects\//, { timeout: 5000 }).then(() => true, () => false);
    await report('the Beach', !opened && 'pressing its link does nothing');
  });
});

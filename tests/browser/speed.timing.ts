import type { Page } from '@playwright/test';
import { test } from './check';
import { sizeOf } from './windows';

// How smoothly the landing scrolls, with its whole film. This only measures and prints: the numbers depend on the
// computer and on what else it is doing, so none of them fails anything. Compare two builds on one computer, in turn.

interface Clock {
  frames: number[];
  tasks: number[];
}
type Timed = Window & { clock: Clock };

/** Time every frame from now on. */
const start = (page: Page) =>
  page.evaluate(() => {
    const clock: Clock = { frames: [], tasks: [] };
    (window as unknown as Timed).clock = clock;
    new PerformanceObserver((list) => clock.tasks.push(...list.getEntries().map((e) => Math.round(e.duration)))).observe({ type: 'longtask' });
    let last = performance.now();
    requestAnimationFrame(function tick(now) {
      clock.frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    });
  });

const print = async (page: Page, what: string) => {
  const { frames, tasks } = await page.evaluate(() => (window as unknown as Timed).clock);
  const sorted = frames.slice(5).sort((a, b) => a - b);
  const at = (share: number) => `${sorted[Math.floor((sorted.length - 1) * share)].toFixed(1)} ms`;
  console.log(
    [
      `${what}: ${sorted.length} frames, half of them within ${at(0.5)}, 95% within ${at(0.95)}, 99% within ${at(0.99)}, the slowest ${at(1)}`,
      `  frames over 50 ms: ${sorted.filter((ms) => ms > 50).length}, tasks over 50 ms: ${tasks.length}${tasks.length ? ` (${tasks.slice(0, 8).join(', ')} ms)` : ''}`,
    ].join('\n'),
  );
};

test.describe('a laptop', () => {
  test.use({ viewport: sizeOf('1440x789') });
  test('scrolling with the wheel', async ({ landing, page }) => {
    await landing.open();
    await page.waitForLoadState('networkidle');
    await page.mouse.move(720, 400);
    await start(page);
    for (let turn = 0; turn < 55; turn += 1) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(90); // a hand on the wheel
    }
    await landing.still();
    await print(page, 'A laptop, with the wheel');
  });
});

test.describe('a phone', () => {
  test.use({ viewport: sizeOf('393x659'), deviceScaleFactor: 3, isMobile: true, hasTouch: true });

  test('flicking through', async ({ landing, page }) => {
    await landing.open();
    await page.waitForLoadState('networkidle');
    const finger = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y }] });
    await start(page);
    const stops: string[] = [];
    for (let flick = 0; flick < 26; flick += 1) {
      await touch('touchStart', 520);
      for (let y = 505; y >= 260; y -= 18) {
        await touch('touchMove', y);
        await page.waitForTimeout(8);
      }
      await touch('touchEnd');
      await landing.still({ quiet: 150 });
      stops.push((await landing.reading()).part || 'between scenes');
    }
    await print(page, 'A phone, with a finger');
    console.log(`  it stopped at: ${stops.join(', ')}`);
  });

  test('scrolling with a processor six times as slow', async ({ landing, page }) => {
    await landing.open();
    await page.waitForLoadState('networkidle');
    await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await start(page);
    await page.evaluate(async () => {
      for (const begun = performance.now(); performance.now() - begun < 7000; ) {
        window.scrollBy({ top: 9, behavior: 'instant' });
        await window.look.frame();
      }
    });
    await print(page, 'A phone six times as slow');
  });
});

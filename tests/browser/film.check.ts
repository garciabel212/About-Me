import type { Page } from '@playwright/test';
import { inWindows, test, type Report } from './check';
import type { Landing } from './landing';

/** The film is at a scene's stop when the scene holds: seen at an early, a late and the last one. */
async function stops(landing: Landing, report: Report): Promise<void> {
  for (const id of ['brickell', 'beach', 'sunset']) {
    await landing.read(await landing.scene(id), 0);
    await report(id, await landing.film(id));
  }
}

// However the landing came to be on screen. The walk through every part covers the plain visit.
inWindows(['1536x730', '390x664', '1366x650'], (size) => {
  test('the film keeps up after switching to Cinematic', async ({ landing, report }) => {
    await landing.open({ view: 'read' });
    await landing.press('Cinematic');
    await stops(landing, report);
  });

  test('the film keeps up after pausing it', async ({ landing, report }) => {
    await landing.open();
    await landing.press('Motion');
    await landing.press('Motion');
    await stops(landing, report);
  });

  test('the film keeps up after the window was another size', async ({ landing, report }) => {
    await landing.open();
    await landing.resize({ width: size.width - 40, height: 560 });
    await landing.resize(size);
    await stops(landing, report);
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('the film keeps up once it is played', async ({ landing, report }) => {
      await landing.open();
      await landing.press('Motion');
      await stops(landing, report);
    });
  });
});

/** Move the mouse, and see where the camera ends up: how far film and text are pushed aside, and how far it has moved in. */
async function cameraAt(page: Page, x: number, y: number) {
  await page.mouse.move(x, y);
  return page.evaluate(async () => {
    const camera = () => {
      const { translate, scale } = getComputedStyle(document.querySelector('.film__canvas')!);
      return { film: translate, text: getComputedStyle(document.querySelector('[data-held] .point__body')!).translate, scale };
    };
    // It sets off at once, if it follows the mouse at all, and takes a moment to arrive.
    for (let calm = 0, last = ''; calm < 30; calm += 1) {
      await window.look.frame();
      const now = JSON.stringify(camera());
      if (now !== last) calm = 0;
      last = now;
    }
    return camera();
  });
}

inWindows(['1440x900'], () => {
  for (const reduced of [false, true]) {
    test.describe(reduced ? 'with reduced motion' : 'with motion', () => {
      test.use({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
      test(reduced ? 'the camera keeps still, even once the film is played' : 'the camera follows the mouse, and moves in on a scene', async ({ landing, page, report }) => {
        await landing.open();
        if (reduced) await landing.press('Motion');
        const scene = await landing.scene('brickell');
        await landing.read(scene, scene.parts - 1);
        const left = await cameraAt(page, 5, 5);
        const right = await cameraAt(page, 1435, 895);
        await report(
          'the camera',
          (left.film !== right.film) === reduced && `the film ${reduced ? 'follows' : 'does not follow'} the mouse`,
          (left.text !== right.text) === reduced && `the text ${reduced ? 'follows' : 'does not follow'} the mouse`,
          !['none', '1'].includes(right.scale) === reduced && `it ${reduced ? 'moves' : 'does not move'} in on the scene`,
        );
      });
    });
  }
});

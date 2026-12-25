import { test as base, type Page, type ViewportSize } from '@playwright/test';
import { isFont } from './fonts';
import { Landing } from './landing';
import { installLook } from './look';
import { serveSite, type Site } from './site';
import { MORE, PULL_REQUEST, sizeOf } from './windows';

/** Enough to see what broke, when everything did. */
const MOST = 25;
const PICTURES = 4;

/** Note what is wrong `where`, if anything is. The check goes on, so one run names every problem and not only the first. */
export type Report = (where: string, ...problems: (string | false | null | undefined)[]) => Promise<void>;

interface Tools {
  landing: Landing;
  report: Report;
}

/** Errors the page itself logs or throws, as they come. A font that Google did not send is not the site's doing. */
function listen(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !isFont(new URL(m.location().url || 'about:blank').pathname)) errors.push(m.text());
  });
  return errors;
}

export const test = base.extend<Tools, { wholeFilm: boolean; site: Site }>({
  wholeFilm: [false, { option: true, scope: 'worker' }],
  site: [
    async ({ wholeFilm }, run) => {
      const site = await serveSite({ wholeFilm });
      await run(site);
      await site.close();
    },
    { scope: 'worker' },
  ],
  landing: async ({ page, site }, run) => {
    await page.addInitScript(`window.look = (${installLook})();`);
    await run(new Landing(page, site.url));
  },
  report: [
    async ({ page }, run, info) => {
      const errors = listen(page);
      const found: string[] = [];
      let pictures = 0;
      await run(async (where, ...problems) => {
        const wrong = problems.filter((p) => typeof p === 'string' && p !== '');
        found.push(...wrong.map((p) => `${where}: ${p}`));
        if (!wrong.length || pictures === PICTURES) return;
        pictures += 1;
        // It waits for the fonts, so there is none while a check keeps those back. The words must come through all the same.
        await page.screenshot({ path: info.outputPath(`problem-${pictures}-${where.replace(/\W+/g, '-')}.png`), timeout: 5000 }).catch(() => {});
      });
      found.push(...errors.map((e) => `the page reported an error: ${e}`));
      if (!found.length) return;
      const size = page.viewportSize();
      const window = info.titlePath.find((t) => /^\d+x\d+/.test(t)) ?? (size && `${size.width}x${size.height}`);
      const list = [...found.slice(0, MOST), ...(found.length > MOST ? [`and ${found.length - MOST} more`] : [])];
      const failure = new Error(`${window}: ${found.length} ${found.length === 1 ? 'problem' : 'problems'}\n${list.map((l) => `  - ${l}`).join('\n')}`);
      // Where it was thrown is always here, which says nothing: without it, the report points at the check.
      failure.stack = failure.message;
      throw failure;
    },
    { auto: true },
  ],
});

/** The same checks in several windows. Those outside the pull request set only run with `npm run test:browser:all`. */
export function inWindows(names: readonly string[], checks: (size: ViewportSize, name: string) => void): void {
  for (const name of names) {
    test.describe(name, { tag: PULL_REQUEST.includes(name) ? [] : [MORE] }, () => {
      test.use({ viewport: sizeOf(name) });
      checks(sizeOf(name), name);
    });
  }
}

import { defineConfig } from '@playwright/test';
import { MORE } from './tests/browser/windows';

const CI = Boolean(process.env.CI);
/** On a computer, the Chrome that is already installed; on GitHub, the Chromium this version of Playwright was made for. */
const chrome = { browserName: 'chromium', channel: CI ? 'chromium' : 'chrome' } as const;
/** The windows a pull request checks. */
const quick = { grepInvert: new RegExp(MORE) };
const walk = { testMatch: '**/fits.check.ts', ...quick, default: false };

export default defineConfig<object, { wholeFilm: boolean }>({
  testDir: 'tests/browser',
  testMatch: '**/*.check.ts',
  fullyParallel: true,
  // On GitHub's four processors, three pages at a time are quicker than two, and as steady.
  workers: CI ? '75%' : undefined,
  forbidOnly: CI,
  timeout: 120_000,
  use: { actionTimeout: 10_000 },
  reporter: CI ? [['github'], ['list']] : 'list',
  projects: [
    { name: 'chrome', use: chrome, ...quick },
    { name: 'every-window', use: chrome, default: false },
    // The walk through every part, in the other two browser engines.
    { name: 'firefox', use: { browserName: 'firefox' }, ...walk },
    { name: 'webkit', use: { browserName: 'webkit' }, ...walk },
    // Measures and prints, one thing at a time. Nothing in it can fail for being slow.
    { name: 'timing', use: { ...chrome, wholeFilm: true }, testMatch: '**/*.timing.ts', workers: 1, default: false },
  ],
});

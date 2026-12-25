import type { ViewportSize } from '@playwright/test';

// Browser windows, not screens: a 1920x1080 laptop at 125% gives a page 1536x730, an iPhone in Safari 390x664.

/** Checked on every pull request: two laptops, a short window, a phone, and the phone on its side. */
export const PULL_REQUEST = ['1536x730', '1440x900', '1280x600', '390x664', '844x390'];

/** Every window: `npm run test:browser:all`. */
export const EVERY = [
  ...PULL_REQUEST,
  '1920x1080', '1920x950', '1440x789', '1366x650', '1280x720',
  '1024x768', '768x1024', '960x600',
  '390x844', '393x659', '412x732', '375x629', '360x640', '375x553', '720x450',
];

/** Too short for a scene to hold its text: here, and only here, everything simply scrolls. */
export const TOO_SHORT = ['844x390', '720x450', '375x553'];

/** Marks what a pull request skips, to stay quick. */
export const MORE = '@more';

export function sizeOf(name: string): ViewportSize {
  const [width, height] = name.split('x').map(Number);
  return { width, height };
}

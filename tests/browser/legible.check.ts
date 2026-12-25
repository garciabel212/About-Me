import type { Page } from '@playwright/test';
import sharp from 'sharp';
import { inWindows, test, type Report } from './check';
import { SCROLLED } from './landing';
import { EVERY } from './windows';

// The text sits on moving film, so its contrast cannot be read from the styles: it is measured, line by line, against
// what is really behind it (WCAG 2.2, success criterion 1.4.3).

/** Left clear when everything scrolls: text fades out under the header, and under the note about the film (px). */
const FADE = { top: 24, bottom: 64 };

interface Line {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Red, green, blue (0-255) and how opaque it is (0-1). */
  color: number[];
  size: number;
  weight: number;
}

/** Every line of text that shows now. */
function linesOnScreen({ top, bottom }: typeof FADE): Line[] {
  const { all, headerBottom } = window.look;
  const stacked = Boolean(document.querySelector('.landing--still'));
  const [from, to] = stacked ? [headerBottom() + top, innerHeight - bottom] : [0, innerHeight];
  const unseen = stacked ? '.sr-only, [data-repeat]' : '.sr-only, .scene__part:not([data-state="active"])';
  const lines: Line[] = [];
  for (const text of all(stacked ? '.scene__text' : '[data-held] .scene__text')) {
    const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const parent = node.parentElement!;
      if (!node.nodeValue!.trim() || parent.closest(unseen)) continue;
      const style = getComputedStyle(parent);
      let opaque = 1;
      for (let el: Element | null = parent; el && el !== text; el = el.parentElement) opaque *= Number(getComputedStyle(el).opacity);
      if (opaque < 0.05) continue; // a step still to come: in the page, but out of sight
      const [r, g, b, a = 1] = style.color.match(/[\d.]+/g)!.map(Number);
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        if (box.width < 4 || box.height < 4 || box.top < from || box.bottom > to) continue;
        lines.push({ text: node.nodeValue!.trim().slice(0, 40), x: box.left, y: box.top, width: box.width, height: box.height, color: [r, g, b, a * opaque], size: parseFloat(style.fontSize), weight: Number(style.fontWeight) });
      }
    }
  }
  return lines;
}

/** The page without its text, or the shadow behind it. */
const NO_TEXT = `.scene__text, .scene__text * {
  color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important;
  border-color: transparent !important; text-decoration-color: transparent !important; transition: none !important;
}`;

const linear = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** The contrast of a line with what is behind it: its worst twentieth, so one bright window does not decide it. */
function contrast({ x, y, width, height, color: [r, g, b, a] }: Line, behind: { data: Buffer; info: { width: number; height: number } }): number {
  const ratios: number[] = [];
  for (let py = Math.max(0, Math.floor(y)); py < Math.min(behind.info.height, y + height); py += 2) {
    for (let px = Math.max(0, Math.floor(x)); px < Math.min(behind.info.width, x + width); px += 2) {
      const at = (py * behind.info.width + px) * 3;
      const [br, bg, bb] = behind.data.subarray(at, at + 3);
      const back = luminance(br, bg, bb);
      const text = luminance(r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a));
      ratios.push((Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05));
    }
  }
  return ratios.sort((p, q) => p - q)[Math.floor(ratios.length / 20)] ?? Infinity;
}

/** Measure every line that shows now. Returns how many there were. */
async function readLines(page: Page, where: string, report: Report): Promise<number> {
  const lines = await page.evaluate(linesOnScreen, FADE);
  const behind = await sharp(await page.screenshot({ style: NO_TEXT, scale: 'css' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  await report(
    where,
    ...lines.map((line) => {
      const need = line.size >= 24 || (line.size >= 18.66 && line.weight >= 700) ? 3 : 4.5;
      const has = contrast(line, behind);
      return has < need && `"${line.text}" has a contrast of ${has.toFixed(2)}:1 with the film behind it, and needs ${need}:1`;
    }),
  );
  return lines.length;
}

inWindows(EVERY, () => {
  test('every line of text stands out from the film', async ({ landing, page, report }) => {
    await landing.open();
    let lines = 0;
    if (await landing.stacked()) {
      const end = await page.evaluate(() => document.querySelector('.landing')!.getBoundingClientRect().bottom + scrollY - innerHeight);
      const step = await page.evaluate(({ top, bottom }) => innerHeight - window.look.headerBottom() - top - bottom - 60, FADE);
      for (let y = 0; y < end + step; y += step) {
        await landing.scroll(Math.min(y, end));
        await landing.rest({ quiet: SCROLLED });
        lines += await readLines(page, `${Math.round(y)}px down the page`, report);
      }
    } else {
      for (const scene of await landing.scenes()) {
        for (let k = 0; k < scene.parts; k += 1) {
          await landing.read(scene, k);
          if (k === 0) await landing.film(scene.id);
          lines += await readLines(page, `${scene.id}, part ${k + 1} of ${scene.parts}`, report);
        }
      }
    }
    await report('the landing', lines < 100 && `only ${lines} lines of text were found`);
  });
});

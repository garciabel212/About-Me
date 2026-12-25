import type { Page } from '@playwright/test';
import { inWindows, test, type Report } from './check';
import type { Landing } from './landing';
import { allShows, takeTurns } from './walk';
import { MORE } from './windows';

// Text can grow while the window stays as it is: a reader's own spacing (WCAG 2.2, 1.4.12), or a page translator.

/** The landing makes room for it: with other parts, or by stacking them all. */
async function stillFits(landing: Landing, page: Page, report: Report): Promise<void> {
  if (await landing.stacked()) await allShows(page, report);
  else await takeTurns(landing, page, report);
}

const SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-bottom: 2em !important; }`;

/**
 * Does what a page translator does: puts longer words in place of every text, each in a <font> of its own, and again in
 * whatever the page brings in later, a moment after it does.
 */
function translate(longer: number) {
  const foreign = (text: string) => text.replace(/[A-Za-z]{3,}/g, (word) => word + 'esaesaesa'.slice(0, Math.max(1, Math.round(word.length * longer))));
  const work = (root: Node) => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walk.nextNode()) {
      const text = walk.currentNode as Text;
      if (text.data.trim() && !text.parentElement!.closest('font')) texts.push(text);
    }
    for (const text of texts) {
      const font = document.createElement('font');
      font.appendChild(document.createElement('font')).textContent = foreign(text.data);
      text.replaceWith(font);
    }
  };
  const landing = document.querySelector('.landing')!;
  work(landing);
  new MutationObserver((changes) => {
    const added = changes.flatMap((c) => [...c.addedNodes]).filter((n) => n instanceof Element && n.tagName !== 'FONT');
    setTimeout(() => added.filter((n) => n.isConnected).forEach(work), 80);
  }).observe(landing, { childList: true, subtree: true });
}

/** Texts the translator has not got to. */
const untranslated = () => window.look.all('.scene__part p').filter((p) => p.textContent.trim() && !p.querySelector('font')).length;

inWindows(['1440x900', '390x664', '1536x730'], (_, name) => {
  test("nothing is cut off with a reader's own spacing", async ({ landing, page, report }) => {
    await landing.open();
    await page.addStyleTag({ content: SPACING });
    await landing.still();
    await stillFits(landing, page, report);
  });

  for (const longer of [0.12, 0.3]) {
    const tag = name === '390x664' || longer === 0.12 ? MORE : [];
    test(`nothing is cut off, or falls over, when a translator makes the text ${longer * 100}% longer`, { tag }, async ({ landing, page, report }) => {
      await landing.open();
      await page.evaluate(translate, longer);
      // Its new texts change the parts, which brings in new texts: that must come to an end.
      await landing.still();
      await report('translated', (await page.evaluate(untranslated)) > 0 && 'some of it is still in English');
      await stillFits(landing, page, report);
      await landing.resize(name === '390x664' ? { width: 412, height: 732 } : { width: 1280, height: 640 });
      await stillFits(landing, page, report);
    });
  }
});

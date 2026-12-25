import type { Page, ViewportSize } from '@playwright/test';
import { flight } from '../../src/flight/flightData';
import type { Patience, Reading, Scene } from './look';

/** How long nothing may change after a plain jump, which the page answers at once (ms). Anything slower takes the default. */
export const JUMPED = 100;

/** Where to scroll to read part `k` of a scene: a little inside its stretch, clear of where it would change. */
export const partY = (scene: Scene, k: number) => scene.start + (k === 0 ? 2 : (k + 0.15) * ((scene.end - scene.start) / scene.parts));

/** The site in one browser page, used the way a visitor would. */
export class Landing {
  constructor(
    readonly page: Page,
    private readonly url: string,
  ) {}

  /** Load the site anew, on a view and at a link into it ("contact"), and wait until it has come to rest there. */
  async open({ view = 'cinematic', at = '' }: { view?: 'cinematic' | 'read'; at?: string } = {}): Promise<void> {
    await this.load({ view, at });
    await this.still();
  }

  /** Load the site without waiting for it to come to rest. */
  async load({ view = 'cinematic', at = '' }: { view?: 'cinematic' | 'read'; at?: string } = {}): Promise<void> {
    // Two links into the same page differ only in what follows the "#", which would not load it again.
    if (this.page.url() !== 'about:blank') await this.page.goto('about:blank');
    await this.page.goto(`${this.url}?view=${view}${at && `#/#${at}`}`, { waitUntil: 'domcontentloaded' });
    await this.page.waitForSelector(view === 'read' ? 'main section[id]' : '[data-point]');
  }

  /** Follow a link into the page that is already open. Settles once the page is on its way there; false if it never sets off. */
  follow(at: string, limit = 5000): Promise<boolean> {
    return this.page.evaluate(
      ([id, ms]) =>
        new Promise<boolean>((done) => {
          const html = document.documentElement;
          const watch = new MutationObserver(() => html.classList.contains('lenis-smooth') && done(true));
          watch.observe(html, { attributeFilter: ['class'] });
          setTimeout(() => done(false), ms);
          location.hash = `#/#${id}`;
        }),
      [at, limit] as const,
    );
  }

  /** Wait until nothing on the page changes any more, letting everything play out at its own speed. */
  still(patience: Patience = {}): Promise<void> {
    return this.page.evaluate((p) => window.look.still(p), patience);
  }

  /** Wait until the page has come to rest, with its transitions brought to their end. */
  rest(patience: Patience = {}): Promise<void> {
    return this.page.evaluate(async (p) => {
      await window.look.still(p);
      await window.look.finish();
    }, patience);
  }

  /** Go straight to a scroll position. The site glides there when asked plainly, so the jump says it wants none. */
  jump(y: number): Promise<void> {
    return this.page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  }

  /** Go to a part of a scene and wait until it is the one being read. */
  async read(scene: Scene, k: number): Promise<void> {
    await this.jump(partY(scene, k));
    await this.rest({ quiet: JUMPED });
  }

  /** Press one of the buttons in the header, and wait until the page has taken it in. */
  async press(name: 'Cinematic' | 'Read' | 'Motion'): Promise<void> {
    // "Read page", where there is room for it.
    await this.page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await this.rest();
  }

  scenes(): Promise<Scene[]> {
    return this.page.evaluate(() => window.look.scenes());
  }

  async scene(id: string): Promise<Scene> {
    const found = (await this.scenes()).find((s) => s.id === id);
    if (!found) throw new Error(`there is no scene "${id}" on the page`);
    return found;
  }

  reading(): Promise<Reading> {
    return this.page.evaluate(() => window.look.reading());
  }

  /** Whether the window is too short for scenes to hold, or motion is off: every part is stacked and simply scrolls. */
  stacked(): Promise<boolean> {
    return this.page.evaluate(() => Boolean(document.querySelector('.landing--still')));
  }

  /** Change the window's size, and wait until the page has taken its new shape. */
  async resize(size: ViewportSize): Promise<void> {
    await this.page.setViewportSize(size);
    await this.still();
  }

  /** Wait for the film to be at a scene's stop. Returns what is wrong if it does not get there. */
  async film(id: string, limit = 10_000): Promise<string> {
    const stop = flight.stops.find((s) => s.id === id)!.frame;
    const there = () => this.page.waitForFunction((frame) => window.look.film() === frame, stop, { timeout: limit });
    if (await there().then(() => true, () => false)) return '';
    return `the film is at picture ${await this.page.evaluate(() => window.look.film())}, and this stop is ${stop}`;
  }
}

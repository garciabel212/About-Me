import type { IncomingMessage, ServerResponse } from 'node:http';

const STYLES = '/fonts/styles';
const FILES = '/fonts/files';
/** Where the page gets its fonts, by the path each has here instead. */
const GOOGLE = { [STYLES]: 'https://fonts.googleapis.com', [FILES]: 'https://fonts.gstatic.com' };

/** A page or stylesheet that takes its fonts from here. */
export const withOurFonts = (text: string) => Object.entries(GOOGLE).reduce((t, [here, there]) => t.replaceAll(there, here), text);

export const isFont = (path: string) => Object.keys(GOOGLE).some((here) => path.startsWith(`${here}/`));

/**
 * Hands out the page's own fonts. Each is fetched from Google once and kept, so that no check waits for Google or fails
 * because of it, and so that a check can have them come late.
 */
export class Fonts {
  private readonly kept = new Map<string, Promise<Buffer | null>>();
  private asked: { file: boolean; font: Promise<Buffer | null> }[] = [];
  private gate = Promise.resolve();

  async answer(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const file = req.url!.startsWith(FILES);
    const font = this.fetched(req.url!, req.headers['user-agent'] ?? '');
    this.asked.push({ file, font });
    if (file) await this.gate;
    const body = await font;
    // Not to be kept by the browser: every page it opens is a first visit.
    if (body) res.writeHead(200, { 'content-type': file ? 'font/woff2' : 'text/css; charset=utf-8', 'cache-control': 'no-store' }).end(body);
    else res.writeHead(502).end();
  }

  /** Keep the fonts back from now on, until `bring` is called. */
  hold(): { ready: () => Promise<{ late: number; missing: number }>; bring: () => void } {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.asked = [];
    this.gate = promise;
    return {
      /** Wait for the fonts the page has asked for, so that they come at once when they may: how many are late now, and how much Google did not send. */
      ready: async () => {
        const asked = await Promise.all(this.asked.map(async ({ file, font }) => ({ file, here: Boolean(await font) })));
        return { late: asked.filter((f) => f.file && f.here).length, missing: asked.filter((f) => !f.here).length };
      },
      bring: () => {
        this.gate = Promise.resolve();
        resolve();
      },
    };
  }

  /** Google sends each browser what suits it, so it is asked in the name of the browser that wants it. */
  private fetched(path: string, browser: string): Promise<Buffer | null> {
    const key = `${browser} ${path}`;
    const known = this.kept.get(key);
    if (known) return known;
    const here = path.startsWith(FILES) ? FILES : STYLES;
    const font = fetch(GOOGLE[here] + path.slice(here.length), { headers: { 'user-agent': browser }, signal: AbortSignal.timeout(10_000) })
      .then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()) : null))
      .then((body) => (body && here === STYLES ? Buffer.from(withOurFonts(body.toString())) : body))
      .catch(() => null);
    this.kept.set(key, font);
    // Whatever did not come is asked for again by the next page.
    void font.then((body) => body ?? this.kept.delete(key));
    return font;
  }
}

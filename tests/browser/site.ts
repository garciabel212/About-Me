import { createReadStream } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, relative, resolve, sep } from 'node:path';
import sharp from 'sharp';
import { flight } from '../../src/flight/flightData';
import { Fonts, isFont, withOurFonts } from './fonts';

const DIST = resolve(import.meta.dirname, '../../dist');
/** Where GitHub Pages serves the site from. */
const BASE = '/About-Me/';
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.webp': 'image/webp',
};

const PICTURE = /^flight\/(?:matte\/)?\w+\/f(\d+)\.webp$/;
const STOPS = new Set(flight.stops.map((s) => s.frame));
/** One of the film's pictures that is only seen in flight, between two stops. */
const inFlight = (file: string) => {
  const frame = PICTURE.exec(file)?.[1];
  return frame !== undefined && !STOPS.has(Number(frame));
};

export interface Site {
  url: string;
  fonts: Fonts;
  close: () => Promise<void>;
}

/**
 * Serves the production build the way GitHub Pages does: under /About-Me/, with a real 404 for what is not there
 * (`vite preview` answers those with the home page). Only files found in dist are ever served, and only to this computer.
 * The page itself differs in one thing: it gets its fonts from here, not straight from Google.
 *
 * Every visit streams the whole film, 826 pictures, and unpacking them is most of the work on a small machine. The checks
 * look at the film where it stops, so unless `wholeFilm` is asked for, the pictures in between come as one tiny one.
 */
export async function serveSite({ wholeFilm = false } = {}): Promise<Site> {
  const found = await readdir(DIST, { recursive: true, withFileTypes: true }).catch(() => []);
  const files = new Set(found.filter((f) => f.isFile()).map((f) => relative(DIST, join(f.parentPath, f.name)).split(sep).join('/')));
  if (!files.has('index.html')) throw new Error('There is no production build to check in dist/. Run "npm run build" first.');
  const page = withOurFonts(await readFile(join(DIST, 'index.html'), 'utf8'));
  const fonts = new Fonts();
  const tiny = await sharp({ create: { width: 16, height: 9, channels: 3, background: '#24304a' } }).webp().toBuffer();

  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (isFont(pathname)) {
      void fonts.answer(req, res);
      return;
    }
    const file = pathname === BASE ? 'index.html' : pathname.startsWith(BASE) ? pathname.slice(BASE.length) : '';
    if (!files.has(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' });
    if (file === 'index.html') res.end(page);
    else if (!wholeFilm && inFlight(file)) res.end(tiny);
    else createReadStream(join(DIST, file)).pipe(res);
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}${BASE}`,
    fonts,
    close: () =>
      new Promise((closed) => {
        server.close(() => closed());
        server.closeAllConnections();
      }),
  };
}

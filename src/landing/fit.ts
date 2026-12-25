// Fitting parts to the screen: a held scene cannot scroll, so a part taller than the room it has must split.
// This is the arithmetic; useFit.ts measures the page and applies it.
import type { Breaks } from './parts';

/** One block of a part, as measured: its edges from the part's own top (px). */
export interface Edge {
  top: number;
  bottom: number;
}

/** Height kept on a continuing page for the small line that says again what it is about (px). */
export const AGAIN = 40;

/** Fill pages in order; the first block of each page, or null when a block is taller than a page. */
function pack(blocks: readonly Edge[], room: number, again: number): number[] | null {
  const starts = [0];
  for (let i = 0; i < blocks.length; i += 1) {
    const first = starts[starts.length - 1];
    // The first page also holds everything above its blocks (the heading), so it is measured from the part's top.
    const height = first === 0 ? blocks[i].bottom : blocks[i].bottom - blocks[first].top + again;
    if (height <= room) continue;
    if (i === first) return null;
    starts.push(i);
    i -= 1; // and measure it again, as the first block of its own page
  }
  return starts;
}

/**
 * Split a part into pages that each fit `room` px: the first block of each page, or null when a single block is
 * taller than a page. It uses the fewest pages, then evens them out, so no page is left with one stray line.
 */
export function paginate(blocks: readonly Edge[], room: number, again: number): number[] | null {
  const fewest = pack(blocks, room, again);
  if (!fewest || fewest.length === 1) return fewest;
  let best = fewest;
  let low = 0;
  let high = room;
  // The least room that still needs no extra page gives the most even split.
  for (let n = 0; n < 12; n += 1) {
    const middle = (low + high) / 2;
    const pages = pack(blocks, middle, again);
    if (pages?.length === fewest.length) {
      best = pages;
      high = middle;
    } else low = middle;
  }
  return best;
}

/** What was measured of one part, rendered whole. */
export interface Measured {
  key: string;
  /** Room for a part on this screen: from under the scene's headline to clear of the bottom edge (px). */
  room: number;
  blocks: readonly Edge[];
  /** The part has a name, which each page after the first says again. */
  named?: boolean;
  /** A part whose rows light up in place (Expertise): its height with its tallest row open, and each row alone. */
  list?: { height: number; rows: readonly number[] };
}

export interface Fit {
  breaks: Breaks;
  /** False when something cannot fit however it is split: the landing then scrolls normally instead of holding. */
  holds: boolean;
}

export function fitParts(parts: readonly Measured[]): Fit {
  const breaks: Record<string, readonly number[]> = {};
  for (const { key, room, blocks, named, list } of parts) {
    if (list) {
      if (list.height <= room) continue;
      if (list.rows.some((height) => height > room)) return { breaks: {}, holds: false };
      breaks[key] = list.rows.map((_, i) => i);
      continue;
    }
    const pages = paginate(blocks, room, named ? AGAIN : 0);
    if (!pages) return { breaks: {}, holds: false };
    if (pages.length > 1) breaks[key] = pages;
  }
  return { breaks, holds: true };
}

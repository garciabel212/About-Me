// Keeping the reader's place. When the window changes shape (a phone turned on its side), motion is turned off, or the
// fonts arrive, the parts split differently and the page changes length: the same scroll position would then show
// something else. So the place is remembered as what is being read, and turned back into a scroll position.

/** Where the reading comes to a part, or to one block or step of it, as a scroll position. */
export interface Stop {
  key: string;
  /** The first block, or the step, that starts here. */
  from: number;
  y: number;
}

/** Every stop of the landing as it is laid out now, in page order, and the last scroll position. */
export interface Track {
  /** Scenes hold and parts take turns; otherwise everything is stacked and simply scrolls. */
  held: boolean;
  stops: Stop[];
  end: number;
}

/** What is being read, and how far through it (0 to 1). */
export interface Place {
  key: string;
  from: number;
  into: number;
  held: boolean;
}

/** Coming back to held scenes, how far into the part to land: clear of the threshold where it would roll away. */
const INSIDE = 0.15;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lengthOf = (track: Track, i: number) => Math.max(0, (track.stops[i + 1]?.y ?? track.end) - track.stops[i].y);
const lastWhere = (stops: Stop[], test: (s: Stop) => boolean) => stops.reduce((found, s, i) => (test(s) ? i : found), 0);

/** What is being read at scroll position `y`. */
export function placeAt(track: Track, y: number): Place {
  const i = lastWhere(track.stops, (s) => s.y <= y);
  const { key, from, y: start } = track.stops[i];
  return { key, from, into: clamp((y - start) / Math.max(1, lengthOf(track, i)), 0, 1), held: track.held };
}

/** Where to scroll to read `place` again: the page that now holds the same line, as far along as it was. */
export function scrollFor(track: Track, place: Place): number {
  const i = lastWhere(track.stops, (s) => s.key === place.key && s.from <= place.from);
  // Between held scenes and a stacked page, "how far through" means different things: start at the same line instead.
  const into = place.held === track.held ? place.into : track.held && i > 0 ? INSIDE : 0;
  return clamp(track.stops[i].y + into * lengthOf(track, i), 0, track.end);
}

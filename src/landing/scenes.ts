// Scroll math for held scenes: which scene holds, which part shows, how far the camera has pushed in, and where
// the film and the light are.
import type { Span } from '@/flight/flightTarget';

/** A held scene in page pixels: held while start <= scrollY <= end. */
export interface Hold {
  start: number;
  end: number;
  parts: number;
}

export type PartState = 'before' | 'active' | 'after';

/** Share of one part's scroll the reader must go past a threshold before the part changes (no flicker). */
export const HYSTERESIS = 0.04;
/** Camera push-in at the end of a hold. */
export const PUSH_MAX = 1.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const stepOf = (hold: Hold) => (hold.end - hold.start) / Math.max(1, hold.parts);

/** The part showing at `scrollY`; `prev` (or -1) keeps the current part until a threshold is clearly crossed. */
export function partAt(scrollY: number, hold: Hold, prev: number): number {
  const last = Math.max(0, hold.parts - 1);
  const step = stepOf(hold);
  const raw = step > 0 ? (scrollY - hold.start) / step : 0;
  if (prev >= 0 && prev <= last && raw >= prev - HYSTERESIS && raw <= prev + 1 + HYSTERESIS) return prev;
  return clamp(Math.floor(raw), 0, last);
}

/** Where to scroll to show part `index`: a little inside its range, so it lands clear of the threshold. */
export function partScrollY(hold: Hold, index: number): number {
  return hold.start + (index === 0 ? 0 : (index + 0.15) * stepOf(hold));
}

/**
 * Where Page Down (1) or Page Up (-1) goes from `scrollY`: the next part to read in that direction, on into the next
 * scene. null past either end, where the browser's own paging takes over. `shown` is the part each scene shows now.
 */
export function pageStop(scrollY: number, dir: 1 | -1, holds: Hold[], shown: number[]): number | null {
  const stops = holds.flatMap((h, i) => Array.from({ length: h.parts }, (_, k) => ({ i, y: partScrollY(h, k) })));
  // The scene holding here, or else the next one down the page.
  const near = holds.findIndex((h) => scrollY <= h.end + 1);
  const first = near < 0 ? stops.length : stops.findIndex((s) => s.i === near);
  const holding = near >= 0 && scrollY >= holds[near].start - 1;
  if (holding) return stops[first + partAt(scrollY, holds[near], shown[near] ?? -1) + dir]?.y ?? null;
  return stops[dir > 0 ? first : first - 1]?.y ?? null;
}

/** One state per distinct slot, in order: slots already read are 'after', the active one 'active', the rest 'before'. */
export function slotStates(slots: number[], active: number): PartState[] {
  const current = slots[active] ?? 0;
  return [...new Set(slots)].map((s) => (s < current ? 'after' : s === current ? 'active' : 'before'));
}

/** Index of `active` within its slot (Expertise's steps share one slot). */
export function stepIn(slots: number[], active: number): number {
  return active - slots.indexOf(slots[active]);
}

/** 0 when hold `a` ends, 1 when hold `b` starts. */
export function gapProgress(scrollY: number, a: Hold, b: Hold): number {
  const span = b.start - a.end;
  return span > 0 ? clamp((scrollY - a.end) / span, 0, 1) : 1;
}

/** Camera scale: creeps in across each hold and eases back out across the gap that follows, with no jump. */
export function pushFor(scrollY: number, holds: Hold[]): number {
  for (let i = 0; i < holds.length; i += 1) {
    const h = holds[i];
    if (scrollY < h.start) {
      if (i === 0) return 1;
      return PUSH_MAX - (PUSH_MAX - 1) * smooth(gapProgress(scrollY, holds[i - 1], h));
    }
    if (scrollY <= h.end) return h.end > h.start ? 1 + ((PUSH_MAX - 1) * (scrollY - h.start)) / (h.end - h.start) : 1;
  }
  return holds.length ? PUSH_MAX : 1;
}

/**
 * A held scene's span for flightTarget: placed around its probe line so that the film holds exactly while the
 * scene does, then flies the whole way to the next one. The light flies the same stretch, so camera and light
 * leave together and arrive together. `rect` is the section on screen; `stageHeight` its sticky stage.
 */
export function holdSpan(rect: { top: number; bottom: number }, stageHeight: number, probe: number): Span {
  return { top: probe + rect.top, bottom: probe + rect.bottom - stageHeight };
}

/**
 * Where each part's mark sits on a rail `height` px long: spread from the entry to the exit, so the light travels
 * the rail as the parts go by and is at the exit when it leaves. Parts with their own line of text (`lines`, px
 * from the rail's top) are marked beside it instead. A scene with one part rests at the exit.
 */
export function markStops(parts: number, height: number, lines: readonly number[] = []): number[] {
  return Array.from({ length: parts }, (_, i) => lines[i] ?? (parts > 1 ? (i / (parts - 1)) * height : height));
}

/** Everything the controller writes for one scroll position. */
export function sceneFrame(scrollY: number, holds: Hold[], prev: number[]): { held: number; active: number[]; push: number } {
  return {
    // A pixel of slack: browsers round scroll positions, and a link that lands a hair short must still arrive.
    held: holds.findIndex((h) => scrollY >= h.start - 1 && scrollY <= h.end + 1),
    active: holds.map((h, i) => partAt(scrollY, h, prev[i] ?? -1)),
    push: pushFor(scrollY, holds),
  };
}

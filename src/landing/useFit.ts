import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { fitParts, type Edge, type Fit, type Measured } from './fit';
import { UNSPLIT } from './parts';

/** Kept clear under the text: the AI disclosure sits there, and a last line on the screen's edge reads as cut off (px). */
const BOTTOM = 56;

const heightOf = (el: Element | null | undefined) => (el instanceof HTMLElement ? el.offsetHeight : 0);

/** Measure every part of the held scenes, rendered whole. Differences within one part, so sway and rolls cancel out. */
function measureParts(root: HTMLElement): Measured[] {
  return [...root.querySelectorAll<HTMLElement>('[data-point]')].flatMap((section) => {
    const stage = section.querySelector<HTMLElement>('.scene__stage');
    const body = section.querySelector('.point__body');
    const box = section.querySelector('.scene__parts');
    if (!stage || !body || !box) return [];
    // Room for a part: the stage, less the header, the scene's own label and headline, and the bottom edge.
    const headline = box.getBoundingClientRect().top + parseFloat(getComputedStyle(box).paddingTop) - body.getBoundingClientRect().top;
    const room = stage.offsetHeight - parseFloat(getComputedStyle(stage).paddingTop) - headline - BOTTOM;
    return [...section.querySelectorAll<HTMLElement>('.scene__part')].map((part): Measured => {
      const key = part.dataset.part ?? '';
      const top = part.getBoundingClientRect().top;
      const rows = [...part.querySelectorAll('.point-steps__step')];
      if (rows.length > 1) {
        const details = rows.map((r) => heightOf(r.querySelector('.point-steps__detail')));
        const open = rows.findIndex((r) => r.hasAttribute('data-on'));
        return {
          key,
          room,
          blocks: [],
          list: {
            height: heightOf(part.querySelector('.point-steps')) - (details[open] ?? 0) + Math.max(...details),
            rows: rows.map((r, i) => heightOf(r.querySelector('h3')) + details[i]),
          },
        };
      }
      const blocks = [...part.querySelectorAll('[data-block]')].map((b): Edge => {
        const r = b.getBoundingClientRect();
        return { top: r.top - top, bottom: r.bottom - top };
      });
      return { key, room, blocks, named: Boolean(part.querySelector('article[aria-labelledby]')) };
    });
  });
}

const WHOLE: Fit = { breaks: UNSPLIT, holds: true };

/** The room every scene has (see landing.css). */
const roomOf = (root: HTMLElement | null) => root?.querySelector<HTMLElement>('.landing__room') ?? null;
const sizeOf = (el: HTMLElement | null) => (el ? `${el.offsetWidth}x${el.offsetHeight}` : '');

/**
 * Splits every part that is taller than this screen gives it, by measuring rather than by guessing at sizes: any
 * window, browser zoom, or text size gets the parts it needs and no more. The parts are rendered whole, measured, and
 * split before the browser paints. When something cannot fit however it is split (a phone on its side), `holds` is
 * false and the landing scrolls normally, so no text is ever out of reach.
 */
export function useFit(root: RefObject<HTMLElement | null>, enabled: boolean): Fit {
  // null: not measured yet, or needing it again; the parts are rendered whole.
  const [fit, setFit] = useState<Fit | null>(null);
  const last = useRef<Fit | null>(null);
  /** The room when the parts were last measured. */
  const room = useRef('');

  useLayoutEffect(() => {
    const el = root.current;
    if (fit || !enabled || !el) return;
    room.current = sizeOf(roomOf(el));
    const next = fitParts(measureParts(el));
    // The same answer keeps its identity, so nothing downstream starts over for it.
    if (JSON.stringify(next) !== JSON.stringify(last.current)) last.current = next;
    setFit(last.current);
  }, [fit, enabled, root]);

  useEffect(() => {
    const el = roomOf(root.current);
    if (!enabled || !el) return;
    let live = true;
    // Also fires once at the start, which catches a window that changed shape while motion was off.
    const ro = new ResizeObserver(() => {
      if (sizeOf(el) !== room.current) setFit(null);
    });
    ro.observe(el);
    // Measured in a fallback font until the real ones are in.
    document.fonts?.ready.then(() => live && setFit(null), () => {});
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [enabled, root]);

  return fit ?? WHOLE;
}

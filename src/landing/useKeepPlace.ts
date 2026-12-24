import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import { useLenis } from '@/components/motion/SmoothScroll';
import { partsFor, startOf, type Breaks } from './parts';
import { placeAt, scrollFor, type Place, type Stop, type Track } from './place';
import { points } from './points';
import { holdsFrom } from './useScenes';

/** On a stacked page, the line being read is this far down the window. */
const READING_LINE = 0.3;

const sizeOf = (el: HTMLElement) => `${el.offsetWidth}x${el.offsetHeight}`;

/** The landing's stops as they are on the page now. Both layouts have the same ones, in the same order. */
function trackOf(root: HTMLElement, held: boolean, breaks: Breaks): Track {
  const holds = held ? holdsFrom(root) : [];
  const at = (edge: number) => edge + window.scrollY - window.innerHeight * READING_LINE;
  const stops = [...root.querySelectorAll<HTMLElement>('[data-point]')].flatMap((section, i): Stop[] => {
    const id = section.dataset.point;
    const after = { key: `after:${id}`, from: 0 };
    const hold = holds[i];
    if (hold) {
      const point = points.find((p) => p.id === id);
      const parts = point ? partsFor(point, breaks) : [];
      const step = (hold.end - hold.start) / Math.max(1, parts.length);
      return [...parts.map((p, k) => ({ key: p.key, from: startOf(p), y: hold.start + k * step })), { ...after, y: hold.end }];
    }
    const blocks = [...section.querySelectorAll<HTMLElement>('.scene__part')].flatMap((part) => {
      const steps = part.querySelectorAll('.point-steps__step');
      const spots = steps.length > 0 ? steps : part.querySelectorAll('[data-block]');
      return [...spots].map((el, from) => ({ key: part.dataset.part ?? '', from, y: at(el.getBoundingClientRect().top) }));
    });
    return [...blocks, { ...after, y: at(section.getBoundingClientRect().bottom) }];
  });
  return { held, stops, end: document.documentElement.scrollHeight - window.innerHeight };
}

/**
 * Keeps the reader on what they are reading while the landing changes shape under them. Returns `settle`, which puts
 * them back: it runs by itself whenever the landing is laid out anew, and useScenes calls it before it reads the scroll
 * position, so no scene ever lights up for a place the reader is not in.
 */
export function useKeepPlace(rootRef: RefObject<HTMLElement | null>, held: boolean, breaks: Breaks): () => void {
  const lenis = useLenis();
  const place = useRef<Place | null>(null);
  /** The stops as the landing last settled. They only move when it changes size, so scrolling never measures them. */
  const track = useRef<Track | null>(null);
  /** The landing's size when it last settled, and where that put the page: scrolls that fit neither are the reader's. */
  const size = useRef('');
  const put = useRef(-1);

  const settle = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    size.current = sizeOf(el);
    track.current = trackOf(el, held, breaks);
    // A page on its way somewhere (a link, the wheel) is left to get there; App looks again when a link has arrived.
    if (!place.current || lenis?.isScrolling === 'smooth') return;
    const y = scrollFor(track.current, place.current);
    if (Math.abs(y - window.scrollY) > 1) window.scrollTo({ top: y, behavior: 'instant' });
    put.current = window.scrollY;
  }, [rootRef, held, breaks, lenis]);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    settle();
    const note = () => {
      // Not the reader's doing: the browser moving the page because its length changed, or settle putting it back.
      if (!track.current || sizeOf(el) !== size.current || Math.abs(window.scrollY - put.current) < 2) return;
      put.current = -1;
      place.current = placeAt(track.current, window.scrollY);
    };
    const ro = new ResizeObserver(settle);
    ro.observe(el);
    window.addEventListener('scroll', note, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', note);
    };
  }, [rootRef, settle]);

  return settle;
}

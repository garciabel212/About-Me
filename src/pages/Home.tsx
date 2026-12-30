import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLenis } from '@/components/motion/SmoothScroll';
import { useViewMode } from '@/components/view/ViewMode';
import { About, Contact, Experience, Expertise, Overview, Projects } from '@/components/home/Sections';
import { saveHomeReturn } from '@/components/home/homeReturn';
import { placeTarget, readingPlaceFrom, type PlaceRect } from '@/components/home/readingPlace';
import { sectionIds } from '@/data/routes';
import FlightLanding from '@/landing/FlightLanding';
import { pointSpan } from '@/landing/measureScenes';
import { points } from '@/landing/points';

const SECTIONS = [Overview, Experience, Expertise, Projects, About, Contact];
/** Where the reader's place is read from when the mode switches: the upper third of the viewport. */
const READ_LINE = 0.3;

/** Where a section is being read, around the line at `line` px: a held scene only counts while it holds, when its text is showing. */
function readSpan(el: Element, line: number) {
  return pointSpan(el, Boolean(el.closest('.landing:not(.landing--still)')), line);
}

function placeRects(cinematic: boolean, line: number): PlaceRect[] {
  const entries = cinematic
    ? points.map((p) => ({ id: p.anchors[0], el: document.querySelector(`[data-point="${p.id}"]`) }))
    : sectionIds.map((id) => ({ id, el: document.getElementById(id) }));
  return entries.flatMap(({ id, el }) => (el ? [{ id, ...readSpan(el, line) }] : []));
}

/**
 * Home. Cinematic mode is the light path landing over the Miami flight; Read mode is
 * the same content as a compact, plain page.
 */
export default function Home() {
  const { mode, motion } = useViewMode();
  const lenis = useLenis();
  const cinematic = mode === 'cinematic';
  const place = useRef<{ id: string; ratio: number } | null>(null);
  const modeRef = useRef(mode);

  // Track the reader's place so switching modes keeps them on the same topic.
  useEffect(() => {
    let frame = 0;
    const record = () => {
      frame = 0;
      const line = window.innerHeight * READ_LINE;
      place.current = readingPlaceFrom(line, placeRects(modeRef.current === 'cinematic', line));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(record);
    };
    record();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useLayoutEffect(() => {
    if (modeRef.current === mode) return;
    modeRef.current = mode;
    const at = place.current;
    if (!at) return;
    // The landing splits its parts to fit in a second pass, which React finishes before this runs. Still before paint.
    queueMicrotask(() => {
      const el = document.querySelector(placeTarget(at.id, mode));
      if (!el) return;
      const line = window.innerHeight * READ_LINE;
      const r = readSpan(el, line);
      const y = Math.max(0, window.scrollY + r.top + at.ratio * (r.bottom - r.top) - line);
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(y, { immediate: true, force: true });
      } else {
        window.scrollTo(0, y);
      }
    });
  }, [mode, lenis]);

  // Opening a case study remembers this place, so "Back to Projects" returns here.
  const onClickCapture = (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // opens elsewhere: this page stays where it is
    const href = (e.target as HTMLElement).closest('a')?.getAttribute('href') ?? '';
    if (href.startsWith('#/projects/') || href.startsWith('#/lab')) saveHomeReturn(mode);
  };

  return (
    <main id="main" tabIndex={-1} className={`home ${cinematic ? 'home--cinematic' : 'home--read'}`} onClickCapture={onClickCapture}>
      {cinematic ? <FlightLanding motion={motion} /> : SECTIONS.map((Section, i) => <Section key={sectionIds[i]} />)}
    </main>
  );
}

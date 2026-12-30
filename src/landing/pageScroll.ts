import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Further than any page scrolls. ScrollTrigger works out 'max' once, from the page as it is at that moment, and reports
 * nothing beyond it: when the parts split and the page grew, the film never flew to the last stop.
 */
const PAST_ANY_PAGE = 1e7;

/** Calls `update` whenever the page scrolls, in step with Lenis, and `onRefresh` when GSAP measures the page again. */
export function onPageScroll(update: () => void, onRefresh: () => void = update): () => void {
  gsap.registerPlugin(ScrollTrigger);
  const trigger = ScrollTrigger.create({ start: 0, end: PAST_ANY_PAGE, onUpdate: update, onRefresh });
  return () => trigger.kill();
}

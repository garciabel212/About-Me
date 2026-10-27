import { useEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLenis } from '@/components/motion/SmoothScroll';
import { cameraFor } from './camera';
import { partsFor } from './parts';
import { points } from './points';
import { partScrollY, sceneFrame, slotStates, stepIn, type Hold } from './scenes';

/** Each point section's hold, in page pixels: from its top reaching the viewport top until its bottom reaches the viewport bottom. */
export function holdsFrom(root: HTMLElement, vh: number): Hold[] {
  return [...root.querySelectorAll<HTMLElement>('[data-point]')].map((s) => {
    const start = s.getBoundingClientRect().top + window.scrollY;
    return { start, end: start + s.offsetHeight - vh, parts: Number(s.dataset.parts) || 1 };
  });
}

const centerY = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.top + r.height / 2;
};

/** Show part `active` of one scene: roll its slots, light its step and marks, and move the head beside the step. */
function writePart(section: HTMLElement, slots: number[], active: number): void {
  const states = slotStates(slots, active);
  section.querySelectorAll<HTMLElement>('.scene__part').forEach((p, j) => {
    p.dataset.state = states[j] ?? 'before';
  });
  section.querySelectorAll('.scene__mark').forEach((m, k) => m.toggleAttribute('data-on', k <= active));
  // Expertise: the steps share one slot; the step being read lights up and the light's head sits beside it.
  const shared = slots.filter((s) => s === slots[active]).length > 1;
  const head = section.querySelector<HTMLElement>('.scene__head');
  const steps = [...section.querySelectorAll<HTMLElement>('.point-steps__step')];
  if (shared && steps.length) {
    const step = stepIn(slots, active);
    steps.forEach((li, k) => li.toggleAttribute('data-on', k === step));
    const title = steps[step]?.querySelector('h3');
    const exit = section.querySelector('[data-node="exit"]');
    // Both sit in the same text block, so the camera sway (a translate on that block) cancels out.
    if (head && title && exit) head.style.translate = `0 ${(centerY(title) - centerY(exit)).toFixed(1)}px`;
  } else if (head) head.style.translate = '';
}

/**
 * Drives the held scenes from the scroll position: which scene holds (and has arrived), which part of
 * each scene shows, and the camera's push-in. Everything is written as attributes and styles; CSS does
 * the motion. With motion off it only resets the camera; the still layout needs no driving.
 */
export function useScenes(root: RefObject<HTMLElement | null>, opts: { motion: boolean; reduced: boolean; compact: boolean }): void {
  const { motion, reduced, compact } = opts;
  const lenis = useLenis();
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const camera = cameraFor(el);
    if (!motion) {
      camera.setPush(1);
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const sections = [...el.querySelectorAll<HTMLElement>('[data-point]')];
    const slotsOf = sections.map((s) => {
      const point = points.find((p) => p.id === s.dataset.point);
      return point ? partsFor(point, compact).map((p) => p.slot) : [0];
    });
    let holds: Hold[] = [];
    let prev = sections.map(() => -1);
    let shown = sections.map(() => -2);
    let held = -2;
    let push = -1;

    const update = () => {
      if (!holds.length) return;
      const f = sceneFrame(window.scrollY, holds, prev);
      prev = f.active;
      if (f.held !== held) {
        held = f.held;
        sections.forEach((s, i) => s.toggleAttribute('data-held', i === held));
        // Arrival is one-way: a scene the light has written stays written when the reader scrolls back.
        if (held >= 0) sections[held].setAttribute('data-arrived', '');
      }
      f.active.forEach((a, i) => {
        if (a === shown[i]) return;
        shown[i] = a;
        writePart(sections[i], slotsOf[i], a);
      });
      const p = reduced ? 1 : f.push;
      if (Math.abs(p - push) > 1e-4) {
        push = p;
        camera.setPush(p);
      }
    };

    const measure = () => {
      holds = holdsFrom(el, window.innerHeight);
      prev = prev.map((a, i) => Math.min(a, (holds[i]?.parts ?? 1) - 1));
      sections.forEach((s) => {
        const body = s.querySelector<HTMLElement>('.point__body');
        const entry = s.querySelector('[data-node="true"]');
        const exit = s.querySelector('[data-node="exit"]');
        if (body && entry && exit) body.style.setProperty('--rail-h', `${(centerY(exit) - centerY(entry)).toFixed(1)}px`);
      });
      shown = sections.map(() => -2);
      held = -2;
      update();
    };

    // Keyboard users: focusing a link in a part that is not showing scrolls that part in.
    const onFocus = (e: FocusEvent) => {
      const part = (e.target as Element | null)?.closest?.<HTMLElement>('.scene__part');
      if (!part || part.dataset.state === 'active') return;
      const i = sections.indexOf(part.closest<HTMLElement>('[data-point]')!);
      const k = slotsOf[i]?.indexOf(Number(part.dataset.slot)) ?? -1;
      if (i < 0 || k < 0 || !holds[i]) return;
      const y = partScrollY(holds[i], k);
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    };

    measure();
    const trigger = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: measure });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // A step's examples change the text block's height without resizing the landing.
    el.querySelectorAll('.point__body').forEach((b) => ro.observe(b));
    document.fonts?.ready.then(measure, () => {});
    el.addEventListener('focusin', onFocus);
    return () => {
      trigger.kill();
      ro.disconnect();
      el.removeEventListener('focusin', onFocus);
      sections.forEach((s) => s.removeAttribute('data-held'));
      camera.setPush(1);
    };
  }, [root, motion, reduced, compact, lenis]);
}

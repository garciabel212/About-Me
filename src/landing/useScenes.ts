import { useLayoutEffect, type RefObject } from 'react';
import { useLenis } from '@/components/motion/SmoothScroll';
import { cameraFor } from './camera';
import { finishMoves } from './finishMoves';
import { offsetWithin } from './measureScenes';
import { onPageScroll } from './pageScroll';
import { partsFor, type Breaks } from './parts';
import { points } from './points';
import { markStops, pageStop, partScrollY, sceneFrame, slotStates, stepIn, type Hold } from './scenes';

/** Each point section's hold, in page pixels: from its top reaching the viewport top until its bottom meets its sticky stage's. */
export function holdsFrom(root: HTMLElement): Hold[] {
  return [...root.querySelectorAll<HTMLElement>('[data-point]')].map((s) => {
    const start = s.getBoundingClientRect().top + window.scrollY;
    const stage = s.querySelector<HTMLElement>('.scene__stage')?.offsetHeight ?? window.innerHeight;
    return { start, end: start + s.offsetHeight - stage, parts: Number(s.dataset.parts) || 1 };
  });
}

/** The pieces of one scene the controller writes to. */
interface Scene {
  section: HTMLElement;
  /** The slot of each part: parts that share one light up in a list instead of rolling. */
  slots: number[];
  body: HTMLElement;
  parts: HTMLElement[];
  rail: HTMLElement;
  marks: HTMLElement[];
  lit: HTMLElement;
  head: HTMLElement;
  /** The rows of a list scene (Expertise's steps); empty when every part rolls. */
  rows: HTMLElement[];
}

function sceneFrom(section: HTMLElement, breaks: Breaks): Scene {
  const point = points.find((p) => p.id === section.dataset.point);
  const all = (sel: string) => [...section.querySelectorAll<HTMLElement>(sel)];
  return {
    section,
    slots: point ? partsFor(point, breaks).map((p) => p.slot) : [0],
    body: section.querySelector<HTMLElement>('.point__body')!,
    parts: all('.scene__part'),
    rail: section.querySelector<HTMLElement>('.scene__rail')!,
    marks: all('.scene__mark'),
    lit: section.querySelector<HTMLElement>('.scene__lit')!,
    head: section.querySelector<HTMLElement>('.scene__head')!,
    rows: section.hasAttribute('data-list') ? all('.point-steps__step') : [],
  };
}

const GLIDE = 'step-glide';
/** Where keys mean something else: Space presses a button, and every key belongs to a field being filled in. */
const FIELDS = 'input, textarea, select, [contenteditable]';
const PRESSED = `button, summary, ${FIELDS}`;

/**
 * Light one row of the list. Its examples open and the last row's close, so the list re-flows at once; each row
 * then glides from where it was to where it is now instead of jumping. A change mid-glide carries on from there.
 */
function lightRow(rows: HTMLElement[], row: number, glide: boolean): void {
  if (rows.findIndex((r) => r.hasAttribute('data-on')) === row) return;
  const before = rows.map((r) => r.getBoundingClientRect().top);
  rows.forEach((r) => r.getAnimations().forEach((a) => a.id === GLIDE && a.cancel()));
  rows.forEach((r, k) => r.toggleAttribute('data-on', k === row));
  if (!glide) return;
  rows.forEach((r, k) => {
    const dy = before[k] - r.getBoundingClientRect().top;
    if (Math.abs(dy) < 0.5) return;
    r.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { id: GLIDE, duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  });
}

/** Show part `active` of a scene: roll its slots, light its row and marks, and bring the light down the rail to it. */
function showPart(scene: Scene, active: number, feather: number, glide: boolean): void {
  const { slots, body, rail, marks, rows } = scene;
  const states = slotStates(slots, active);
  scene.parts.forEach((p, j) => {
    p.dataset.state = states[j] ?? 'before';
  });
  marks.forEach((m, k) => m.toggleAttribute('data-on', k <= active));
  if (rows.length && active < rows.length) lightRow(rows, stepIn(slots, active), glide);

  // Measured from layout, not from the screen: the camera's sway and the rolls are transforms, and must not count.
  const height = rail.offsetHeight;
  const lines = rows.map((r) => {
    const title = r.querySelector('h3') ?? r;
    return offsetWithin(title as HTMLElement, body).y + (title as HTMLElement).offsetHeight / 2 - rail.offsetTop;
  });
  const even = markStops(slots.length, height);
  const stops = markStops(slots.length, height, lines);
  marks.forEach((m, k) => {
    // Written either way: a list that has just split into single steps leaves its old offsets on the marks.
    m.style.translate = lines.length ? `0 ${(stops[k] - even[k]).toFixed(1)}px` : '';
  });
  scene.head.style.translate = `0 ${stops[active].toFixed(1)}px`;
  scene.lit.style.transform = `scaleY(${(height > 0 ? stops[active] / height : 0).toFixed(4)})`;

  // The dark backing is only as tall as what is showing, so a short part leaves the film open below it.
  const last = scene.parts.find((p) => p.dataset.state === 'active')?.lastElementChild as HTMLElement | null | undefined;
  if (last) {
    const bottom = offsetWithin(last, body).y + last.offsetHeight;
    body.style.setProperty('--fill', Math.min(1, (bottom + 2 * feather) / (body.offsetHeight + 2 * feather)).toFixed(4));
  }
}

/** Screenshots in parts still to come are clipped away, and the browser would only fetch them as they roll in. */
function loadShots(section: HTMLElement | undefined): void {
  section?.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
    img.loading = 'eager';
  });
}

/**
 * Drives the held scenes from the scroll position: which scene holds (and has arrived), which part of
 * each scene shows, where the light is on the rail, and the camera's push-in. Everything is written as
 * attributes and styles when it changes; CSS does the motion. With motion off it only resets the camera:
 * the still layout needs no driving.
 */
export function useScenes(
  root: RefObject<HTMLElement | null>,
  opts: { motion: boolean; reduced: boolean; breaks: Breaks; keepPlace: () => void },
): void {
  const { motion, reduced, breaks, keepPlace } = opts;
  const lenis = useLenis();
  // Before paint: when the parts split again (a resize), the part being read is in place from the first frame.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const camera = cameraFor(el);
    if (!motion) {
      camera.setPush(1);
      // Everything shows now, so a wipe this cut short has nothing left to write.
      el.querySelectorAll('[data-arrived]').forEach((s) => s.setAttribute('data-written', ''));
      finishMoves(el);
      return;
    }
    const scenes = [...el.querySelectorAll<HTMLElement>('[data-point]')].map((s) => sceneFrom(s, breaks));
    let feather = 0;
    let holds: Hold[] = [];
    let prev = scenes.map(() => -1);
    let shown = scenes.map(() => -2);
    let held = -2;
    let push = -1;

    const update = () => {
      if (!holds.length) return;
      const f = sceneFrame(window.scrollY, holds, prev);
      prev = f.active;
      if (f.held !== held) {
        held = f.held;
        scenes.forEach((s, i) => s.section.toggleAttribute('data-held', i === held));
        if (held >= 0) {
          // Arrival is one-way: a scene the light has written stays written when the reader scrolls back.
          scenes[held].section.setAttribute('data-arrived', '');
          loadShots(scenes[held].section);
          loadShots(scenes[held + 1]?.section);
        }
      }
      f.active.forEach((a, i) => {
        if (a === shown[i]) return;
        shown[i] = a;
        showPart(scenes[i], a, feather, !reduced);
      });
      const p = reduced ? 1 : f.push;
      if (Math.abs(p - push) > 1e-4) {
        push = p;
        camera.setPush(p);
      }
    };

    const measure = () => {
      // First, or a page that has just changed length would show, and light, whatever now sits at the old position.
      keepPlace();
      holds = holdsFrom(el);
      feather = parseFloat(getComputedStyle(el).getPropertyValue('--feather')) || 0;
      prev = prev.map((a, i) => Math.min(a, (holds[i]?.parts ?? 1) - 1));
      scenes.forEach((s) => s.body.style.setProperty('--rail-h', `${s.rail.offsetHeight}px`));
      shown = scenes.map(() => -2);
      held = -2;
      update();
    };

    // The wipe has finished: its mask can come off (see "Written" in landing.css).
    const onWritten = (e: TransitionEvent) => {
      const text = e.target as Element;
      if (text.classList.contains('scene__text') && e.propertyName.includes('mask')) text.closest('[data-point]')?.setAttribute('data-written', '');
    };

    /** Where a key is taking the page, until it is there. */
    let heading = -1;
    const go = (y: number, immediate: boolean) => {
      heading = y;
      const onComplete = () => {
        heading = -1;
      };
      if (lenis) lenis.scrollTo(y, { immediate, force: true, onComplete });
      else window.scrollTo({ top: y, behavior: 'instant' });
    };

    /** The scene and part `target` is in, and whether that part is the one its scene shows. */
    const spotOf = (target: Element | null | undefined) => {
      const part = target?.closest?.<HTMLElement>('.scene__part');
      const i = part ? scenes.findIndex((s) => s.section.contains(part)) : -1;
      if (!target || !part || !holds[i]) return null;
      const row = Math.max(0, scenes[i].rows.findIndex((r) => r.contains(target)));
      const k = scenes[i].slots.indexOf(Number(part.dataset.slot)) + row;
      return { i, k, shows: k === shown[i] };
    };

    // Keyboard users: focusing a link in a part (or a step of the list) that is not showing scrolls it in, and so does
    // focusing one in a scene the light has not reached yet. A mouse press focuses too, but only what already shows.
    const onFocus = (e: FocusEvent) => {
      const at = spotOf(e.target as Element);
      if (!at || (at.shows && (at.i === held || !(e.target as Element).matches(':focus-visible')))) return;
      go(partScrollY(holds[at.i], at.k), true);
    };

    // Find in page: the browser cannot scroll to a match in a part that is not showing, but it selects the match when its
    // find bar closes, so that brings the part in. Text selected by hand is always text that shows.
    const onSelect = () => {
      const selection = document.getSelection();
      if (!selection || selection.isCollapsed) return;
      const node = selection.anchorNode;
      const at = spotOf(node instanceof Element ? node : node?.parentElement);
      if (!at || (at.shows && scenes[at.i].section.hasAttribute('data-arrived'))) return;
      go(partScrollY(holds[at.i], at.k), true);
    };

    // Space and Page Down show the next part, and back. The browser moves by most of a screen, which is more than a part
    // lasts, so some parts would never come to rest. The wheel, touch and the arrow keys are left alone.
    const onKey = (e: KeyboardEvent) => {
      const space = e.key === ' ';
      const dir = e.key === 'PageDown' || (space && !e.shiftKey) ? 1 : e.key === 'PageUp' || space ? -1 : 0;
      if (!dir || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as Element).closest(space ? PRESSED : FIELDS)) return;
      const y = pageStop(window.scrollY, dir, holds, shown);
      if (y === null) return;
      e.preventDefault();
      // Already on the way: a second press must not start the flight over, and a key held down waits for each part to
      // arrive, or it would run through the whole page.
      if (lenis?.isScrolling === 'smooth' && (e.repeat || y === heading)) return;
      go(y, reduced);
    };

    /** The landing itself has a new shape: show it as it is now, with nothing on its way there. */
    const relayout = () => {
      measure();
      finishMoves(el);
    };

    let live = true;
    relayout();
    const stopScroll = onPageScroll(update, measure);
    // A step's examples change its text block's height without resizing the landing: that glide is the reader's, and stays.
    const ro = new ResizeObserver((entries) => (entries.some((e) => e.target === el) ? relayout() : measure()));
    ro.observe(el);
    scenes.forEach((s) => ro.observe(s.body));
    document.fonts?.ready.then(() => live && measure(), () => {});
    el.addEventListener('focusin', onFocus);
    window.addEventListener('keydown', onKey);
    document.addEventListener('selectionchange', onSelect);
    el.addEventListener('transitionend', onWritten);
    return () => {
      live = false;
      stopScroll();
      ro.disconnect();
      el.removeEventListener('focusin', onFocus);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('selectionchange', onSelect);
      el.removeEventListener('transitionend', onWritten);
      scenes.forEach((s) => s.section.removeAttribute('data-held'));
      camera.setPush(1);
    };
  }, [root, motion, reduced, breaks, keepPlace, lenis]);
}

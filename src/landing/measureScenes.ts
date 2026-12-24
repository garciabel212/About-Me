import type { Span } from '@/flight/flightTarget';
import type { Node } from './lightCurve';
import { holdSpan } from './scenes';

/** A scene as the light sees it, in landing coordinates. */
export interface SceneBox {
  top: number;
  height: number;
  /** Where the entry node shows when the scene starts holding (the light arrives here). */
  entry: Node;
  /** Where the exit node shows when the scene stops holding (the light leaves from here). */
  exit: Node;
}

/**
 * Where a point is on screen, as a span around a line `line` px down the window: the span covers the line exactly while
 * the scene holds, or, with everything stacked, while the section itself crosses it.
 */
export function pointSpan(section: Element, held: boolean, line: number): Span {
  const { top, bottom } = section.getBoundingClientRect();
  const stage = held ? section.querySelector<HTMLElement>('.scene__stage') : null;
  return stage ? holdSpan({ top, bottom }, stage.offsetHeight, line) : { top, bottom };
}

type Offsets = { offsetTop: number; offsetLeft: number; offsetParent: Element | null };

/**
 * Layout offset of `el` inside `ancestor`: an offsetTop/Left chain, so transforms (the camera sway) never count.
 * The ancestor must be positioned, or the chain skips it and would silently count from the top of the page.
 */
export function offsetWithin(el: HTMLElement, ancestor: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let node: Offsets | null = el;
  while (node && node !== (ancestor as unknown as Offsets)) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as Offsets | null;
  }
  // Loud while developing; for a visitor, a light a little out of place beats a page that is gone.
  if (!node && import.meta.env.DEV) throw new Error('offsetWithin: the ancestor is not positioned (or not an ancestor)');
  return { x, y };
}

function nodeIn(stage: HTMLElement, node: HTMLElement): { x: number; y: number } {
  const o = offsetWithin(node, stage);
  return { x: o.x + node.offsetWidth / 2, y: o.y + node.offsetHeight / 2 };
}

/**
 * Every scene's light nodes. Measured from layout offsets inside the stage rather than from screen rects,
 * because a held stage is sticky: its screen position depends on the scroll, while these do not. A scene stops
 * holding when its bottom meets the stage's, so the stage's own height sets that, not the window's (on phones the
 * two differ once the address bar hides). With `held` false (motion off) the stage sits in normal flow, so the
 * exit is simply where the text ends.
 */
export function measureScenes(root: HTMLElement, held: boolean): SceneBox[] {
  const r = root.getBoundingClientRect();
  return [...root.querySelectorAll<HTMLElement>('[data-point]')].flatMap((s) => {
    const stage = s.querySelector<HTMLElement>('.scene__stage');
    const entryNode = s.querySelector<HTMLElement>('[data-node="true"]');
    const exitNode = s.querySelector<HTMLElement>('[data-node="exit"]');
    if (!stage || !entryNode || !exitNode) return [];
    const b = s.getBoundingClientRect();
    const top = b.top - r.top;
    const left = b.left - r.left;
    const height = s.offsetHeight;
    const e = nodeIn(stage, entryNode);
    const x = nodeIn(stage, exitNode);
    return [{
      top,
      height,
      entry: { x: left + e.x, y: top + e.y },
      exit: { x: left + x.x, y: top + (held ? Math.max(0, height - stage.offsetHeight) : 0) + x.y, exit: true },
    }];
  });
}

/**
 * The light's flights: from each scene's exit to the next scene's entry. Opposite sides sweep across the film on
 * their own; two scenes on the same side (Beach to Sunset, and every flight on a phone) would be a straight drop,
 * so those bow out toward the middle of the screen (`width`) and back.
 */
export function gapNodes(boxes: SceneBox[], width = 0): Node[][] {
  return boxes.slice(1).map((next, i) => {
    const from = boxes[i].exit;
    const to = next.entry;
    if (Math.abs(to.x - from.x) >= width * 0.2) return [from, to];
    const x = (from.x + to.x) / 2;
    return [from, { x: x + (x < width / 2 ? 1 : -1) * width * 0.2, y: (from.y + to.y) / 2 }, to];
  });
}

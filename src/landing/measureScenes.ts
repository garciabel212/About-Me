import type { Node } from './lightCurve';

/** A scene as the light sees it, in landing coordinates. */
export interface SceneBox {
  top: number;
  height: number;
  /** Where the entry node shows when the scene starts holding (the light arrives here). */
  entry: Node;
  /** Where the exit node shows when the scene stops holding (the light leaves from here). */
  exit: Node;
}

type Offsets = { offsetTop: number; offsetLeft: number; offsetParent: Element | null };

/** Layout offset of `el` inside `ancestor`: an offsetTop/Left chain, so transforms (the camera sway) never count. */
export function offsetWithin(el: HTMLElement, ancestor: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let node: Offsets | null = el;
  while (node && node !== (ancestor as unknown as Offsets)) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as Offsets | null;
  }
  return { x, y };
}

function nodeIn(stage: HTMLElement, node: HTMLElement): { x: number; y: number } {
  const o = offsetWithin(node, stage);
  return { x: o.x + node.offsetWidth / 2, y: o.y + node.offsetHeight / 2 };
}

/**
 * Every scene's light nodes. Measured from layout offsets inside the stage rather than from screen rects,
 * because a held stage is sticky: its screen position depends on the scroll, while these do not. With
 * `held` false (motion off) the stage sits in normal flow, so the exit is simply where the text ends.
 */
export function measureScenes(root: HTMLElement, vh: number, held: boolean): SceneBox[] {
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
      exit: { x: left + x.x, y: top + (held ? Math.max(0, height - vh) : 0) + x.y, exit: true },
    }];
  });
}

/** The light's flights: from each scene's exit to the next scene's entry. */
export function gapNodes(boxes: SceneBox[]): [Node, Node][] {
  return boxes.slice(1).map((b, i) => [boxes[i].exit, b.entry]);
}

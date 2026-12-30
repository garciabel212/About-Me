import type { Point, Role, WorkItem } from './points';

export type PartContent =
  | { kind: 'intro' }
  | { kind: 'role'; role: Role }
  | { kind: 'responsibilities'; role: Role }
  /** `single`: the step rolls as its own part, instead of lighting up in the shared list. */
  | { kind: 'step'; index: number; single?: boolean }
  | { kind: 'tools' }
  | { kind: 'project'; item: WorkItem }
  | { kind: 'story'; item: WorkItem }
  | { kind: 'contact' }
  | { kind: 'about' };

/** One screen of a scene: the parts of a point take turns in the stop's open text zone. */
export interface Part {
  /** Unique within the page: what it shows, e.g. "brickell:1.0". Text that is still there after a new split keeps its element. */
  id: string;
  /** Which part this is however it is split, e.g. "brickell:1": what its breaks are stored under. */
  key: string;
  /** Hash ids that land on this part (the role deep links). */
  anchors: string[];
  /** Parts with the same slot share one rolled block (Expertise's five steps). */
  slot: number;
  content: PartContent;
  /** The blocks of the content shown here, from `from` up to (not including) `to`: all of them unless it was split. */
  from: number;
  to: number;
}

/** Where the parts too tall for this screen are split: the first block of each of their pages, by part key. */
export type Breaks = Readonly<Record<string, readonly number[]>>;

/** Every part whole: what is measured first, and what is shown when scenes do not hold. */
export const UNSPLIT: Breaks = {};

/** Where a part starts: a step is its own number, anything else its first block. */
export const startOf = (part: Pick<Part, 'content' | 'from'>): number => (part.content.kind === 'step' ? part.content.index : part.from);

type Subject = { content: PartContent; anchors?: string[] } | { steps: number };

/** What a point's parts are about, in reading order. Every former "More" section is its own part. */
function subjects(point: Point): Subject[] {
  const b = point.body;
  switch (b.kind) {
    case 'intro':
      return [{ content: { kind: 'intro' } }];
    case 'experience':
      return b.roles.flatMap((role): Subject[] => [
        { content: { kind: 'role', role }, anchors: [`exp-${role.id}`] },
        // Only roles with résumé responsibilities (DLSG today) get that part.
        ...(role.details.length > 0 ? [{ content: { kind: 'responsibilities' as const, role } }] : []),
      ]);
    case 'expertise':
      return [{ steps: b.steps.length }, { content: { kind: 'tools' } }];
    case 'work':
      return b.items.flatMap((item): Subject[] => [{ content: { kind: 'project', item } }, { content: { kind: 'story', item } }]);
    case 'connect':
      return [{ content: { kind: 'contact' } }, { content: { kind: 'about' } }];
  }
}

/**
 * The parts of a point, in reading order. A part too tall for the screen comes back as several, each with some of its
 * blocks (`breaks`, measured by useFit): text is split, never shrunk. The Expertise list, when it does not fit, rolls
 * one step at a time instead of lighting up in place.
 */
export function partsFor(point: Point, breaks: Breaks = UNSPLIT): Part[] {
  const parts: Part[] = [];
  let slot = -1;
  subjects(point).forEach((subject, n) => {
    const key = `${point.id}:${n}`;
    const add = (content: PartContent, from = 0, to = Infinity, anchors: string[] = []) =>
      parts.push({ id: `${key}.${startOf({ content, from })}`, key, anchors, slot, content, from, to });
    if ('steps' in subject) {
      const single = key in breaks;
      if (!single) slot += 1;
      for (let index = 0; index < subject.steps; index += 1) {
        if (single) slot += 1;
        add(single ? { kind: 'step', index, single } : { kind: 'step', index });
      }
      return;
    }
    const pages = breaks[key] ?? [0];
    pages.forEach((from, i) => {
      slot += 1;
      add(subject.content, from, pages[i + 1], i === 0 ? subject.anchors : []);
    });
  });
  return parts;
}

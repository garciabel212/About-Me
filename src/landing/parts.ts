import type { Point, Role, WorkItem } from './points';

/** Short or narrow screens, where a long part splits in two so every part still fits one screen. */
export const COMPACT_QUERY = '(max-width: 767px), (max-height: 700px)';

export type PartContent =
  | { kind: 'intro' }
  | { kind: 'role'; role: Role; half?: 1 | 2 }
  /** Résumé lines `from` to `to` (exclusive): six long lines never fit one screen. */
  | { kind: 'responsibilities'; role: Role; from: number; to: number }
  /** `single`: the step rolls as its own part (compact screens), instead of lighting up in the shared list. */
  | { kind: 'step'; index: number; single?: boolean }
  | { kind: 'tools'; half?: 1 | 2 }
  | { kind: 'project'; item: WorkItem; half?: 1 | 2 }
  | { kind: 'story'; item: WorkItem; half?: 1 | 2 }
  | { kind: 'contact' }
  | { kind: 'about'; half?: 1 | 2 };

/** One screen of a scene: the parts of a point take turns in the stop's open text zone. */
export interface Part {
  /** Unique within the page, e.g. "brickell-1". */
  id: string;
  /** Hash ids that land on this part (the role deep links). */
  anchors: string[];
  /** Parts with the same slot share one rolled block (Expertise's five steps). */
  slot: number;
  content: PartContent;
}

type Splittable = Extract<PartContent, { half?: 1 | 2 }>;

/**
 * The parts of a point, in reading order. Every former "More" section is its own part, and every part
 * fits one screen (checked by the headless fit probe at five sizes). On compact screens, roles, projects
 * with a screenshot, stories, Tools, and About split into two halves, the responsibilities go two lines a
 * part instead of three, and each Expertise step rolls on its own.
 */
export function partsFor(point: Point, compact: boolean): Part[] {
  const contents: { content: PartContent; anchors?: string[]; shared?: boolean }[] = [];
  const add = (content: PartContent, anchors: string[] = []) => contents.push({ content, anchors });
  const addSplit = (content: Splittable, anchors: string[] = [], split = true) => {
    if (compact && split) {
      add({ ...content, half: 1 } as PartContent, anchors);
      add({ ...content, half: 2 } as PartContent);
    } else add(content, anchors);
  };

  const b = point.body;
  switch (b.kind) {
    case 'intro':
      add({ kind: 'intro' });
      break;
    case 'experience':
      b.roles.forEach((role) => {
        addSplit({ kind: 'role', role }, [`exp-${role.id}`]);
        // Only roles with résumé responsibilities (DLSG today) get those parts.
        const per = compact ? 2 : 3;
        for (let from = 0; from < role.details.length; from += per) {
          add({ kind: 'responsibilities', role, from, to: Math.min(role.details.length, from + per) });
        }
      });
      break;
    case 'expertise':
      b.steps.forEach((_, index) =>
        contents.push(compact ? { content: { kind: 'step', index, single: true } } : { content: { kind: 'step', index }, shared: true }),
      );
      addSplit({ kind: 'tools' });
      break;
    case 'work':
      b.items.forEach((item) => {
        addSplit({ kind: 'project', item }, [], Boolean(item.image));
        addSplit({ kind: 'story', item });
      });
      break;
    case 'connect':
      add({ kind: 'contact' });
      addSplit({ kind: 'about' });
      break;
  }

  let slot = -1;
  return contents.map((c, n) => {
    if (!(c.shared && n > 0 && contents[n - 1].shared)) slot += 1;
    return { id: `${point.id}-${n}`, anchors: c.anchors ?? [], slot, content: c.content };
  });
}

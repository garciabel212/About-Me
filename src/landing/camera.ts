// One writer for the camera: the pointer sway (sway.ts) and the push-in while a scene holds (useScenes.ts)
// both move the film layers, so they share this instead of overwriting each other's transforms.

/** Everything that moves as the film: the frame canvas, its poster, and the building layer drawn over the light. */
export const FILM_SELECTOR = '.film__canvas, .film__poster, .film__front';
/** Everything that moves with the reader's plane: the text and the light. */
export const TEXT_SELECTOR = '.point__body, .light-path';

/** Sway needs a little headroom so the film's edges never show; the push-in multiplies on top. */
export function filmScale(swayOn: boolean, push: number): number {
  return (swayOn ? 1.04 : 1) * push;
}

export interface Camera {
  /** Translations for the film and text planes, or null for no sway. */
  setSway(film: string | null, text: string | null): void;
  setPush(push: number): void;
  reset(): void;
}

const cameras = new WeakMap<HTMLElement, Camera>();

export function cameraFor(root: HTMLElement): Camera {
  const known = cameras.get(root);
  if (known) return known;
  let sway: { film: string; text: string } | null = null;
  let push = 1;
  const nodes = (sel: string) => [...root.querySelectorAll<HTMLElement | SVGElement>(sel)];
  const write = () => {
    const scale = sway || push !== 1 ? filmScale(sway !== null, push).toFixed(4) : '';
    nodes(FILM_SELECTOR).forEach((n) => {
      n.style.translate = sway?.film ?? '';
      n.style.scale = scale;
    });
    nodes(TEXT_SELECTOR).forEach((n) => {
      n.style.translate = sway?.text ?? '';
    });
  };
  const camera: Camera = {
    setSway(film, text) {
      sway = film === null || text === null ? null : { film, text };
      write();
    },
    setPush(p) {
      push = p;
      write();
    },
    reset() {
      sway = null;
      push = 1;
      write();
    },
  };
  cameras.set(root, camera);
  return camera;
}

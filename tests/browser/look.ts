/** A scene that holds on screen while its parts take turns: held while start <= scrollY <= end, in page pixels. */
export interface Scene {
  id: string;
  start: number;
  end: number;
  parts: number;
}

/** What the reader is on. `between`: the film is flying from one scene to the next. */
export interface Reading {
  layout: 'held' | 'between' | 'stacked' | 'read';
  /** The scene, or on the Read page the section. */
  topic: string;
  /** Which part of the scene, however it is split: "brickell:1". */
  part: string;
  text: string;
}

export interface Patience {
  /** How long nothing may change before the page counts as still (ms). */
  quiet?: number;
  /** When to give up waiting (ms). */
  limit?: number;
  /** The fonts are being kept back: do not wait for them. */
  withoutFonts?: boolean;
}

declare global {
  interface Window {
    look: ReturnType<typeof installLook>;
  }
}

/**
 * Runs inside the page, before the site's own scripts, and so may use nothing from outside itself. It only reads and
 * waits: whatever the checks do to the page, they do as a visitor would.
 */
export function installLook() {
  const all = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];
  const frame = () => new Promise<number>((done) => requestAnimationFrame(done));
  const words = (el: Element | null | undefined) => ((el as HTMLElement | null | undefined)?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const headerBottom = () => document.querySelector('header')!.getBoundingClientRect().bottom;

  // Which picture of the film was painted last.
  let film = -1;
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
    const picture = args[0];
    if (this.canvas.className === 'film__canvas' && picture instanceof HTMLImageElement) film = Number(/f(\d+)\.webp$/.exec(picture.src)?.[1] ?? -1);
    (draw as (...a: unknown[]) => void).apply(this, args);
  };

  // The page's last flight: Lenis on its way somewhere, by itself. Page time (ms), or 0.
  const lastFlight = { left: 0, landed: 0 };
  new MutationObserver(() => {
    const flying = document.documentElement.classList.contains('lenis-smooth');
    if (flying && (!lastFlight.left || lastFlight.landed)) Object.assign(lastFlight, { left: performance.now(), landed: 0 });
    else if (!flying && lastFlight.left && !lastFlight.landed) lastFlight.landed = performance.now();
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });

  // Where the page was last told it had scrolled to. A busy browser says so late, and until then the site cannot know.
  let told = 0;
  addEventListener('scroll', () => (told = scrollY), { capture: true, passive: true });

  /** Everything that can still change by itself. What is under way reads differently every time, so it never counts as still. */
  const state = (): Record<string, string> => ({
    'the address': location.hash,
    'the scroll position': String(Math.round(scrollY)),
    'a scroll the site has not heard of': Math.abs(scrollY - told) > 1 ? String(performance.now()) : '',
    'the length of the page': String(document.documentElement.scrollHeight),
    'the scenes': all('[data-point]')
      .map((s) => [s.dataset.parts, s.matches('[data-held]'), s.matches('[data-arrived]'), all('[data-on]', s).length, ...all('.scene__part', s).map((p) => `${p.dataset.part}${p.dataset.state}`)].join())
      .join('|'),
    'a flight': document.documentElement.classList.contains('lenis-smooth') ? String(performance.now()) : '',
    // Once the film is in, the site measures itself again, and puts back a reader who is scrolling at that moment.
    'the loading of the film': document.readyState === 'complete' ? '' : String(performance.now()),
    // The page left behind stays in the document until it has faded out.
    'a change of page': all('main').length > 1 ? String(performance.now()) : '',
    'the fonts': document.fonts.status === 'loaded' ? '' : String(performance.now()),
  });

  /**
   * Wait until nothing has changed for `quiet` ms. The default is longer than the page's own delays: it measures itself
   * again 200 ms after a resize, and learns its new length 250 ms late. A slow computer gets longer, not less certain:
   * however long a frame took, it counts for 25 ms at most.
   */
  async function still({ quiet = 350, limit = 20_000, withoutFonts = false }: Patience = {}): Promise<void> {
    const begun = performance.now();
    const changed: Record<string, number> = {};
    // Safari and Firefox do not call a page loaded while a font of it is missing.
    const look = () => (withoutFonts ? { ...state(), 'the fonts': '', 'the loading of the film': '' } : state());
    let was = look();
    let last = begun;
    let calm = 0;
    while (calm < quiet) {
      await frame();
      const now = performance.now();
      const is = look();
      const moved = Object.keys(is).filter((k) => is[k] !== was[k]);
      moved.forEach((k) => (changed[k] = now));
      calm = moved.length ? 0 : calm + Math.min(now - last, 25);
      was = is;
      last = now;
      if (now - begun > limit) {
        const culprits = Object.keys(changed).filter((k) => now - changed[k] < 1000);
        throw new Error(`the page did not come to rest in ${limit / 1000} s: ${culprits.join(', ') || 'something'} kept changing`);
      }
    }
  }

  /** Scroll the way a reader does, a window at a time at most: the page has to follow all the way, not only to know where it ends. */
  async function scroll(y: number): Promise<void> {
    const step = innerHeight;
    const end = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
    for (let at = scrollY; at !== end; ) {
      at += Math.max(-step, Math.min(step, end - at));
      window.scrollTo({ top: at, behavior: 'instant' });
      await frame();
    }
  }

  /** What is on its way somewhere, or is there already but not shown so: a busy Safari is late with the end of a move. */
  const running = () =>
    document.getAnimations().filter((a) => {
      const { endTime, fill } = a.effect!.getComputedTiming();
      // Once its end is shown a move is no longer listed, unless it holds the page in that state.
      return Number.isFinite(endTime) && (a.playState === 'running' || (a.playState === 'finished' && !/forwards|both/.test(fill!)));
    });

  /** Bring every animation to its end, instead of waiting it out: the same resting state a reader sees, sooner. */
  async function finish(): Promise<void> {
    for (let moves = running(); moves.length; moves = running()) {
      moves.forEach((a) => a.finish());
      // Whatever waited for them (the light's wipe takes its mask off) goes next.
      await frame();
      await frame();
    }
    // Safari shows the end of a move one frame after it has dropped it from the list.
    await frame();
  }

  const scenes = (): Scene[] =>
    all('[data-point]').map((s) => {
      const start = s.getBoundingClientRect().top + scrollY;
      return { id: s.dataset.point!, start, end: start + s.offsetHeight - s.querySelector<HTMLElement>('.scene__stage')!.offsetHeight, parts: Number(s.dataset.parts) };
    });

  function reading(): Reading {
    const held = document.querySelector<HTMLElement>('[data-held]');
    if (held) {
      const part = held.querySelector<HTMLElement>('.scene__part[data-state="active"]')!;
      const step = held.matches('[data-list]') ? part.querySelector('.point-steps__step[data-on]') : null;
      return { layout: 'held', topic: held.dataset.point!, part: part.dataset.part!, text: words(step ?? part) };
    }
    const stacked = Boolean(document.querySelector('.landing--still'));
    if (document.querySelector('.landing') && !stacked) return { layout: 'between', topic: '', part: '', text: '' };
    // Everything is on one long page: the last thing that starts above the middle of the window.
    const onScreen = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return r.height > 0 && r.bottom > 70 && r.top < innerHeight - 20;
    };
    const spots = all(stacked ? '.scene__part .point-steps__step, .scene__part [data-block]' : 'main section[id] :is(h2, h3, p)').filter(onScreen);
    const at = spots.filter((el) => el.getBoundingClientRect().top <= innerHeight * 0.42).at(-1) ?? spots[0];
    return {
      layout: stacked ? 'stacked' : 'read',
      topic: at?.closest<HTMLElement>('[data-point]')?.dataset.point ?? at?.closest('section[id]')?.id ?? '',
      part: at?.closest<HTMLElement>('.scene__part')?.dataset.part ?? '',
      text: words(at),
    };
  }

  /** Why the reader cannot see this link or line, in words; '' when they can. `box`: where on the screen it is. */
  function hidden(el: Element, box = el.getBoundingClientRect()): string {
    const scene = el.closest('.landing:not(.landing--still) [data-point]');
    let [top, bottom] = [headerBottom(), innerHeight];
    if (scene) {
      if (!scene.matches('[data-arrived]')) return 'its scene is not written yet';
      if (el.closest('.scene__part:not([data-state="active"])')) return 'another part of its scene is showing';
      if (el.closest('.point-steps__step:not([data-on])')) return 'another step is showing';
      if (el.closest('.scene__part')) {
        const parts = scene.querySelector('.scene__parts')!.getBoundingClientRect();
        [top, bottom] = [Math.max(top, parts.top), Math.min(bottom, parts.bottom)];
      }
    }
    if (box.top < top - 1) return `it is cut off at the top by ${Math.round(top - box.top)}px`;
    if (box.bottom > bottom + 1) return `it is cut off at the bottom by ${Math.round(box.bottom - bottom)}px`;
    return '';
  }

  /** Why Expertise's step being read does not show its examples, in words; '' when it does. */
  function step(): string {
    const part = document.querySelector('[data-point="downtown"] .scene__part[data-state="active"]')!;
    const lit = part.querySelector('.point-steps__step[data-on]');
    const examples = lit?.querySelector<HTMLElement>('.point-steps__detail');
    if (!part.querySelector('.point-steps__step')) return ''; // past the steps, at the tools
    if (!lit || !examples) return `no step is lit, though "${words(part.querySelector('h3'))}" is on screen`;
    const { opacity, position } = getComputedStyle(examples);
    return opacity === '1' && position === 'static' && examples.offsetHeight > 20 ? '' : `"${words(lit.querySelector('h3'))}" shows no examples`;
  }

  /** How many parts of the scene on screen can be seen at once. */
  const drawn = () =>
    all('[data-held] .scene__part').filter((part) => {
      const { opacity, transform } = getComputedStyle(part);
      return Number(opacity) > 0.25 && Math.abs(new DOMMatrix(transform).m42) < part.offsetHeight * 0.9;
    }).length;

  /** What is on its way somewhere on the landing: "scene__part.transform", "point-steps__step.step-glide". */
  const moving = () => [
    ...new Set(
      running().flatMap((a) => {
        const { target, pseudoElement } = a.effect as KeyframeEffect;
        if (!target?.closest('.landing')) return [];
        const name = (a as CSSTransition).transitionProperty ?? (a as CSSAnimation).animationName ?? a.id;
        return [`${target.classList[0]}${pseudoElement ?? ''}.${name}`];
      }),
    ),
  ];

  /** Go to a scroll position and watch for the motion that must play there, given as patterns by name. Returns the names of what never did. */
  async function unseen(y: number, wanted: Record<string, string>, limit = 3000): Promise<string[]> {
    const missing = new Set(Object.keys(wanted));
    window.scrollTo({ top: y, behavior: 'instant' });
    for (const begun = performance.now(); missing.size && performance.now() - begun < limit; ) {
      await frame();
      const now = moving();
      missing.forEach((name) => now.some((m) => new RegExp(wanted[name]).test(m)) && missing.delete(name));
    }
    return [...missing];
  }

  return { all, words, frame, still, scroll, finish, scenes, reading, hidden, step, drawn, moving, unseen, headerBottom, lastFlight, film: () => film };
}

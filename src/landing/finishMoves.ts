const ROLLS = ['scene__part', 'point-steps__step', 'point-steps__detail'];
const RAIL = ['scene__head', 'scene__lit', 'scene__mark'];
/** A scene of one part has nothing to roll: while the light writes it, what moves on its rail is the light arriving. */
const ARRIVING = '[data-parts="1"][data-arrived]:not([data-written])';

/**
 * The page has just been laid out anew (a turned phone, a resized window, motion switched on or off). Rolls and glides
 * are for the reader's own scrolling: after a change of layout everything is simply where it belongs, or every part of a
 * scene would cross the screen at once on its way there. The light's arrival is left to finish.
 */
export function finishMoves(root: Element): void {
  root.getAnimations({ subtree: true }).forEach((a) => {
    const el = (a.effect as KeyframeEffect | null)?.target;
    if (!el) return;
    const is = (names: string[]) => names.some((n) => el.classList.contains(n));
    const rail = is(RAIL) && !el.closest(ARRIVING);
    const backing = is(['point__body']) && (a as CSSTransition).transitionProperty === 'transform';
    if (is(ROLLS) || rail || backing) a.finish();
  });
}

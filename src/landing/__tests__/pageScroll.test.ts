import { beforeEach, describe, expect, it, vi } from 'vitest';
import { onPageScroll } from '../pageScroll';

const { create, kill } = vi.hoisted(() => {
  const end = vi.fn();
  return { kill: end, create: vi.fn<(options: Record<string, unknown>) => { kill: () => void }>(() => ({ kill: end })) };
});
vi.mock('gsap', () => ({ gsap: { registerPlugin: () => {} } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { create } }));

describe('onPageScroll', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps reporting however long the page becomes: its end is not worked out from the page (that once stopped the film a stop early)', () => {
    onPageScroll(() => {});
    const { start, end } = create.mock.calls[0][0];
    expect(start).toBe(0);
    expect(end).toBeGreaterThan(1_000_000);
  });

  it('runs the same function when the page is measured again, unless given another', () => {
    const update = vi.fn();
    const measure = vi.fn();
    onPageScroll(update);
    onPageScroll(update, measure);
    expect(create.mock.calls.map(([o]) => [o.onUpdate, o.onRefresh])).toEqual([[update, update], [update, measure]]);
  });

  it('stops when told to', () => {
    onPageScroll(() => {})();
    expect(kill).toHaveBeenCalledOnce();
  });
});

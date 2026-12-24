import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveHomeReturn, takeHomeReturn } from '../homeReturn';

describe('coming back to Home from a case study', () => {
  const page = { scrollY: 5285.4, history: { scrollRestoration: 'auto' } };

  beforeEach(() => {
    const store = new Map<string, string>();
    page.history.scrollRestoration = 'auto';
    vi.stubGlobal('window', page);
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('returns to the saved place once, and only in the same mode', () => {
    saveHomeReturn('cinematic');
    expect(takeHomeReturn('cinematic')).toBe(5285);
    expect(takeHomeReturn('cinematic')).toBeNull();
    saveHomeReturn('cinematic');
    expect(takeHomeReturn('read')).toBeNull();
  });

  it('keeps the browser from restoring its own position as well, only until the reader is back', () => {
    saveHomeReturn('cinematic');
    expect(page.history.scrollRestoration).toBe('manual');
    takeHomeReturn('cinematic');
    expect(page.history.scrollRestoration).toBe('auto');
  });

  it('leaves it to the browser when the place cannot be saved', () => {
    vi.stubGlobal('sessionStorage', { setItem: () => { throw new Error('storage is full'); } });
    saveHomeReturn('cinematic');
    expect(page.history.scrollRestoration).toBe('auto');
  });
});

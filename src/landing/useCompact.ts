import { useEffect, useState } from 'react';
import { COMPACT_QUERY } from './parts';

/** Whether a media query matches, kept current. Off when there is no window (server render, tests). */
export function useMatches(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const list = window.matchMedia(query);
    const onChange = () => setMatches(list.matches);
    onChange();
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** Short or narrow screens, where long parts split in two (parts.ts). */
export function useCompact(): boolean {
  return useMatches(COMPACT_QUERY);
}

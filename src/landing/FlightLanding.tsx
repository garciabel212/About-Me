import { Fragment, useRef } from 'react';
import { AI_DISCLOSURE } from '@/flight/disclosure';
import Film from './Film';
import LightPath from './LightPath';
import PointSection from './Point';
import { points } from './points';
import { useCameraSway } from './sway';
import { useCompact, useMatches } from './useCompact';
import { useScenes } from './useScenes';
import './landing.css';

const POINT_IDS = points.map((p) => p.id);

/**
 * The Cinematic landing: the flight plays full-screen behind six held scenes laid
 * out in a zig-zag. Each scene's parts take turns in the stop's open sky or water,
 * and one light joins the scenes, writing each one as it arrives.
 */
export default function FlightLanding({ motion }: { motion: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const compact = useCompact();
  const reduced = useMatches('(prefers-reduced-motion: reduce)');
  useCameraSway(root, motion);
  useScenes(root, { motion, reduced, compact });
  // Rendered, not set later: scene text is hidden for the light to write from the very first paint (no flash).
  const arrive = motion ? (reduced ? 'fade' : 'on') : undefined;
  return (
    <div ref={root} className={`landing${motion ? '' : ' landing--still'}`} data-arrive={arrive}>
      <Film motion={motion} pointIds={POINT_IDS} />
      <div className="landing__veil" aria-hidden="true" />
      <LightPath motion={motion} />
      {points.map((p, i) => (
        <Fragment key={p.id}>
          {i > 0 && <div className="landing__gap" aria-hidden="true" />}
          <PointSection point={p} compact={compact} />
        </Fragment>
      ))}
      <div className="landing__veil--bottom" aria-hidden="true" />
      <p className="landing__disclosure">{AI_DISCLOSURE}</p>
    </div>
  );
}

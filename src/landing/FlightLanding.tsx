import { Fragment, useRef } from 'react';
import { AI_DISCLOSURE } from '@/flight/disclosure';
import Film from './Film';
import LightPath from './LightPath';
import PointSection from './Point';
import { UNSPLIT } from './parts';
import { points } from './points';
import { useCameraSway } from './sway';
import { useFit } from './useFit';
import { useKeepPlace } from './useKeepPlace';
import { useMatches } from './useMatches';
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
  const reduced = useMatches('(prefers-reduced-motion: reduce)');
  const { breaks, holds } = useFit(root, motion);
  // A screen too short to hold a scene (a phone on its side) gets the still layout: everything simply scrolls.
  const moving = motion && holds;
  const split = moving ? breaks : UNSPLIT;
  const keepPlace = useKeepPlace(root, moving, split);
  useCameraSway(root, moving && !reduced);
  useScenes(root, { motion: moving, reduced, breaks: split, keepPlace });
  // Rendered, not set later: scene text is hidden for the light to write from the very first paint (no flash).
  const arrive = moving ? (reduced ? 'fade' : 'on') : undefined;
  return (
    <div ref={root} className={`landing${moving ? '' : ' landing--still'}`} data-arrive={arrive}>
      <div className="landing__room" aria-hidden="true" />
      <Film motion={moving} pointIds={POINT_IDS} />
      <div className="landing__veil" aria-hidden="true" />
      <LightPath motion={moving} />
      {points.map((p, i) => (
        <Fragment key={p.id}>
          {i > 0 && <div className="landing__gap" aria-hidden="true" />}
          <PointSection point={p} breaks={split} />
        </Fragment>
      ))}
      <div className="landing__veil--bottom" aria-hidden="true" />
      <p className="landing__disclosure">{AI_DISCLOSURE}</p>
    </div>
  );
}

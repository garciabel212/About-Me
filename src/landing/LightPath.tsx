import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { pathD, pointAt, samplePath } from './lightCurve';
import { gapNodes, measureScenes, type SceneBox } from './measureScenes';
import { gapProgress, type Hold } from './scenes';
import { holdsFrom } from './useScenes';

/** The light's drawing area: the landing's own box. Never scrollHeight, which counts the SVG itself and only ever grows. */
export function landingSize(root: HTMLElement): { w: number; h: number } {
  return { w: root.clientWidth, h: root.offsetHeight };
}

/**
 * The light between scenes. While a scene holds, its rail (inside the stage) is the light; in each gap
 * the light flies an S-curve from one scene's exit to the next scene's entry, drawn by scroll and
 * passing behind buildings (the building layer sits above this one). Attributes are written directly:
 * no React render per frame.
 */
export default function LightPath({ motion }: { motion: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const [boxes, setBoxes] = useState<SceneBox[]>([]);
  const [holds, setHolds] = useState<Hold[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const gaps = useMemo(() => gapNodes(boxes, size.w), [boxes, size.w]);
  const samples = useMemo(() => gaps.map((g) => samplePath(g)), [gaps]);

  // Measure the scenes now and whenever the landing changes size (fonts, images, part splits, resize).
  useLayoutEffect(() => {
    const root = svg.current?.parentElement;
    if (!root) return;
    const measure = () => {
      setBoxes(measureScenes(root, motion));
      setHolds(holdsFrom(root));
      setSize(landingSize(root));
    };
    let live = true;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    // A step's examples change a text block's height without resizing the landing.
    root.querySelectorAll('.point__body').forEach((body) => ro.observe(body));
    document.fonts?.ready.then(() => live && measure(), () => {});
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [motion]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = svg.current;
    if (!el || gaps.length === 0) return;
    const groups = [...el.querySelectorAll<SVGGElement>('.light-path__gap')];
    const head = el.querySelector<SVGGElement>('.light-path__head');
    const update = () => {
      let flying = -1;
      let at = 0;
      groups.forEach((g, i) => {
        const t = motion && holds[i] && holds[i + 1] ? gapProgress(window.scrollY, holds[i], holds[i + 1]) : 1;
        g.querySelectorAll('path').forEach((p) => p.setAttribute('stroke-dashoffset', String(1 - t)));
        if (t > 0 && t < 1) {
          flying = i;
          at = t;
        }
      });
      if (!head) return;
      head.toggleAttribute('data-hidden', flying < 0);
      if (flying >= 0) {
        const p = pointAt(samples[flying], at);
        head.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      }
    };
    const trigger = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
    update();
    return () => trigger.kill();
  }, [gaps, samples, holds, motion]);

  return (
    <svg ref={svg} className="light-path" aria-hidden="true" width={size.w} height={size.h} viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}>
      {gaps.length > 0 && (
        <>
          <defs>
            <radialGradient id="light-path-bloom">
              <stop offset="0" stopColor="#eaf6ff" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#4aa8ff" stopOpacity="0.45" />
              <stop offset="1" stopColor="#4aa8ff" stopOpacity="0" />
            </radialGradient>
          </defs>
          {gaps.map((g, i) => {
            const d = pathD(g);
            const off = motion ? 1 : 0;
            return (
              <g key={i} className="light-path__gap">
                <path className="light-path__halo" d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={off} />
                <path className="light-path__glow" d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={off} />
                <path className="light-path__core" d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={off} />
              </g>
            );
          })}
          {motion && (
            <g className="light-path__head" data-hidden="" transform={`translate(${gaps[0][0].x} ${gaps[0][0].y})`}>
              {/* The same star the rails rest on (.scene__head), so it is one light the whole way down. */}
              <circle className="light-path__head-bloom" r={24} />
              <circle className="light-path__head-core" r={5} />
            </g>
          )}
        </>
      )}
    </svg>
  );
}

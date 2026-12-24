import type { CSSProperties } from 'react';
import PartView from './PartView';
import { partsFor, type Breaks } from './parts';
import type { Point } from './points';
import { markStops } from './scenes';

/** Where a part's deep link sits in the scene's scroll track: matches partScrollY in scenes.ts. */
function anchorTop(index: number): string {
  return index === 0 ? '0' : `calc((${index} + 0.15) * var(--part-scroll))`;
}

/**
 * One point of the landing as a held scene: a tall scroll track with a full-screen stage that
 * sticks while the reader moves through the point's parts. The parts take turns in the stop's
 * open text zone (the controller rolls them). The light runs down the rail beside the text, one
 * mark per part, so it is always where the reading is and leaves for the next stop from the end.
 * Anchors keep the old deep links working and land role links on their own part.
 */
export default function PointSection({ point, breaks }: { point: Point; breaks: Breaks }) {
  const parts = partsFor(point, breaks);
  const titleId = `point-${point.id}-title`;
  const b = point.body;
  // One rolled block per slot: Expertise's five steps share the first.
  const slots = parts.filter((p, i) => i === 0 || p.slot !== parts[i - 1].slot);
  const marks = markStops(parts.length, 100);
  return (
    <section
      className={`point point--${point.placement} scene`}
      data-point={point.id}
      data-parts={parts.length}
      data-list={slots.length < parts.length ? '' : undefined}
      style={{ '--parts': parts.length } as CSSProperties}
      tabIndex={-1}
      aria-labelledby={titleId}
    >
      {point.anchors.map((a) => (
        <span key={a} className="point__anchor" id={a} />
      ))}
      {parts.flatMap((p, i) =>
        p.anchors.map((a) => <span key={a} className="scene__anchor" id={a} style={{ top: anchorTop(i) }} />),
      )}
      <div className="scene__stage">
        <div className="point__body">
          <span className="point__node" data-node="true" aria-hidden="true" />
          <div className="scene__text">
            {point.number && (
              <p className="point__label"><span>{point.number} /</span> {point.label}</p>
            )}
            {b.kind === 'intro' ? (
              <h1 id={titleId} className="point__name">{b.name}</h1>
            ) : (
              <h2 id={titleId} className="point__headline">{point.headline}</h2>
            )}
            <div className="scene__parts">
              {slots.map((p) => (
                <div key={p.id} className="scene__part" data-part={p.key} data-slot={p.slot} data-state={p.slot === 0 ? 'active' : 'before'}>
                  <PartView point={point} part={p} />
                </div>
              ))}
            </div>
          </div>
          <span className="scene__rail" aria-hidden="true">
            <i className="scene__track" />
            <i className="scene__lit" />
            {parts.map((p, i) => (
              <i key={p.id} className="scene__mark" data-on={i === 0 ? '' : undefined} style={{ top: `${marks[i].toFixed(2)}%` }} />
            ))}
            <i className="scene__head" />
            <i className="scene__pulse" />
          </span>
          <span className="point__node point__node--exit" data-node="exit" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { contact } from '@/data/content';
import { mailto, profile, resumeUrl } from '@/data/profile';
import type { Part, PartContent } from './parts';
import type { Point } from './points';

const base = import.meta.env.BASE_URL;

/** Every way to reach Jose: closes the Contact part, and again the About part, so the page never ends without them. */
function ContactLinks() {
  return (
    <p className="point__actions">
      <a className="point__primary" href={mailto}>Email me</a>
      <a href={contact.linkedin}>LinkedIn</a>
      <a href={profile.github}>GitHub</a>
      <a href={resumeUrl} download={profile.resumeFile}>Résumé</a>
    </p>
  );
}

/**
 * A part's heading: what it is about, then (smaller, in the same heading) which side of it this part shows. `repeat`:
 * the part before has just named the same thing, which needs saying again only while parts take turns on screen.
 */
function PartHeading({ id, title, note, repeat }: { id: string; title: string; note?: string; repeat?: boolean }) {
  return (
    <h3 id={id}>
      <span className="part-title" data-repeat={repeat ? '' : undefined}>{title}</span>
      {note && <><span className="sr-only">: </span><span className="part-note">{note}</span></>}
    </h3>
  );
}

/**
 * What a part shows. `blocks` are the places it may be split when it is too tall for the screen (useFit measures the
 * elements marked data-block); each page after the first opens by saying `again` what it is about.
 */
interface View {
  id?: string;
  heading?: ReactNode;
  again?: string;
  blocks: ReactNode[];
  /** Wraps the blocks on a page, when they are items of a list or a grid. */
  wrap?: (page: ReactNode) => ReactNode;
}

function viewOf(point: Point, content: Exclude<PartContent, { kind: 'step' }>): View {
  const b = point.body;
  switch (content.kind) {
    case 'intro':
      if (b.kind !== 'intro') break;
      return {
        blocks: [
          <div key="who" data-block="">
            <p className="point__role">{b.role}</p>
            <p className="point__lead">{b.statement}</p>
            <p className="point__actions">
              <a className="point__primary" href={mailto}>Email me</a>
              <a href={resumeUrl} download={profile.resumeFile}>Résumé</a>
            </p>
          </div>,
          <dl key="facts" data-block="" className="point-facts">
            {b.facts.map((f) => (
              <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
            ))}
          </dl>,
        ],
      };
    case 'role': {
      const { role } = content;
      const id = `role-${role.id}`;
      return {
        id,
        heading: <PartHeading id={id} title={role.organization} />,
        again: role.organization,
        blocks: [
          <div key="when" data-block="">
            <p className="role-note__title">{role.title}</p>
            <p className="point__meta">{role.period}. {role.location}</p>
          </div>,
          <p key="summary" data-block="">{role.summary}</p>,
          ...role.contributions.map((c) => (
            <p key={c.label} data-block="" className="role-note__contribution"><strong>{c.label}.</strong> {c.text}</p>
          )),
        ],
      };
    }
    case 'responsibilities': {
      const id = `resp-${content.role.id}`;
      return {
        id,
        heading: <PartHeading id={id} title="Full responsibilities" note={content.role.organization} />,
        again: 'Full responsibilities',
        wrap: (page) => <ul className="role-note__lines">{page}</ul>,
        blocks: content.role.details.map((d) => <li key={d} data-block="">{d}</li>),
      };
    }
    case 'tools':
      if (b.kind !== 'expertise') break;
      return {
        wrap: (page) => <div className="tools">{page}</div>,
        blocks: b.groups.map((g) => (
          <div key={g.name} data-block="" className="tools__group">
            <h3>{g.name}</h3>
            <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        )),
      };
    case 'project': {
      const { item } = content;
      return {
        id: item.id,
        heading: (
          <>
            <PartHeading id={item.id} title={item.title} />
            <p className="point__meta">{item.focus}</p>
          </>
        ),
        again: item.title,
        // The text first, the same for every project, with the screenshot under it where there is one.
        blocks: [
          <div key="what" data-block="">
            <p className="work-note__outcome">{item.outcome}</p>
            <p className="point__meta">{item.status}. {item.statusNote}.</p>
            <Link to={item.href} className="point__link">
              {item.linkLabel}<span className="sr-only">: {item.title}</span>
            </Link>
          </div>,
          item.image && (
            <figure key="shot" data-block="" className="work-note__shot">
              <img src={`${base}${item.image.src}`} alt={item.image.alt} width={item.image.width} height={item.image.height} loading="lazy" decoding="async" />
              <figcaption>{item.image.caption}</figcaption>
            </figure>
          ),
        ].filter(Boolean),
      };
    }
    case 'story': {
      const { item } = content;
      const id = `${item.id}-story`;
      return {
        id,
        heading: <PartHeading id={id} title={item.title} note="The problem and my part" repeat />,
        again: item.title,
        blocks: [
          <p key="problem" data-block="">{item.problem}</p>,
          item.steps && <p key="steps" data-block="" className="work-note__steps">Workflow: {item.steps.join(' → ')}</p>,
          <p key="mine" data-block=""><strong>My part.</strong> {item.contribution}</p>,
        ].filter(Boolean),
      };
    }
    case 'contact':
      if (b.kind !== 'connect') break;
      return {
        blocks: [
          <div key="me" data-block="" className="connect__about">
            <img className="connect__portrait" src={`${base}${b.portrait.src}`} alt={b.portrait.alt} width={120} height={120} loading="lazy" decoding="async" />
            <p>{b.bio[0]}</p>
          </div>,
          <div key="pitch" data-block="">
            <p className="point__lead">{b.body}</p>
            <ContactLinks />
          </div>,
        ],
      };
    case 'about':
      if (b.kind !== 'connect') break;
      return {
        blocks: [
          <div key="bio" data-block="">{b.bio.slice(1).map((p) => <p key={p}>{p}</p>)}</div>,
          <dl key="education" data-block="" className="point-facts">
            <div className="point-facts__wide">
              <dt>Education</dt>
              {b.education.map((e) => <dd key={e.name}><strong>{e.name}</strong> {e.issuer}</dd>)}
            </div>
          </dl>,
          <div key="facts" data-block="">
            <dl className="point-facts">
              <div><dt>Languages</dt><dd>{b.languages}</dd></div>
              <div><dt>Location</dt>{b.details.map((d) => <dd key={d}>{d}</dd>)}</div>
            </dl>
            <ContactLinks />
          </div>,
        ],
      };
  }
  return { blocks: [] };
}

/**
 * Expertise: the five steps as one list (they share a slot) and the controller lights the step being
 * read; or, when the list does not fit the screen, just step `only`, lit, rolling as its own part.
 */
function Steps({ point, only }: { point: Point; only?: number }) {
  if (point.body.kind !== 'expertise') return null;
  const steps = point.body.steps.map((s, i) => ({ s, i })).filter(({ i }) => only === undefined || i === only);
  return (
    // Its own list in each mode: useScenes moves data-on from row to row in the full one, and React would keep a row it
    // had put out, so the first step stood alone with its examples hidden.
    <ol key={only === undefined ? 'all' : 'one'} className="point-steps" start={only === undefined ? undefined : only + 1}>
      {steps.map(({ s, i }) => (
        <li key={s.step} className="point-steps__step" data-on={i === (only ?? 0) ? '' : undefined}>
          <h3>{s.step}</h3>
          <div className="point-steps__detail">
            {[...s.work, ...s.projects].map((p) => (
              <p key={p.text}>{p.text} <Link to={p.href}>{p.source}</Link></p>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** One rolled block of a scene: a part, a page of one, or (Expertise) the steps that share its slot. */
export default function PartView({ point, part }: { point: Point; part: Part }) {
  const { content, from, to } = part;
  if (content.kind === 'step') return <Steps point={point} only={content.single ? content.index : undefined} />;
  const { id, heading, again, blocks, wrap } = viewOf(point, content);
  const page = blocks.slice(from, to);
  const label = id && (from === 0 ? id : `${id}-${from}`);
  return (
    <article aria-labelledby={label}>
      {from === 0 ? heading : again && <p className="point__meta" id={label}>{again}</p>}
      {wrap ? wrap(page) : page}
    </article>
  );
}

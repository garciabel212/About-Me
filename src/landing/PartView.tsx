import { Link } from 'react-router-dom';
import { contact } from '@/data/content';
import { mailto, profile, resumeUrl } from '@/data/profile';
import type { Part, PartContent } from './parts';
import type { Point, Role, WorkItem } from './points';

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

/** A part's heading: what it is about, then (smaller, in the same heading) which side of it this part shows. */
function PartHeading({ id, title, note }: { id: string; title: string; note: string }) {
  return (
    <h3 id={id}>
      {title}<span className="sr-only">: </span><span className="part-note">{note}</span>
    </h3>
  );
}

function RolePart({ role, half }: { role: Role; half?: 1 | 2 }) {
  const head = half !== 2;
  const body = half !== 1;
  return (
    <article className="role-note" aria-labelledby={`role-${role.id}${half === 2 ? '-2' : ''}`}>
      {head ? (
        <>
          <h3 id={`role-${role.id}`}>{role.organization}</h3>
          <p className="role-note__title">{role.title}</p>
          <p className="point__meta">{role.period}. {role.location}</p>
          <p>{role.summary}</p>
        </>
      ) : (
        <p className="point__meta" id={`role-${role.id}-2`}>{role.organization}</p>
      )}
      {body && (
        <ul className="role-note__contributions">
          {role.contributions.map((c) => (
            <li key={c.label}><strong>{c.label}.</strong> {c.text}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

function ResponsibilitiesPart({ role, from, to }: { role: Role; from: number; to: number }) {
  const id = `resp-${role.id}-${from}`;
  return (
    <article className="role-note" aria-labelledby={id}>
      <PartHeading id={id} title="Full responsibilities" note={role.organization} />
      <ul className="role-note__lines">
        {role.details.slice(from, to).map((d) => <li key={d}>{d}</li>)}
      </ul>
    </article>
  );
}

function ProjectPart({ item, half }: { item: WorkItem; half?: 1 | 2 }) {
  const figure = item.image && (
    <figure className="work-note__shot">
      <img src={`${base}${item.image.src}`} alt={item.image.alt} width={item.image.width} height={item.image.height} loading="lazy" decoding="async" />
      <figcaption>{item.image.caption}</figcaption>
    </figure>
  );
  if (half === 2) {
    return (
      <article className="work-note" aria-label={item.title}>
        <p className="point__meta">{item.title}</p>
        {figure}
      </article>
    );
  }
  return (
    <article className="work-note" aria-labelledby={item.id}>
      <h3 id={item.id}>{item.title}</h3>
      <p className="point__meta">{item.focus}</p>
      {half !== 1 && figure}
      <p className="work-note__outcome">{item.outcome}</p>
      <p className="point__meta">{item.status}. {item.statusNote}.</p>
      <Link to={item.href} className="point__link">
        {item.linkLabel}<span className="sr-only">: {item.title}</span>
      </Link>
    </article>
  );
}

function StoryPart({ item, half }: { item: WorkItem; half?: 1 | 2 }) {
  const id = `${item.id}-story${half === 2 ? '-2' : ''}`;
  return (
    <article className="work-note" aria-labelledby={id}>
      <PartHeading id={id} title={item.title} note="The problem and my part" />
      {half !== 2 && <p>{item.problem}</p>}
      {half !== 1 && (
        <>
          {item.steps && <p className="work-note__steps">Workflow: {item.steps.join(' → ')}</p>}
          <p><strong>My part.</strong> {item.contribution}</p>
        </>
      )}
    </article>
  );
}

/**
 * Expertise: the five steps as one list (they share a slot) and the controller lights the step being
 * read; or, on compact screens, just step `only`, lit, rolling as its own part.
 */
function Steps({ point, only }: { point: Point; only?: number }) {
  if (point.body.kind !== 'expertise') return null;
  const steps = point.body.steps.map((s, i) => ({ s, i })).filter(({ i }) => only === undefined || i === only);
  return (
    <ol className="point-steps" start={only === undefined ? undefined : only + 1}>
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

function Content({ point, content }: { point: Point; content: PartContent }) {
  const b = point.body;
  switch (content.kind) {
    case 'intro':
      if (b.kind !== 'intro') return null;
      return (
        <>
          <p className="point__role">{b.role}</p>
          <p className="point__lead">{b.statement}</p>
          <p className="point__actions">
            <a className="point__primary" href={mailto}>Email me</a>
            <a href={resumeUrl} download={profile.resumeFile}>Résumé</a>
          </p>
          <dl className="point-facts">
            {b.facts.map((f) => (
              <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
            ))}
          </dl>
        </>
      );
    case 'role':
      return <RolePart role={content.role} half={content.half} />;
    case 'responsibilities':
      return <ResponsibilitiesPart role={content.role} from={content.from} to={content.to} />;
    case 'step':
      return <Steps point={point} only={content.single ? content.index : undefined} />;
    case 'tools': {
      if (b.kind !== 'expertise') return null;
      const groups = content.half === 1 ? b.groups.slice(0, 2) : content.half === 2 ? b.groups.slice(2) : b.groups;
      return (
        <div className="tools">
          {groups.map((g) => (
            <div key={g.name} className="tools__group">
              <h3>{g.name}</h3>
              <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </div>
      );
    }
    case 'project':
      return <ProjectPart item={content.item} half={content.half} />;
    case 'story':
      return <StoryPart item={content.item} half={content.half} />;
    case 'contact':
      if (b.kind !== 'connect') return null;
      return (
        <>
          <div className="connect__about">
            <img className="connect__portrait" src={`${base}${b.portrait.src}`} alt={b.portrait.alt} width={120} height={120} loading="lazy" decoding="async" />
            <p>{b.bio[0]}</p>
          </div>
          <p className="point__lead">{b.body}</p>
          <ContactLinks />
        </>
      );
    case 'about':
      if (b.kind !== 'connect') return null;
      return (
        <>
          {content.half !== 2 && b.bio.slice(1).map((p) => <p key={p}>{p}</p>)}
          {content.half !== 1 && (
            <>
              <dl className="point-facts">
                <div className="point-facts__wide">
                  <dt>Education</dt>
                  {b.education.map((e) => <dd key={e.name}><strong>{e.name}</strong> {e.issuer}</dd>)}
                </div>
                <div><dt>Languages</dt><dd>{b.languages}</dd></div>
                <div><dt>Location</dt>{b.details.map((d) => <dd key={d}>{d}</dd>)}</div>
              </dl>
              <ContactLinks />
            </>
          )}
        </>
      );
  }
}

/** One rolled block of a scene: a part, or (Expertise) the steps that share its slot. */
export default function PartView({ point, part }: { point: Point; part: Part }) {
  return <Content point={point} content={part.content} />;
}

import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { AI_DISCLOSURE } from '@/flight/disclosure';

afterEach(() => {
  vi.unstubAllGlobals();
});

async function render(motion: boolean) {
  vi.stubGlobal('window', { innerHeight: 900, innerWidth: 1440, matchMedia: () => ({ matches: false }) });
  const { default: FlightLanding } = await import('../FlightLanding');
  return renderToStaticMarkup(
    <MemoryRouter>
      <FlightLanding motion={motion} />
    </MemoryRouter>,
  );
}

describe('FlightLanding', () => {
  it('lays out the film, the light, and six points with gaps where the camera flies', async () => {
    const out = await render(true);
    expect(out).toContain('<div class="landing" data-arrive="on">');
    expect(out).toContain('class="film"');
    expect(out).toContain('class="light-path"');
    expect(out.match(/data-point="/g)).toHaveLength(6);
    expect(out.match(/class="landing__gap"/g)).toHaveLength(5);
  });

  it('lays out six scenes with five gaps where the camera flies', async () => {
    const out = await render(true);
    expect(out.match(/class="point point--[a-z-]+ scene"/g)).toHaveLength(6);
    expect(out.match(/class="landing__gap"/g)).toHaveLength(5);
  });

  it('renders every part whole before the screen is measured', async () => {
    const out = await render(true);
    expect([...out.matchAll(/data-parts="(\d+)"/g)].map((m) => Number(m[1]))).toEqual([1, 3, 6, 4, 4, 2]);
  });

  it('hides scene text for the light to write only while motion is on', async () => {
    expect(await render(true)).toContain('data-arrive="on"');
    expect(await render(false)).not.toContain('data-arrive');
  });

  it('measures the room a scene has from a box the address bar cannot change', async () => {
    expect(await render(true)).toContain('<div class="landing__room" aria-hidden="true"></div>');
  });

  it('marks still mode when motion is off', async () => {
    expect(await render(false)).toContain('<div class="landing landing--still">');
  });

  it('always shows the AI disclosure with the film', async () => {
    expect(await render(true)).toContain(`<p class="landing__disclosure">${AI_DISCLOSURE}</p>`);
  });

  it('draws nothing on the film but the light: no rings, ink, or title block', async () => {
    const out = await render(true);
    for (const gone of ['redline', 'ink--', 'title-block', 'tb-']) expect(out).not.toContain(gone);
  });
});

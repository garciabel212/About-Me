// Framing: how the film is cropped behind each stop's text, so the text sits in open sky or water and never
// runs over the stop's landmark. The film covers the screen, so on squarer screens its sides are cropped; which
// side gives way is decided here.
import type { DrawRect } from '@/flight/crop';
import type { StopId } from '@/flight/flightData';

type Range = readonly [number, number];

/** Where each stop's frame was composed to hold text, as fractions of the frame's width (tools/flight/zones.py). */
export const TEXT_ZONES: Record<StopId, Range> = {
  river: [0.57, 0.96],
  brickell: [0.04, 0.43],
  downtown: [0.305, 0.695],
  bay: [0.57, 0.96],
  beach: [0.04, 0.43],
  sunset: [0.04, 0.43],
};

/**
 * Clear film between the text and the landmark (px). The camera's sway and push-in can close it for a moment; the shade
 * behind the text keeps it readable then.
 */
const PAD = 20;

/**
 * The film's left edge at a stop. Centred, unless that would leave the landmark under the text: then it slides
 * just far enough to put the landmark beside it, and never past the film's own edge. Where the open part is the
 * middle of the frame (Downtown), it is the middle that lines up with the text.
 */
export function focalDx(rect: DrawRect, viewW: number, zone: Range, text: { left: number; right: number }): number {
  const middle = (zone[0] + zone[1]) / 2;
  let dx = rect.dx;
  if (middle < 0.4) dx = Math.max(dx, text.right + PAD - zone[1] * rect.dw);
  else if (middle > 0.6) dx = Math.min(dx, text.left - PAD - zone[0] * rect.dw);
  else dx = (text.left + text.right) / 2 - middle * rect.dw;
  return Math.min(0, Math.max(Math.min(0, viewW - rect.dw), dx));
}

/** A value that is set at each stop and eased between them by the frame on screen. */
export function alongFlight(frame: number, stops: readonly number[], values: readonly number[]): number {
  const next = stops.findIndex((s) => frame < s);
  if (next === 0) return values[0];
  if (next < 0) return values[values.length - 1];
  const t = (frame - stops[next - 1]) / (stops[next] - stops[next - 1]);
  return values[next - 1] + (values[next] - values[next - 1]) * t;
}

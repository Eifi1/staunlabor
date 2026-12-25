/**
 * Light in slices, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/phase_dimmer.py` — what a dimmer lets
 * through of the mains, the light that follows it with a lag, and the resistor
 * of old — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing asks for the light at hundreds of moments while a
 * slider moves. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

export const MAINS_V = 230;
export const MAINS_HZ = 50;
const LAMP_W = 60;
export const FILAMENT_MS = 10.5;
const LIGHT_POWER = 3.4;
export const EDGES = ["leading", "trailing"] as const;
export const ANGLES_DEG: readonly [number, number] = [0, 180];
export const LAGS_MS: readonly [number, number] = [0, 50];
const SEARCH = 180;
const NARROW = 60;

export type Edge = (typeof EDGES)[number];

/** The engine's `Dimmer`: how much of each half wave is blocked, at which end, and the light's lag. */
export interface Dimmer {
  blocked_deg: number;
  edge: Edge;
  lag_ms: number;
}

/** The engine's `DimmerFigures`. */
export interface DimmerFigures {
  on_deg: number;
  off_deg: number;
  dark_ms: number;
  share: number;
  lamp_w: number;
  rms_v: number;
  jump_v: number;
  light: number;
  resistor_w: number;
  ripple: number | null;
}

function check(dimmer: Dimmer): void {
  if (!EDGES.includes(dimmer.edge)) throw new RangeError(`the edge is one of ${EDGES.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the blocked part, degrees,", dimmer.blocked_deg, ANGLES_DEG],
    ["the light's lag, ms,", dimmer.lag_ms, LAGS_MS],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** Where the switch closes and opens, radians of the half wave. */
function windowOf(dimmer: Dimmer): [number, number] {
  const blocked = radians(dimmer.blocked_deg);
  return dimmer.edge === "leading" ? [blocked, Math.PI] : [0, Math.PI - blocked];
}

/** The engine's `light_at`: the light at a phase of the wave, the mean of the uncut wave being 1. */
export function lightAt(dimmer: Dimmer, phaseDeg: number): number {
  const [on, off] = windowOf(dimmer);
  // JavaScript's remainder keeps the sign of a negative phase, Python's does not.
  const phase = radians(((phaseDeg % 180) + 180) % 180);
  if (off <= on) return 0;
  const lag = (2 * Math.PI * MAINS_HZ * dimmer.lag_ms) / 1000;
  if (lag === 0) return on <= phase && phase <= off ? 1 - Math.cos(2 * phase) : 0;
  const driven = (x: number) => 1 - (Math.cos(2 * x) + 2 * lag * Math.sin(2 * x)) / (1 + 4 * lag * lag);
  const fades = (x: number) => Math.exp(-x / lag);
  // The light at the moment the switch closes, which must come back half a wave later.
  const start = (fades(Math.PI - off + on) * (driven(off) - driven(on) * fades(off - on))) / (1 - fades(Math.PI));
  const since = phase >= on ? phase - on : phase - on + Math.PI;
  if (since <= off - on) return driven(on + since) + (start - driven(on)) * fades(since);
  const atOpening = driven(off) + (start - driven(on)) * fades(off - on);
  return atOpening * fades(since - (off - on));
}

/** The highest value of a function that repeats every 180°: the best of a grid, narrowed between its neighbours. */
function highest(f: (x: number) => number): number {
  const step = 180 / SEARCH;
  let best = 0;
  let value = f(0);
  for (let i = 1; i < SEARCH; i += 1) {
    const here = f(i * step);
    if (here > value) {
      best = i * step;
      value = here;
    }
  }
  let low = best - step;
  let high = best + step;
  for (let i = 0; i < NARROW; i += 1) {
    const third = (high - low) / 3;
    if (f(low + third) < f(high - third)) low += third;
    else high -= third;
  }
  return f((low + high) / 2);
}

function rippleOf(dimmer: Dimmer): number | null {
  if (dimmer.blocked_deg === ANGLES_DEG[1]) return null;
  // It goes out at every zero of the voltage.
  if (dimmer.lag_ms === 0) return 1;
  const top = highest((x) => lightAt(dimmer, x));
  const bottom = -highest((x) => -lightAt(dimmer, x));
  return (top - bottom) / (top + bottom);
}

/** The engine's `figures`: everything the page shows of one setting. */
export function figures(dimmer: Dimmer): DimmerFigures {
  check(dimmer);
  const blocked = radians(dimmer.blocked_deg);
  const [on, off] = windowOf(dimmer);
  // Rounding may leave a hair below naught where all is blocked.
  const share = Math.max(0, 1 - blocked / Math.PI + Math.sin(2 * blocked) / (2 * Math.PI));
  const volts = Math.sqrt(share);
  return {
    on_deg: degrees(on),
    off_deg: degrees(off),
    dark_ms: ((1000 / (2 * MAINS_HZ)) * dimmer.blocked_deg) / 180,
    share,
    lamp_w: LAMP_W * share,
    rms_v: MAINS_V * volts,
    jump_v: MAINS_V * Math.sqrt(2) * Math.sin(blocked),
    light: volts ** LIGHT_POWER,
    resistor_w: LAMP_W * volts * (1 - volts),
    ripple: rippleOf(dimmer),
  };
}

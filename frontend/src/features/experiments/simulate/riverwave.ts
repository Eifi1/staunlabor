/**
 * The standing wave in the river, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/river_wave.py`: the water that
 * shoots down a ramp, the river behind it, how fast a step of water runs against the current and where on the ramp it stands; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page moves the wave frame by frame. A change to the model is made in Python first.
 */

const G = 9.80665;
const WATER_KG_M3 = 1000;

export const RAMP_LONG_M = 4;
export const FIRST_M = 0.05;
export const LAST_M = 8;
const STEP_S = 0.02;
const MOST_S = 600;

export const FLOW_M2_S: readonly [number, number] = [1.5, 3];
export const LEVEL_M: readonly [number, number] = [1, 3];
export const RAMP_M: readonly [number, number] = [0.6, 1.2];

/** The engine's `Setup`. */
export interface Setup {
  flow_m2_s: number;
  level_m: number;
  ramp_m: number;
}

/** The engine's `Moment`. */
export interface Moment {
  thin_m: number;
  deep_m: number;
  water_m_s: number;
  wave_m_s: number;
}

/** The engine's `WaveFigures`. */
export interface WaveFigures {
  lowest_m: number;
  highest_m: number;
  stands_m: number | null;
  froude: number | null;
  step_m: number | null;
  power_kw_m: number | null;
}

/** The engine's `Water`. */
interface Water {
  fallen_m: number;
  depth_m: number;
  speed_m_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the flow, m²/s,", s.flow_m2_s, FLOW_M2_S],
    ["the level, m,", s.level_m, LEVEL_M],
    ["the ramp, m,", s.ramp_m, RAMP_M],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function checkPlace(x: number): void {
  if (!(x >= FIRST_M && x <= LAST_M)) {
    throw new Error(`the wave is ${FIRST_M} to ${LAST_M} m from the ramp's upper end`);
  }
}

const criticalM = (flow: number) => (flow ** 2 / G) ** (1 / 3);

const fallenM = (s: Setup, x: number) => s.ramp_m * Math.min(1, Math.max(0, x / RAMP_LONG_M));

/** The shooting and the streaming depth of `h + q²/(2gh²) = E`. */
function depths(flow: number, energyM: number): [number, number] {
  const least = 1.5 * criticalM(flow);
  const energy = Math.max(least, energyM);
  const third = Math.acos(Math.max(-1, 1 - 2 * (least / energy) ** 3)) / 3;
  return [(energy / 3) * (1 + 2 * Math.cos(third - (2 * Math.PI) / 3)), (energy / 3) * (1 + 2 * Math.cos(third))];
}

const thinM = (s: Setup, x: number) => depths(s.flow_m2_s, 1.5 * criticalM(s.flow_m2_s) + fallenM(s, x))[0];

function deepM(s: Setup, x: number): number {
  const below = s.level_m + s.flow_m2_s ** 2 / (2 * G * s.level_m ** 2);
  return depths(s.flow_m2_s, below - s.ramp_m + fallenM(s, x))[1];
}

/** The wave at `x`, metres from the ramp's upper end. */
export function moment(s: Setup, x: number): Moment {
  checkSetup(s);
  checkPlace(x);
  const thin = thinM(s, x);
  const deep = deepM(s, x);
  const wave = Math.sqrt((G * deep * (thin + deep)) / (2 * thin));
  return { thin_m: thin, deep_m: deep, water_m_s: s.flow_m2_s / thin, wave_m_s: wave };
}

function gain(s: Setup, x: number): number {
  const at = moment(s, x);
  return at.wave_m_s - at.water_m_s;
}

const kept = (x: number) => Math.min(LAST_M, Math.max(FIRST_M, x));

/** Where a wave at `x` is `seconds` later. */
export function drift(s: Setup, x: number, seconds: number): number {
  checkPlace(x);
  if (!(seconds >= 0 && seconds <= MOST_S)) throw new Error(`the time is naught to ${MOST_S} s`);
  const steps = Math.ceil(seconds / STEP_S);
  const dt = seconds / steps;
  let place = x;
  for (let i = 0; i < steps; i += 1) {
    const half = kept(place - (gain(s, place) * dt) / 2);
    place = kept(place - gain(s, half) * dt);
  }
  return place;
}

function standsM(s: Setup): number | null {
  let above = FIRST_M;
  let below = RAMP_LONG_M;
  if (gain(s, above) >= 0 || gain(s, below) < 0) return null;
  for (let i = 0; i < 60; i += 1) {
    const middle = (above + below) / 2;
    if (gain(s, middle) < 0) above = middle;
    else below = middle;
  }
  return (above + below) / 2;
}

function levelFor(s: Setup, x: number): number {
  const thin = thinM(s, x);
  const behind = (thin / 2) * (Math.sqrt(1 + (8 * s.flow_m2_s ** 2) / (G * thin ** 3)) - 1);
  const energy = behind + s.flow_m2_s ** 2 / (2 * G * behind ** 2) + s.ramp_m - fallenM(s, x);
  return depths(s.flow_m2_s, energy)[1];
}

export function figures(s: Setup): WaveFigures {
  checkSetup(s);
  const levels = { lowest_m: levelFor(s, RAMP_LONG_M), highest_m: levelFor(s, FIRST_M) };
  const x = standsM(s);
  if (x === null) return { ...levels, stands_m: null, froude: null, step_m: null, power_kw_m: null };
  const at = moment(s, x);
  const step = at.deep_m - at.thin_m;
  const lost = step ** 3 / (4 * at.thin_m * at.deep_m);
  return {
    ...levels,
    stands_m: x,
    froude: at.water_m_s / Math.sqrt(G * at.thin_m),
    step_m: step,
    power_kw_m: (WATER_KG_M3 * G * s.flow_m2_s * lost) / 1000,
  };
}

/** The river at `x`, metres from the ramp's upper end (below naught upstream of it), with the wave at `waveM`. */
export function water(s: Setup, waveM: number, x: number): Water {
  checkSetup(s);
  checkPlace(waveM);
  const drowned = waveM <= FIRST_M && gain(s, FIRST_M) >= 0;
  const depth = drowned || x >= waveM ? deepM(s, x) : thinM(s, x);
  return { fallen_m: fallenM(s, x), depth_m: depth, speed_m_s: s.flow_m2_s / depth };
}

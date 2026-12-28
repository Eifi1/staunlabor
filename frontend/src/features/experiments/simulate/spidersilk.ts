/**
 * The web that swallows an impact, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/orb_web.py` — the silk's
 * curve, the catch pull by pull, where the insect is at any moment and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the insect swings at the screen's pace and the reader turns its mass and speed. Not ported: the exhibit's start, which the page
 * takes from the defaults. A change to the model is made in Python first.
 */

const G = 9.80665;
const FIRST_MPA = 10000;
const MIDDLE_MPA = 1000;
const LAST_MPA = 2087.4;
const EXPONENT = 43.1;
const YIELD = 0.02;
const BEND = 0.17;
export const BREAK = 0.27;
export const LENGTH_M = 0.183;
const TAUT = 0.33e-3 / ((Math.PI / 4) * 3.93e-6 ** 2) / 1e6 / FIRST_MPA;
const LEFT = 0.01;
const PIECES = 48;
export const ON_M = 0.04;
const ON_S = 0.05;

/** The engine's `Setup`. */
export interface Setup {
  mass_mg: number;
  speed_m_s: number;
  threads: number;
  diameter_um: number;
  loss_pct: number;
}

/** The engine's `Pull`: out and back, from `start_s`; the times are those of the way out at `reach·sin φ`. */
interface Pull {
  start_s: number;
  energy_j: number;
  reach_m: number;
  times_s: readonly number[];
}

/** The engine's `Flight`: the whole catch. */
export interface Flight {
  setup: Setup;
  pulls: readonly Pull[];
  torn: boolean;
  end_s: number;
}

/** The engine's `Figures`. */
export interface Figures {
  energy_uj: number;
  capacity_uj: number;
  needed: number;
  holds: boolean;
  strain_pct: number;
  reach_m: number;
  stop_s: number;
  force_mn: number;
  weights: number;
  heat_uj: number;
  after_m_s: number;
  pulls: number;
}

/** The engine's `Moment`. */
export interface Moment {
  offset_m: number;
  speed_m_s: number;
  strain_pct: number;
  motion_uj: number;
  stretch_uj: number;
  heat_uj: number;
  back: boolean;
  torn: boolean;
}

const BOUNDS: readonly (readonly [keyof Setup, number, number])[] = [
  ["mass_mg", 5, 750],
  ["speed_m_s", 0.5, 4],
  ["threads", 1, 4],
  ["diameter_um", 1, 6],
  ["loss_pct", 5, 70],
];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!(s[name] >= lowest && s[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
  if (!Number.isInteger(s.threads)) throw new Error("threads must be a whole number");
}

const AT_YIELD = FIRST_MPA * YIELD - 1;
const AT_BEND = Math.exp(EXPONENT * (BEND - YIELD)) + MIDDLE_MPA * (BEND - YIELD) + AT_YIELD;

/** The dragline's stress on the way out, MPa, up to its break. */
export function stressMpa(strain: number): number {
  if (strain < YIELD) return FIRST_MPA * strain;
  if (strain < BEND) return Math.exp(EXPONENT * (strain - YIELD)) + MIDDLE_MPA * (strain - YIELD) + AT_YIELD;
  return LAST_MPA * (strain - BEND) + AT_BEND;
}

/** The area under the curve up to `strain`, MJ/m³. */
function workMjM3(strain: number): number {
  const first = Math.min(strain, YIELD);
  const middle = Math.max(0, Math.min(strain, BEND) - YIELD);
  const last = Math.max(0, strain - BEND);
  return (
    (FIRST_MPA * first ** 2) / 2 +
    (Math.expm1(EXPONENT * middle) / EXPONENT + (MIDDLE_MPA * middle ** 2) / 2 + AT_YIELD * middle) +
    ((LAST_MPA * last ** 2) / 2 + AT_BEND * last)
  );
}

const strainAt = (offset_m: number) => (1 + TAUT) * Math.hypot(1, (2 * offset_m) / LENGTH_M) - 1;
const offsetAt = (strain: number) => (LENGTH_M / 2) * Math.sqrt(Math.max(0, ((1 + strain) / (1 + TAUT)) ** 2 - 1));
const areaM2 = (s: Setup) => ((s.threads * Math.PI) / 4) * (s.diameter_um * 1e-6) ** 2;

/** The work done on the struck threads from the taut web on, J; their silk is that of the length they would have slack. */
const storedJ = (s: Setup, strain: number) =>
  ((1e6 * areaM2(s) * LENGTH_M) / (1 + TAUT)) * (workMjM3(strain) - workMjM3(TAUT));

/** The stretch at which the threads have taken up `energy_j`, halved down to. */
function farthest(s: Setup, energy_j: number): number {
  let low = TAUT;
  let high = BREAK;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (storedJ(s, middle) < energy_j) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** When the insect is at `reach·sin φ` on its way out. */
function timesOf(s: Setup, energy_j: number, reach_m: number): readonly number[] {
  const times = [0];
  const step = Math.PI / 2 / PIECES;
  for (let i = 0; i < PIECES; i++) {
    const phase = (i + 0.5) * step;
    const left = energy_j - storedJ(s, strainAt(reach_m * Math.sin(phase)));
    times.push(times[i] + (reach_m * Math.cos(phase) * step) / Math.sqrt((2 * left) / (s.mass_mg * 1e-6)));
  }
  return times;
}

/** The catch from the touch on, pull by pull. */
export function flight(s: Setup): Flight {
  checkSetup(s);
  const energy = (s.mass_mg * 1e-6 * s.speed_m_s ** 2) / 2;
  const spare = energy - storedJ(s, BREAK);
  if (spare > 0) {
    const reach_m = offsetAt(BREAK);
    const times_s = timesOf(s, energy, reach_m);
    const on = Math.sqrt((2 * spare) / (s.mass_mg * 1e-6));
    const pulls = [{ start_s: 0, energy_j: energy, reach_m, times_s }];
    return { setup: s, pulls, torn: true, end_s: times_s[PIECES] + Math.min(ON_S, ON_M / on) };
  }
  const kept = 1 - s.loss_pct / 100;
  const pulls: Pull[] = [];
  let start_s = 0;
  let left = energy;
  while (left > LEFT * energy) {
    const reach_m = offsetAt(farthest(s, left));
    const times_s = timesOf(s, left, reach_m);
    pulls.push({ start_s, energy_j: left, reach_m, times_s });
    start_s += times_s[PIECES] * (1 + 1 / Math.sqrt(kept));
    left *= kept;
  }
  return { setup: s, pulls, torn: false, end_s: start_s };
}

/** The last place in a rising list that is not above `at`. */
function placeOf(rising: readonly number[], at: number): number {
  const after = rising.findIndex((value) => value > at);
  return after < 0 ? rising.length - 1 : Math.max(0, after - 1);
}

/** The insect past the torn threads, `since_s` after the tear. */
function tornMoment(f: Flight, since_s: number): Moment {
  const s = f.setup;
  const taken = storedJ(s, BREAK);
  const spare = f.pulls[0].energy_j - taken;
  const speed_m_s = Math.sqrt((2 * spare) / (s.mass_mg * 1e-6));
  const energies = { motion_uj: 1e6 * spare, stretch_uj: 0, heat_uj: 1e6 * taken };
  const offset_m = f.pulls[0].reach_m + speed_m_s * since_s;
  return { offset_m, speed_m_s, strain_pct: 0, ...energies, back: false, torn: true };
}

/** The catch `t` seconds after the touch; before it the insect flies up to the web, after its end it hangs still. */
export function moment(f: Flight, t: number): Moment {
  if (Number.isNaN(t)) throw new Error("t_s must be a number");
  const s = f.setup;
  const mass = s.mass_mg * 1e-6;
  const energy = f.pulls[0].energy_j;
  const taut = { strain_pct: 100 * TAUT, stretch_uj: 0, back: false, torn: false };
  if (t < 0) {
    return { ...taut, offset_m: s.speed_m_s * t, speed_m_s: s.speed_m_s, motion_uj: 1e6 * energy, heat_uj: 0 };
  }
  const first = f.pulls[0].times_s[PIECES];
  if (f.torn && t >= first) return tornMoment(f, t - first);
  if (t >= f.end_s) return { ...taut, offset_m: 0, speed_m_s: 0, motion_uj: 0, heat_uj: 1e6 * energy };
  const nth = placeOf(
    f.pulls.map((p) => p.start_s),
    t,
  );
  const pull = f.pulls[nth];
  const kept = 1 - s.loss_pct / 100;
  const since = t - pull.start_s;
  const out = pull.times_s[PIECES];
  const back = since > out;
  // On the way back every place is passed as on the way out, only slower: the pull is weaker by the share kept.
  const at = back ? Math.max(0, out - (since - out) * Math.sqrt(kept)) : since;
  const piece = Math.min(placeOf(pull.times_s, at), PIECES - 1);
  const share = (at - pull.times_s[piece]) / (pull.times_s[piece + 1] - pull.times_s[piece]);
  const offset = pull.reach_m * Math.sin(((piece + share) * Math.PI) / 2 / PIECES);
  const strain = strainAt(offset);
  const stored = Math.min(pull.energy_j, storedJ(s, strain));
  const motion = (pull.energy_j - stored) * (back ? kept : 1);
  return {
    offset_m: nth % 2 ? -offset : offset,
    speed_m_s: Math.sqrt((2 * motion) / mass),
    strain_pct: 100 * strain,
    motion_uj: 1e6 * motion,
    stretch_uj: 1e6 * stored,
    heat_uj: 1e6 * Math.max(0, energy - stored - motion),
    back,
    torn: false,
  };
}

/** The page's numbers for a catch. */
export function figures(f: Flight): Figures {
  const s = f.setup;
  const first = f.pulls[0];
  const capacity = storedJ(s, BREAK);
  const strain = strainAt(first.reach_m);
  // Two halves of each thread pull the insect back, each with its slant's share.
  const force = (2 * areaM2(s) * 1e6 * stressMpa(strain) * first.reach_m) / Math.hypot(first.reach_m, LENGTH_M / 2);
  const after = f.torn ? first.energy_j - capacity : first.energy_j * (1 - s.loss_pct / 100);
  return {
    energy_uj: 1e6 * first.energy_j,
    capacity_uj: 1e6 * capacity,
    needed: Math.ceil(first.energy_j / (capacity / s.threads)),
    holds: !f.torn,
    strain_pct: 100 * strain,
    reach_m: first.reach_m,
    stop_s: first.times_s[PIECES],
    force_mn: 1e3 * force,
    weights: force / (s.mass_mg * 1e-6 * G),
    heat_uj: 1e6 * (f.torn ? capacity : (first.energy_j * s.loss_pct) / 100),
    after_m_s: Math.sqrt((2 * after) / (s.mass_mg * 1e-6)),
    pulls: f.pulls.length,
  };
}

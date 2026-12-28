/**
 * No cushion in the woodpecker's head, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/woodpecker_head.py`
 * — what comes of a blow, the blow at any moment, what a brain of a given length bears, the three filmed birds — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawings and the charts follow at once. Closed forms, no time loop. Not ported: the
 * page's first blow, which it takes from the defaults. A change to the model is made in Python first.
 */

const MOVING_KG = 0.072;
const DENSITY = 1000.0;
const HUMAN_LIMIT = 1350.0;
const HUMAN_COUP_KPA = 103.0;
const HUMAN_CONTRECOUP_KPA = 101.0;
const HUMAN_M = ((HUMAN_COUP_KPA + HUMAN_CONTRECOUP_KPA) * 1000) / (DENSITY * HUMAN_LIMIT);
const G = 9.80665;
/** The engine's `Peck().speed_ms`: the blow whose hole a cushioned head is asked to equal. */
const FIRST_SPEED_MS = 3.8;
/** The engine's `BIRDS`: the hardest blow filmed, m/s², and its pressure as a share of the human one at the threshold. */
const BIRDS: readonly (readonly [BirdKey, number, number])[] = [
  ["major", 4436.0, 0.5],
  ["pileatus", 2883.0, 0.39],
  ["martius", 3697.0, 0.6],
];

export type BirdKey = "major" | "pileatus" | "martius";

/** The engine's `Peck`: the speed, m/s, the wood's stiffness, kN/m, the cushion's give, mm for 100 N, the brain's length, mm. */
export interface Peck {
  speed_ms: number;
  wood_kn_m: number;
  give_mm: number;
  brain_mm: number;
}

/** The engine's `Outcome`. */
export interface Outcome {
  stop_ms: number;
  slowing: number;
  slowing_g: number;
  force_n: number;
  depth_mm: number;
  squeeze_mm: number;
  wood_share: number;
  pressure_kpa: number;
  share: number;
  human_share: number;
  longest_mm: number;
  as_deep_ms: number;
}

/** The engine's `Moment`. */
export interface Moment {
  way_mm: number;
  depth_mm: number;
  squeeze_mm: number;
  slowing_g: number;
}

/** The engine's `Bird`. */
export interface Bird {
  key: BirdKey;
  slowing_g: number;
  brain_mm: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Peck.__post_init__`: the same bounds, the same refusals. */
function checkPeck(p: Peck): void {
  within("speed_ms", p.speed_ms, 1, 10);
  within("wood_kn_m", p.wood_kn_m, 4, 52);
  within("give_mm", p.give_mm, 0, 10);
  within("brain_mm", p.brain_mm, 15, 160);
}

/** The page's numbers for `p`. */
export function outcome(p: Peck): Outcome {
  checkPeck(p);
  const softer = 1 + (p.wood_kn_m * p.give_mm) / 100;
  const omega = Math.sqrt((p.wood_kn_m * 1000) / softer / MOVING_KG);
  const slowing = p.speed_ms * omega;
  const force = MOVING_KG * slowing;
  const longest = (1000 * HUMAN_M * HUMAN_LIMIT) / slowing;
  return {
    stop_ms: (1000 * Math.PI) / (2 * omega),
    slowing,
    slowing_g: slowing / G,
    force_n: force,
    depth_mm: force / p.wood_kn_m,
    squeeze_mm: (force * p.give_mm) / 100,
    wood_share: 1 / softer,
    pressure_kpa: (DENSITY * slowing * p.brain_mm) / 1000 / 2 / 1000,
    share: p.brain_mm / longest,
    human_share: slowing / HUMAN_LIMIT,
    longest_mm: longest,
    as_deep_ms: FIRST_SPEED_MS * Math.sqrt(softer),
  };
}

/** The blow `tMs` after the beak touches: before that the head flies on evenly, after the stop everything stays. */
export function moment(p: Peck, tMs: number): Moment {
  if (!Number.isFinite(tMs)) throw new Error("t_ms must be a number");
  if (tMs < 0) return { way_mm: p.speed_ms * tMs, depth_mm: 0, squeeze_mm: 0, slowing_g: 0 };
  const end = outcome(p);
  const part = Math.sin((Math.PI / 2) * Math.min(tMs / end.stop_ms, 1));
  const depth = end.depth_mm * part;
  const squeeze = end.squeeze_mm * part;
  return { way_mm: depth + squeeze, depth_mm: depth, squeeze_mm: squeeze, slowing_g: end.slowing_g * part };
}

/** The deceleration in g at which a brain `brainMm` long has the human one's pressure at the threshold. */
export function tolerableG(brainMm: number): number {
  within("brain_mm", brainMm, 15, 160);
  return ((HUMAN_LIMIT / G) * 1000 * HUMAN_M) / brainMm;
}

/** The three filmed species, the shortest brain first. */
export function birds(): Bird[] {
  return BIRDS.map(([key, slowing, share]) => ({
    key,
    slowing_g: slowing / G,
    brain_mm: (1000 * share * HUMAN_M * HUMAN_LIMIT) / slowing,
  }));
}

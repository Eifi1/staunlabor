/**
 * The rail without a gap, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/rail_expansion.py`
 * (the force in the welded track, its moving ends, the bent shapes it has at a warming, and the page's figures), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawings follow the sliders at once. Closed forms and three halvings of a bracket, no time loop. Not ported: the
 * page's start, which it takes from the defaults. A change to the model is made in Python first.
 */

const KGF_N = 9.80665;
const E_PA = 2.1e10 * KGF_N;
const ALPHA_K = 1.15e-5;

/** Which rail: 49, 54 and 60 kg a metre in Europe, 132 lb a yard in America. */
export type Rail = "s49" | "uic54" | "uic60" | "re132";

/** One rail's section, cm², and its second moment of area for a bend sideways, cm⁴. */
const RAILS: Readonly<Record<Rail, readonly [number, number]>> = {
  s49: [62.97, 320],
  uic54: [69.34, 413],
  uic60: [76.86, 513],
  re132: [83.55, 607],
};
const STRAND_M = 1000;

export const RAIL_C: readonly [number, number] = [-20, 70];
export const NEUTRAL_C: readonly [number, number] = [10, 40];
export const ACROSS_KN_M: readonly [number, number] = [4, 15];
export const ALONG_KN_M: readonly [number, number] = [4, 18];
export const PUSH_CM: readonly [number, number] = [1, 40];
const HALF_M: readonly [number, number] = [0.5, 200];

const K = 1 / (2 * Math.PI);
const SLOPES = (5 / 24 + (5 * K ** 2) / 2) * K ** 4;

/** The engine's `Track`: °C, kN for each metre of track, which rail, and how far it is pushed aside, cm. */
export interface Track {
  rail_c: number;
  neutral_c: number;
  across_kn_m: number;
  along_kn_m: number;
  rail: Rail;
  push_cm: number;
}

/** The engine's `Bow`: a bent shape at rest, half its length, how far it stands out, the force in it and its warming. */
export interface Bow {
  half_m: number;
  out_m: number;
  force_n: number;
  rise_k: number;
}

/** The engine's `LongrailFigures`. */
export interface LongrailFigures {
  rise_k: number;
  free_m: number;
  stress_mpa: number;
  force_n: number;
  breathing_m: number;
  end_m: number;
  least: Bow;
  limit_c: number;
  near: Bow | null;
  far: Bow | null;
  buckles: boolean;
}

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Track.__post_init__`: the same bounds, the same refusals. */
function checkTrack(track: Track): void {
  if (!within(track.rail_c, RAIL_C)) throw new Error("the rail has -20 to 70 degrees");
  if (!within(track.neutral_c, NEUTRAL_C)) throw new Error("the rail was laid at 10 to 40 degrees");
  if (!within(track.across_kn_m, ACROSS_KN_M)) throw new Error("the ballast holds with 4 to 15 kN a metre across");
  if (!within(track.along_kn_m, ALONG_KN_M)) throw new Error("the ballast holds with 4 to 18 kN a metre along");
  if (!within(track.push_cm, PUSH_CM)) throw new Error("the push is 1 to 40 cm");
  if (!(track.rail in RAILS)) throw new Error("the rail is one of the four profiles");
}

/** `E·A`, N, and `E·I`, N·m², of both rails. */
function stiffness(track: Track): [number, number] {
  const [area, moment] = RAILS[track.rail];
  return [E_PA * 2 * area * 1e-4, E_PA * 2 * moment * 1e-8];
}

/** The half bow's shape, `x` from the middle (0) to its end (1), in units of `p·ℓ⁴/(E·I)`. */
function bend(x: number): number {
  return K ** 2 * ((x * (x - 1)) / 2 - (K * Math.sin(x / K)) / 2 + K ** 2 * (Math.cos(x / K) - 1));
}

function crest(): number {
  let [low, high] = [0.2, 0.5];
  for (let k = 0; k < 60; k++) {
    const mid = (low + high) / 2;
    const slope = mid - 0.5 - Math.cos(mid / K) / 2 - K * Math.sin(mid / K);
    if (slope < 0) low = mid;
    else high = mid;
  }
  return -bend(low);
}

const CREST = crest();

/** The whole S as a share of its largest swing, `x` from one end (−1) over the middle (0) to the other (1); naught beyond. */
export function swing(x: number): number {
  return Math.abs(x) >= 1 ? 0 : (-Math.sign(x) * bend(Math.abs(x))) / CREST;
}

/** The bow of this half length at rest, and the sign of its warming's derivative by the length. */
function balance(track: Track, halfM: number): [Bow, number] {
  const [ea, ei] = stiffness(track);
  const p = 1000 * track.across_kn_m;
  const r = 1000 * track.along_kn_m;
  const force = (4 * Math.PI ** 2 * ei) / halfM ** 2;
  const taken = (SLOPES / 2) * (p / ei) ** 2 * halfM ** 7;
  const drop = Math.sqrt((r * halfM) ** 2 + 2 * r * ea * taken) - r * halfM;
  const slope = (-2 * force) / halfM + ((7 * ea * taken) / halfM - drop) / (drop / r + halfM);
  const out = (CREST * p * halfM ** 4) / ei;
  return [{ half_m: halfM, out_m: out, force_n: force, rise_k: (force + drop) / (ea * ALPHA_K) }, slope];
}

export function bow(track: Track, halfM: number): Bow {
  return balance(track, halfM)[0];
}

function leastBow(track: Track): Bow {
  let [low, high] = HALF_M;
  for (let k = 0; k < 80; k++) {
    const mid = (low + high) / 2;
    if (balance(track, mid)[1] < 0) low = mid;
    else high = mid;
  }
  return bow(track, low);
}

function bowAt(track: Track, riseK: number, from: number, to: number): Bow {
  let [low, high] = [from, to];
  for (let k = 0; k < 80; k++) {
    const mid = (low + high) / 2;
    if (bow(track, mid).rise_k > riseK) low = mid;
    else high = mid;
  }
  return bow(track, low);
}

export function figures(track: Track): LongrailFigures {
  checkTrack(track);
  const [ea] = stiffness(track);
  const r = 1000 * track.along_kn_m;
  const rise = track.rail_c - track.neutral_c;
  const force = ea * ALPHA_K * rise;
  const moving = Math.min(STRAND_M / 2, Math.abs(force) / r);
  const creep = ALPHA_K * Math.abs(rise) * moving - (r * moving ** 2) / (2 * ea);
  const least = leastBow(track);
  const bends = rise > least.rise_k;
  const near = bends ? bowAt(track, rise, HALF_M[0], least.half_m) : null;
  const far = bends ? bowAt(track, rise, HALF_M[1], least.half_m) : null;
  return {
    rise_k: rise,
    free_m: ALPHA_K * STRAND_M * rise,
    stress_mpa: (E_PA * ALPHA_K * rise) / 1e6,
    force_n: force,
    breathing_m: moving,
    end_m: rise ? Math.sign(rise) * creep : 0,
    least,
    limit_c: track.neutral_c + least.rise_k,
    near,
    far,
    buckles: near !== null && track.push_cm / 100 >= near.out_m,
  };
}

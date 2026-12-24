/**
 * Where the blow does not sting, in the browser: a line-for-line port of
 * `domain/experiments/percussion_centre.py`, held to it by
 * `scripts/write-experiments-cases.py` → `engine-cases.json`
 * (`simulate.test.ts`). The page moves the blow and the weight while it draws,
 * so it asks this module and no route.
 *
 * The engine's docstring says what the model is, from which sources, and what
 * it leaves out.
 */

/** Standard gravity, m/s². */
export const G0 = 9.80665;
/** The blow, N·s (assumed). */
export const BLOW_NS = 1.0;
/** The bare beam's lowest pitch, measured, and its root of cosh λ·cos λ = 1. */
export const BARE_HZ = 193.0;
export const BARE_ROOT = 4.730040744862704;
/** A hand as Cross reckons it: its mass, and how far its middle is from the end. */
export const HAND_KG = 0.5;
export const HAND_AT_M = 0.07;
const ROOT_FROM = 3.7;
const ROOT_TO = 4.74;
const SCAN = 240;
const SLICES = 64;

type State = readonly [number, number, number, number];

/** The engine's `Rod`: every place from the handle's end, m. */
export interface Rod {
  length_m: number;
  mass_kg: number;
  weight_kg: number;
  weight_at_m: number;
  grip_m: number;
  hit_m: number;
}

function on(length: number, x: number): void {
  if (!(Number.isFinite(x) && x >= 0 && x <= length)) throw new Error("a place on the rod lies between its ends");
}

/** What the engine's `Rod` refuses. */
function checkRod(r: Rod): void {
  if (!(r.length_m >= 0.1 && r.length_m <= 3)) throw new Error("the rod is 0.1 to 3 m long");
  if (!(r.mass_kg >= 0.01 && r.mass_kg <= 10)) throw new Error("the rod has 0.01 to 10 kg");
  if (!(r.weight_kg >= 0 && r.weight_kg <= 1000)) throw new Error("the weight has naught to 1000 kg");
  for (const at of [r.weight_at_m, r.grip_m, r.hit_m]) on(r.length_m, at);
}

/** The centre of mass, from the handle's end. */
export function middleM(r: Rod): number {
  return ((r.mass_kg * r.length_m) / 2 + r.weight_kg * r.weight_at_m) / (r.mass_kg + r.weight_kg);
}

/** The moment of inertia about the centre of mass. */
function inertiaKgM2(r: Rod): number {
  const c = middleM(r);
  const rod = r.mass_kg * ((r.length_m * r.length_m) / 12 + (r.length_m / 2 - c) ** 2);
  return rod + r.weight_kg * (r.weight_at_m - c) ** 2;
}

/** How fast the blow sets the place `x` moving, the bending left out; with the blow is positive. */
export function joltMS(r: Rod, x: number): number {
  on(r.length_m, x);
  const c = middleM(r);
  return BLOW_NS * (1 / (r.mass_kg + r.weight_kg) + ((x - c) * (r.hit_m - c)) / inertiaKgM2(r));
}

/** The centre of percussion for the grip; `null` where it is not on the rod. */
function percussionM(r: Rod): number | null {
  const c = middleM(r);
  const lever = (c - r.grip_m) * (r.mass_kg + r.weight_kg);
  if (lever === 0) return null;
  const at = c + inertiaKgM2(r) / lever;
  return at >= 0 && at <= r.length_m ? at : null;
}

/** One small swing to and fro of the rod hung at the grip; `null` at or beyond its middle. */
function swingS(r: Rod): number | null {
  const p = middleM(r) - r.grip_m;
  if (p <= 0) return null;
  const mass = r.mass_kg + r.weight_kg;
  return 2 * Math.PI * Math.sqrt((inertiaKgM2(r) + mass * p * p) / (mass * G0 * p));
}

/** The impulse an axle through the grip gives the rod to stay put; against the blow is negative. */
function axleNs(r: Rod): number {
  const p = middleM(r) - r.grip_m;
  return -joltMS(r, r.grip_m) / (1 / (r.mass_kg + r.weight_kg) + (p * p) / inertiaKgM2(r));
}

/** `(φ, φ′/λ, φ″/λ², φ‴/λ³)` carried `z = λ·Δξ` along the bare beam (Krylov's functions). */
function cross(y: State, z: number): State {
  const [ch, sh, co, si] = [Math.cosh(z), Math.sinh(z), Math.cos(z), Math.sin(z)];
  const [s, t, u, v] = [(ch + co) / 2, (sh + si) / 2, (ch - co) / 2, (sh - si) / 2];
  const [a, b, c, d] = y;
  return [
    a * s + b * t + c * u + d * v,
    a * v + b * s + c * t + d * u,
    a * u + b * v + c * s + d * t,
    a * t + b * u + c * v + d * s,
  ];
}

/** The state at `xi` from the handle's end on, over the weight: `share` rods heavy, at `at`. */
function state(lam: number, share: number, at: number, start: State, xi: number): State {
  if (xi <= at) return cross(start, lam * xi);
  const y = cross(start, lam * at);
  return cross([y[0], y[1], y[2], y[3] + lam * share * y[0]], lam * (xi - at));
}

/** The far end's state for the handle's end let go shifted, and let go tilted. */
function far(lam: number, share: number, at: number): [State, State] {
  const end = (start: State): State => {
    const y = state(lam, share, at, start, 1);
    return at >= 1 ? [y[0], y[1], y[2], y[3] + lam * share * y[0]] : y;
  };
  return [end([1, 0, 0, 0]), end([0, 1, 0, 0])];
}

/** Naught where the far end is free of torque and force too. */
function loose(lam: number, share: number, at: number): number {
  const [a, b] = far(lam, share, at);
  return a[2] * b[3] - a[3] * b[2];
}

/** The root between `lo` and `hi`, halved until the bracket cannot be. */
function halved(f: (x: number) => number, from: number, to: number): number {
  let [lo, hi] = [from, to];
  const low = f(lo) > 0;
  for (;;) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) return mid;
    if (f(mid) > 0 === low) lo = mid;
    else hi = mid;
  }
}

interface Mode {
  share: number;
  at: number;
  lam: number;
  tilt: number;
  scale: number;
}

/** The lowest root, how much tilt goes with a shift of one at the handle's end, and the scale. */
function solveMode(share: number, at: number): Mode {
  const lam = halved((x) => loose(x, share, at), ROOT_FROM, ROOT_TO);
  const [a, b] = far(lam, share, at);
  const tilt = -a[2] / b[2];
  const square = (xi: number) => state(lam, share, at, [1, tilt, 0, 0], xi)[0] ** 2;
  let total = share * square(at);
  for (const [lo, hi] of [
    [0, at],
    [at, 1],
  ]) {
    const h = (hi - lo) / SLICES;
    for (let k = 0; k <= SLICES; k++) {
      const times = k === 0 || k === SLICES ? 1 : k % 2 ? 4 : 2;
      total += (times * square(lo + k * h) * h) / 3;
    }
  }
  return { share, at, lam, tilt, scale: 1 / Math.sqrt(total) };
}

/** The mode asked for last: a frame asks for the same one at every place along the rod. */
let last: Mode | null = null;

function modeOf(r: Rod): Mode {
  const [share, at] = [r.weight_kg / r.mass_kg, r.weight_at_m / r.length_m];
  if (last === null || last.share !== share || last.at !== at) last = solveMode(share, at);
  return last;
}

/** The lowest shape at `x`, positive at the handle's end; ±2 at the bare rod's ends. */
function shape(r: Rod, x: number): number {
  on(r.length_m, x);
  const { share, at, lam, tilt, scale } = modeOf(r);
  return scale * state(lam, share, at, [1, tilt, 0, 0], x / r.length_m)[0];
}

/** The places the quiver leaves at rest, from the handle's end. */
function nodesM(r: Rod): number[] {
  const out: number[] = [];
  const step = r.length_m / SCAN;
  for (let k = 0; k < SCAN; k++) {
    const [lo, hi] = [k * step, Math.min(r.length_m, (k + 1) * step)];
    if (shape(r, lo) > 0 !== shape(r, hi) > 0) out.push(halved((x) => shape(r, x), lo, hi));
  }
  return out;
}

/** The quiver's pitch: the measured 193 Hz, lowered by the weight. */
function buzzHz(r: Rod): number {
  return BARE_HZ * (modeOf(r).lam / BARE_ROOT) ** 2;
}

/** How fast the quiver swings the place `x` at the start; its size is the swing's most. */
export function buzzMS(r: Rod, x: number): number {
  return (BLOW_NS * shape(r, r.hit_m) * shape(r, x)) / r.mass_kg;
}

/** How far the quiver has the place `x` off the straight rod `t` seconds after the blow. */
export function bendM(r: Rod, x: number, t: number): number {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the time counts from the blow on");
  const turns = 2 * Math.PI * buzzHz(r);
  return (buzzMS(r, x) * Math.sin(turns * t)) / turns;
}

/** The engine's `SweetspotFigures`. */
export interface SweetspotFigures {
  middle_m: number;
  inertia_kg_m2: number;
  percussion_m: number | null;
  node_m: number;
  jolt_m_s: number;
  buzz_m_s: number;
  buzz_hz: number;
  axle_ns: number;
  swing_s: number | null;
}

/** The page's numbers for `r`. */
export function figures(r: Rod): SweetspotFigures {
  checkRod(r);
  const nodes = nodesM(r);
  return {
    middle_m: middleM(r),
    inertia_kg_m2: inertiaKgM2(r),
    percussion_m: percussionM(r),
    node_m: nodes[nodes.length - 1],
    jolt_m_s: joltMS(r, r.grip_m),
    buzz_m_s: Math.abs(buzzMS(r, r.grip_m)),
    buzz_hz: buzzHz(r),
    axle_ns: axleNs(r),
    swing_s: swingS(r),
  };
}

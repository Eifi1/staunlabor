/**
 * The tuning fork's pure tone, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tuning_fork.py` — the clamped beam's
 * roots by a scan and halving, the tines' tones, the modes' shapes and nodes,
 * what a blow gives each mode, how fast each dies, Russell's linear quadrupole
 * around the fork and its quietest direction, what the ear hears and from when
 * the tone is pure — held to it by `simulate.test.ts`.
 *
 * Why here: the reader strikes the fork, moves the blow, the tines' length, the
 * ear and the fork's turn, and the levels follow every frame as the modes die.
 * Closed forms, no time loop. Not ported: the page's start, which the page
 * takes from the defaults. A change to the model is made in Python first.
 */

export const YOUNGS_PA = 200e9;
export const DENSITY_KG_M3 = 7900.0;
export const LENGTH_M = 0.5;
export const THICKNESS_M = 0.04;
export const QUALITY = 1000.0;
export const SOUND_M_S = 343.0;
export const MODES = 3;
export const SOFT_S = 2e-3;
export const HARD_S = 5e-5;
export const START_AT = 1.0;
export const START_DISTANCE_M = 0.05;
export const START_TURN_DEG = 0.0;
export const PURE_DB = 40.0;
export const FLOOR_DB = -120.0;
export const STRIKE_LEAST = 0.05;
export const SLENDER = 5.0;
const SCAN = 0.25;
const NODE_SCAN = 0.01;

/** The engine's `Fork`: a tine's length and thickness along its swing, the metal's modulus and density. */
export interface Fork {
  length_m: number;
  thickness_m: number;
  youngs_pa: number;
  density_kg_m3: number;
}

/** The engine's `Strike`: where the blow lands, a share of the tine from the yoke, and the mallet's contact time. */
export interface Strike {
  at: number;
  contact_s: number;
}

/** The engine's `Ear`: its distance from the middle between the tines and its direction from their line. */
export interface Ear {
  distance_m: number;
  turn_deg: number;
}

/** The engine's `TuningForkFigures`. */
export interface TuningForkFigures {
  frequencies_hz: number[];
  ratios: number[];
  decay_s: number[];
  levels_db: number[];
  kr: number;
  at_ear_db: number;
  quietest_deg: number;
  quietest_db: number;
  pure_s: number;
}

export function forkOk(fork: Fork): void {
  if (!(fork.length_m >= 0.05 && fork.length_m <= 2)) throw new Error("a tine is 5 cm to 2 m long");
  if (!(fork.thickness_m >= 0.001 && fork.thickness_m <= 0.2)) throw new Error("a tine is 1 mm to 20 cm thick");
  if (fork.length_m < SLENDER * fork.thickness_m) {
    throw new Error(`a tine is at least ${SLENDER} times as long as it is thick`);
  }
  if (!(fork.youngs_pa >= 1e9 && fork.youngs_pa <= 1e12)) throw new Error("the metal's modulus is 1 to 1000 GPa");
  if (!(fork.density_kg_m3 >= 500 && fork.density_kg_m3 <= 25_000)) {
    throw new Error("the metal weighs 500 to 25,000 kg a cubic metre");
  }
}

export function strikeOk(strike: Strike): void {
  if (!(Number.isFinite(strike.at) && strike.at >= STRIKE_LEAST && strike.at <= 1)) {
    throw new Error(`a blow lands from ${STRIKE_LEAST} of the tine to its tip`);
  }
  if (!(strike.contact_s >= 1e-6 && strike.contact_s <= 0.05)) {
    throw new Error("a mallet touches the tine for 1 µs to 50 ms");
  }
}

export function earOk(ear: Ear): void {
  if (!(ear.distance_m >= 0.01 && ear.distance_m <= 10)) throw new Error("the ear is 1 cm to 10 m from the fork");
  if (!Number.isFinite(ear.turn_deg)) throw new Error("the fork is turned by a finite angle");
}

function countOk(n: number): void {
  if (!Number.isInteger(n) || n < 1) throw new Error("a mode is counted from 1");
}

/** `cos x + 1/cosh x`: naught where `cosh x·cos x + 1` is, without `cosh`'s overflow. */
const clamped = (x: number) => Math.cos(x) + 1 / Math.cosh(x);

function halved(f: (x: number) => number, lo: number, hi: number, atLo: number): number {
  for (;;) {
    const mid = 0.5 * (lo + hi);
    if (mid <= lo || mid >= hi) return mid;
    const value = f(mid);
    if (value === 0) return mid;
    if (value > 0 === atLo > 0) {
      lo = mid;
      atLo = value;
    } else {
      hi = mid;
    }
  }
}

const ROOTS = new Map<number, number>();

/** `β_n·L`: the `n`-th root of `cosh(βL)·cos(βL) + 1 = 0`, by a scan and halving; kept once found. */
export function root(n: number): number {
  countOk(n);
  const kept = ROOTS.get(n);
  if (kept !== undefined) return kept;
  let x = SCAN;
  let before = clamped(SCAN);
  let seen = 0;
  for (;;) {
    const after = clamped(x + SCAN);
    if (after > 0 !== before > 0) {
      seen += 1;
      if (seen === n) {
        const found = halved(clamped, x, x + SCAN, before);
        ROOTS.set(n, found);
        return found;
      }
    }
    x += SCAN;
    before = after;
  }
}

/** `f_n/f_1 = (β_n/β_1)²`. */
export function ratio(n: number): number {
  return (root(n) / root(1)) ** 2;
}

/** `√(E·I/μ) = b·√(E/(12ρ))`. */
export function stiffnessM2S(fork: Fork): number {
  return fork.thickness_m * Math.sqrt(fork.youngs_pa / (12 * fork.density_kg_m3));
}

/** `f_n = (β_n·L)²/(2π·L²)·√(E·I/μ)`. */
export function frequencyHz(fork: Fork, n: number): number {
  forkOk(fork);
  return (root(n) ** 2 / (2 * Math.PI * fork.length_m ** 2)) * stiffnessM2S(fork);
}

function sigmaParts(beta: number): [number, number] {
  const below = Math.sinh(beta) + Math.sin(beta);
  return [(Math.cosh(beta) + Math.cos(beta)) / below, (Math.sin(beta) - Math.cos(beta) - Math.exp(-beta)) / below];
}

/** `φ_n(ξ)`, `ξ` from the yoke, written so the large `cosh` and `sinh` do not cancel. */
export function shape(n: number, xi: number): number {
  if (!(Number.isFinite(xi) && xi >= 0 && xi <= 1))
    throw new Error("a place on the tine lies from the yoke to the tip");
  const beta = root(n);
  const [sigma, rest] = sigmaParts(beta);
  const z = beta * xi;
  return (rest * Math.exp(z) + (1 + sigma) * Math.exp(-z)) / 2 - Math.cos(z) + sigma * Math.sin(z);
}

/** Where the `n`-th mode stands still, shares of the tine from the yoke. */
export function nodes(n: number): number[] {
  countOk(n);
  const found: number[] = [];
  let before = shape(n, NODE_SCAN);
  let k = 1;
  while (found.length < n - 1) {
    const after = shape(n, (k + 1) * NODE_SCAN);
    if (after > 0 !== before > 0) {
      found.push(halved((xi) => shape(n, xi), k * NODE_SCAN, (k + 1) * NODE_SCAN, before));
    }
    k += 1;
    before = after;
  }
  return found;
}

const sinc = (z: number) => (z === 0 ? 1.0 : Math.sin(z) / z);

/** `|cos(π·f·T)/(1 − (2fT)²)|`: what a half sine of force `T` long holds at `f`, over its impulse. */
export function pulse(fHz: number, contactS: number): number {
  if (!(Number.isFinite(fHz) && fHz >= 0)) throw new Error("a frequency is naught or more");
  if (!(Number.isFinite(contactS) && contactS > 0)) throw new Error("a contact lasts longer than naught");
  const u = 2 * fHz * contactS;
  return Math.abs((Math.PI / 2 / (1 + u)) * sinc((Math.PI * (1 - u)) / 2));
}

/** `τ_n = Q/(π·f_n)`: the time a mode's swing falls to `1/e`. */
export function decayS(fork: Fork, n: number): number {
  return QUALITY / (Math.PI * frequencyHz(fork, n));
}

function timeOk(tS: number): void {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("time is counted from the blow on");
}

function given(fork: Fork, strike: Strike): number[] {
  strikeOk(strike);
  return Array.from({ length: MODES }, (_, i) =>
    Math.abs(shape(i + 1, strike.at) * pulse(frequencyHz(fork, i + 1), strike.contact_s)),
  );
}

/** Each kept mode's swing `t_s` after the blow, over the fundamental's right after it. */
export function swings(fork: Fork, strike: Strike, tS: number): number[] {
  timeOk(tS);
  const g = given(fork, strike);
  return g.map((v, i) => (v / g[0]) * Math.exp(-tS / decayS(fork, i + 1)));
}

/** `k = 2π·f/c` in air. */
export function wavenumber(fHz: number): number {
  if (!(Number.isFinite(fHz) && fHz > 0)) throw new Error("a tone has a frequency above naught");
  return (2 * Math.PI * fHz) / SOUND_M_S;
}

function krOk(kr: number): void {
  if (!(Number.isFinite(kr) && kr > 0)) throw new Error("kr is above naught");
}

/** `|u·(a + i·kr) − b|`, Russell's square bracket times `r²`, `u = 1 − 3cos²θ`. */
function bracket(kr: number, cosSq: number): number {
  const x2 = kr * kr;
  const u = 1 - 3 * cosSq;
  return Math.hypot(u * (x2 / 3 - 1) - x2 / 3, u * kr);
}

/** The linear quadrupole's pressure `turnDeg` from the tines' line, over its value along it, at `kr`. */
export function pattern(kr: number, turnDeg: number): number {
  krOk(kr);
  if (!Number.isFinite(turnDeg)) throw new Error("an angle is finite");
  const c = Math.cos((turnDeg * Math.PI) / 180);
  return bracket(kr, c * c) / bracket(kr, 1.0);
}

/** The quietest direction between 0° and 90°: `cos²θ = (1 − u)/3`, `u = a·b/(a² + (kr)²)`. */
export function quietestDeg(kr: number): number {
  krOk(kr);
  const x2 = kr * kr;
  const a = x2 / 3 - 1;
  const b = x2 / 3;
  const u = (a * b) / (a * a + x2);
  return (Math.acos(Math.sqrt((1 - u) / 3)) * 180) / Math.PI;
}

/** `20·log₁₀` of a share, no lower than `FLOOR_DB`. */
export function decibels(share: number): number {
  if (!(Number.isFinite(share) && share >= 0)) throw new Error("a share is naught or more");
  return share <= 10 ** (FLOOR_DB / 20) ? FLOOR_DB : 20 * Math.log10(share);
}

/** Each kept mode at the ear `t_s` after the blow: its swing times its pattern at its own `k·r`. */
export function heard(fork: Fork, strike: Strike, ear: Ear, tS: number): number[] {
  earOk(ear);
  return swings(fork, strike, tS).map(
    (s, i) => s * pattern(wavenumber(frequencyHz(fork, i + 1)) * ear.distance_m, ear.turn_deg),
  );
}

/** From when on every overtone at the ear stays `PURE_DB` under the fundamental. */
export function pureS(fork: Fork, strike: Strike, ear: Ear): number {
  const at = heard(fork, strike, ear, 0.0);
  const slow = 1 / decayS(fork, 1);
  let latest = 0.0;
  for (let n = 2; n <= MODES; n++) {
    const over = (at[n - 1] / at[0]) * 10 ** (PURE_DB / 20);
    if (over > 1) latest = Math.max(latest, Math.log(over) / (1 / decayS(fork, n) - slow));
  }
  return latest;
}

/** The page's numbers for `fork` struck by `strike` and heard at `ear`. */
export function figures(fork: Fork, strike: Strike, ear: Ear): TuningForkFigures {
  const modes = Array.from({ length: MODES }, (_, i) => i + 1);
  const tones = modes.map((n) => frequencyHz(fork, n));
  const kr = wavenumber(tones[0]) * ear.distance_m;
  const quiet = quietestDeg(kr);
  return {
    frequencies_hz: tones,
    ratios: modes.map(ratio),
    decay_s: modes.map((n) => decayS(fork, n)),
    levels_db: heard(fork, strike, ear, 0.0).map(decibels),
    kr,
    at_ear_db: decibels(pattern(kr, ear.turn_deg)),
    quietest_deg: quiet,
    quietest_db: decibels(pattern(kr, quiet)),
    pure_s: pureS(fork, strike, ear),
  };
}

/**
 * The jet breaks into drops, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/plateau_rayleigh.py` — Rayleigh's growth of a ripple and its fastest length, the water's own
 * ripples, their growth summed along the falling, thinning, stretching stream, whose neck closes first, and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the stream follows the sliders at once. A change to the model is made in Python first.
 */

const G0 = 9.80665;
const WATER_KG_M3 = 998.2;
const WATER_N_M = 0.0728;
const BOLTZMANN_J_K = 1.380649e-23;
const ROOM_K = 293.15;
const JETTING = 1.15;

/** Plateau's threshold: the shortest ripple that grows, in the stream's radii. */
export const THRESHOLD = 2 * Math.PI;
const STEP = 0.1;
const TRIED = [10, 95, 5] as const;
const LONGEST_S = 2.0;
const TERMS = 12;

export const DIAMETER_M = [0.001, 0.0025] as const;
export const SPEED_M_S = [0.4, 2.0] as const;
export const HEIGHT_M = [0.05, 1.0] as const;
export const WAVE_RADII = [3.0, 20.0] as const;
export const RIPPLE_M = [1e-9, 1e-4] as const;

export type Mode = "still" | "push";
export type Kind = "drips" | "whole" | "own" | "pushed";

/** The engine's `Stream`. */
export interface Stream {
  diameter_m: number;
  speed_m_s: number;
  height_m: number;
  mode: Mode;
  wave_radii: number;
  ripple_m: number;
}

/** The engine's `StreamFigures`. */
export interface StreamFigures {
  weber: number;
  flow_ml_s: number;
  fastest: number;
  threshold: number;
  efold_s: number;
  thermal_m: number;
  kind: Kind;
  break_s: number;
  break_m: number;
  efolds: number;
  width_m: number;
  wave: number;
  stretched: number;
  drops_per_s: number;
  drop_m: number;
  saved: number;
}

const between = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Stream.__post_init__`: the same bounds, the same refusals. */
function checkStream(s: Stream): void {
  if (!between(s.diameter_m, DIAMETER_M)) throw new Error("a stream of 1 to 2.5 mm");
  if (!between(s.speed_m_s, SPEED_M_S)) throw new Error("a speed of 0.4 to 2 m/s at the tap");
  if (!between(s.height_m, HEIGHT_M)) throw new Error("a fall of 5 cm to 1 m");
  if (s.mode !== "still" && s.mode !== "push") throw new Error("left alone or pushed");
  if (!between(s.wave_radii, WAVE_RADII)) throw new Error("a pushed ripple 3 to 20 radii long");
  if (!between(s.ripple_m, RIPPLE_M)) throw new Error("a pushed ripple 1 nm to 0.1 mm high");
}

/** `I₁(x)/I₀(x)` by the two series. */
function ratio(x: number): number {
  let term = 1;
  let i0 = 0;
  let i1 = 0;
  for (let n = 0; n < TERMS; n += 1) {
    i0 += term;
    i1 += (term * x) / (2 * (n + 1));
    term *= (x * x) / (4 * (n + 1) ** 2);
  }
  return i1 / i0;
}

/** `ω·√(ρa³/σ)` of a ripple `radii` long: naught for one shorter than the circumference. */
export function growth(radii: number): number {
  if (!(Number.isFinite(radii) && radii > 0)) throw new Error("a ripple has a length");
  if (radii <= THRESHOLD) return 0;
  const x = (2 * Math.PI) / radii;
  return Math.sqrt(x * ratio(x) * (1 - x * x));
}

/** The length, in radii, at which `growth` is greatest. */
function fastest(): number {
  let low = 0.5;
  let high = 0.9;
  for (let n = 0; n < 50; n += 1) {
    const x = (low + high) / 2;
    const q = ratio(x);
    if (1 / q - q > (2 * x) / (1 - x * x)) low = x;
    else high = x;
  }
  return (4 * Math.PI) / (low + high);
}

const thermalM = () => Math.sqrt((BOLTZMANN_J_K * ROOM_K) / (Math.sqrt(8) * Math.PI ** 2 * WATER_N_M));

const paceS = (s: Stream) => Math.sqrt((WATER_KG_M3 * (s.diameter_m / 2) ** 3) / WATER_N_M);

/** What step `n` adds to the logarithm of a ripple's share of the radius. */
function gain(s: Stream, wave: number, n: number): number {
  const q = 1 + (G0 * (n + 0.5) * STEP * paceS(s)) / s.speed_m_s;
  return STEP * q ** 0.75 * growth(wave * q ** 1.5);
}

/** When a ripple has grown by `e^needed`, or null if not before `until`. */
function closesS(s: Stream, wave: number, needed: number, until: number): number | null {
  const step = STEP * paceS(s);
  let grown = 0;
  for (let n = 0; n * step < until; n += 1) {
    const more = gain(s, wave, n);
    if (grown + more >= needed) return (n + (needed - grown) / more) * step;
    grown += more;
  }
  return null;
}

/** Whose ripple closes a neck first, its length at the tap, its growth `ln(a₀/ε₀)` and when. */
function winner(s: Stream): { who: Mode; wave: number; needed: number; at: number } {
  const radius = s.diameter_m / 2;
  const needed = Math.log(radius / thermalM());
  const [low, high, by] = TRIED;
  let best: number = low;
  let first = LONGEST_S;
  const attempt = (tenths: number) => {
    const at = closesS(s, tenths / 10, needed, first);
    if (at === null || at >= first) return;
    best = tenths;
    first = at;
  };
  for (let tenths = low; tenths <= high; tenths += by) attempt(tenths);
  const middle = best;
  for (let tenths = Math.max(low, middle - by + 1); tenths < middle + by; tenths += 1) attempt(tenths);
  if (s.mode === "push") {
    const pushed = Math.log(radius / s.ripple_m);
    const at = closesS(s, s.wave_radii, pushed, first);
    if (at !== null && at < first) return { who: "push", wave: s.wave_radii, needed: pushed, at };
  }
  return { who: "still", wave: best / 10, needed, at: first };
}

/** The logarithm of the winning ripple's share of the radius after every step, from its start until the neck has closed (naught). */
export function course(s: Stream): number[] {
  checkStream(s);
  const { wave, needed, at } = winner(s);
  const steps = Math.ceil(at / (STEP * paceS(s)));
  const out = [-needed];
  for (let n = 0; n < steps; n += 1) out.push(Math.min(0, out[n] + gain(s, wave, n)));
  return out;
}

function kindOf(weber: number, breakM: number, s: Stream, who: Mode): Kind {
  if (weber < JETTING) return "drips";
  if (breakM >= s.height_m) return "whole";
  return who === "push" ? "pushed" : "own";
}

/** All the page shows of a stream. */
export function figures(s: Stream): StreamFigures {
  checkStream(s);
  const a = s.diameter_m / 2;
  const v = s.speed_m_s;
  const { who, wave, needed, at } = winner(s);
  const faster = 1 + (G0 * at) / v;
  const stretched = wave * faster ** 1.5;
  const weber = (WATER_KG_M3 * v * v * a) / WATER_N_M;
  const breakM = v * at + (G0 * at * at) / 2;
  const best = fastest();
  return {
    weber,
    flow_ml_s: Math.PI * a * a * v * 1e6,
    fastest: best,
    threshold: THRESHOLD,
    efold_s: paceS(s) / growth(best),
    thermal_m: thermalM(),
    kind: kindOf(weber, breakM, s, who),
    break_s: at,
    break_m: breakM,
    efolds: needed,
    width_m: (2 * a) / Math.sqrt(faster),
    wave,
    stretched,
    drops_per_s: v / (wave * a),
    drop_m: (6 * wave) ** (1 / 3) * a,
    saved: 1 - (2 * 0.75 ** (2 / 3)) / stretched ** (1 / 3),
  };
}

/** How long the water `down` metres under the tap has been falling, s: `v₀t + ½gt²` turned round. */
export function ageS(s: Stream, down: number): number {
  return (Math.sqrt(s.speed_m_s ** 2 + 2 * G0 * down) - s.speed_m_s) / G0;
}

/** How far water has fallen after `age` seconds, m. */
export function downM(s: Stream, age: number): number {
  return s.speed_m_s * age + (G0 * age * age) / 2;
}

/** The stream's radius without its ripples after `age` seconds, m. */
export function radiusM(s: Stream, age: number): number {
  return s.diameter_m / 2 / Math.sqrt(1 + (G0 * age) / s.speed_m_s);
}

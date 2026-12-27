/**
 * A funnel in front of a mouth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/horn_loudspeaker.py` — how much of a tone gets out of a 4 cm mouth with and without a
 * funnel, straight or flared, and how the opening aims it (Olson 1940, Webster's equation) — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the lobe and the chart follow at once. A change to the model is made in Python
 * first.
 */

const SOUND_M_S = 343;
const EDGE = 3.8317059702075125;
const TURN_STEPS = 64;
const QUARTER_STEPS = 200;

export const MOUTH_M = 0.02;
export const PITCH_HZ: [number, number] = [100, 4000];
export const OPENING_CM: [number, number] = [6, 40];
export const LENGTH_CM: [number, number] = [20, 100];
export const ANGLE_DEG: [number, number] = [0, 90];

export type FunnelShape = "cone" | "flared";

/** The engine's `Funnel`: the shape, the opening's diameter and the length, cm, the pitch, Hz, the listener's angle, degrees. */
export interface Funnel {
  shape: FunnelShape;
  opening_cm: number;
  length_cm: number;
  pitch_hz: number;
  angle_deg: number;
}

/** The engine's `Gain`: shares from 0 to 1, gains in dB. */
export interface FunnelGain {
  out_bare: number;
  out: number;
  load_db: number;
  aim_db: number;
  axis_db: number;
}

/** The engine's `Figures`: distances in units of how far the voice alone carries straight ahead. */
export interface FunnelFigures {
  gain: FunnelGain;
  ahead: number;
  far: number;
  far_bare: number;
  ratio: number;
  cutoff_hz: number | null;
  rim_hz: number;
  wave_m: number;
  edge_deg: number | null;
}

function checkFunnel(funnel: Funnel): void {
  if (funnel.shape !== "cone" && funnel.shape !== "flared") throw new Error("shape must be one of cone, flared");
  const bounds: [Exclude<keyof Funnel, "shape">, [number, number]][] = [
    ["opening_cm", OPENING_CM],
    ["length_cm", LENGTH_CM],
    ["pitch_hz", PITCH_HZ],
    ["angle_deg", ANGLE_DEG],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = funnel[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** `J₁(x)`, Bessel's integral over half a turn by equal steps. */
function besselJ1(x: number): number {
  let total = 0;
  for (let i = 0; i < TURN_STEPS; i++) {
    const angle = ((i + 0.5) * Math.PI) / TURN_STEPS;
    total += Math.cos(angle - x * Math.sin(angle));
  }
  return total / TURN_STEPS;
}

/** `H₁(x)`, Struve's integral over a quarter turn by Simpson's rule. */
function struveH1(x: number): number {
  const step = Math.PI / 2 / QUARTER_STEPS;
  let total = 0;
  for (let i = 1; i <= QUARTER_STEPS; i++) {
    const weight = i === QUARTER_STEPS ? 1 : i % 2 ? 4 : 2;
    total += weight * Math.sin(x * Math.cos(i * step)) * Math.sin(i * step) ** 2;
  }
  return (((2 * x) / Math.PI) * total * step) / 3;
}

/** `1 − J₁(2ka)/ka` by Poisson's integral for `J₁`, a sum of positive terms: the difference loses its digits at a small `ka`. */
function resistanceOf(ka: number): number {
  let total = 0;
  for (let i = 0; i < TURN_STEPS; i++) {
    const angle = ((i + 0.5) * Math.PI) / TURN_STEPS;
    total += (Math.sin(ka * Math.cos(angle)) * Math.sin(angle)) ** 2;
  }
  return (4 * total) / TURN_STEPS;
}

/** The air's load on a piston in a wall: resistance and reactance over `ρc`. */
const piston = (ka: number): [number, number] => [resistanceOf(ka), struveH1(2 * ka) / ka];

/** The pressure at an angle over that straight ahead; its sign turns from one side lobe to the next. */
export function beam(radiusM: number, pitchHz: number, angleDeg: number): number {
  const x = ((2 * Math.PI * pitchHz) / SOUND_M_S) * radiusM * Math.sin((angleDeg * Math.PI) / 180);
  return x < 1e-9 ? 1 : (2 * besselJ1(x)) / x;
}

/** The constant `m` by which the flared funnel's area grows, 1/m. */
const flare = (openingM: number, lengthM: number) => (2 * Math.log(openingM / MOUTH_M)) / lengthM;

/** `cos βL` and `sin βL/β` for `β²`, which is negative below the cutoff. */
function swing(square: number, length: number): [number, number] {
  if (Math.abs(square) * length * length < 1e-12) return [1, length];
  const beta = Math.sqrt(Math.abs(square));
  if (square > 0) return [Math.cos(beta * length), Math.sin(beta * length) / beta];
  return [Math.cosh(beta * length), Math.sinh(beta * length) / beta];
}

/** The funnel from its narrow end: resistance and reactance over `ρc/S`, and the flow out over the flow in. */
function throat(shape: FunnelShape, b: number, length: number, pitchHz: number): [number, number, number] {
  const a = MOUTH_M;
  const k = (2 * Math.PI * pitchHz) / SOUND_M_S;
  const m = flare(b, length);
  const flared = shape === "flared";
  const square = flared ? k * k - (m * m) / 4 : k * k;
  const atA = flared ? (m * a) / 2 : (b - a) / length;
  const atB = flared ? (m * b) / 2 : (b - a) / length;
  const [resistance, reactance] = piston(k * b);
  const q = [b * resistance, b * reactance];
  const dq = [atB * resistance, atB * reactance - k * b];
  const [cosine, sine] = swing(square, length);
  const p = q.map((v, i) => (v * cosine - dq[i] * sine) / a);
  const dp = q.map((v, i) => (v * square * sine + dq[i] * cosine - atA * p[i]) / a);
  const size = dp[0] ** 2 + dp[1] ** 2;
  const into = (a * a * Math.sqrt(size)) / k;
  return [(k * (p[1] * dp[0] - p[0] * dp[1])) / size, (-k * (p[0] * dp[0] + p[1] * dp[1])) / size, (b * b) / into];
}

/** What a wave of flow 1 does at this load: the share of its power that gets out, and the flow there. */
function meets(resistance: number, reactance: number): [number, number] {
  const size = (1 + resistance) ** 2 + reactance ** 2;
  return [(4 * resistance) / size, 2 / Math.sqrt(size)];
}

/** The funnel's gain straight ahead at one pitch, and its two parts. */
export function gain(shape: FunnelShape, openingCm: number, lengthCm: number, pitchHz: number): FunnelGain {
  const [outBare, flowBare] = meets(...piston(((2 * Math.PI * pitchHz) / SOUND_M_S) * MOUTH_M));
  const [resistance, reactance, carried] = throat(shape, openingCm / 200, lengthCm / 100, pitchHz);
  const [out, flow] = meets(resistance, reactance);
  const load = 10 * Math.log10(out / outBare);
  const axis = 20 * Math.log10((flow * carried) / flowBare);
  return { out_bare: outBare, out, load_db: load, aim_db: axis - load, axis_db: axis };
}

/** Everything the page shows of this funnel. */
export function figures(funnel: Funnel): FunnelFigures {
  checkFunnel(funnel);
  const { shape, length_cm: length, pitch_hz: pitch, angle_deg: angle } = funnel;
  const radius = funnel.opening_cm / 200;
  const now = gain(shape, funnel.opening_cm, length, pitch);
  const ahead = 10 ** (now.axis_db / 20);
  const edge = (EDGE * SOUND_M_S) / (2 * Math.PI * pitch * radius);
  return {
    gain: now,
    ahead,
    far: ahead * Math.abs(beam(radius, pitch, angle)),
    far_bare: Math.abs(beam(MOUTH_M, pitch, angle)),
    ratio: radius / MOUTH_M,
    cutoff_hz: shape === "flared" ? (flare(radius, length / 100) * SOUND_M_S) / (4 * Math.PI) : null,
    rim_hz: SOUND_M_S / (2 * Math.PI * radius),
    wave_m: SOUND_M_S / pitch,
    edge_deg: edge <= 1 ? (Math.asin(edge) * 180) / Math.PI : null,
  };
}

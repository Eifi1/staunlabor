/**
 * The bent paper clip, in the browser: a port of `backend/staunlabor/domain/experiments/metal_fatigue.py` — the strain of a bent wire's
 * outermost layer, the bends that a steel lasts at that strain, how much of the wire's life each bend uses up, and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the wire is bent while the reader watches and moves the sliders. A closed formula, its inverse by bisection and a sum, no time
 * loop. Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

const E_KSI = 29979;
const STRENGTH_KSI = 128.2;
const STRENGTH_EXPONENT = -0.1235;
const DUCTILITY = 0.729;
const DUCTILITY_EXPONENT = -0.5814;
export const ANGLE_DEG: readonly [number, number] = [10, 90];
export const WIRE_MM: readonly [number, number] = [0.5, 1.6];
export const LENGTH_MM: readonly [number, number] = [4, 20];
const POWERS = [-2, 14] as const;
const HALVINGS = 60;
const SAME = 1e-9;

/** Keshevan's 31 bars: the strain's amplitude and the reversals to failure. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [0.35, 5],
  [0.25, 9],
  [0.23, 7],
  [0.21, 11],
  [0.2, 11],
  [0.15, 17],
  [0.14, 21],
  [0.1, 28],
  [0.1, 37],
  [0.052, 104],
  [0.051, 132],
  [0.0264, 294],
  [0.0209, 484],
  [0.0188, 400],
  [0.0182, 640],
  [0.0158, 642],
  [0.0125, 1010],
  [0.0125, 3300],
  [0.0075, 2000],
  [0.0054, 4400],
  [0.005, 4706],
  [0.005, 6680],
  [0.0037, 30040],
  [0.003, 33700],
  [0.0025, 42000],
  [0.00175, 122700],
  [0.0015, 280000],
  [0.00125, 654000],
  [0.001, 800000],
  [0.0009, 2428000],
  [0.00085, 16000000],
];

/** To either side, or to one side and straight again. */
export type Sides = "both" | "one";

/** The engine's `Setup`: how far the wire is bent, degrees, its thickness and the bend's length along it, mm. */
export interface Setup {
  angle_deg: number;
  wire_mm: number;
  length_mm: number;
  sides: Sides;
}

/** The engine's `Clip`: the wire's angle from straight, its bends so far and how much of its life they used up. */
export interface Clip {
  at_deg: number;
  bends: number;
  used: number;
}

/** The engine's `ClipFigures`. */
export interface ClipFigures {
  strain: number;
  plastic: number;
  radius_mm: number;
  share: number;
  bends: number;
}

export const NEW_CLIP: Clip = { at_deg: 0, bends: 0, used: 0 };

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds = [
    ["angle_deg", s.angle_deg, ANGLE_DEG],
    ["wire_mm", s.wire_mm, WIRE_MM],
    ["length_mm", s.length_mm, LENGTH_MM],
  ] as const;
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (s.sides !== "both" && s.sides !== "one") throw new Error("sides must be both or one");
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const strain = (s: Setup, turn: number) => (radians(turn) * s.wire_mm) / (4 * s.length_mm);
const elasticAt = (count: number) => (STRENGTH_KSI / E_KSI) * count ** STRENGTH_EXPONENT;

/** The strain's amplitude at which the steel breaks after `count` reversals. */
export const strainAt = (count: number) => elasticAt(count) + DUCTILITY * count ** DUCTILITY_EXPONENT;

/** How many reversals of that amplitude the steel lasts. */
function reversals(amplitude: number): number {
  let [low, high]: [number, number] = [...POWERS];
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (strainAt(10 ** middle) > amplitude) low = middle;
    else high = middle;
  }
  return 10 ** ((low + high) / 2);
}

const steadyDeg = (s: Setup) => (s.sides === "both" ? 2 * s.angle_deg : s.angle_deg);

function nextDeg(s: Setup, at: number): number {
  if (s.sides === "both") return at > SAME ? -s.angle_deg : s.angle_deg;
  return Math.abs(at) > SAME ? 0 : s.angle_deg;
}

/** How many more bends to break it, the last one counted, all as the setup has them. */
export function left(s: Setup, clip: Clip): number {
  checkSetup(s);
  if (clip.used >= 1) return 0;
  const first = 1 / reversals(strain(s, Math.abs(nextDeg(s, clip.at_deg) - clip.at_deg)));
  const rest = 1 - clip.used - first;
  return 1 + Math.max(0, Math.ceil(rest * reversals(strain(s, steadyDeg(s))) - SAME));
}

/** The wire after `count` more bends, or after the one that breaks it. */
export function bend(s: Setup, clip: Clip, count: number): Clip {
  checkSetup(s);
  if (!(Number.isInteger(count) && count >= 1)) throw new Error("count must be a whole number from 1");
  if (!(Math.abs(clip.at_deg) <= ANGLE_DEG[1] && clip.used >= 0 && clip.used <= 1 && clip.bends >= 0)) {
    throw new Error("no such wire");
  }
  if (clip.used >= 1) return clip;
  const to = nextDeg(s, clip.at_deg);
  const most = left(s, clip);
  const done = Math.min(count, most);
  const first = 1 / reversals(strain(s, Math.abs(to - clip.at_deg)));
  const used = clip.used + first + (done - 1) / reversals(strain(s, steadyDeg(s)));
  return {
    at_deg: done % 2 ? to : nextDeg(s, to),
    bends: clip.bends + done,
    used: done === most ? 1 : Math.min(used, 1),
  };
}

export function figures(s: Setup): ClipFigures {
  checkSetup(s);
  const amplitude = strain(s, steadyDeg(s));
  const count = reversals(amplitude);
  return {
    strain: amplitude,
    plastic: 1 - elasticAt(count) / amplitude,
    radius_mm: s.length_mm / radians(s.angle_deg),
    share: 1 / count,
    bends: left(s, NEW_CLIP),
  };
}

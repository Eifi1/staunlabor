/**
 * The ruler on the table's edge, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ruler_buzz.py` — the ruler in the air from the finger on, the ruler on the edge, the
 * tone of a round made of half a swing of each, what each change leaves the lowest swing, the shapes and the tip's way — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the rulers swing. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

export const ROOT = 1.8751040687119611;
export type Material = "steel" | "beech" | "polystyrene";
export const MATERIALS: Record<Material, readonly [number, number]> = {
  steel: [200e9, 7900.0],
  beech: [11.86e9, 720.0],
  polystyrene: [3.0e9, 1050.0],
};
export const LENGTH_CM: readonly [number, number] = [8.0, 25.0];
export const THICKNESS_MM: readonly [number, number] = [0.5, 3.0];
export const GAP_CM: readonly [number, number] = [0.0, 3.0];
export const QUALITY = 50.0;
export const STEPS = 400;

/** The engine's `Ruler`. */
export interface Ruler {
  length_cm: number;
  thickness_mm: number;
  gap_cm: number;
  material: Material;
}

/** The engine's `Motion`: the tones above and below the table's plane and of the round, Hz, the tip's height above for 1
 *  below, and the share a change leaves the lowest swing. */
export interface Motion {
  up_hz: number;
  down_hz: number;
  tone_hz: number;
  rise: number;
  kept: number;
}

/** The engine's `RulerFigures`. */
export interface RulerFigures {
  whole: Motion;
  half: Motion;
  ratio: number;
}

const { sin, cos, sinh, cosh, sqrt, PI } = Math;

function check(ruler: Ruler): void {
  const bounds: [number, readonly [number, number], string][] = [
    [ruler.length_cm, LENGTH_CM, "the ruler hangs over by 8 to 25 cm"],
    [ruler.thickness_mm, THICKNESS_MM, "the ruler is 0.5 to 3 mm thick"],
    [ruler.gap_cm, GAP_CM, "the finger presses 0 to 3 cm behind the edge"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(says);
  }
  if (!Object.hasOwn(MATERIALS, ruler.material)) throw new Error("the ruler is of steel, beech or polystyrene");
}

/** `βL` of the ruler that lies on the edge, the finger `gapShare` of the overhang behind it. */
function downRoot(gapShare: number): number {
  if (gapShare === 0) return ROOT;
  let low = 0;
  let high = ROOT;
  for (;;) {
    const x = (low + high) / 2;
    if (x === low || x === high) return x;
    const p = x * gapShare;
    const behind = (cosh(p) * sin(p) - sinh(p) * cos(p)) * (1 + cosh(x) * cos(x));
    const over = (cosh(x) * sin(x) - sinh(x) * cos(x)) * (1 - cosh(p) * cos(p));
    if (behind > over) low = x;
    else high = x;
  }
}

/** A beam clamped at naught, naught again at `end` (`bent` = −1) or no longer bent there (`bent` = 1). */
function held(z: number, end: number, bent: 1 | -1): number {
  const c = (cosh(end) + bent * cos(end)) / (sinh(end) + bent * sin(end));
  return cosh(z) - cos(z) - c * (sinh(z) - sin(z));
}

/** The part over the edge while the ruler lies on it: `b·sinh z + c·sin z + d·(cosh z − cos z)`, 1 at the tip `x`. */
function over(x: number): [number, number, number] {
  const most = cosh(x) + cos(x);
  const least = sinh(x) - sin(x);
  const det = cosh(x) * sin(x) - sinh(x) * cos(x);
  const b = (most * cos(x) - sin(x) * least) / det;
  const c = (cosh(x) * most - sinh(x) * least) / det;
  const tip = b * sinh(x) + c * sin(x) + cosh(x) - cos(x);
  return [b / tip, c / tip, 1 / tip];
}

/** The ruler's shape for 1 at the tip, over the share of the way from the finger to the tip: while the tip is above the
 *  table's plane, or below. The root and the coefficients are worked out once for all its places. */
export function shapeOf(lengthCm: number, gapCm: number, above: boolean): (along: number) => number {
  if (above || gapCm === 0) return (along) => held(ROOT * along, ROOT, 1) / held(ROOT, ROOT, 1);
  const x = downRoot(gapCm / lengthCm);
  const beta = x / lengthCm;
  const [b, c, d] = over(x);
  const end = beta * gapCm;
  const turned = (cosh(end) - cos(end)) / (sinh(end) - sin(end));
  const steep = sinh(end) + sin(end) - turned * (cosh(end) - cos(end));
  return (along) => {
    const s = along * (lengthCm + gapCm);
    if (s < gapCm) return (held(beta * s, end, -1) * (b + c)) / steep;
    const z = beta * (s - gapCm);
    return b * sinh(z) + c * sin(z) + d * (cosh(z) - cos(z));
  };
}

/** `∫u²`, `∫v²` and `∫uv` of the shapes above and below, by Simpson's rule. */
function shared(lengthCm: number, gapCm: number): [number, number, number] {
  const above = shapeOf(lengthCm, gapCm, true);
  const below = shapeOf(lengthCm, gapCm, false);
  let uu = 0;
  let vv = 0;
  let uv = 0;
  for (let n = 0; n <= STEPS; n += 1) {
    const weight = n === 0 || n === STEPS ? 1 : n % 2 === 1 ? 4 : 2;
    const u = above(n / STEPS);
    const v = below(n / STEPS);
    uu += weight * u * u;
    vv += weight * v * v;
    uv += weight * u * v;
  }
  return [uu, vv, uv];
}

function motionOf(ruler: Ruler): Motion {
  const [young, density] = MATERIALS[ruler.material];
  const metres = ruler.length_cm / 100;
  const gap = ruler.gap_cm / 100;
  const stiff = ((ruler.thickness_mm / 1000) * sqrt(young / (12 * density))) / (2 * PI);
  const up_hz = stiff * (ROOT / (metres + gap)) ** 2;
  const down_hz = stiff * (downRoot(gap / metres) / metres) ** 2;
  const tone_hz = 2 / (1 / up_hz + 1 / down_hz);
  if (gap === 0) return { up_hz, down_hz, tone_hz, rise: 1, kept: 1 };
  const [uu, vv, uv] = shared(ruler.length_cm, ruler.gap_cm);
  return { up_hz, down_hz, tone_hz, rise: ((uv / uu) * down_hz) / up_hz, kept: (uv * uv) / (uu * vv) };
}

/** The page's numbers for this ruler and one half as long. */
export function figures(ruler: Ruler): RulerFigures {
  check(ruler);
  const whole = motionOf(ruler);
  const half = motionOf({ ...ruler, length_cm: ruler.length_cm / 2 });
  return { whole, half, ratio: half.tone_hz / whole.tone_hz };
}

/** Where the tip is `t` seconds after it was let go from 1 below the table's plane. */
export function swing(motion: Motion, t: number): number {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("time is counted from the letting go");
  const down = 1 / motion.down_hz;
  const up = 1 / motion.up_hz;
  const turns = t * motion.tone_hz;
  const rounds = Math.floor(turns);
  const rest = (turns - rounds) / motion.tone_hz;
  const height = motion.kept ** rounds * Math.exp((-PI * motion.tone_hz * t) / QUALITY);
  if (rest < down / 4) return -height * cos((2 * PI * rest) / down);
  if (rest < down / 4 + up / 2) return height * motion.rise * sin((2 * PI * (rest - down / 4)) / up);
  return -height * motion.kept * sin((2 * PI * (rest - down / 4 - up / 2)) / down);
}

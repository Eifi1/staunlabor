/**
 * The same grey twice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/simultaneous_contrast.py` — a grey's light and
 * lightness, the surround's weight on the patch and on the stripes, what the filter answers,
 * the grey it would ask for, the weight that explains a match and the chart's two lines —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the visitor moves a patch's grey and the sliders, and the figures and the ramp
 * follow at once. Closed forms, no time loop. Not ported: the exhibit's start, which the
 * page takes from the defaults, and Gilchrist's figures, which only the text names. A change
 * to the model is made in Python first.
 */

import { erf } from "./hermann";

export const SCENES = ["grounds", "stripes"] as const;
export const LEVEL_MAX = 255;
export const HEIGHT_MIN = 0.5;
export const HEIGHT_MAX = 6.0;
export const SPREAD_MIN = 0.1;
export const SPREAD_MAX = 5.0;
export const REACH = 9.0;
/** The rounds of the match: the left patch's level, where the right one starts. */
export const ROUNDS = [
  [118, 170],
  [140, 90],
  [105, 160],
  [132, 185],
  [124, 80],
  [146, 100],
] as const;
export const SPREADS = Array.from({ length: 40 }, (_, k) => (k + 1) / 10);

export type SceneKind = (typeof SCENES)[number];

/** The engine's `Scene`. */
export interface Scene {
  scene: SceneKind;
  dark: number;
  light: number;
  left: number;
  right: number;
  weight: number;
  spread: number;
  height: number;
}

/** The engine's `SamegreyFigures`. */
export interface SamegreyFigures {
  left: number;
  right: number;
  dark: number;
  light: number;
  difference: number;
  own_part: number;
  pull: number;
  shift: number;
  match_level: number | null;
  reads_left: number;
  reads_right: number;
  weight_for: number | null;
}

function whole(level: number): void {
  if (!Number.isInteger(level) || level < 0 || level > LEVEL_MAX) {
    throw new Error("a grey is a whole number from 0 to 255");
  }
}

/** The engine's `Scene.__post_init__`: the same bounds, the same refusals. */
function checkScene(s: Scene): void {
  if (!SCENES.includes(s.scene)) throw new Error("the patches lie on two grounds or in stripes");
  for (const level of [s.dark, s.light, s.left, s.right]) whole(level);
  if (s.dark >= s.light) throw new Error("the dark ground is darker than the light one");
  if (!(s.weight >= 0 && s.weight <= 1)) throw new Error("the surround's weight is 0 to 1");
  if (!(s.spread >= SPREAD_MIN && s.spread <= SPREAD_MAX)) {
    throw new Error("the surround spreads over 0.1 to 5 patch widths");
  }
  if (!(s.height >= HEIGHT_MIN && s.height <= HEIGHT_MAX)) {
    throw new Error("a patch is 0.5 to 6 times as tall as wide");
  }
}

export function lightOf(level: number): number {
  whole(level);
  const c = level / LEVEL_MAX;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function lightness(level: number): number {
  const y = lightOf(level);
  const f = y > (6 / 29) ** 3 ? y ** (1 / 3) : (y * (29 / 6) ** 2) / 3 + 4 / 29;
  return 116 * f - 16;
}

export function levelNear(target: number): number | null {
  if (!(target >= 0 && target <= 100)) return null;
  let low = 0;
  let high = LEVEL_MAX;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (lightness(middle) <= target) low = middle;
    else high = middle;
  }
  return target - lightness(low) <= lightness(high) - target ? low : high;
}

const within = (half: number, spread: number) => erf(half / (spread * Math.sqrt(2)));

function ownPart(s: Scene): number {
  const tall = s.scene === "grounds" ? 1.0 : s.height;
  return within(0.5, s.spread) * within(tall / 2, s.spread);
}

export function ownStripes(spread: number): number {
  let total = within(0.5, spread);
  for (let inner = 1.5; inner <= REACH * spread; inner += 2) {
    total += within(inner + 1, spread) - within(inner, spread);
  }
  return total;
}

function pull(s: Scene): number {
  return s.scene === "grounds" ? 1 - ownPart(s) : 2 * ownStripes(s.spread) - 1 - ownPart(s);
}

const contrast = (s: Scene) => lightness(s.light) - lightness(s.dark);

function shift(s: Scene): number {
  return (s.weight * pull(s) * contrast(s)) / (1 - s.weight * ownPart(s));
}

function reading(s: Scene, side: "left" | "right"): number {
  const grey = lightness(side === "left" ? s.left : s.right);
  const own = lightness(side === "left" ? s.dark : s.light);
  const other = lightness(side === "left" ? s.light : s.dark);
  const part = ownPart(s);
  const mine = s.scene === "grounds" ? 1.0 : ownStripes(s.spread);
  return grey - s.weight * (part * grey + (mine - part) * own + (1 - mine) * other);
}

function weightFor(s: Scene, difference: number): number | null {
  if (difference === 0) return 0.0;
  const below = pull(s) * contrast(s) + difference * ownPart(s);
  if (below === 0) return null;
  const w = difference / below;
  return w >= 0 && w <= 1 ? w : null;
}

export function figures(s: Scene): SamegreyFigures {
  checkScene(s);
  const left = lightness(s.left);
  const right = lightness(s.right);
  const asked = shift(s);
  return {
    left,
    right,
    dark: lightness(s.dark),
    light: lightness(s.light),
    difference: right - left,
    own_part: ownPart(s),
    pull: pull(s),
    shift: asked,
    match_level: levelNear(left + asked),
    reads_left: reading(s, "left"),
    reads_right: reading(s, "right"),
    weight_for: weightFor(s, right - left),
  };
}

/** The spread, and what the filter asks for on the grounds and in the stripes. */
export function spreadPath(s: Scene): [number, number, number][] {
  checkScene(s);
  return SPREADS.map((spread) => [
    spread,
    shift({ ...s, scene: "grounds", spread }),
    shift({ ...s, scene: "stripes", spread }),
  ]);
}

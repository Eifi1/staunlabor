/**
 * The wave that does not spread, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/canal_soliton.py` — the lone wave, the two that pass, the hump that only
 * spreads and the one that only steepens, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the water moves sixty times a second, and the reader's sliders change it at once.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G = 9.81;

export type Kind = "alone" | "two" | "spread" | "steep";
export const KINDS: readonly Kind[] = ["alone", "two", "spread", "steep"];
/** The sliders' ends: the canal's depth and the tall wave's height, m, the low one's height as a share of it. */
export const DEPTH_M: readonly [number, number] = [0.8, 2.5];
export const HEIGHT_M: readonly [number, number] = [0.1, 0.4];
export const SHARE: readonly [number, number] = [0.2, 0.8];

const WATCH = 4;
const APART = 5;
const SEEN = 9;
const VIEWS: Record<Exclude<Kind, "two">, readonly [number, number]> = {
  alone: [12, 12],
  spread: [36, 8],
  steep: [6, 6],
};
const WAVE_STEP = 0.02;
const WAVES = 400;

/** The engine's `Setup`: the canal's depth and the tall wave's height, m, the low one's as a share of it, what runs. */
export interface Setup {
  depth_m: number;
  height_m: number;
  share: number;
  kind: Kind;
}

/** The engine's `SolitonFigures`. */
export interface SolitonFigures {
  speed_m_s: number;
  length_m: number;
  low_m: number;
  low_speed_m_s: number;
  low_length_m: number;
  meeting_m: number;
  one_crest: boolean;
  jump_m: number;
  setback_m: number;
  run_s: number;
  ride_m: number;
  end_m: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounded = [
    [s.depth_m, DEPTH_M, "depth, m,"],
    [s.height_m, HEIGHT_M, "height, m,"],
    [s.share, SHARE, "low wave's share"],
  ] as const;
  for (const [value, [low, high], name] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`the ${name} must be ${low} to ${high}`);
  }
  if (!KINDS.includes(s.kind)) throw new Error("what runs is alone, two, spread or steep");
}

/** The speed of a wave that is long and very low, m/s. */
export const calmSpeed = (s: Setup) => Math.sqrt(G * s.depth_m);
const width = (s: Setup, heightM: number) => s.depth_m * Math.sqrt((4 * s.depth_m) / (3 * heightM));
const lead = (s: Setup, heightM: number) => (calmSpeed(s) * heightM) / (2 * s.depth_m);

function breakingS(s: Setup): number {
  return width(s, s.height_m) / ((3 * lead(s, s.height_m) * 4) / (3 * Math.sqrt(3)));
}

function runS(s: Setup): number {
  if (s.kind === "two") {
    const low = s.share * s.height_m;
    const apart = APART * (width(s, s.height_m) + width(s, low));
    return (2 * apart) / (lead(s, s.height_m) - lead(s, low));
  }
  if (s.kind === "steep") return breakingS(s);
  return (WATCH * 6 * width(s, s.height_m) ** 3) / (calmSpeed(s) * s.depth_m ** 2);
}

function riderLead(s: Setup): number {
  const tall = lead(s, s.height_m);
  return s.kind === "two" ? (tall + lead(s, s.share * s.height_m)) / 2 : tall;
}

/** What is seen back from the rider and ahead of him, m. */
export function seen(s: Setup): [number, number] {
  if (s.kind === "two") {
    const half = (SEEN * (width(s, s.height_m) + width(s, s.share * s.height_m))) / 2;
    return [half, half];
  }
  const [back, ahead] = VIEWS[s.kind];
  return [back * width(s, s.height_m), ahead * width(s, s.height_m)];
}

function crest(s: Setup, heightM: number, x: number): number {
  return heightM / Math.cosh(x / width(s, heightM)) ** 2;
}

function pair(s: Setup, x: number, afterS: number): number {
  const low = s.share * s.height_m;
  const [k1, k2] = [1 / width(s, s.height_m), 1 / width(s, low)];
  const half = ((lead(s, s.height_m) - lead(s, low)) * afterS) / 2;
  const [a, b] = [k1 * (x - half), k2 * (x + half)];
  const [p, m] = [k1 + k2, k1 - k2];
  // Every term over e to the largest power, or cosh runs out of the floats' range.
  const top = Math.max(Math.abs(a + b), Math.abs(a - b));
  const [up, down] = [Math.exp(a + b - top), Math.exp(-a - b - top)];
  const [fore, aft] = [Math.exp(a - b - top), Math.exp(b - a - top)];
  const total = up + down + (p / m) * (fore + aft);
  const slope = (p * (up - down + fore - aft)) / total;
  const bend = (p * (p * (up + down) + m * (fore + aft))) / total;
  return ((4 * s.depth_m ** 3) / 3) * (bend - slope * slope);
}

/** The Fourier sum's waves with their weights, worked out once: the engine does it in every term. */
const TERMS: readonly (readonly [number, number])[] = Array.from({ length: WAVES }, (_, i) => {
  const q = (i + 0.5) * WAVE_STEP;
  return [q, (WAVE_STEP * q) / Math.sinh((Math.PI * q) / 2)];
});

function spread(y: number, t: number): number {
  let total = 0;
  for (const [q, weight] of TERMS) total += weight * Math.cos(q * (y + q * q * t));
  return total;
}

/** A point of the water `tS` seconds into the run: metres ahead of the rider, height in m. Where the hump only
 *  steepens, `x` is where that water started. */
export function surface(s: Setup, x: number, tS: number): [number, number] {
  if (s.kind === "alone") return [x, crest(s, s.height_m, x)];
  if (s.kind === "two") return [x, pair(s, x, tS - runS(s) / 2)];
  if (s.kind === "steep") {
    const height = crest(s, s.height_m, x);
    return [x + (3 * lead(s, height) - lead(s, s.height_m)) * tS, height];
  }
  const y = (x + lead(s, s.height_m) * tS) / width(s, s.height_m);
  return [x, s.height_m * spread(y, (WATCH * tS) / runS(s))];
}

function spreadHeight(): number {
  let [low, high] = [-4, -1];
  for (let i = 0; i < 40; i++) {
    const [a, b] = [low + (high - low) / 3, high - (high - low) / 3];
    if (spread(a, WATCH) < spread(b, WATCH)) low = a;
    else high = b;
  }
  return spread((low + high) / 2, WATCH);
}

export function figures(s: Setup): SolitonFigures {
  checkSetup(s);
  const [calm, low] = [calmSpeed(s), s.share * s.height_m];
  const [wide, lowWide] = [width(s, s.height_m), width(s, low)];
  const shift = Math.log((lowWide + wide) / (lowWide - wide));
  // sech² is a half where cosh is √2.
  const half = 2 * Math.acosh(Math.SQRT2);
  const run = runS(s);
  return {
    speed_m_s: calm + lead(s, s.height_m),
    length_m: half * wide,
    low_m: low,
    low_speed_m_s: calm + lead(s, low),
    low_length_m: half * lowWide,
    meeting_m: s.height_m - low,
    one_crest: 3 * s.share < 1,
    jump_m: wide * shift,
    setback_m: lowWide * shift,
    run_s: run,
    ride_m: (calm + riderLead(s)) * run,
    end_m: s.height_m * (s.kind === "spread" ? spreadHeight() : 1),
  };
}

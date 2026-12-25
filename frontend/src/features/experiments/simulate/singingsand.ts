/**
 * The dune that hums, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/booming_dune.py` — how often a grain falls over the next, whether the layers fall
 * in step, how the surface moves with them, and the other account's tone — held to it by `simulate.test.ts`.
 *
 * Why here: the grains are drawn at 60 frames a second and follow the reader's sliders. A change to the model is made in
 * Python first.
 */

type Pair = readonly [number, number];
const GRAVITY = 9.81;
const BEAT = 0.4;
const SINGS_FROM_MS = 0.23;
export const LAYERS = 6;
const MIXED = 2.0;
const ORDER = [3, 0, 5, 1, 4, 2] as const;
const DRY_MS = 230.0;
const BELOW_MS = 300.0;
export const GRAIN_MM: Pair = [0.15, 0.35];
export const FLOW_MM: Pair = [1.0, 8.0];
export const DRY_M: Pair = [1.0, 4.0];

/** Six dunes: the grain, mm, and the tone, Hz. */
export const DUNES: readonly Pair[] = [
  [0.2, 92.8],
  [0.163, 103.0],
  [0.21, 87.0],
  [0.27, 75.0],
  [0.34, 63.0],
  [0.183, 90.0],
];
/** The big Dumont dune: the tone calculated from the layer and the one measured, Hz, each with its error. */
export const DUMONT: readonly (readonly [number, number, number, number])[] = [
  [90.0, 30.0, 92.0, 5.0],
  [93.0, 34.0, 92.0, 5.0],
  [71.0, 18.0, 92.0, 5.0],
  [60.0, 21.0, 92.0, 5.0],
  [94.0, 26.0, 86.0, 5.0],
  [101.0, 36.0, 84.0, 8.0],
  [136.0, 41.0, 84.0, 10.0],
  [70.0, 24.0, 82.0, 6.0],
  [92.0, 25.0, 81.0, 5.0],
  [105.0, 42.0, 83.0, 6.0],
  [111.0, 31.0, 84.0, 4.0],
  [60.0, 18.0, 85.0, 4.0],
];

/** The engine's `Dune`. */
export interface Dune {
  sand: "even" | "mixed";
  grain_mm: number;
  flow_mm: number;
  dry_m: number;
}

/** The engine's `DuneFigures`. */
export interface DuneFigures {
  tone_hz: number;
  low_hz: number;
  high_hz: number;
  grains: number;
  surface_ms: number;
  least_mm: number;
  in_step: boolean;
  layer_hz: number;
}

/** The engine's `Dune.__post_init__`: the same bounds, the same refusals. */
function checkDune(dune: Dune): void {
  if (!["even", "mixed"].includes(dune.sand)) throw new Error("the sand is even or mixed");
  const bounded: readonly (readonly [number, Pair, string])[] = [
    [dune.grain_mm, GRAIN_MM, "the grain in millimetres"],
    [dune.flow_mm, FLOW_MM, "the sliding layer in millimetres"],
    [dune.dry_m, DRY_M, "the dry sand in metres"],
  ];
  for (const [value, [low, high], name] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${name}: ${low} to ${high}`);
  }
}

/** How often a grain falls over the next, Hz: `0.4·√(g/d)`. */
export function beat(grainMm: number): number {
  return BEAT * Math.sqrt(GRAVITY / (grainMm / 1000));
}

/** The grain of each drawn layer, mm, from the bottom up. */
export function sizes(dune: Dune): number[] {
  return ORDER.map((place) =>
    dune.sand === "even" ? dune.grain_mm : dune.grain_mm * MIXED ** (0.5 - place / (LAYERS - 1)),
  );
}

/** The tone of a dry layer `dryM` deep as a waveguide, Hz. */
function layerTone(dryM: number): number {
  return DRY_MS / (2 * dryM * Math.sqrt(1 - (DRY_MS / BELOW_MS) ** 2));
}

export function figures(dune: Dune): DuneFigures {
  checkDune(dune);
  const tone = beat(dune.grain_mm);
  const beats = sizes(dune).map(beat);
  const surfaceMs = (tone * dune.flow_mm) / 1000;
  return {
    tone_hz: tone,
    low_hz: Math.min(...beats),
    high_hz: Math.max(...beats),
    grains: dune.flow_mm / dune.grain_mm,
    surface_ms: surfaceMs,
    least_mm: (1000 * SINGS_FROM_MS) / tone,
    in_step: surfaceMs >= SINGS_FROM_MS,
    layer_hz: layerTone(dune.dry_m),
  };
}

/** How many grains each drawn layer has fallen over since the start, from the bottom up; out of step they start apart. */
export function turns(dune: Dune, seconds: number): number[] {
  const apart = figures(dune).in_step ? 0 : 1 / LAYERS;
  return sizes(dune).map((size, k) => beat(size) * seconds + k * apart);
}

/** How far a layer stands above its hollows, in grain diameters. */
export function lift(turned: number): number {
  const part = turned - Math.floor(turned);
  const aside = 0.5 - Math.min(part, 1 - part);
  return Math.sqrt(1 - aside ** 2) - Math.sqrt(0.75);
}

/** How far the surface of the drawn layers stands above its lowest, in grain diameters. */
export function surface(dune: Dune, seconds: number): number {
  return turns(dune, seconds).reduce((sum, turned) => sum + lift(turned), 0);
}

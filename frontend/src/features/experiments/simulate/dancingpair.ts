/**
 * Two bodies about their common point, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/barycentre.py` —
 * where the barycentre of two bodies lies, the two circles round it and how fast each goes — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawing follows at once. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

const G = 6.6743e-11;
export const RATIO = [1e-6, 1] as const;
export const DISTANCE = [0.25, 4] as const;
const EDGE = 5e-4;

/** The engine's `PAIRS`, in the order the page offers them. */
export const PAIR_NAMES = ["pluto", "moon", "jupiter", "earth"] as const;
export type PairName = (typeof PAIR_NAMES)[number];

interface Pair {
  heavy_kg: number;
  heavy_km: number;
  ratio: number;
  light_km: number;
  apart_km: number;
}

export const PAIRS: Readonly<Record<PairName, Pair>> = {
  pluto: { heavy_kg: 1.3025e22, heavy_km: 1188.3, ratio: 0.12205, light_km: 606, apart_km: 19595.764 },
  moon: { heavy_kg: 5.97217e24, heavy_km: 6371, ratio: 0.0123, light_km: 1737.1513, apart_km: 384399 },
  jupiter: { heavy_kg: 1.988475e30, heavy_km: 695700, ratio: 9.54563e-4, light_km: 69886, apart_km: 7.78479e8 },
  earth: { heavy_kg: 1.988475e30, heavy_km: 695700, ratio: 3.00339e-6, light_km: 6371, apart_km: 1.49598023e8 },
};

/** The engine's `Setup`: the pair, the lighter body's mass as a share of the heavier one's, and the distance as a share of the real one. */
export interface Setup {
  pair: PairName;
  ratio: number;
  distance: number;
}

/** The engine's `Figures`. */
export interface DancingpairFigures {
  state: "inside" | "surface" | "outside" | "middle";
  apart_km: number;
  heavy_path_km: number;
  light_path_km: number;
  heavy_km: number;
  light_km: number;
  reach: number;
  height_km: number;
  edge_km: number;
  round_d: number;
  heavy_m_s: number;
  light_m_s: number;
  momentum_share: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!PAIR_NAMES.includes(s.pair)) throw new Error(`no such pair: ${s.pair}`);
  if (!within(s.ratio, RATIO)) {
    throw new Error("the lighter body has a millionth of the heavier one's mass up to all of it");
  }
  if (!within(s.distance, DISTANCE)) throw new Error("the distance is 0.25 to 4 times the real one");
}

/** The distance at which the point lies at the heavier body's surface, in that body's radii: `1 + m₁/m₂`. */
export function border(ratio: number): number {
  return 1 + 1 / ratio;
}

function stateOf(ratio: number, reach: number): DancingpairFigures["state"] {
  if (ratio === 1) return "middle";
  if (Math.abs(reach - 1) < EDGE) return "surface";
  return reach > 1 ? "outside" : "inside";
}

/** The page's numbers at `s`. */
export function figures(s: Setup): DancingpairFigures {
  checkSetup(s);
  const p = PAIRS[s.pair];
  const apart = s.distance * p.apart_km;
  const heavyPath = (apart * s.ratio) / (1 + s.ratio);
  const lightPath = apart - heavyPath;
  const roundS = 2 * Math.PI * Math.sqrt((1000 * apart) ** 3 / (G * p.heavy_kg * (1 + s.ratio)));
  const reach = heavyPath / p.heavy_km;
  return {
    state: stateOf(s.ratio, reach),
    apart_km: apart,
    heavy_path_km: heavyPath,
    light_path_km: lightPath,
    heavy_km: p.heavy_km,
    light_km: p.light_km * Math.cbrt(s.ratio / p.ratio),
    reach,
    height_km: heavyPath - p.heavy_km,
    edge_km: p.heavy_km * border(s.ratio),
    round_d: roundS / 86400,
    heavy_m_s: (2 * Math.PI * 1000 * heavyPath) / roundS,
    light_m_s: (2 * Math.PI * 1000 * lightPath) / roundS,
    momentum_share: s.ratio / (1 + s.ratio),
  };
}

/**
 * Falling light, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/gravitational_redshift.py` — the shift of
 * light that falls or climbs, the speed that undoes it, and how far two counters behind the absorber differ — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawing follows at once. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

const G0 = 9.80665;
const C = 299_792_458;
const RAY_EV = 14_412.497;
const WIDTH = 1.13e-12;
const DEPTH = 0.3;
const SHAKE_M_S = 1e-4;
const YEAR_S = 365.25 * 86400;
const CLOSE = 0.02;
export const HEIGHT_M = [0.3, 500] as const;
export const SPEED_UM_S = [-25, 25] as const;
export const RAYS_M = [1, 100_000] as const;
export const WAYS = ["falls", "climbs"] as const;
type Way = (typeof WAYS)[number];

/** The engine's `Setup`: which way the light goes, the height, m, the absorber's speed away from the source, µm/s, the rays, millions. */
export interface Setup {
  light: Way;
  height_m: number;
  speed_um_s: number;
  rays_m: number;
}

/** The engine's `Figures`: blue and more is positive, red and less negative. */
export interface FallinglightFigures {
  state: "matched" | "hidden" | "bluer" | "redder";
  shift: number;
  undo_um_s: number;
  net: number;
  gain_ev: number;
  ahead_ns_a: number;
  more_ppm: number;
  chance_ppm: number;
}

const within = (v: number, [low, high]: readonly [number, number]) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!WAYS.includes(s.light)) throw new Error(`the light falls or climbs, not ${s.light}`);
  if (!within(s.height_m, HEIGHT_M)) throw new Error("the height is 0.3 to 500 m");
  if (!within(s.speed_um_s, SPEED_UM_S)) throw new Error("the absorber moves at 25 µm/s at most");
  if (!within(s.rays_m, RAYS_M)) throw new Error("1 million to 100 billion rays are counted");
}

/** `D/(1 + (2δ/W)²)`: the share of the rays the absorber takes, `offset` (a share of their frequency) beside its line. */
export function taken(offset: number): number {
  return DEPTH / (1 + ((2 * offset) / WIDTH) ** 2);
}

/** `v/c`: the share of its frequency by which light shifts for a source or an absorber at `speed` m/s. */
export const doppler = (speed: number) => speed / C;

/** `(N₊ − N₋)/(N₊ + N₋)`: how many more rays get through while the source approaches than while it recedes. */
export function imbalance(offset: number): number {
  const shake = SHAKE_M_S / C;
  const near = taken(shake - offset);
  const far = taken(shake + offset);
  const difference = ((near * far) / DEPTH) * (2 / WIDTH) ** 2 * 4 * shake * offset;
  return difference / (2 - near - far);
}

function stateOf(s: Setup, undo: number, more: number, chance: number): FallinglightFigures["state"] {
  if (Math.abs(undo - s.speed_um_s) <= CLOSE * Math.abs(undo)) return "matched";
  if (Math.abs(more) < chance) return "hidden";
  return more > 0 ? "bluer" : "redder";
}

/** The page's numbers at `s`. */
export function figures(s: Setup): FallinglightFigures {
  checkSetup(s);
  const rate = (G0 * s.height_m) / C ** 2;
  const shift = s.light === "falls" ? rate : -rate;
  const undo = shift * C * 1e6;
  const net = (undo - s.speed_um_s) / 1e6 / C;
  const more = 1e6 * imbalance(net);
  const chance = 2e6 / Math.sqrt(s.rays_m * 1e6);
  return {
    state: stateOf(s, undo, more, chance),
    shift,
    undo_um_s: undo,
    net,
    gain_ev: RAY_EV * shift,
    ahead_ns_a: rate * YEAR_S * 1e9,
    more_ppm: more,
    chance_ppm: chance,
  };
}

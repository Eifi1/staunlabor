/**
 * The hailstone and the dent, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/hail_impact.py`
 * (both stones' mass, speed, momentum, energy and dent, and how many times the wider one has them), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the drawing and the chart follow the sliders at once. Closed forms, no time loop. Not ported: the page's start,
 * which it takes from the defaults. A change to the model is made in Python first.
 */

const G = 9.81;
const ICE_KG_M3 = 870;
const AIR_KG_M3 = 1.2;
export const STONE_CM: readonly [number, number] = [1, 8];
export const DRAG: readonly [number, number] = [0.4, 2];
const NEARLY = 0.99;
export const SHEET_M = 0.003;
const YIELD_PA = 215e6;
const SHARE = 0.0655;
const STRETCH = 0.3499;
const BEND = 0.9422;
const RATE = 2.09;
const RATE_POWER = 0.45;
const RATE_REF = 6700;
const RATE_ROOT = 4;

/** The engine's `Hail`: the reader's stone and the one beside it, cm across, and the drag coefficient. */
export interface Hail {
  stone_cm: number;
  other_cm: number;
  drag: number;
}

/** The engine's `Stone`: one stone as it strikes. */
export interface Stone {
  mass_g: number;
  speed_ms: number;
  momentum_ns: number;
  energy_j: number;
  dent_mm: number;
  nearly_m: number;
}

/** The engine's `HailFigures`. */
export interface HailFigures {
  stone: Stone;
  other: Stone;
  times_wide: number;
  times_mass: number;
  times_speed: number;
  times_energy: number;
}

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Hail.__post_init__`: the same bounds, the same refusals. */
function checkHail(hail: Hail): void {
  if (!within(hail.stone_cm, STONE_CM) || !within(hail.other_cm, STONE_CM))
    throw new Error("a stone is 1 to 8 cm wide");
  if (!within(hail.drag, DRAG)) throw new Error("the drag coefficient is 0.4 to 2");
}

/** How deep a dent a ball of ice leaves in the 3 mm sheet, mm. */
function dentMm(energyJ: number, speedMs: number): number {
  const rate = RATE * (speedMs / SHEET_M) ** RATE_POWER;
  const flow = YIELD_PA * (1 + (rate / RATE_REF) ** (1 / RATE_ROOT));
  const bent = (SHEET_M * BEND) / STRETCH;
  const deep = (4 * SHARE * energyJ) / (Math.PI * flow * SHEET_M * STRETCH);
  return (1000 * deep) / (2 * (bent + Math.sqrt(bent * bent + deep)));
}

export function stoneOf(widthCm: number, drag: number): Stone {
  const d = widthCm / 100;
  const mass = (ICE_KG_M3 * Math.PI * d ** 3) / 6;
  const speed = Math.sqrt((4 * ICE_KG_M3 * d * G) / (3 * AIR_KG_M3 * drag));
  const energy = (mass * speed * speed) / 2;
  return {
    mass_g: 1000 * mass,
    speed_ms: speed,
    momentum_ns: mass * speed,
    energy_j: energy,
    dent_mm: dentMm(energy, speed),
    nearly_m: ((-speed * speed) / (2 * G)) * Math.log(1 - NEARLY ** 2),
  };
}

/** Everything the page shows of the two stones. */
export function figures(hail: Hail): HailFigures {
  checkHail(hail);
  const stone = stoneOf(hail.stone_cm, hail.drag);
  const other = stoneOf(hail.other_cm, hail.drag);
  const [wide, narrow] = hail.stone_cm >= hail.other_cm ? [stone, other] : [other, stone];
  return {
    stone,
    other,
    times_wide: Math.max(hail.stone_cm, hail.other_cm) / Math.min(hail.stone_cm, hail.other_cm),
    times_mass: wide.mass_g / narrow.mass_g,
    times_speed: wide.speed_ms / narrow.speed_ms,
    times_energy: wide.energy_j / narrow.energy_j,
  };
}

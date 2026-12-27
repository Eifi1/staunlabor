/**
 * Cooking with sunlight, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/solar_cooker.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the water warms while the reader watches and shades the dish at any moment. No time loop of small steps: the way
 * from one moment to the next is exact. Not ported: the page's start, which the page takes from the defaults. A change to the
 * model is made in Python first.
 */

const WATER_J_KGK = 4186.0;
const POT_J_K = 1435.2;
const STEAM_J_KG = 2.257e6;
export const BOIL_C = 100.0;
/** The highest temperature the figures name, °C. */
export const TRUSTED_C = 160.0;
const DISH_M: readonly [number, number] = [0.1, 5.0];
const SUN_W_M2: readonly [number, number] = [50.0, 1_400.0];
const SHARE: readonly [number, number] = [0.01, 1.0];
const WATER_KG: readonly [number, number] = [0.1, 50.0];
const LOSS_W_K: readonly [number, number] = [0.05, 50.0];
const AIR_C: readonly [number, number] = [-30.0, 50.0];

/** The engine's `Cooker`: the dish across, m; the direct sun, W/m²; how much of its light becomes heat in the pot; the water, kg;
 *  what the pot loses for each degree above the air, W/K; the air and the water at the start, °C. */
export interface Cooker {
  dish_m: number;
  sun_w_m2: number;
  share: number;
  water_kg: number;
  loss_w_k: number;
  air_c: number;
}

/** The engine's `SunovenFigures`. */
export interface SunovenFigures {
  sunlight_w: number;
  caught_w: number;
  lost_w: number;
  net_w: number;
  hottest_c: number | null;
  boil_min: number | null;
  least_dish_m: number;
  water_kj: number;
  steam_g_min: number;
}

const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** What the engine's `Cooker` refuses, and water colder than the air or above the boil. */
function check(cooker: Cooker, water: number): void {
  if (!within(cooker.dish_m, DISH_M)) throw new Error("the dish is 0.1 to 5 m across");
  if (!within(cooker.sun_w_m2, SUN_W_M2)) throw new Error("the sun gives 50 to 1400 W/m²");
  if (!within(cooker.share, SHARE)) throw new Error("the share is 0.01 to 1");
  if (!within(cooker.water_kg, WATER_KG)) throw new Error("the pot holds 0.1 to 50 kg of water");
  if (!within(cooker.loss_w_k, LOSS_W_K)) throw new Error("the pot loses 0.05 to 50 W/K");
  if (!within(cooker.air_c, AIR_C)) throw new Error("the air is -30 to 50 °C");
  if (!within(water, [cooker.air_c, BOIL_C]))
    throw new Error("the water is as warm as the air at least and boils at 100 °C");
}

const caughtW = (cooker: Cooker) => (cooker.share * cooker.sun_w_m2 * Math.PI * cooker.dish_m ** 2) / 4;
const heatJK = (cooker: Cooker) => cooker.water_kg * WATER_J_KGK + POT_J_K;

/** The water `seconds` later, °C, exactly. */
export function after(cooker: Cooker, water: number, seconds: number, shaded: boolean): number {
  check(cooker, water);
  if (!(seconds >= 0 && seconds < Infinity)) throw new Error("the time is naught or more");
  const balance = cooker.air_c + (shaded ? 0 : caughtW(cooker) / cooker.loss_w_k);
  const warmed = balance + (water - balance) * Math.exp((-seconds * cooker.loss_w_k) / heatJK(cooker));
  // Not below the air by a last bit either: the next step would refuse it.
  return Math.min(BOIL_C, Math.max(cooker.air_c, warmed));
}

/** The page's numbers with the water at `water`, the dish in the sun or in the shade. */
export function figures(cooker: Cooker, water: number, shaded: boolean): SunovenFigures {
  check(cooker, water);
  const [caught, loss] = [caughtW(cooker), cooker.loss_w_k];
  const rise = caught / loss;
  const toBoil = BOIL_C - cooker.air_c;
  const incoming = shaded ? 0 : caught;
  const lost = loss * (water - cooker.air_c);
  const net = incoming - lost;
  return {
    sunlight_w: shaded ? 0 : caught / cooker.share,
    caught_w: incoming,
    lost_w: lost,
    net_w: net,
    hottest_c: cooker.air_c + rise <= TRUSTED_C ? cooker.air_c + rise : null,
    boil_min: rise > toBoil ? ((heatJK(cooker) / loss) * Math.log(rise / (rise - toBoil))) / 60 : null,
    least_dish_m: Math.sqrt((4 * loss * toBoil) / (Math.PI * cooker.share * cooker.sun_w_m2)),
    water_kj: (cooker.water_kg * WATER_J_KGK * (water - cooker.air_c)) / 1000,
    steam_g_min: water >= BOIL_C && net > 0 ? (60_000 * net) / STEAM_J_KG : 0,
  };
}

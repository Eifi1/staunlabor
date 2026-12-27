/**
 * Hot and cold water in a freezer, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mpemba_effect.py` — two beakers that cool and lose water, the three stopwatches (0 °C,
 * the first ice, all ice), the freezing temperatures drawn by lot, the chances, a series of twenty and the sweep over the starting
 * temperature — held to it by `simulate.test.ts`.
 *
 * Why here: the page answers its sliders at once. There is no route; a change to the physics is made in Python first. The vapour
 * pressure is the drinking bird's (`bird.ts`), the draw the random walk's (`wander.ts`), as in the engine.
 */
import { KELVIN, saturationKpa } from "./bird";
import { uniforms } from "./wander";

/** The beaker, m: across and the water's depth. */
const ACROSS_M = 0.09;
const DEEP_M = 0.063;
/** Water: kg/m³, J/(kg·K), and what freezing a kilogram sets free, J. */
const WATER_KG_M3 = 1000;
const WATER_J_KG_K = 4184;
const FUSION_J_KG = 333_550;
/** From the surface to the air and by radiation, W/(m²·K). */
const SURFACE_W_M2K = 10;
const RADIATION_W_M2K = 4.5;
/** The air: density, heat capacity, conductivity, and how fast vapour spreads in it. */
const AIR_KG_M3 = 1.2;
const AIR_J_KG_K = 1007;
const AIR_W_MK = 0.0257;
const VAPOUR_M2_S = 2.6e-5;
/** The gas constant, J/(mol·K), and a mole of water, kg. */
const GAS_J_MOL_K = 8.314462618;
const WATER_KG_MOL = 0.018015;

/** The bounds: the two waters, °C, the freezer, °C, the wall, W/(m²·K), the supercooling, K, which ends above the air. */
export const HOT_C = [40, 99] as const;
export const COLD_C = [1, 39] as const;
export const AIR_C = [-30, -5] as const;
export const WALL_W_M2K = [0, 10] as const;
export const MOST_BELOW_K = 15;
export const ABOVE_AIR_K = 0.5;
export const MOST_SEED = 9999;
/** The experiments of one series. */
export const RUNS = 20;

/** The steps of a cooling, the freezing temperatures the chance is counted over, and the points of a drawn curve. */
const STEPS = 240;
const DRAWS = 200;
const POINTS = 60;

const SURFACE_M2 = (Math.PI * ACROSS_M ** 2) / 4;
const WALL_M2 = Math.PI * ACROSS_M * DEEP_M;
const FULL_KG = WATER_KG_M3 * SURFACE_M2 * DEEP_M;
/** Lewis's number, and the wind of vapour from the surface, m³/s. */
const LEWIS = AIR_W_MK / (AIR_KG_M3 * AIR_J_KG_K) / VAPOUR_M2_S;
const VAPOUR_M3_S = (SURFACE_M2 * SURFACE_W_M2K) / (AIR_KG_M3 * AIR_J_KG_K * LEWIS ** (2 / 3));

/** The engine's `Setup`: the two waters, the freezer, the wall, the lid, the deepest supercooling and the draw. */
export interface Setup {
  hot_c: number;
  cold_c: number;
  air_c: number;
  wall_w_m2k: number;
  lid: boolean;
  below_k: number;
  seed: number;
}

/** The engine's `Cup`: where its ice begins, the three stopwatches, what has evaporated, the first ice's share and the curve. */
export interface Cup {
  freezes_c: number;
  zero_min: number;
  first_min: number;
  solid_min: number;
  lost_zero: number;
  lost_end: number;
  ice_share: number;
  curve: [number, number][];
}

/** The engine's `MpembaFigures`. */
export interface MpembaFigures {
  hot: Cup;
  cold: Cup;
  chance_first: number;
  chance_solid: number;
  series: [boolean, boolean][];
}

interface Path {
  start_c: number;
  end_c: number;
  seconds: number[];
  log_left: number[];
}

const within = (name: string, value: number, [least, most]: readonly [number, number]) => {
  if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
};

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("the hot water, °C,", s.hot_c, HOT_C);
  within("the cold water, °C,", s.cold_c, COLD_C);
  within("the freezer, °C,", s.air_c, AIR_C);
  within("the wall, W/(m²·K),", s.wall_w_m2k, WALL_W_M2K);
  within("the supercooling, K,", s.below_k, [0, Math.min(MOST_BELOW_K, -s.air_c - ABOVE_AIR_K)]);
  if (!Number.isInteger(s.seed) || s.seed < 0 || s.seed > MOST_SEED) {
    throw new Error("the draw is a whole number from 0 to 9999");
  }
}

/** What a kilogram of water takes with it as it evaporates, J: the engine's `wet_bulb.latent_j_kg`. */
const latentJKg = (t: number) => 1000 * (2500.8 - 2.36 * t + 0.0016 * t ** 2 - 0.00006 * t ** 3);

const vapourKgM3 = (t: number) => (1000 * saturationKpa(t) * WATER_KG_MOL) / (GAS_J_MOL_K * (t + KELVIN));

/** The heat a beaker at `t` loses, W, and the water, kg/s. */
function loss(t: number, s: Setup): [number, number] {
  const gone = s.lid ? 0 : Math.max(0, VAPOUR_M3_S * (vapourKgM3(t) - vapourKgM3(s.air_c)));
  const perKelvin = (SURFACE_W_M2K + RADIATION_W_M2K) * SURFACE_M2 + s.wall_w_m2k * WALL_M2;
  return [perKelvin * (t - s.air_c) + gone * latentJKg(t), gone];
}

function pathFrom(start: number, s: Setup): Path {
  const end = -s.below_k;
  const over = start - s.air_c;
  const step = Math.log(over / (end - s.air_c)) / STEPS;
  const seconds = [0];
  const logLeft = [0];
  for (let k = 0; k < STEPS; k++) {
    const above = over * Math.exp(-(k + 0.5) * step);
    const [heat, gone] = loss(s.air_c + above, s);
    const less = ((WATER_J_KG_K * gone) / heat) * above * step;
    const half = FULL_KG * Math.exp(logLeft[k] - less / 2);
    seconds.push(seconds[k] + ((half * WATER_J_KG_K * above) / heat) * step);
    logLeft.push(logLeft[k] - less);
  }
  return { start_c: start, end_c: end, seconds, log_left: logLeft };
}

/** When the water passes `t`, s, and the share of it that is left. */
function at(path: Path, t: number, s: Setup): [number, number] {
  const over = path.start_c - s.air_c;
  const place = (STEPS * Math.log(over / (t - s.air_c))) / Math.log(over / (path.end_c - s.air_c));
  const k = Math.min(STEPS - 1, Math.max(0, Math.floor(place)));
  const part = place - k;
  const between = (values: number[]) => values[k] + part * (values[k + 1] - values[k]);
  return [between(path.seconds), Math.exp(between(path.log_left))];
}

/** The first ice and all ice, s, and the share of the water left at the end. */
function clocks(path: Path, freezes: number, s: Setup): [number, number, number] {
  const [first, left] = at(path, freezes, s);
  const [heat, gone] = loss(0, s);
  const liquid = FULL_KG * left * (1 + (WATER_J_KG_K * freezes) / FUSION_J_KG);
  const lasts = liquid / (heat / FUSION_J_KG + gone);
  return [first, first + lasts, left - (gone * lasts) / FULL_KG];
}

function cup(path: Path, freezes: number, s: Setup): Cup {
  const [zero, left] = at(path, 0, s);
  const [first, solid, leftEnd] = clocks(path, freezes, s);
  const over = path.start_c - s.air_c;
  const last = freezes - s.air_c;
  const curve = Array.from({ length: POINTS + 1 }, (_, k): [number, number] => {
    const t = s.air_c + over * (last / over) ** (k / POINTS);
    return [at(path, t, s)[0] / 60, t];
  });
  return {
    freezes_c: freezes,
    zero_min: zero / 60,
    first_min: first / 60,
    solid_min: solid / 60,
    lost_zero: 1 - left,
    lost_end: 1 - leftEnd,
    ice_share: (-WATER_J_KG_K * freezes) / FUSION_J_KG,
    curve: [...curve, [first / 60, 0], [solid / 60, 0]],
  };
}

/** The share of all pairs of freezing temperatures at which the hot water's clock (0 the first ice, 1 all ice) stops first. */
function chance(hot: Path, cold: Path, clock: 0 | 1, s: Setup): number {
  if (s.below_k === 0) return clocks(hot, 0, s)[clock] < clocks(cold, 0, s)[clock] ? 1 : 0;
  const later = Array.from({ length: DRAWS + 1 }, (_, k) => clocks(cold, (-s.below_k * k) / DRAWS, s)[clock]);
  let total = 0;
  let k = 0;
  for (let i = 0; i < DRAWS; i++) {
    const mine = clocks(hot, (-s.below_k * (i + 0.5)) / DRAWS, s)[clock];
    while (k < DRAWS && later[k + 1] <= mine) k += 1;
    if (k === DRAWS) break;
    const width = later[k + 1] - later[k];
    total += 1 - (k + Math.max(0, mine - later[k]) / width) / DRAWS;
  }
  return total / DRAWS;
}

/** The page's numbers for `s`, experiment `run` of the series, counted from naught. */
export function figures(s: Setup, run: number): MpembaFigures {
  checkSetup(s);
  if (!Number.isInteger(run) || run < 0 || run >= RUNS) throw new Error(`a series has ${RUNS} experiments`);
  const hot = pathFrom(s.hot_c, s);
  const cold = pathFrom(s.cold_c, s);
  const luck = uniforms(s.seed, 2 * RUNS);
  return {
    hot: cup(hot, -s.below_k * luck[2 * run], s),
    cold: cup(cold, -s.below_k * luck[2 * run + 1], s),
    chance_first: chance(hot, cold, 0, s),
    chance_solid: chance(hot, cold, 1, s),
    series: Array.from({ length: RUNS }, (_, k): [boolean, boolean] => {
      const mine = clocks(hot, -s.below_k * luck[2 * k], s);
      const other = clocks(cold, -s.below_k * luck[2 * k + 1], s);
      return [mine[0] < other[0], mine[1] < other[1]];
    }),
  };
}

/** Start, °C, minutes to 0 °C and to all ice, for water from 5 to 95 °C that freezes at 0 °C without supercooling. */
export function sweep(s: Setup): [number, number, number][] {
  checkSetup(s);
  return Array.from({ length: 19 }, (_, k): [number, number, number] => {
    const start = 5 * (k + 1);
    const path = pathFrom(start, s);
    return [start, at(path, 0, s)[0] / 60, clocks(path, 0, s)[1] / 60];
  });
}

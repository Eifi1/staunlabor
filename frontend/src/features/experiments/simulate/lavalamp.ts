/**
 * The lamp in which wax rises and sinks, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/lava_lamp.py`: the
 * densities of water and of heavy wax by temperature, where they are the same, and three balls of wax that warm, rise, cool and sink; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the balls move frame by frame, and the figures follow the sliders at once. A change to the model is made in Python first.
 */

const G_M_S2 = 9.81;
const KELVIN = 273.15;
const KELL: readonly number[] = [999.83952, 16.945176, -7.9870401e-3, -46.170461e-6, 105.56302e-9, -280.54253e-12];
const KELL_UNDER = 16.87985e-3;
const WAX_KG_M3 = 979.826;
const WAX_FALL = 0.674;
const HEAVY_KG_M3 = 1590;
const HEAVY_PER_K = 0.00122;
const HEAVY_AT_C = 20;
const WAX_J_KG_K = 2285;
const WAX_W_M_K = 0.145;
const HEAVY_J_KG_K = 862;
const HEAVY_W_M_K = 0.0997;
const WATER_KG_M3 = 988;
const WATER_PA_S = 0.547e-3;
const WATER_W_M_K = 0.641;
const WATER_PRANDTL = 3.55;

export const WAY_M = 0.2;
export const RADII_M: readonly number[] = [0.007, 0.01, 0.014];
export const DT_S = 0.05;
const LONGEST_S = 1200;
const HALVINGS = 60;
const RE_STEADY = 1000;
const LOOKED_C: readonly [number, number] = [20, 80];

export const FOOT_C: readonly [number, number] = [48, 68];
export const DROP_K: readonly [number, number] = [0, 20];
export const HEAVY_PCT: readonly [number, number] = [43, 47];

/** The engine's `Setup`. */
export interface Setup {
  foot_c: number;
  drop_k: number;
  heavy_pct: number;
}

/** The engine's `Ball`. */
export interface Ball {
  z_m: number;
  v_m_s: number;
  wax_c: number;
}

/** The engine's `Cycle`. */
interface Cycle {
  warm_s: number;
  rise_s: number;
  cool_s: number;
  sink_s: number;
  leaves_foot_c: number;
  leaves_top_c: number;
}

/** The engine's `LampFigures`. */
export interface LampFigures {
  even_c: number;
  foot_excess: number;
  top_excess: number;
  state: "lies" | "goes" | "floats";
  cycles: readonly (Cycle | null)[];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounded: [string, number, readonly [number, number]][] = [
    ["the water at the foot, °C,", s.foot_c, FOOT_C],
    ["the drop to the top, K,", s.drop_k, DROP_K],
    ["the heavy liquid, %,", s.heavy_pct, HEAVY_PCT],
  ];
  for (const [name, value, [least, most]] of bounded) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

export function waterKgM3(tempC: number): number {
  const over = KELL.reduceRight((sum, a) => sum * tempC + a, 0);
  return over / (1 + KELL_UNDER * tempC);
}

export function waxKgM3(heavyPct: number, tempC: number): number {
  const share = heavyPct / 100;
  const light = WAX_KG_M3 - WAX_FALL * (tempC + KELVIN);
  const heavy = HEAVY_KG_M3 / (1 + HEAVY_PER_K * (tempC - HEAVY_AT_C));
  return 1 / ((1 - share) / light + share / heavy);
}

function halved(heavyPct: number, water: number | null, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let i = 0; i < HALVINGS; i += 1) {
    const mid = (low + high) / 2;
    if (waxKgM3(heavyPct, mid) > (water ?? waterKgM3(mid))) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

const evenC = (heavyPct: number) => halved(heavyPct, null, ...LOOKED_C);

function lagS(heavyPct: number, radiusM: number, speedMS: number): number {
  const share = heavyPct / 100;
  const heat = (1 - share) * WAX_J_KG_K + share * HEAVY_J_KG_K;
  const conducts = (1 - share) * WAX_W_M_K + share * HEAVY_W_M_K;
  const re = (2 * radiusM * Math.abs(speedMS) * WATER_KG_M3) / WATER_PA_S;
  const nusselt = 2 + 0.6 * Math.sqrt(re) * WATER_PRANDTL ** (1 / 3);
  const film = (2 * radiusM) / (nusselt * WATER_W_M_K);
  return ((WATER_KG_M3 * heat * radiusM) / 3) * (film + radiusM / (5 * conducts));
}

export function waterAtC(s: Setup, zM: number): number {
  return s.foot_c - (s.drop_k * zM) / WAY_M;
}

/** The ball a twentieth of a second later. */
export function step(s: Setup, radiusM: number, ball: Ball): Ball {
  const around = waterAtC(s, ball.z_m);
  const wax_c = around + (ball.wax_c - around) * Math.exp(-DT_S / lagS(s.heavy_pct, radiusM, ball.v_m_s));
  const water = waterKgM3(around);
  const wax = waxKgM3(s.heavy_pct, wax_c);
  const moved = wax + water / 2;
  const re = (2 * radiusM * Math.abs(ball.v_m_s) * WATER_KG_M3) / WATER_PA_S;
  let overStokes = 1 + 0.15 * Math.min(re, RE_STEADY) ** 0.687;
  if (re > RE_STEADY) overStokes *= re / RE_STEADY;
  const held = (4.5 * WATER_PA_S * overStokes) / (radiusM * radiusM * moved);
  const v = (ball.v_m_s + (DT_S * G_M_S2 * (water - wax)) / moved) / (1 + DT_S * held);
  const z = ball.z_m + DT_S * v;
  if (z <= 0) return { z_m: 0, v_m_s: 0, wax_c };
  if (z >= WAY_M) return { z_m: WAY_M, v_m_s: 0, wax_c };
  return { z_m: z, v_m_s: v, wax_c };
}

function way(s: Setup, radiusM: number, from: Ball, toM: number): [Ball, number] {
  let ball = from;
  let steps = 0;
  while (steps * DT_S < LONGEST_S) {
    ball = step(s, radiusM, ball);
    steps += 1;
    if (ball.z_m === toM) break;
  }
  return [ball, steps * DT_S];
}

function cycleOf(s: Setup, radiusM: number): Cycle | null {
  const topC = s.foot_c - s.drop_k;
  const letsGo = halved(s.heavy_pct, waterKgM3(s.foot_c), topC, s.foot_c);
  const turns = halved(s.heavy_pct, waterKgM3(topC), topC, s.foot_c);
  const rests = lagS(s.heavy_pct, radiusM, 0);
  const [up, rise_s] = way(s, radiusM, { z_m: 0, v_m_s: 0, wax_c: letsGo }, WAY_M);
  if (up.z_m < WAY_M) return null;
  const cool_s = Math.max(0, rests * Math.log((up.wax_c - topC) / (turns - topC)));
  const [down, sink_s] = way(s, radiusM, { z_m: WAY_M, v_m_s: 0, wax_c: Math.min(turns, up.wax_c) }, 0);
  if (down.z_m > 0) return null;
  const warm_s = Math.max(0, rests * Math.log((s.foot_c - down.wax_c) / (s.foot_c - letsGo)));
  return { warm_s, rise_s, cool_s, sink_s, leaves_foot_c: letsGo, leaves_top_c: turns };
}

export function figures(s: Setup): LampFigures {
  checkSetup(s);
  const topC = s.foot_c - s.drop_k;
  const foot_excess = waxKgM3(s.heavy_pct, s.foot_c) - waterKgM3(s.foot_c);
  const top_excess = waxKgM3(s.heavy_pct, topC) - waterKgM3(topC);
  const state = foot_excess >= 0 ? "lies" : top_excess <= 0 ? "floats" : "goes";
  const cycles = RADII_M.map((radius) => (state === "goes" ? cycleOf(s, radius) : null));
  return { even_c: evenC(s.heavy_pct), foot_excess, top_excess, state, cycles };
}

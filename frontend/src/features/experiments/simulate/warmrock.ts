/**
 * The warm rock, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/geothermal_gradient.py` (the mountain
 * between two valleys, how warm its rock is, and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, the thermometer runs through the tunnel, and the lines of equal warmth, the tiles and both
 * charts follow at once. Closed forms, no time loop. A change to the model is made in Python first.
 */

export const SUMMIT_M = 3000.0;
const SEA_C = 15.0;
const LAPSE_K_KM = 6.5;
export const RULE_K_KM = 30.0;
const LEAST_COVER_M = 1.0;
const HALVINGS = 60;

export const DEPTH_M = [100.0, 3500.0] as const;
export const RELIEF_M = [0.0, 2000.0] as const;
export const WIDTH_KM = [10.0, 40.0] as const;
export const FLOW_MW_M2 = [40.0, 120.0] as const;
export const CONDUCTS_W_MK = [2.0, 4.0] as const;
const PLACE = [0.0, 1.0] as const;

/** The engine's `Setup`: the tunnel's depth under the summit and the summit's height over the valley in m, km from valley to valley, the
 *  heat from below in mW/m², what the rock conducts in W/(m·K), and the place in the tunnel, 0 to 1. */
export interface Setup {
  depth_m: number;
  relief_m: number;
  width_km: number;
  flow_mw_m2: number;
  conducts_w_mk: number;
  place: number;
}

/** The engine's `WarmrockFigures`. */
export interface WarmrockFigures {
  gradient_k_km: number;
  tunnel_m: number;
  ground_m: number;
  cover_m: number;
  top_c: number;
  rock_c: number | null;
  per_100_m_k: number | null;
  rule_c: number | null;
  flat_c: number | null;
  hectare_w: number;
}

function check(setup: Setup): void {
  const bounds: [number, readonly [number, number], string][] = [
    [setup.depth_m, DEPTH_M, "the tunnel lies 100 to 3500 m under the summit"],
    [setup.relief_m, RELIEF_M, "the summit stands 0 to 2000 m over the valley"],
    [setup.width_km, WIDTH_KM, "it is 10 to 40 km from valley to valley"],
    [setup.flow_mw_m2, FLOW_MW_M2, "the heat from below is 40 to 120 mW/m²"],
    [setup.conducts_w_mk, CONDUCTS_W_MK, "the rock conducts 2 to 4 W/(m·K)"],
    [setup.place, PLACE, "the place is a share of the way, 0 to 1"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** The mountain's wave number, 1/m, how high its summit stands over the level z = 0, in 1/k, and the wave's `k·C`. */
function waveOf(setup: Setup): { k: number; up: number; wave: number } {
  const k = (2 * Math.PI) / (setup.width_km * 1000);
  const whole = k * setup.relief_m;
  const up = whole / (1 + Math.exp(-whole));
  return { k, up, wave: up * Math.exp(-up) };
}

/** How high above the sea the ground lies over a place in the tunnel, m. */
export function groundM(setup: Setup, place: number): number {
  const { k, up, wave } = waveOf(setup);
  const here = wave * Math.cos(2 * Math.PI * (place - 0.5));
  let [low, high] = [-1, 1];
  for (let n = 0; n < HALVINGS; n++) {
    const z = (low + high) / 2;
    if (z * Math.exp(-z) < here) low = z;
    else high = z;
  }
  return SUMMIT_M + ((low + high) / 2 - up) / k;
}

const airC = (altitudeM: number) => SEA_C - (LAPSE_K_KM * altitudeM) / 1000;

/** How warm the rock is at a place and a height above the sea, °C; only below the ground is it the rock's. */
export function rockC(setup: Setup, place: number, altitudeM: number): number {
  const { k, up, wave } = waveOf(setup);
  const level = SUMMIT_M - up / k;
  const z = altitudeM - level;
  const gradient = setup.flow_mw_m2 / setup.conducts_w_mk / 1000;
  const ripple = (wave / k) * Math.exp(k * z) * Math.cos(2 * Math.PI * (place - 0.5));
  return airC(level) - gradient * z + (gradient - LAPSE_K_KM / 1000) * ripple;
}

/** The page's numbers for one mountain and one place in its tunnel. */
export function figures(setup: Setup): WarmrockFigures {
  check(setup);
  const gradient = setup.flow_mw_m2 / setup.conducts_w_mk;
  const tunnel = SUMMIT_M - setup.depth_m;
  const ground = groundM(setup, setup.place);
  const cover = ground - tunnel;
  const inside = cover >= LEAST_COVER_M;
  const top = airC(inside ? ground : tunnel);
  const rock = inside ? rockC(setup, setup.place, tunnel) : null;
  return {
    gradient_k_km: gradient,
    tunnel_m: tunnel,
    ground_m: ground,
    cover_m: inside ? cover : 0,
    top_c: top,
    rock_c: rock,
    per_100_m_k: rock === null ? null : ((rock - top) / cover) * 100,
    rule_c: inside ? top + (RULE_K_KM * cover) / 1000 : null,
    flat_c: inside ? top + (gradient * cover) / 1000 : null,
    hectare_w: (setup.flow_mw_m2 / 1000) * 10_000,
  };
}

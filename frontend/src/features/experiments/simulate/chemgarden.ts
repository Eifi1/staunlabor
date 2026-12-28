/**
 * The chemical garden in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/chemical_garden.py`: how wide a stalk of
 * copper silicate gets, how fast it grows and when a drop tears off at its tip; held to it by `simulate.test.ts`.
 *
 * Why here: the figures follow the sliders at once, and no route is needed. A change to the model is made in Python first.
 */

const G_M_S2 = 9.81;
const GLASS_KG_M3 = 1124;
const WATER_KG_M3 = 997;
const COPPER_KG_M3 = 150;
const GLASS_PA_S = 1.74e-3;
const WATER_PA_S = 0.895e-3;
const COPPER_THICKENS = 0.7;
const CYLINDER_M = 0.011;
const TUBE_FROM = 0.02;
const DROPS_FROM = 0.1;
const TEARS_N = 2.01e-6;
const DROP_KG_M3 = 999;
const DROP_COPPER_KG_M3 = 330;
const WIDE_M = 150e-6;
const WIDER_M = 1080e-6;
const WIDE_AT_ML_H = 7;
const WIDE_POWER = 0.18;
const GROWS_M_S = 62e-6;
const GROWS_AT_ML_H = 3;
const M3_S_PER_ML_H = 1e-6 / 3600;
const LOOKED_M: readonly [number, number] = [1e-6, 2e-3];
const HALVINGS = 60;

export const DEPTH_M = 0.1;
export const MEASURED: readonly (readonly [number, number])[] = [
  [2, 80],
  [3, 99],
  [7, 120],
  [9, 132],
  [11, 145],
  [15, 140],
];
export const MEASURED_MOL_L = 0.075;
export const FLOW_ML_H: readonly [number, number] = [2, 15];
export const COPPER_MOL_L: readonly [number, number] = [0.01, 0.3];

/** The engine's `Setup`. */
export interface Setup {
  flow_ml_h: number;
  copper_mol_l: number;
}

/** The engine's `Stalk`. */
interface Stalk {
  radius_m: number;
  grows_m_s: number;
  inside_m_s: number;
  up_s: number;
}

/** The engine's `Drop`. */
interface Drop {
  volume_m3: number;
  radius_m: number;
  every_s: number;
  step_m: number;
}

/** The engine's `GardenFigures`. */
export interface GardenFigures {
  state: "none" | "jet" | "drops";
  lighter_kg_m3: number;
  stalk: Stalk | null;
  drop: Drop | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounded: [string, number, readonly [number, number]][] = [
    ["the flow, mL/h,", s.flow_ml_h, FLOW_ML_H],
    ["the copper sulfate, mol/L,", s.copper_mol_l, COPPER_MOL_L],
  ];
  for (const [name, value, [least, most]] of bounded) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** The engine's `lighter_kg_m3`. */
const lighterKgM3 = (copper: number) => GLASS_KG_M3 - WATER_KG_M3 - COPPER_KG_M3 * copper;

const innerPaS = (copper: number) => WATER_PA_S * (1 + COPPER_THICKENS * copper);

/** The engine's `stiff_radius_m`: Poiseuille's pipe. */
export function stiffRadiusM(flow: number, copper: number): number {
  const drives = Math.PI * lighterKgM3(copper) * G_M_S2;
  return ((8 * innerPaS(copper) * flow * M3_S_PER_ML_H) / drives) ** 0.25;
}

/** The engine's `jet_radius_m`: a free jet that drags the water glass along. */
export function jetRadiusM(flow: number, copper: number): number {
  const inner = innerPaS(copper);
  const pipe = (Math.PI * lighterKgM3(copper) * G_M_S2) / (8 * inner);
  let [low, high] = LOOKED_M;
  for (let i = 0; i < HALVINGS; i += 1) {
    const mid = (low + high) / 2;
    const drags = 1 + ((4 * inner) / GLASS_PA_S) * (Math.log(CYLINDER_M / mid) - 1);
    if (pipe * mid ** 4 * drags < flow * M3_S_PER_ML_H) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The engine's `_drop`. */
function dropOf(s: Setup, grows: number): Drop {
  const lighter = GLASS_KG_M3 - DROP_KG_M3 - DROP_COPPER_KG_M3 * s.copper_mol_l;
  const volume = TEARS_N / (G_M_S2 * lighter);
  const every = volume / (s.flow_ml_h * M3_S_PER_ML_H);
  return {
    volume_m3: volume,
    radius_m: ((3 * volume) / (4 * Math.PI)) ** (1 / 3),
    every_s: every,
    step_m: grows * every,
  };
}

/** The engine's `figures`. */
export function figures(s: Setup): GardenFigures {
  checkSetup(s);
  const lighter = lighterKgM3(s.copper_mol_l);
  if (s.copper_mol_l < TUBE_FROM) return { state: "none", lighter_kg_m3: lighter, stalk: null, drop: null };
  const pinches = s.copper_mol_l >= DROPS_FROM;
  const radius = pinches
    ? (WIDE_M + WIDER_M * (s.copper_mol_l - DROPS_FROM)) * (s.flow_ml_h / WIDE_AT_ML_H) ** WIDE_POWER
    : jetRadiusM(s.flow_ml_h, s.copper_mol_l);
  const grows = (GROWS_M_S * s.flow_ml_h) / GROWS_AT_ML_H;
  const inside = (s.flow_ml_h * M3_S_PER_ML_H) / (Math.PI * radius * radius);
  return {
    state: pinches ? "drops" : "jet",
    lighter_kg_m3: lighter,
    stalk: { radius_m: radius, grows_m_s: grows, inside_m_s: inside, up_s: DEPTH_M / grows },
    drop: pinches ? dropOf(s, grows) : null,
  };
}

/**
 * An ice cube of heavy water in a glass, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/heavy_water.py` — the mixtures' densities, whether the cube sinks, floats or hangs,
 * which molecules it is made of, and its way through the glass — held to it by `simulate.test.ts`.
 *
 * Why here: the cube moves while the reader changes the shares. A change to the model is made in Python first.
 */

const LIGHT_G_MOL = 18.01528;
const HEAVY_G_MOL = 20.0276;
export const WATER_KG_M3 = 999.84;
export const ICE_KG_M3 = 916.72;
export const HEAVY_WATER_KG_M3 = 1105.46;
export const HEAVY_ICE_KG_M3 = 1017.5;
const NATURAL = 155.76e-6;

const GRAVITY_M_S2 = 9.81;
export const EDGE_M = 0.03;
export const DEPTH_M = 0.12;
const DRAG = 1.05;
const ADDED = 0.5;
const BALANCED_KG_M3 = 0.1;
export const MOST_S = 10;

/** The engine's `Glass`: the share of heavy water in the cube and in the glass, %. */
export interface Glass {
  cube_pct: number;
  glass_pct: number;
}

/** The engine's `HeavywaterFigures`. */
export interface HeavywaterFigures {
  cube_kg_m3: number;
  glass_kg_m3: number;
  fate: "floats" | "hovers" | "sinks";
  submerged_pct: number;
  cube_g: number;
  pull_g: number;
  hover_pct: number | null;
  hdo_pct: number;
  d2o_pct: number;
  water_l: number;
  speed_m_s: number;
  arrive_s: number | null;
}

/** The engine's `Glass.__post_init__`: the same bounds, the same refusal. */
function checkGlass(glass: Glass): void {
  for (const share of [glass.cube_pct, glass.glass_pct])
    if (!(share >= 0 && share <= 100)) throw new Error("a share of heavy water is 0 to 100 %");
}

const molarG = (share: number) => LIGHT_G_MOL + share * (HEAVY_G_MOL - LIGHT_G_MOL);

/** kg/m³ of the mixture whose molar mass and molar volume run straight between the two. */
function density(share: number, light: number, heavy: number): number {
  const volume = ((1 - share) * LIGHT_G_MOL) / light + (share * HEAVY_G_MOL) / heavy;
  return molarG(share) / volume;
}

/** The share at which ice is as dense as the water: the straight lines' crossing. */
function hoverPct(glassKgM3: number): number | null {
  const light = LIGHT_G_MOL / ICE_KG_M3;
  const heavy = HEAVY_G_MOL / HEAVY_ICE_KG_M3;
  const share = (glassKgM3 * light - LIGHT_G_MOL) / (HEAVY_G_MOL - LIGHT_G_MOL - glassKgM3 * (heavy - light));
  return share <= 1 ? 100 * share : null;
}

/** The speed the cube tends to, m/s, the seconds it takes to get there, and how deep its middle is at rest, m. */
function wayOf(cubeKgM3: number, glassKgM3: number): readonly [number, number, number] {
  const apart = cubeKgM3 - glassKgM3;
  if (apart === 0) return [0, 0, DEPTH_M / 2];
  const pull = Math.abs(apart) * GRAVITY_M_S2;
  const speed = Math.sqrt((2 * pull * EDGE_M) / (glassKgM3 * DRAG));
  const rest = apart > 0 ? DEPTH_M - EDGE_M / 2 : EDGE_M * (cubeKgM3 / glassKgM3 - 0.5);
  return [speed, ((cubeKgM3 + ADDED * glassKgM3) * speed) / pull, rest];
}

function densities(glass: Glass): readonly [number, number] {
  checkGlass(glass);
  return [
    density(glass.cube_pct / 100, ICE_KG_M3, HEAVY_ICE_KG_M3),
    density(glass.glass_pct / 100, WATER_KG_M3, HEAVY_WATER_KG_M3),
  ];
}

/** How deep the cube's middle is `t` seconds after it was let go. */
export function depthM(glass: Glass, t: number): number {
  if (!(t >= 0 && t <= MOST_S)) throw new Error("the clock runs from 0 to 10 seconds");
  const [speed, settle, rest] = wayOf(...densities(glass));
  const start = DEPTH_M / 2;
  if (speed === 0) return start;
  const x = t / settle;
  // ln cosh x without cosh's overflow.
  const gone = speed * settle * (x + Math.log1p(Math.exp(-2 * x)) - Math.log(2));
  return rest > start ? Math.min(rest, start + gone) : Math.max(rest, start - gone);
}

export function figures(glass: Glass): HeavywaterFigures {
  const [cube, water] = densities(glass);
  const apart = cube - water;
  const [speed, settle, rest] = wayOf(cube, water);
  let arrive: number | null = null;
  if (speed > 0) {
    const x = Math.abs(rest - DEPTH_M / 2) / (speed * settle);
    arrive = settle * (x + Math.log1p(Math.sqrt(1 - Math.exp(-2 * x))));
  }
  // Of all hydrogen atoms in the cube: the mixed-in heavy ones and those ordinary water has anyway.
  const share = glass.cube_pct / 100;
  const heavy = share + (1 - share) * NATURAL;
  const cubeG = cube * EDGE_M ** 3 * 1000;
  return {
    cube_kg_m3: cube,
    glass_kg_m3: water,
    fate: Math.abs(apart) < BALANCED_KG_M3 ? "hovers" : apart > 0 ? "sinks" : "floats",
    submerged_pct: 100 * Math.min(1, cube / water),
    cube_g: cubeG,
    pull_g: apart * EDGE_M ** 3 * 1000,
    hover_pct: hoverPct(water),
    hdo_pct: 100 * 2 * heavy * (1 - heavy),
    d2o_pct: 100 * heavy * heavy,
    water_l: ((cubeG / molarG(share)) * heavy) / ((WATER_KG_M3 / LIGHT_G_MOL) * NATURAL),
    speed_m_s: speed,
    arrive_s: arrive,
  };
}

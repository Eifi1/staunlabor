/**
 * How the water gets up the tree, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sap_ascent.py` — the thread's weight,
 * what a meniscus bears and how far a tube lifts water by itself, the tubes that
 * widen downwards and their friction, the pull at any height, how tall the tree
 * can get before its threads give, a drop's way up and the page's figures — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the trunk's colours, the two lines and the figures follow the
 * sliders at once. Closed forms but for the limit, which is found by halving; no
 * time loop. Not ported: the page's tree, which comes with the defaults. A change
 * to the model is made in Python first.
 */

export const WATER_KG_M3 = 1000.0;
export const G = 9.81;
export const SURFACE_N_M = 0.07275;
export const WATER_PA_S = 1.002e-3;
export const CONTACT_DEG = 60.0;
export const BAR_PA = 1e5;
export const AIR_PA = 101_300.0;
export const BOILS_PA = 2_300.0;
export const TIP_UM = 5.62;
export const TIP_M = 0.01;
export const WIDENS = 0.26;
export const END_WALLS = 1.67;
export const NOON_HEIGHT_M = 110.0;
export const NOON_BAR = 4.6;
export const TEARS_BAR = 19.0;
export const LOWEST_M = 1.0;
export const HIGHEST_M = 200.0;
export const MOST_EVAPORATION = 3.0;
export const DRIEST_BAR = 20.0;
export const TIP_LEAST_UM = 3.0;
export const TIP_MOST_UM = 30.0;
export const PORE_LEAST_NM = 1.0;
export const PORE_MOST_NM = 500.0;
export const DAY_S = 86_400.0;

/** Koch's readings: the height, the pull predawn and at midday, m and bar. */
export const MEASURED: readonly (readonly [number, number, number])[] = [
  [45.0, 6.3, 11.0],
  [75.0, 9.3, 14.3],
  [110.0, 13.8, 18.4],
];

/** The engine's `Tree`: its height, its leaves' share of a redwood's noon, the soil's pull, the narrowest
 *  tube 1 cm from the top, the pores in the leaf's walls. */
export interface Tree {
  height_m: number;
  evaporation: number;
  soil_bar: number;
  tip_um: number;
  pore_nm: number;
}

export type TreeState = "holds" | "slips" | "tears";

/** The engine's `TreeFigures`. */
export interface TreeFigures {
  top_bar: number;
  night_bar: number;
  weight_bar: number;
  friction_bar: number;
  straight_bar: number;
  hold_bar: number;
  bears_bar: number;
  limit_m: number | null;
  state: TreeState;
  base_um: number;
  base_rise_m: number;
  base_cm_h: number;
  tip_rise_m: number;
  pore_rise_m: number;
  thread_ul_day: number;
  climb_days: number | null;
  narrow_cm: number;
}

function between(x: number, lowest: number, highest: number, message: string): void {
  if (!(Number.isFinite(x) && lowest <= x && x <= highest)) throw new Error(message);
}

/** The engine's `Tree.__post_init__`: the same bounds, the same refusals. */
function checkTree(tree: Tree): void {
  between(tree.height_m, LOWEST_M, HIGHEST_M, "the tree is 1 to 200 m tall");
  between(tree.evaporation, 0, MOST_EVAPORATION, "the leaves evaporate naught to three times a noon's");
  between(tree.soil_bar, 0, DRIEST_BAR, "the soil holds its water with 0 to 20 bar");
  between(tree.tip_um, TIP_LEAST_UM, TIP_MOST_UM, "the narrowest tubes are 3 to 30 µm wide");
  between(tree.pore_nm, PORE_LEAST_NM, PORE_MOST_NM, "the pores are 1 to 500 nm wide");
}

function weightBar(heightM: number): number {
  return (WATER_KG_M3 * G * heightM) / BAR_PA;
}

export function suctionM(): number {
  return (AIR_PA - BOILS_PA) / (WATER_KG_M3 * G);
}

function holdBar(widthM: number): number {
  if (!(Number.isFinite(widthM) && widthM > 0)) throw new Error("an opening is wider than naught");
  return (4 * SURFACE_N_M * Math.cos((CONTACT_DEG * Math.PI) / 180)) / widthM / BAR_PA;
}

function riseM(widthM: number): number {
  return (holdBar(widthM) * BAR_PA) / (WATER_KG_M3 * G);
}

function widthUm(tipUm: number, belowTopM: number): number {
  return tipUm * (Math.max(belowTopM, TIP_M) / TIP_M) ** WIDENS;
}

function narrowM(lengthM: number): number {
  if (lengthM <= TIP_M) return lengthM;
  const beyond = 4 * WIDENS - 1;
  return TIP_M + (TIP_M * (1 - (lengthM / TIP_M) ** -beyond)) / beyond;
}

function perMetre(tipUm: number): number {
  return (END_WALLS * 128 * WATER_PA_S) / (Math.PI * (tipUm * 1e-6) ** 4);
}

export const NOON_M3_S = (NOON_BAR * BAR_PA) / (perMetre(TIP_UM) * narrowM(NOON_HEIGHT_M));

function flowM3S(tree: Tree): number {
  return tree.evaporation * NOON_M3_S;
}

function frictionBar(tree: Tree, heightM: number): number {
  const rest = narrowM(tree.height_m) - narrowM(tree.height_m - heightM);
  return (flowM3S(tree) * perMetre(tree.tip_um) * rest) / BAR_PA;
}

export function pullBar(tree: Tree, heightM: number): number {
  if (!(Number.isFinite(heightM) && heightM >= 0 && heightM <= tree.height_m)) {
    throw new Error("the thread goes from the root to the top");
  }
  return tree.soil_bar + weightBar(heightM) + frictionBar(tree, heightM);
}

export function topBar(tree: Tree): number {
  return pullBar(tree, tree.height_m);
}

function bearsBar(tree: Tree): number {
  return Math.min(TEARS_BAR, holdBar(tree.pore_nm * 1e-9));
}

function limitM(tree: Tree): number | null {
  const pull = (heightM: number) => topBar({ ...tree, height_m: heightM });
  const most = bearsBar(tree);
  if (pull(LOWEST_M) > most) return null;
  let low = LOWEST_M;
  let high = HIGHEST_M;
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    if (pull(middle) > most) high = middle;
    else low = middle;
  }
  return low;
}

function stateOf(tree: Tree): TreeState {
  if (topBar(tree) <= bearsBar(tree)) return "holds";
  return holdBar(tree.pore_nm * 1e-9) < TEARS_BAR ? "slips" : "tears";
}

function baseMs(tree: Tree): number {
  const width = widthUm(tree.tip_um, tree.height_m) * 1e-6;
  return flowM3S(tree) / ((Math.PI * width ** 2) / 4);
}

function climbDays(tree: Tree): number | null {
  const speed = baseMs(tree);
  return speed === 0 ? null : tree.height_m / (speed * (1 + 2 * WIDENS)) / DAY_S;
}

export function climbed(share: number): number {
  if (!(Number.isFinite(share) && share >= 0 && share <= 1)) throw new Error("a share is between naught and one");
  return 1 - (1 - share) ** (1 / (1 + 2 * WIDENS));
}

export function figures(tree: Tree): TreeFigures {
  checkTree(tree);
  const baseUm = widthUm(tree.tip_um, tree.height_m);
  const poreM = tree.pore_nm * 1e-9;
  return {
    top_bar: topBar(tree),
    night_bar: tree.soil_bar + weightBar(tree.height_m),
    weight_bar: weightBar(tree.height_m),
    friction_bar: frictionBar(tree, tree.height_m),
    straight_bar: (flowM3S(tree) * perMetre(tree.tip_um) * tree.height_m) / BAR_PA,
    hold_bar: holdBar(poreM),
    bears_bar: bearsBar(tree),
    limit_m: limitM(tree),
    state: stateOf(tree),
    base_um: baseUm,
    base_rise_m: riseM(baseUm * 1e-6),
    base_cm_h: baseMs(tree) * 100 * 3600,
    tip_rise_m: riseM(tree.tip_um * 1e-6),
    pore_rise_m: riseM(poreM),
    thread_ul_day: flowM3S(tree) * DAY_S * 1e9,
    climb_days: climbDays(tree),
    narrow_cm: narrowM(tree.height_m) * 100,
  };
}

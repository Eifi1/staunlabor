/**
 * Bread dough rises, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/gluten_dough.py`: the gas the
 * yeast makes, how far the dough has grown, how thin a wall between two bubbles and its thinnest spot are, and when the first wall
 * tears, held to it by `simulate.test.ts`.
 *
 * Why here: the dough rises at the page's pace and the sliders answer at once. A change to the model is made in Python first.
 */

type Phase = "dissolving" | "rising" | "leaking";

const FLOUR_G = 500;
const WATER_G = 300;
const DOUGH_G_ML = 1.25;
const AIR_SHARE = 0.1;
const BUBBLES_MM3 = 100;
const GAS_ML_G_H = 157.7 / 0.7 / 3;
const DISSOLVED_G_100ML = 0.1257;
const CO2_G_MOL = 44.01;
const GLUCOSE_G_MOL = 180.156;
const MOLAR_L = (8.31446261815324 * 303.15) / 101.325;
export const SAFE = 2;
const PACE = 0.24;
const GRANULE_UM = 30;
export const STIFFENING: readonly [number, number] = [0, 2.4];
export const THINNER_PCT: readonly [number, number] = [0.5, 10];
export const YEAST_G: readonly [number, number] = [2.5, 20];
export const HOURS: readonly [number, number] = [0, 4];

const SOLID_L = (FLOUR_G + WATER_G) / DOUGH_G_ML / 1000;
const AIR_L = (SOLID_L * AIR_SHARE) / (1 - AIR_SHARE);
const FRESH_L = SOLID_L + AIR_L;
const RADIUS_MM = ((3 * AIR_SHARE) / BUBBLES_MM3 / (4 * Math.PI)) ** (1 / 3);
const WALL_UM = (1000 * 2 * (1 - AIR_SHARE)) / BUBBLES_MM3 / (4 * Math.PI * RADIUS_MM ** 2);

/** The engine's `Dough`: its stiffening, by how much a wall's thinnest spot is thinner, %, and the fresh yeast, g. */
export interface Dough {
  stiffening: number;
  thinner_pct: number;
  yeast_g: number;
}

/** The engine's `Limit`: how many times its fresh volume the dough has when a wall tears, when, and from when on it rises, h. */
export interface DoughLimit {
  rise: number;
  hours: number;
  from_h: number;
}

/** The engine's `State`: the volumes in litres, the sugar in grams, the walls in micrometres. */
export interface DoughState {
  phase: Phase;
  volume_l: number;
  rise: number;
  gas_share: number;
  made_l: number;
  dissolved_l: number;
  lost_l: number;
  sugar_g: number;
  wall_um: number;
  thin_um: number;
}

function checkDough(dough: Dough): void {
  const bounds: [keyof Dough, readonly [number, number]][] = [
    ["stiffening", STIFFENING],
    ["thinner_pct", THINNER_PCT],
    ["yeast_g", YEAST_G],
  ];
  for (const [name, [low, high]] of bounds) {
    // Written so that not-a-number is refused too.
    if (!(dough[name] >= low && dough[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** The gas the dough's water takes up, L at 30 °C. */
const soakedL = () => (((WATER_G / 100) * DISSOLVED_G_100ML) / CO2_G_MOL) * MOLAR_L;

const madeL = (dough: Dough, hours: number) => (GAS_ML_G_H * dough.yeast_g * hours) / 1000;

/** `q` and `X` of the engine's docstring. */
const spotOf = (dough: Dough): [number, number] => [
  (SAFE - dough.stiffening) / PACE,
  (1 - dough.thinner_pct / 100) ** (1 / PACE),
];

/** The thin spot's own strain while the wall around it has `strain`, short of tearing. */
function thinStrain(dough: Dough, strain: number): number {
  const [q, left] = spotOf(dough);
  // At the limit itself the two stay in proportion; the logarithm holds on both sides of it.
  return Math.abs(q) < 1e-9 ? strain / left : -Math.log1p(Math.expm1(-q * strain) / left) / q;
}

/** The other way round: the wall's strain while its thin spot has `thin`. */
function around(dough: Dough, thin: number): number {
  const [q, left] = spotOf(dough);
  return Math.abs(q) < 1e-9 ? left * thin : -Math.log1p(left * Math.expm1(-q * thin)) / q;
}

/** Where the rise ends: the thin spot is down to a granule. */
export function limit(dough: Dough): DoughLimit {
  checkDough(dough);
  const torn = Math.log(((1 - dough.thinner_pct / 100) * WALL_UM) / GRANULE_UM) / 2;
  const gas = AIR_L * Math.exp(3 * around(dough, torn));
  const anHour = madeL(dough, 1);
  return {
    rise: (SOLID_L + gas) / FRESH_L,
    hours: (gas - AIR_L + soakedL()) / anHour,
    from_h: soakedL() / anHour,
  };
}

/** The dough `hours` after kneading. */
export function state(dough: Dough, hours: number): DoughState {
  if (!(hours >= HOURS[0] && hours <= HOURS[1])) throw new Error(`hours must be ${HOURS[0]} to ${HOURS[1]}`);
  const ends = limit(dough);
  const made = madeL(dough, hours);
  const dissolved = Math.min(made, soakedL());
  const leaking = hours >= ends.hours;
  const gas = leaking ? ends.rise * FRESH_L - SOLID_L : AIR_L + made - dissolved;
  const strain = Math.log(gas / AIR_L) / 3;
  const volume = SOLID_L + gas;
  const rising = hours > ends.from_h ? "rising" : "dissolving";
  return {
    phase: leaking ? "leaking" : rising,
    volume_l: volume,
    rise: volume / FRESH_L,
    gas_share: gas / volume,
    made_l: made,
    dissolved_l: dissolved,
    lost_l: leaking ? Math.max(0, made - dissolved - (gas - AIR_L)) : 0,
    sugar_g: (made / MOLAR_L / 2) * GLUCOSE_G_MOL,
    wall_um: WALL_UM * Math.exp(-2 * strain),
    thin_um: leaking ? 0 : (1 - dough.thinner_pct / 100) * WALL_UM * Math.exp(-2 * thinStrain(dough, strain)),
  };
}

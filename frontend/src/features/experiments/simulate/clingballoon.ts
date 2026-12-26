/**
 * The balloon on the wall, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/static_cling.py` (the
 * wall's pull, the angle the balloon rolls to, how long it hangs and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders and the clock at once. Closed forms, one sum over the discs and two
 * searches, no time loop. Not ported: the page's start, which it takes from the defaults. A change to the model is made in
 * Python first.
 */

import { G as GRAVITY } from "./constants";

const EPSILON_0 = 8.8541878188e-12;
/** The balloon's radius, m. */
export const RADIUS_M = 0.14;

export type Wall = "metal" | "concrete" | "plastic" | "paper";
export const WALLS: readonly Wall[] = ["metal", "concrete", "plastic", "paper"];
const EPSILON: Readonly<Record<Exclude<Wall, "metal">, number>> = { concrete: 4.5, plastic: 2.55, paper: 1.4 };
const SPARK_V_M = 3e6;

export const DENSITY_UC: readonly [number, number] = [1, 25];
export const SPOT_CM: readonly [number, number] = [3, 8];
export const MASS_G: readonly [number, number] = [1.5, 8];
export const FRICTION: readonly [number, number] = [0.1, 1];
export const HALF_LIFE_MIN: readonly [number, number] = [2, 120];
/** How many half-lives the page looks ahead. */
export const AHEAD = 2;

const DISC_STEPS = 120;
const SEARCH_STEPS = 50;
const TIP_STEPS = 24;

/** The engine's `Balloon`: the charge at the start, the rubbed spot, the rubber's mass, the friction, the leak, the time, the wall. */
export interface Balloon {
  density_uc: number;
  spot_cm: number;
  mass_g: number;
  friction: number;
  half_life_min: number;
  time_min: number;
  wall: Wall;
}

/** The engine's `ClingFigures`. */
export interface ClingFigures {
  image_share: number;
  density_uc: number;
  charge_nc: number;
  pressure_pa: number;
  gap_share: number;
  pull_mn: number;
  weight_mn: number;
  angle_deg: number;
  last_deg: number;
  holds: boolean;
  lasts_min: number;
  slides: boolean;
  least_mn: number;
  spark_uc: number;
}

const degrees = (radians: number) => (radians * 180) / Math.PI;
const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Balloon.__post_init__`: the same bounds, the same refusals. */
function checkBalloon(balloon: Balloon): void {
  if (!within(balloon.density_uc, DENSITY_UC))
    throw new Error("the spot carries 1 to 25 microcoulombs on a square metre");
  if (!within(balloon.spot_cm, SPOT_CM)) throw new Error("the spot's radius is 3 to 8 cm");
  if (!within(balloon.mass_g, MASS_G)) throw new Error("the balloon weighs 1.5 to 8 g");
  if (!within(balloon.friction, FRICTION)) throw new Error("the friction coefficient is 0.1 to 1");
  if (!within(balloon.half_life_min, HALF_LIFE_MIN)) throw new Error("the charge is halved in 2 to 120 minutes");
  if (!within(balloon.time_min, [0, AHEAD * balloon.half_life_min]))
    throw new Error("the page looks two half-lives ahead");
  if (!WALLS.includes(balloon.wall)) throw new Error("the wall is metal, concrete, plastic or paper");
}

function imageShare(wall: Wall): number {
  return wall === "metal" ? 1 : (EPSILON[wall] - 1) / (EPSILON[wall] + 1);
}

/** `S`: the force between two even discs `apart` radii behind one another, as a share of what wide sheets would give. */
function discShare(apart: number): number {
  let total = 0;
  for (let k = 1; k < DISC_STEPS; k++) {
    const v = k / DISC_STEPS;
    const beta = (Math.PI / 2) * v * v;
    const overlap = 1 - (2 / Math.PI) * (beta + Math.sin(beta) * Math.cos(beta));
    const pairs = (overlap * 2 * Math.sin(2 * beta)) / (4 * Math.sin(beta) ** 2 + apart * apart) ** 1.5;
    total += (k % 2 ? 4 : 2) * pairs * Math.PI * v;
  }
  return (apart * total) / (3 * DISC_STEPS);
}

/** `F`: the wall's pull on a spot `gap` metres away, N. */
function pullN(densityC: number, spotM: number, gap: number, share: number): number {
  return ((share * densityC ** 2) / (2 * EPSILON_0)) * Math.PI * spotM ** 2 * discShare((2 * gap) / spotM);
}

/** The pull on this balloon's fresh spot, held flat `gapCm` in front of its wall, mN: the chart of the trick. */
export function pullAtMn(balloon: Balloon, gapCm: number): number {
  return 1000 * pullN(balloon.density_uc * 1e-6, balloon.spot_cm / 100, gapCm / 100, imageShare(balloon.wall));
}

/** `d`: how far the round balloon's spot is off the wall in the mean, once it has rolled by `angle` (rad), m. */
function gapM(spotM: number, angle: number): number {
  return (spotM ** 2 / 2 + (RADIUS_M * angle) ** 2) / (2 * RADIUS_M);
}

const righting = (spotM: number, angle: number) => angle * discShare((2 * gapM(spotM, angle)) / spotM);

/** The angle, rad, at which the pull turns the balloon back most strongly. */
function tippingAngle(spotM: number): number {
  const golden = (Math.sqrt(5) - 1) / 2;
  let [low, high] = [0, 1];
  let [left, right] = [high - golden, low + golden];
  let [atLeft, atRight] = [righting(spotM, left), righting(spotM, right)];
  for (let k = 0; k < TIP_STEPS; k++) {
    if (atLeft < atRight) {
      [low, left, atLeft] = [left, right, atRight];
      right = low + golden * (high - low);
      atRight = righting(spotM, right);
    } else {
      [high, right, atRight] = [right, left, atLeft];
      left = high - golden * (high - low);
      atLeft = righting(spotM, left);
    }
  }
  return (low + high) / 2;
}

/** When the leaking charge has let the balloon roll to `angle` (rad), min after rubbing; below naught: never held so little. */
export function lastsMin(balloon: Balloon, angle: number): number {
  const spot = balloon.spot_cm / 100;
  const pull = pullN(balloon.density_uc * 1e-6, spot, gapM(spot, angle), imageShare(balloon.wall));
  return (balloon.half_life_min * Math.log((pull * angle) / ((balloon.mass_g / 1000) * GRAVITY))) / Math.log(4);
}

function restAngle(balloon: Balloon, last: number): number {
  let [low, high] = [0, last];
  for (let k = 0; k < SEARCH_STEPS; k++) {
    const middle = (low + high) / 2;
    if (lastsMin(balloon, middle) < balloon.time_min) low = middle;
    else high = middle;
  }
  return high;
}

export function figures(balloon: Balloon): ClingFigures {
  checkBalloon(balloon);
  const share = imageShare(balloon.wall);
  const spot = balloon.spot_cm / 100;
  const density = balloon.density_uc * 0.5 ** (balloon.time_min / balloon.half_life_min);
  const tip = tippingAngle(spot);
  const last = Math.min(balloon.friction, tip);
  const lasts = Math.max(0, lastsMin(balloon, last));
  const angle = restAngle(balloon, last);
  const gap = gapM(spot, angle);
  const weight = balloon.mass_g * GRAVITY;
  return {
    image_share: share,
    density_uc: density,
    charge_nc: density * Math.PI * spot ** 2 * 1000,
    pressure_pa: (share * (density * 1e-6) ** 2) / (2 * EPSILON_0),
    gap_share: discShare((2 * gap) / spot),
    pull_mn: 1000 * pullN(density * 1e-6, spot, gap, share),
    weight_mn: weight,
    angle_deg: degrees(angle),
    last_deg: degrees(last),
    holds: balloon.time_min < lasts,
    lasts_min: lasts,
    slides: balloon.friction < tip,
    least_mn: weight / last,
    spark_uc: ((2 * EPSILON_0 * SPARK_V_M) / (1 + share)) * 1e6,
  };
}

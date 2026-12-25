/**
 * The bottle that glugs, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/glugging_bottle.py` — how long a closed bottle takes upside down, air and water in
 * turns, the rhythm of its glugs, and the same bottle swirled, the air going up through its middle — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and watches both bottles empty, and the drawing and the chart follow at once.
 * A change to the model is made in Python first.
 */

export const G0 = 9.80665;
export const WATER = 998.2;
export const AIR = 1.204;
export const OUTSIDE_PA = 101_325.0;
export const GAMMA = 1.4;
export const MAYER = 3.7;
export const AIR_LOSS = 2.2;
export const HEIGHT_CM: [number, number] = [8.0, 50.0];
export const WIDTH_CM: [number, number] = [5.0, 12.0];
export const OPENING_MM: [number, number] = [18.0, 30.0];
export const NECK_CM: [number, number] = [0.0, 8.0];
export const CORE_PERCENT: [number, number] = [10.0, 95.0];

/** The engine's `Bottle`: the body, the opening, the neck, and how wide the swirled bottle's air core is. */
export interface Bottle {
  height_cm: number;
  width_cm: number;
  opening_mm: number;
  neck_cm: number;
  core_percent: number;
}

/** The engine's `Figures`. */
export interface GluggingFigures {
  litres: number;
  glug_s: number;
  swirl_s: number;
  open_s: number;
  period_s: number;
  gulp_ml: number;
  glugs: number;
  holds_pa: number;
  turns_s: number;
}

function check(value: number, [low, high]: [number, number], what: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(what);
}

/** The engine's refusals, before anything is worked out. */
function checkBottle(b: Bottle): void {
  check(b.height_cm, HEIGHT_CM, "the bottle is 8 to 50 cm high");
  check(b.width_cm, WIDTH_CM, "the bottle is 5 to 12 cm wide");
  check(b.opening_mm, OPENING_MM, "the opening is 18 to 30 mm wide");
  check(b.neck_cm, NECK_CM, "the neck is 0 to 8 cm long");
  check(b.core_percent, CORE_PERCENT, "the core takes 10 to 95 % of the opening's width");
}

const heightM = (b: Bottle) => b.height_cm / 100;
const widthM = (b: Bottle) => b.width_cm / 100;
const openingM = (b: Bottle) => b.opening_mm / 1000;
const widening = (b: Bottle) => (widthM(b) / openingM(b)) ** 2;
const volumeM3 = (b: Bottle) => ((Math.PI * widthM(b) ** 2) / 4) * heightM(b);

const glugS = (b: Bottle) => ((MAYER * volumeM3(b)) / openingM(b) ** 3) * Math.sqrt(openingM(b) / G0);
const openS = (b: Bottle) => widening(b) * Math.sqrt((2 * heightM(b)) / G0);

/** The column of water in the body that weighs on the spring as much as the neck's and the opening's. */
const massM = (b: Bottle) => widening(b) * (b.neck_cm / 100 + (Math.PI * openingM(b)) / 4);

function checkAir(b: Bottle, air_m: number): void {
  if (!(0 <= air_m && air_m <= heightM(b))) throw new Error("the air is as high as the bottle at most");
}

function periodS(b: Bottle, air_m: number): number {
  checkAir(b, air_m);
  const column = heightM(b) - air_m + massM(b);
  return 2 * Math.PI * Math.sqrt((WATER * air_m * column) / (GAMMA * OUTSIDE_PA));
}

/** How many glugs until `air_m` of air stands over the water. */
export function glugs(b: Bottle, air_m: number): number {
  checkAir(b, air_m);
  const speed = heightM(b) / glugS(b);
  const whole = heightM(b) + massM(b);
  return (Math.sqrt((GAMMA * OUTSIDE_PA) / WATER) / (Math.PI * speed)) * Math.asin(Math.sqrt(air_m / whole));
}

/** The core's share of the opening, and Torricelli's time over the ring's for it. */
function ring(b: Bottle): { x: number; slower: number } {
  const x = (b.core_percent / 100) ** 2;
  return { x, slower: (1 + x) / (1 - x) ** 3 };
}

function swirlS(b: Bottle): number {
  const { x, slower } = ring(b);
  return openS(b) * Math.sqrt(slower + (AIR_LOSS * AIR) / WATER / x ** 2);
}

function turnsS(b: Bottle): number {
  const { x, slower } = ring(b);
  const driving = (Math.sqrt(2 * G0 * heightM(b)) * Math.sqrt(slower) * openS(b)) / swirlS(b);
  const atOpening = Math.sqrt((2 * x ** 2) / (1 + x)) * driving;
  return (atOpening * openingM(b)) / widthM(b) / (Math.PI * widthM(b));
}

export function figures(b: Bottle): GluggingFigures {
  checkBottle(b);
  const whole = glugS(b);
  const period = periodS(b, heightM(b) / 2);
  return {
    litres: volumeM3(b) * 1000,
    glug_s: whole,
    swirl_s: swirlS(b),
    open_s: openS(b),
    period_s: period,
    gulp_ml: (volumeM3(b) * 1e6 * period) / whole,
    glugs: glugs(b, heightM(b)),
    holds_pa: WATER * G0 * heightM(b),
    turns_s: turnsS(b),
  };
}

/** The water's height in the bottle, m, `t` seconds after it was opened: evenly down, or ever more slowly. */
export function levelM(b: Bottle, t: number, swirled: boolean): number {
  const left = Math.max(0, 1 - t / (swirled ? swirlS(b) : glugS(b)));
  return heightM(b) * (swirled ? left ** 2 : left);
}

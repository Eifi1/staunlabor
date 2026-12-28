/**
 * The lid on the pot, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/stovetop_efficiency.py`: two equal pots
 * of water, one with a lid, brought to a temperature and kept there; what each loses and what its hob must bring; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the pots and the charts follow the sliders and the run at once. A change to the model is made in Python first.
 */

const SEA_PA = 101325;
const MMHG_PA = SEA_PA / 760;
const ANTOINE_A = 8.07131;
const ANTOINE_B = 1730.63;
const ANTOINE_C = 233.426;

const KELVIN = 273.15;
const ROOM_C = 20;
const ROOM_HUMIDITY = 0.5;
const START_C = 20;
const AIR_PA = 101325;

const AIR_J_KG_K = 287.05;
const VAPOUR_J_KG_K = 461.5;
const AIR_W_MK = 0.02808;
const AIR_M2_S = 1.896e-5;
const AIR_PRANDTL = 0.7202;
const G_M_S2 = 9.81;

const SHERWOOD_B = 0.23;
const SHERWOOD_N = 0.321;
const SCHMIDT = 0.6;
const LATENT_40_J_KG = 2.407e6;
const LATENT_FALL_J_KG_K = 2480;
const WATER_J_KG_K = 4184;
const WATER_KG_L = 1;

const SIGMA = 5.670374419e-8;
const WATER_EMISSIVITY = 0.95;
const STEEL_EMISSIVITY = 0.075;
const LEAK = 0.01;

export const END_MIN = 90;
const STEP_S = 30;
const STEPS = 180;

type Ends = readonly [number, number];
export const HOLD_C: Ends = [40, 98];
export const DIAMETER_CM: Ends = [16, 30];
export const HEIGHT_CM: Ends = [8, 25];
export const FILL_PCT: Ends = [50, 90];
export const HEAT_W: Ends = [300, 2500];
export const MINUTES: Ends = [0, END_MIN];

/** The engine's `Setup`. */
export interface Setup {
  hold_c: number;
  diameter_cm: number;
  height_cm: number;
  fill_pct: number;
  heat_w: number;
  minutes: number;
}

/** The engine's `Losses`. */
export interface Losses {
  vapour: number;
  top: number;
  wall: number;
}

/** The engine's `Course`. */
export interface Course {
  water_c: number[];
  heat_wh: number[];
  lost_g: number[];
  reach_s: number | null;
}

/** The engine's `PotNow`. */
export interface PotNow {
  water_c: number;
  heat_w: number;
  heat_wh: number;
  lost_g: number;
  reach_s: number | null;
}

/** The engine's `PotlidFigures`. */
export interface PotlidFigures {
  open: PotNow;
  covered: PotNow;
  open_losses: Losses;
  covered_losses: Losses;
  times: number;
  litres: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, Ends][] = [
    ["the water, °C,", s.hold_c, HOLD_C],
    ["the pot's width, cm,", s.diameter_cm, DIAMETER_CM],
    ["the pot's height, cm,", s.height_cm, HEIGHT_CM],
    ["the filling, %,", s.fill_pct, FILL_PCT],
    ["the hob, W,", s.heat_w, HEAT_W],
    ["the time, min,", s.minutes, MINUTES],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function vapourPressurePa(c: number): number {
  return MMHG_PA * 10 ** (ANTOINE_A - ANTOINE_B / (ANTOINE_C + c));
}

function latentJKg(c: number): number {
  return LATENT_40_J_KG - LATENT_FALL_J_KG_K * (c - 40);
}

function vapourKgM3(pressurePa: number, c: number): number {
  return pressurePa / (VAPOUR_J_KG_K * (c + KELVIN));
}

function moistKgM3(vapourPa: number, c: number): number {
  return (AIR_PA - vapourPa) / (AIR_J_KG_K * (c + KELVIN)) + vapourKgM3(vapourPa, c);
}

/** Bower and Saylor's Sherwood number (with Schmidt's number), or Nusselt's (with Prandtl's), over a level surface. */
function rises(nearKgM3: number, widthM: number, number: number): number {
  const far = moistKgM3(ROOM_HUMIDITY * vapourPressurePa(ROOM_C), ROOM_C);
  const lighter = Math.max(0, far - nearKgM3) / ((far + nearKgM3) / 2);
  const rayleigh = (G_M_S2 * lighter * widthM ** 3 * AIR_PRANDTL) / AIR_M2_S ** 2;
  return SHERWOOD_B * number ** (1 / 3) * rayleigh ** SHERWOOD_N;
}

/** Churchill and Chu's coefficient for the air that rises along the wall. */
function wallWM2K(c: number, heightM: number): number {
  const middleK = (c + ROOM_C) / 2 + KELVIN;
  const rayleigh = (((G_M_S2 * Math.max(0, c - ROOM_C)) / middleK) * heightM ** 3 * AIR_PRANDTL) / AIR_M2_S ** 2;
  const falls = (1 + (0.492 / AIR_PRANDTL) ** (9 / 16)) ** (8 / 27);
  return (AIR_W_MK / heightM) * (0.825 + (0.387 * rayleigh ** (1 / 6)) / falls) ** 2;
}

/** What the pot loses while its water has this temperature. */
export function losses(s: Setup, c: number, lid: boolean): Losses {
  const width = s.diameter_cm / 100;
  const height = s.height_cm / 100;
  const mouth = (Math.PI * width ** 2) / 4;
  const warmer = c - ROOM_C;
  const rays = SIGMA * ((c + KELVIN) ** 4 - (ROOM_C + KELVIN) ** 4);
  const pressure = vapourPressurePa(c);
  const near = moistKgM3(pressure, c);
  const sherwood = rises(near, width, SCHMIDT);
  const room = vapourKgM3(ROOM_HUMIDITY * vapourPressurePa(ROOM_C), ROOM_C);
  const speed = (sherwood * AIR_M2_S) / SCHMIDT / width;
  const vapour = latentJKg(c) * mouth * speed * (vapourKgM3(pressure, c) - room);
  const emissivity = lid ? STEEL_EMISSIVITY : WATER_EMISSIVITY;
  const nusselt = rises(lid ? moistKgM3(0, c) : near, width, AIR_PRANDTL);
  return {
    vapour: vapour * (lid ? LEAK : 1),
    top: mouth * (((nusselt * AIR_W_MK) / width) * warmer + emissivity * rays),
    wall: Math.PI * width * height * (wallWM2K(c, height) * warmer + STEEL_EMISSIVITY * rays),
  };
}

/** All that a pot loses, and so what the hob must bring to keep it warm. */
export function totalW(lost: Losses): number {
  return lost.vapour + lost.top + lost.wall;
}

function litresOf(s: Setup): number {
  return ((((Math.PI * s.diameter_cm ** 2) / 4) * s.height_cm) / 1000) * (s.fill_pct / 100);
}

/** The ninety minutes of one pot, whatever the setup's time. */
export function course(s: Setup, lid: boolean): Course {
  checkSetup(s);
  const kept = losses(s, s.hold_c, lid);
  const keepsW = totalW(kept);
  const keptKgS = kept.vapour / latentJKg(s.hold_c);
  let kg = litresOf(s) * WATER_KG_L;
  let c = START_C;
  const run: Course = { water_c: [c], heat_wh: [0], lost_g: [0], reach_s: null };
  for (let step = 0; step < STEPS; step += 1) {
    const perS = 1 / (kg * WATER_J_KG_K);
    const half = c + ((s.heat_w - totalW(losses(s, c, lid))) * perS * STEP_S) / 2;
    const middle = Math.min(half, s.hold_c);
    const during = losses(s, middle, lid);
    const rise = (s.heat_w - totalW(during)) * perS * STEP_S;
    // The part of the step in which the water still warms up.
    const warming = rise > 0 ? Math.min(1, (s.hold_c - c) / rise) : 1;
    if (warming < 1 && run.reach_s === null) run.reach_s = (step + warming) * STEP_S;
    c = warming < 1 ? s.hold_c : c + rise;
    const joules = (s.heat_w * warming + keepsW * (1 - warming)) * STEP_S;
    const gone = ((during.vapour / latentJKg(middle)) * warming + keptKgS * (1 - warming)) * STEP_S;
    kg -= gone;
    run.water_c.push(c);
    run.heat_wh.push(run.heat_wh[step] + joules / 3600);
    run.lost_g.push(run.lost_g[step] + 1000 * gone);
  }
  return run;
}

/** A course's value at a time, along straight lines over the steps. */
function between(values: readonly number[], minutes: number): number {
  const at = (minutes * 60) / STEP_S;
  const k = Math.min(STEPS - 1, Math.floor(at));
  return values[k] + (at - k) * (values[k + 1] - values[k]);
}

function now(s: Setup, run: Course, keepsW: number): PotNow {
  const kept = run.reach_s !== null && s.minutes * 60 >= run.reach_s;
  return {
    water_c: kept ? s.hold_c : between(run.water_c, s.minutes),
    heat_w: kept ? keepsW : s.heat_w,
    heat_wh: between(run.heat_wh, s.minutes),
    lost_g: between(run.lost_g, s.minutes),
    reach_s: run.reach_s,
  };
}

/** The page's numbers at the setup's time, read off the two courses. */
export function figures(s: Setup, uncovered: Course, covered: Course): PotlidFigures {
  checkSetup(s);
  const without = losses(s, s.hold_c, false);
  const under = losses(s, s.hold_c, true);
  return {
    open: now(s, uncovered, totalW(without)),
    covered: now(s, covered, totalW(under)),
    open_losses: without,
    covered_losses: under,
    times: totalW(without) / totalW(under),
    litres: litresOf(s),
  };
}

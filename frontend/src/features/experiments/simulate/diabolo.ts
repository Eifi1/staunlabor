/**
 * The diabolo on its string, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/diabolo_spin.py` — how the
 * spool's axle rises and swings round while the reader moves the string, the stick and the spin, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the spool answers the reader's hand at the screen's pace. Not ported: the exhibit's start, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */
import { rk4 } from "./numerics";

const G0 = 9.80665;
/** The spools by size: across the rim and from rim to rim, m. */
export const SPOOLS = { big: [0.127, 0.143], middle: [0.097, 0.114], small: [0.082, 0.093] } as const;
export type Size = keyof typeof SPOOLS;
/** Half the narrowest part of the axle, m. */
const AXLE_M = 0.00475;
/** From the axle up along each half of the string to its stick, m, and how far each half leans from the upright. */
export const RUN_M = 0.5;
export const SPREAD_DEG = 15;
const REACH_S = 0.3;
const FOLLOW_DEG_S = 180;
const STEP_S = 0.001;

const RAD_S_PER_RPM = Math.PI / 30;
const RAD = Math.PI / 180;

/** The engine's `Play`: the size, the spin, turns a minute, positive counter-clockwise as the player sees it, how far the string lies
 *  from the axle's middle, mm towards the player, how far the right stick is drawn back, cm, and the near end's height, degrees. */
export interface Play {
  size: Size;
  spin_rpm: number;
  off_mm: number;
  back_cm: number;
  tilt_deg: number;
}

/** The engine's `Motion`: angles in rad, the string's and the stick's places by now in m, and how the play ended, if it has. */
export interface Motion {
  t_s: number;
  tilt: number;
  turn: number;
  tilt_rate: number;
  turn_rate: number;
  off_m: number;
  back_m: number;
  end: "" | "touches" | "lost";
}

/** The engine's `DiaboloFigures`. */
export interface DiaboloFigures {
  least_rpm: number;
  turn_deg_s: number | null;
  lift_deg_s: number | null;
  touch_deg: number;
}

const BOUNDS: readonly (readonly ["spin_rpm" | "off_mm" | "back_cm" | "tilt_deg", number])[] = [
  ["spin_rpm", 3000],
  ["off_mm", 5],
  ["back_cm", 30],
  ["tilt_deg", 30],
];

/** The engine's `Play.__post_init__`: the same bounds, the same refusals. */
function checkPlay(play: Play): void {
  if (!Object.hasOwn(SPOOLS, play.size)) throw new Error("size must be big, middle or small");
  for (const [name, most] of BOUNDS) {
    if (!(Math.abs(play[name]) <= most)) throw new Error(`${name} must be -${most} to ${most}`);
  }
}

/** The two thin cones' moments of inertia for each kilogram, about the axle and across it through the middle, m². */
function inertias(radius: number, half: number): [number, number] {
  return [radius ** 2 / 2, radius ** 2 / 4 + half ** 2 / 2];
}

/** The two inertias for each kilogram, m², and the least spin that holds, rad/s. */
function spoolOf(play: Play): { about: number; athwart: number; least: number } {
  const [across, long] = SPOOLS[play.size];
  const [about, athwart] = inertias(across / 2, long / 2);
  return { about, athwart, least: Math.sqrt(athwart * G0 * AXLE_M) / about };
}

/** The tilt at which the string lies on a cup, rad. */
function touchOf(play: Play): number {
  const [across, long] = SPOOLS[play.size];
  return Math.asin(long / Math.hypot(across, long) / Math.cos(SPREAD_DEG * RAD));
}

/** The torque of a stick drawn back, about the upright, towards the left, for each kilogram. */
function slant(back: number): number {
  return (G0 * AXLE_M * back) / (2 * RUN_M);
}

/** The page's numbers for `play`. */
export function figures(play: Play): DiaboloFigures {
  checkPlay(play);
  const { about, least } = spoolOf(play);
  const spin = play.spin_rpm * RAD_S_PER_RPM;
  const holds = Math.abs(spin) > least;
  // `+ 0`: no minus before a nought.
  return {
    least_rpm: least / RAD_S_PER_RPM,
    turn_deg_s: holds ? (G0 * play.off_mm) / 1000 / (about * spin) / RAD + 0 : null,
    lift_deg_s: holds ? -slant(play.back_cm / 100) / (about * spin) / RAD + 0 : null,
    touch_deg: touchOf(play) / RAD,
  };
}

/** The spool as the play begins; a tilted one that spins fast enough turns already, without a nod. */
export function start(play: Play): Motion {
  checkPlay(play);
  const { about, athwart, least } = spoolOf(play);
  const tilt = play.tilt_deg * RAD;
  const spin = play.spin_rpm * RAD_S_PER_RPM;
  let rate = 0;
  if (Math.abs(spin) > least) {
    const push = G0 * AXLE_M * Math.sin(tilt);
    const held = about * Math.abs(spin);
    const root = held + Math.sqrt(held ** 2 + 4 * athwart * push * Math.tan(tilt));
    rate = ((2 * push) / (Math.cos(tilt) * root)) * Math.sign(spin);
  }
  return { t_s: 0, tilt, turn: 0, tilt_rate: 0, turn_rate: rate, off_m: 0, back_m: 0, end: "" };
}

/** The spool `dt` seconds later, under the play as it is set now; it stands once the play is over. */
export function step(play: Play, motion: Motion, dt: number): Motion {
  checkPlay(play);
  if (!(dt >= 0 && dt <= 60)) throw new Error("dt_s must be 0 to 60");
  const { about, athwart } = spoolOf(play);
  const touch = touchOf(play);
  const held = about * play.spin_rpm * RAD_S_PER_RPM;
  const rates = (_t: number, y: readonly number[]): number[] => {
    const [tilt, , tiltRate, turnRate, off, back] = y;
    const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
    const lift = G0 * (off * cos + AXLE_M * sin);
    return [
      tiltRate,
      turnRate,
      (lift - held * turnRate * cos) / athwart - turnRate ** 2 * sin * cos,
      (slant(back) + held * tiltRate * cos) / (athwart * cos ** 2) + (2 * tiltRate * turnRate * sin) / cos,
      (play.off_mm / 1000 - off) / REACH_S,
      (play.back_cm / 100 - back) / REACH_S,
    ];
  };
  let y = [motion.tilt, motion.turn, motion.tilt_rate, motion.turn_rate, motion.off_m, motion.back_m];
  let { t_s: t, end } = motion;
  const count = Math.ceil(dt / STEP_S - 1e-9);
  for (let i = 0; i < count && !end; i += 1) {
    y = rk4(rates, 0, y, dt / count);
    t += dt / count;
    if (Math.abs(y[0]) >= touch) end = "touches";
    else if (Math.abs(y[3]) >= FOLLOW_DEG_S * RAD) end = "lost";
  }
  const [tilt, turn, tilt_rate, turn_rate, off_m, back_m] = y;
  return { t_s: t, tilt, turn, tilt_rate, turn_rate, off_m, back_m, end };
}

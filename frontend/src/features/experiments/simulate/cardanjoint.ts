/**
 * The joint that jerks, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/universal_joint.py`, held to it by
 * `simulate.test.ts`: how far a shaft behind one or two universal joints is ahead of even turning, how fast it turns meanwhile, and the
 * figures of a whole turn.
 *
 * Why here: the drawing follows the turning frame by frame. The sources and what the model leaves out stand in the engine's docstring.
 * A change to the model is made in Python first.
 */

export const MOST_BEND_DEG = 45;

/** The engine's `Setup`: the two bends, the middle shaft's forks against each other, and the drive's turns a minute. */
export interface Setup {
  first_deg: number;
  second_deg: number;
  twist_deg: number;
  rpm: number;
}

/** The engine's `Moment`: degrees ahead of even turning, and times as fast as the drive. */
export interface Moment {
  middle_lead_deg: number;
  last_lead_deg: number;
  middle_ratio: number;
  last_ratio: number;
}

/** The engine's `Figures`: the slowest and the fastest, 1/min; the greatest leads and the like single joint's bend, degrees. */
export interface Figures {
  middle_low: number;
  middle_high: number;
  last_low: number;
  last_high: number;
  middle_lead_deg: number;
  last_lead_deg: number;
  like_deg: number;
  middle_rad_s2: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

function within(name: string, v: number, lowest: number, highest: number) {
  if (!(v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

function checked(s: Setup) {
  within("first_deg", s.first_deg, 0, MOST_BEND_DEG);
  within("second_deg", s.second_deg, 0, MOST_BEND_DEG);
  within("twist_deg", s.twist_deg, 0, 90);
  within("rpm", s.rpm, 100, 3000);
}

/** How far the driven fork is ahead of the driving one at `angle` from the plane of the bend, rad. */
function lead(angle: number, bend: number): number {
  const c = Math.cos(bend);
  return Math.atan2((1 - c) * Math.sin(angle) * Math.cos(angle), c * Math.cos(angle) ** 2 + Math.sin(angle) ** 2);
}

/** How many times as fast as the driving fork the driven one turns at this moment. */
function ratio(angle: number, bend: number): number {
  return Math.cos(bend) / (1 - (Math.sin(bend) * Math.cos(angle)) ** 2);
}

/** The shafts when the drive has made `turns` turns, its fork in the plane of the bend at the start. */
export function moment(s: Setup, turns: number): Moment {
  checked(s);
  if (!Number.isFinite(turns)) throw new Error("turns must be a number");
  const angle = 2 * Math.PI * (turns - Math.floor(turns));
  const first = radians(s.first_deg);
  const second = radians(s.second_deg);
  const ahead = lead(angle, first);
  const fork = angle + ahead + radians(s.twist_deg) + Math.PI / 2;
  const middle = ratio(angle, first);
  return {
    middle_lead_deg: degrees(ahead),
    last_lead_deg: degrees(ahead + lead(fork, second)),
    middle_ratio: middle,
    last_ratio: middle * ratio(fork, second),
  };
}

/** `x` where the last shaft turns between `exp(-x)` and `exp(x)` times as fast as the drive. */
function spread(s: Setup): number {
  const a = Math.cos(radians(s.first_deg));
  const b = Math.cos(radians(s.second_deg));
  const twist = radians(s.twist_deg);
  const over = ((Math.sin(twist) * (1 - a * b)) ** 2 + (Math.cos(twist) * (a - b)) ** 2) / (2 * a * b);
  return 2 * Math.asinh(Math.sqrt(over / 2));
}

/** The driven shaft's greatest angular acceleration behind one joint, rad/s². */
function hardestRadS2(bend: number, rpm: number): number {
  const k = Math.sin(bend) ** 2;
  const omega = (2 * Math.PI * rpm) / 60;
  const x = (2 * k) / (1 - k / 2 + Math.sqrt((1 - k / 2) ** 2 + 2 * k * k));
  return (omega ** 2 * Math.cos(bend) * k * Math.sqrt(1 - x * x)) / (1 - (k * (1 + x)) / 2) ** 2;
}

/** The page's numbers of the shafts `s`. */
export function figures(s: Setup): Figures {
  checked(s);
  const first = radians(s.first_deg);
  const c = Math.cos(first);
  const x = spread(s);
  const half = Math.tanh(x / 2);
  return {
    middle_low: s.rpm * c,
    middle_high: s.rpm / c,
    last_low: s.rpm * Math.exp(-x),
    last_high: s.rpm * Math.exp(x),
    middle_lead_deg: degrees(Math.asin((1 - c) / (1 + c))),
    last_lead_deg: degrees(Math.asin(half)),
    like_deg: degrees(2 * Math.atan(Math.sqrt(half))),
    middle_rad_s2: hardestRadS2(first, s.rpm),
  };
}

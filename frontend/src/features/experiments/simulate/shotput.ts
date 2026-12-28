/**
 * The shot put in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/shot_put_angle.py` — five
 * putters, what of them is reckoned with, a put at any angle, the best angle and the distances over the angle — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader moves the angle, and the put, the chart and the figures follow at once. The page's start comes with
 * the defaults. A change to the model is made in Python first.
 */

export const G_M_S2 = 9.81;
const MASS_KG = 7.26;
export const RADIUS_M = 0.06;
export const PATH_M = 1.65;
export const START_M_S = 2.5;

export const ANGLE_DEG: readonly [number, number] = [15, 55];
export const FORCE_PCT: readonly [number, number] = [80, 120];
const PARTS = 10;

export const COUNTS = ["ground", "shoulder", "weight", "body"] as const;
export type Counts = (typeof COUNTS)[number];
export type AthleteName = "first" | "second" | "third" | "fourth" | "fifth";

/** The engine's `Putter`: shoulder and arm, force put level and its loss for every degree, his own angle with its scatter and distance. */
interface Putter {
  shoulder_m: number;
  arm_m: number;
  force_n: number;
  loss_n: number;
  own_deg: number;
  spread_deg: number;
  own_m: number;
}

export const ATHLETES: Readonly<Record<AthleteName, Putter>> = {
  first: {
    shoulder_m: 1.68,
    arm_m: 0.87,
    force_n: 462,
    loss_n: 3.2,
    own_deg: 34.1,
    spread_deg: 1.5,
    own_m: 15.9,
  },
  second: { shoulder_m: 1.55, arm_m: 1.04, force_n: 365, loss_n: 1.6, own_deg: 31, spread_deg: 1.9, own_m: 15.6 },
  third: { shoulder_m: 1.6, arm_m: 0.98, force_n: 392, loss_n: 2.4, own_deg: 34.9, spread_deg: 2.6, own_m: 15.1 },
  fourth: { shoulder_m: 1.6, arm_m: 0.93, force_n: 338, loss_n: 1.6, own_deg: 36.4, spread_deg: 2.4, own_m: 14.6 },
  fifth: { shoulder_m: 1.5, arm_m: 1.13, force_n: 407, loss_n: 3.7, own_deg: 31.6, spread_deg: 1.7, own_m: 13.8 },
};

/** The engine's `Put`: who, what counts, how steeply, and his force in percent of the fitted one. */
export interface Put {
  athlete: AthleteName;
  counts: Counts;
  angle_deg: number;
  force_pct: number;
}

/** The engine's `Figures`; `force_n`, `net_n` and `push_s` are naught where the speed is given. */
export interface PutFigures {
  range_m: number;
  release_m: number;
  speed_m_s: number;
  flight_s: number;
  top_m: number;
  force_n: number;
  net_n: number;
  push_s: number;
}

export interface Best {
  angle_deg: number;
  range_m: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

function check(put: Put): Putter {
  if (!Object.hasOwn(ATHLETES, put.athlete)) throw new Error("the athlete is first, second, third, fourth or fifth");
  if (!COUNTS.includes(put.counts)) throw new Error(`what counts is one of ${COUNTS.join(", ")}`);
  if (!(put.angle_deg >= ANGLE_DEG[0] && put.angle_deg <= ANGLE_DEG[1]))
    throw new Error(`the angle in degrees is ${ANGLE_DEG[0]} to ${ANGLE_DEG[1]}`);
  if (!(put.force_pct >= FORCE_PCT[0] && put.force_pct <= FORCE_PCT[1]))
    throw new Error(`the force in percent is ${FORCE_PCT[0]} to ${FORCE_PCT[1]}`);
  return ATHLETES[put.athlete];
}

/** Of a force that keeps the shot on a straight way at this angle, what is left along the way after the weight. */
function net(force: number, angle: number): number {
  const weight = MASS_KG * G_M_S2;
  const across = weight * Math.cos(radians(angle));
  return Math.sqrt(force * force - across * across) - weight * Math.sin(radians(angle));
}

/** How fast the shot is after the push. */
const speedAfter = (left: number) => Math.sqrt(START_M_S ** 2 + (2 * left * PATH_M) / MASS_KG);

/** The put at its angle. */
export function figures(put: Put): PutFigures {
  const man = check(put);
  const pushed = put.counts === "weight" || put.counts === "body";
  // Force and loss belong to the throw at his own angle, unless the body counts.
  const at = put.counts === "body" ? put.angle_deg : man.own_deg;
  const force = ((man.force_n - man.loss_n * at) * put.force_pct) / 100;
  const arm = pushed ? put.angle_deg : man.own_deg;
  const left = net(force, arm);
  const speed = speedAfter(left);
  const release = put.counts === "ground" ? RADIUS_M : man.shoulder_m + man.arm_m * Math.sin(radians(arm));
  const up = speed * Math.sin(radians(put.angle_deg));
  const flight = (up + Math.sqrt(up * up + 2 * G_M_S2 * (release - RADIUS_M))) / G_M_S2;
  return {
    range_m: speed * Math.cos(radians(put.angle_deg)) * flight,
    release_m: release,
    speed_m_s: speed,
    flight_s: flight,
    top_m: release + (up * up) / (2 * G_M_S2),
    force_n: pushed ? force : 0,
    net_n: pushed ? left : 0,
    push_s: pushed ? (2 * PATH_M) / (START_M_S + speed) : 0,
  };
}

/** The angle that carries farthest, to a tenth of a degree. */
export function bestAngle(athlete: AthleteName, counts: Counts, force_pct: number): Best {
  let best: Best = { angle_deg: ANGLE_DEG[0], range_m: 0 };
  for (let part = ANGLE_DEG[0] * PARTS; part <= ANGLE_DEG[1] * PARTS; part += 1) {
    const { range_m } = figures({ athlete, counts, angle_deg: part / PARTS, force_pct });
    if (range_m > best.range_m) best = { angle_deg: part / PARTS, range_m };
  }
  return best;
}

/** The distance at every whole degree, metres. */
export function curve(athlete: AthleteName, counts: Counts, force_pct: number): number[] {
  return Array.from(
    { length: ANGLE_DEG[1] - ANGLE_DEG[0] + 1 },
    (_, i) => figures({ athlete, counts, angle_deg: ANGLE_DEG[0] + i, force_pct }).range_m,
  );
}

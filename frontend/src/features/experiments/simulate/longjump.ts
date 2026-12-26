/**
 * The long jump at any take-off angle, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/long_jump_angle.py` — the speed, height and distances each of three measured
 * jumpers has at an angle, his flight, the same jump with the speed held, the best angle and the curves over the angle —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the angle, and the jump, the chart and the figures follow at once. The page's start comes
 * with the defaults. A change to the model is made in Python first.
 */

export const G_M_S2 = 9.81;
export const ANGLE_DEG: readonly [number, number] = [5, 50];
export const PACE: readonly [number, number] = [90, 110];
const PARTS = 10;
const LANDS_HIGH: readonly [number, number] = [0.27, 0.0038];
const LANDS_AHEAD: readonly [number, number] = [0.17, 0.002];

/** The engine's `Athlete`: his height and best jump, the fits to his jumps, and the mean of his competition jumps. */
interface Athlete {
  height_m: number;
  record_m: number;
  fastest_m_s: number;
  slowest_m_s: number;
  slope: number;
  bend_deg: number;
  tallest_m: number;
  stoop: number;
  rises: number;
  leans: number;
  straightens: number;
  usual_m_s: number;
  usual_deg: number;
  usual_m: number;
}

export type AthleteName = "first" | "second" | "third";

export const ATHLETES: Readonly<Record<AthleteName, Athlete>> = {
  first: {
    height_m: 1.88,
    record_m: 8.3,
    fastest_m_s: 9.9,
    slowest_m_s: 3.9,
    slope: 6.8,
    bend_deg: 30.2,
    tallest_m: 1.34,
    stoop: 0.37,
    rises: 0.058,
    leans: 0.34,
    straightens: 0.0053,
    usual_m_s: 9.56,
    usual_deg: 21.4,
    usual_m: 7.89,
  },
  second: {
    height_m: 1.8,
    record_m: 7.94,
    fastest_m_s: 10.7,
    slowest_m_s: 3.1,
    slope: 4,
    bend_deg: 36.8,
    tallest_m: 1.29,
    stoop: 0.2,
    rises: 0.07,
    leans: 0.31,
    straightens: 0.0058,
    usual_m_s: 9.78,
    usual_deg: 23.5,
    usual_m: 7.8,
  },
  third: {
    height_m: 1.75,
    record_m: 7.58,
    fastest_m_s: 8.8,
    slowest_m_s: 3.9,
    slope: 6,
    bend_deg: 38.2,
    tallest_m: 1.4,
    stoop: 0.51,
    rises: 0.035,
    leans: 0.4,
    straightens: 0.0067,
    usual_m_s: 8.7,
    usual_deg: 22.7,
    usual_m: 7.05,
  },
};

/** The engine's `Jump`: who, how steeply off the board, and his speeds in percent of the measured ones. */
export interface Jump {
  athlete: AthleteName;
  angle_deg: number;
  pace: number;
}

/** The engine's `Figures`: the jump with the speed he has at this angle, and the same one with his competition speed. */
export interface JumpFigures {
  reach_m: number;
  flight_m: number;
  ahead_of_line_m: number;
  lands_ahead_m: number;
  takeoff_height_m: number;
  landing_height_m: number;
  speed_m_s: number;
  ahead_m_s: number;
  up_m_s: number;
  rise_m: number;
  time_s: number;
  held_speed_m_s: number;
  held_m: number;
  held_rise_m: number;
}

export interface Best {
  angle_deg: number;
  reach_m: number;
}

/** The curves at one angle: his speed ahead and upwards, how far he gets, and how far with the speed held. */
export interface Point {
  angle_deg: number;
  ahead_m_s: number;
  up_m_s: number;
  reach_m: number;
  held_m: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

function check(jump: Jump): Athlete {
  if (!Object.hasOwn(ATHLETES, jump.athlete)) throw new Error("the athlete is first, second or third");
  if (!(jump.angle_deg >= ANGLE_DEG[0] && jump.angle_deg <= ANGLE_DEG[1]))
    throw new Error(`the angle in degrees is ${ANGLE_DEG[0]} to ${ANGLE_DEG[1]}`);
  if (!(jump.pace >= PACE[0] && jump.pace <= PACE[1]))
    throw new Error(`the pace in percent is ${PACE[0]} to ${PACE[1]}`);
  return ATHLETES[jump.athlete];
}

/** Near his fastest while flat, falling past the bend towards a jump straight up. */
function speedAt(man: Athlete, angle: number): number {
  return man.slowest_m_s + (man.fastest_m_s - man.slowest_m_s) / (1 + (angle / man.bend_deg) ** man.slope);
}

/** A thrown body that lands `drop` lower: how long, how far, and how high above its start. */
function flight(speed: number, angle: number, drop: number): [number, number, number] {
  const up = speed * Math.sin(radians(angle));
  const time = (up + Math.sqrt(up * up + 2 * G_M_S2 * drop)) / G_M_S2;
  return [time, speed * Math.cos(radians(angle)) * time, (up * up) / (2 * G_M_S2)];
}

/** The whole jump at its angle, his own and the one with the speed held. */
export function figures(jump: Jump): JumpFigures {
  const man = check(jump);
  const angle = jump.angle_deg;
  const speed = (speedAt(man, angle) * jump.pace) / 100;
  const held = (man.usual_m_s * jump.pace) / 100;
  const starts = man.tallest_m * Math.exp(-man.stoop * Math.exp(-man.rises * angle));
  const lands = man.height_m * (LANDS_HIGH[0] + LANDS_HIGH[1] * angle);
  const before = man.height_m * (man.leans - man.straightens * angle);
  const after = man.height_m * (LANDS_AHEAD[0] - LANDS_AHEAD[1] * angle);
  const [time, flown, rise] = flight(speed, angle, starts - lands);
  const [, heldFlown, heldRise] = flight(held, angle, starts - lands);
  return {
    reach_m: before + flown + after,
    flight_m: flown,
    ahead_of_line_m: before,
    lands_ahead_m: after,
    takeoff_height_m: starts,
    landing_height_m: lands,
    speed_m_s: speed,
    ahead_m_s: speed * Math.cos(radians(angle)),
    up_m_s: speed * Math.sin(radians(angle)),
    rise_m: rise,
    time_s: time,
    held_speed_m_s: held,
    held_m: before + heldFlown + after,
    held_rise_m: heldRise,
  };
}

/** The angle that carries farthest, to a tenth of a degree; with `held` for the speed that stays the same. */
export function bestAngle(athlete: AthleteName, pace: number, held = false): Best {
  let best: Best = { angle_deg: ANGLE_DEG[0], reach_m: 0 };
  for (let part = ANGLE_DEG[0] * PARTS; part <= ANGLE_DEG[1] * PARTS; part += 1) {
    const found = figures({ athlete, angle_deg: part / PARTS, pace });
    const reach = held ? found.held_m : found.reach_m;
    if (reach > best.reach_m) best = { angle_deg: part / PARTS, reach_m: reach };
  }
  return best;
}

/** Both reaches and his two speeds at every whole degree. */
export function curve(athlete: AthleteName, pace: number): Point[] {
  return Array.from({ length: ANGLE_DEG[1] - ANGLE_DEG[0] + 1 }, (_, i) => {
    const angle_deg = ANGLE_DEG[0] + i;
    const { ahead_m_s, up_m_s, reach_m, held_m } = figures({ athlete, angle_deg, pace });
    return { angle_deg, ahead_m_s, up_m_s, reach_m, held_m };
  });
}

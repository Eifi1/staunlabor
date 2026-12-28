/**
 * The ball in the moving train, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/galilean_relativity.py`, held
 * to it by `simulate.test.ts`: where train and ball are at any moment of the fall, and the figures of one setting.
 *
 * Why here: both drawings follow the fall frame by frame. The sources and what the model leaves out stand in the engine's docstring. A change
 * to the model is made in Python first.
 */

const G = 9.80665;

export type Ride = "steady" | "brakes" | "gains";
/** Whether the train falls behind its even run (1) or gets ahead of it (-1). */
const LAG: Record<Ride, number> = { steady: 0, brakes: 1, gains: -1 };
export const RIDES: readonly Ride[] = ["steady", "brakes", "gains"];

/** The engine's `Setup`: the speed at the letting go, what the train does from then on and by how much, and the ball's height. */
export interface Setup {
  speed_km_h: number;
  ride: Ride;
  change_m_s2: number;
  height_m: number;
}

/** The engine's `Moment`: the ways of train and ball since the letting go, the ball's height, and how far it is ahead of the gripper. */
export interface Moment {
  train_m: number;
  ball_m: number;
  height_m: number;
  ahead_m: number;
}

/** The engine's `DropFigures`: the whole fall. */
export interface DropFigures {
  fall_s: number;
  train_m: number;
  ball_m: number;
  ahead_m: number;
  end_km_h: number;
  tilt_deg: number;
}

function checked(s: Setup) {
  if (!RIDES.includes(s.ride)) throw new Error("ride must be steady, brakes or gains");
  const within = (name: "speed_km_h" | "change_m_s2" | "height_m", least: number, most: number) => {
    if (!(s[name] >= least && s[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  };
  within("speed_km_h", 0, 300);
  within("change_m_s2", 0.2, 3);
  within("height_m", 0.5, 2);
}

const fallOf = (s: Setup) => Math.sqrt((2 * s.height_m) / G);

/** For how much of the first `t` seconds the train's speed has been changing: a braking train stands in the end. */
const changingOf = (s: Setup, t: number) => (s.ride === "brakes" ? Math.min(t, s.speed_km_h / 3.6 / s.change_m_s2) : t);

/** `t` seconds after the letting go; from the landing on, the landing. */
export function moment(s: Setup, t: number): Moment {
  checked(s);
  if (!(t >= 0 && t < Infinity)) throw new Error("t must be a time from the letting go on");
  const speed = s.speed_km_h / 3.6;
  const fall = fallOf(s);
  const now = Math.min(t, fall);
  const changing = changingOf(s, now);
  const ahead = LAG[s.ride] * s.change_m_s2 * changing * (now - changing / 2);
  const ball = speed * now;
  return {
    train_m: ball - ahead,
    ball_m: ball,
    height_m: s.height_m * (1 - (now / fall) ** 2),
    ahead_m: ahead,
  };
}

/** The fall's numbers at one setting. */
export function figures(s: Setup): DropFigures {
  const fall = fallOf(s);
  const down = moment(s, fall);
  const lost = LAG[s.ride] * s.change_m_s2 * changingOf(s, fall);
  return {
    fall_s: fall,
    train_m: down.train_m,
    ball_m: down.ball_m,
    ahead_m: down.ahead_m,
    end_km_h: s.speed_km_h - 3.6 * lost,
    tilt_deg: (Math.atan((Math.abs(LAG[s.ride]) * s.change_m_s2) / G) * 180) / Math.PI,
  };
}

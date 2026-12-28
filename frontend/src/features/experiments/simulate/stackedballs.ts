/**
 * The small ball on the big one: the browser's port of the engine's `galilean_cannon.py`, held to it by `simulate.test.ts`
 * (`simulate/cases/stackedballs.json`). What the model is and what it leaves out stands there.
 */

/** Standard gravity, m/s². */
const G0 = 9.80665;
/** Across a men's basketball, m. */
export const LOWER_ACROSS_M = 0.242;
/** The ridge of the drawn garden house, m. */
export const ROOF_M = 4;
const DROP_M = [0.1, 3] as const;
const LOWER_G = [200, 700] as const;
export const UPPER_G = [20, 350] as const;
const BOUNCE = [0.5, 1] as const;
/** Slower than this, m/s, the big ball counts as lying. */
const STILL = 0.01;

/** The engine's `Setup`: the drop, the two masses, the share of the speed given back by the floor and between the balls. */
export interface Setup {
  drop_m: number;
  lower_g: number;
  upper_g: number;
  floor_e: number;
  ball_e: number;
}

/** The engine's `Rebound`: speeds upward in shares of the speed at the floor, and the shares of the energy lost. */
interface Rebound {
  lower_hit: number;
  upper_hit: number;
  lower_off: number;
  upper_off: number;
  lost_floor: number;
  lost_balls: number;
}

/** The engine's `StackFigures`. */
export interface StackFigures {
  impact_m_s: number;
  lower_up_m_s: number;
  closing_m_s: number;
  lower_hit_m_s: number;
  upper_hit_m_s: number;
  lower_off_m_s: number;
  upper_off_m_s: number;
  climb_m: number;
  times: number;
  top_m: number;
  limit_times: number;
  alone_m: number;
  lower_climb_m: number;
  stop_g: number;
  upper_pct: number;
  lower_pct: number;
  lost_floor_pct: number;
  lost_balls_pct: number;
  fall_s: number;
  end_s: number;
}

/** The engine's refusals. */
function checkSetup(setup: Setup): void {
  for (const [name, [least, most]] of [
    ["drop_m", DROP_M],
    ["lower_g", LOWER_G],
    ["upper_g", UPPER_G],
    ["floor_e", BOUNCE],
    ["ball_e", BOUNCE],
  ] as const) {
    if (!(setup[name] >= least && setup[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** The hits one after another, the lower ball `ratio` times as heavy as the upper one, both arriving at speed one. */
export function rebound(ratio: number, floorE: number, ballE: number): Rebound {
  const share = 1 / (ratio + 1);
  let [lower, upper] = [-1, -1];
  let first: readonly [number, number] | null = null;
  let [lostFloor, lostBalls] = [0, 0];
  while (lower < 0 || lower > upper + 1e-12) {
    if (lower < 0) {
      lostFloor += (1 - floorE ** 2) * lower ** 2 * ratio * share;
      lower *= -floorE;
    }
    if (lower > upper) {
      const closing = lower - upper;
      const common = (ratio * lower + upper) * share;
      lostBalls += (1 - ballE ** 2) * closing ** 2 * ratio * share ** 2;
      lower = common - ballE * closing * share;
      upper = common + ballE * closing * ratio * share;
      first ??= [lower, upper];
    }
    if (Math.abs(lower) < 1e-12) lower = 0;
  }
  const [lower_hit, upper_hit] = first ?? [lower, upper];
  return { lower_hit, upper_hit, lower_off: lower, upper_off: upper, lost_floor: lostFloor, lost_balls: lostBalls };
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): StackFigures {
  checkSetup(setup);
  const ratio = setup.lower_g / setup.upper_g;
  const { floor_e: e1, ball_e: e2 } = setup;
  const r = rebound(ratio, e1, e2);
  const speed = Math.sqrt(2 * G0 * setup.drop_m);
  const times = r.upper_off ** 2;
  return {
    impact_m_s: speed,
    lower_up_m_s: e1 * speed,
    closing_m_s: (1 + e1) * speed,
    lower_hit_m_s: r.lower_hit * speed,
    upper_hit_m_s: r.upper_hit * speed,
    lower_off_m_s: r.lower_off * speed,
    upper_off_m_s: r.upper_off * speed,
    climb_m: times * setup.drop_m,
    times,
    top_m: times * setup.drop_m + LOWER_ACROSS_M,
    limit_times: (e1 + e2 + e1 * e2) ** 2,
    alone_m: e1 ** 2 * setup.drop_m,
    lower_climb_m: r.lower_off ** 2 * setup.drop_m,
    stop_g: (setup.lower_g * e1) / (1 + e2 + e1 * e2),
    upper_pct: (100 * times) / (ratio + 1),
    lower_pct: (100 * r.lower_off ** 2 * ratio) / (ratio + 1),
    lost_floor_pct: 100 * r.lost_floor,
    lost_balls_pct: 100 * r.lost_balls,
    fall_s: speed / G0,
    end_s: ((1 + r.upper_off) * speed) / G0,
  };
}

/** Where the undersides are `tS` after letting go, m: the lower ball's above the floor, the upper ball's above where the two met. */
export function heights(setup: Setup, tS: number): readonly [number, number] {
  const f = figures(setup);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("the time is naught or more");
  if (tS <= f.fall_s) {
    const fallen = Math.max(0, setup.drop_m - (G0 * tS ** 2) / 2);
    return [fallen, fallen];
  }
  let since = Math.min(tS, f.end_s) - f.fall_s;
  const upper = f.upper_off_m_s * since - (G0 * since ** 2) / 2;
  let speed = f.lower_off_m_s;
  while (speed >= STILL && since > (2 * speed) / G0) {
    since -= (2 * speed) / G0;
    speed *= setup.floor_e;
  }
  return [speed >= STILL ? Math.max(0, speed * since - (G0 * since ** 2) / 2) : 0, upper];
}

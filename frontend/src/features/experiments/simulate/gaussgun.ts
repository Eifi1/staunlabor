/**
 * One ball in, a much faster one out, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gauss_rifle.py` — the energies of one shot, the same row again and again, and the two ways
 * the page films — held to it by `simulate.test.ts`.
 *
 * Why here: the reader sets the row and sends ball after ball, and the film answers at once. A change to the model is made in Python
 * first.
 */

const BALL_KG = 0.028;
export const RADIUS_M = 0.0095;
export const WELL_MJ = [72, 7.2, 1.4] as const;
const YIELD_MAGNET = 0.61;
const YIELD_STEEL = 0.95;
const YIELD_A_BALL = 0.024;
export const MOST_BALLS = 9;
export const PUSH_M_S = [0.05, 1] as const;
const RUN_M = 0.05;
const AWAY_M = 0.18;
const STEP_M = 0.002;
const STAGES = 10;

export type Middle = "magnet" | "steel";

/** The engine's `Setup`: steel balls in front of the middle one and behind it, the push, and what lies in the middle. */
export interface Setup {
  front: number;
  behind: number;
  push_m_s: number;
  middle: Middle;
}

/** The engine's `GaussgunFigures`: the page's numbers for one ball. */
export interface GaussgunFigures {
  push_mj: number;
  pulled_mj: number;
  lost_mj: number;
  passed_mj: number;
  leave_mj: number;
  out_mj: number;
  share: number;
  impact_m_s: number;
  pull_n: number;
  fires: boolean;
  exit_m_s: number;
  times: number;
  reset_mj: number;
  stages_m_s: number[];
  settles_m_s: number;
}

/** A point of a way: time in s, distance from the row in m, speed in m/s. */
export type Point = readonly [number, number, number];

/** The engine's `Film`: the ball's way in, and the last ball's way out, empty where none flies. */
export interface Film {
  coming: Point[];
  leaving: Point[];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  const { front, behind, push_m_s, middle } = setup;
  if (!(Number.isInteger(front) && front >= 0 && Number.isInteger(behind) && behind >= 1)) {
    throw new Error("whole balls: naught or more in front, at least one behind");
  }
  if (front + behind > MOST_BALLS) throw new Error(`at most ${MOST_BALLS} balls beside the middle one`);
  if (!(push_m_s >= PUSH_M_S[0] && push_m_s <= PUSH_M_S[1])) throw new Error("the ball is sent off at 0.05 to 1 m/s");
  if (middle !== "magnet" && middle !== "steel") throw new Error("a magnet or a steel ball lies in the middle");
}

/** `U_k`: what the magnet gives a ball that comes up with `between` balls between, and takes from one that leaves. */
function wellMj(setup: Setup, between: number): number {
  if (setup.middle === "steel") return 0;
  const last = WELL_MJ.length - 1;
  if (between <= last) return WELL_MJ[between];
  return WELL_MJ[last] * (WELL_MJ[last] / WELL_MJ[last - 1]) ** (between - last);
}

/** `v = √(2K/M)`, naught for an energy not above naught. */
const speedOf = (energyMj: number) => Math.sqrt((2 * Math.max(0, energyMj)) / 1000 / BALL_KG);

/** From the magnet's middle to that of a ball with `between` balls between. */
const touchingM = (between: number) => 2 * RADIUS_M * (between + 1);

/** The page's numbers for one ball sent at `setup`. */
export function figures(setup: Setup): GaussgunFigures {
  check(setup);
  const push = (1000 * BALL_KG * setup.push_m_s ** 2) / 2;
  const pulled = wellMj(setup, setup.front);
  const leave = wellMj(setup, setup.behind - 1);
  const best = setup.middle === "magnet" ? YIELD_MAGNET : YIELD_STEEL;
  const share = best - YIELD_A_BALL * (setup.front + setup.behind + 1);
  const passed = share * (push + pulled);
  const out = passed - leave;
  const stages: number[] = [];
  let energy = push;
  for (let stage = 0; stage < STAGES; stage++) {
    energy = energy > 0 ? Math.max(0, share * (energy + pulled) - leave) : 0;
    stages.push(speedOf(energy));
  }
  return {
    push_mj: push,
    pulled_mj: pulled,
    lost_mj: push + pulled - passed,
    passed_mj: passed,
    leave_mj: leave,
    out_mj: out,
    share,
    impact_m_s: speedOf(push + pulled),
    pull_n: (6 * pulled) / 1000 / touchingM(setup.front),
    fires: out > 0,
    exit_m_s: speedOf(out),
    times: speedOf(out) / setup.push_m_s,
    reset_mj: out > 0 ? pulled - leave : pulled,
    stages_m_s: stages,
    settles_m_s: speedOf((share * pulled - leave) / (1 - share)),
  };
}

/** A ball with `energyMj` far from the magnet, through `gapsM`: its speed at each, and the time summed up. */
function way(energyMj: number, wellAt: number, touching: number, gapsM: number[]): Point[] {
  const points: Point[] = [];
  for (const gap of gapsM) {
    const speed = speedOf(energyMj + wellAt * (touching / (touching + gap)) ** 6);
    const last = points.at(-1);
    const time = last ? last[0] + (Math.abs(gap - last[1]) * (1 / speed + 1 / last[2])) / 2 : 0;
    points.push([time, gap, speed]);
  }
  return points;
}

/** The two ways the page draws; the way out is empty where no ball flies. */
export function film(setup: Setup): Film {
  const f = figures(setup);
  const gaps = Array.from({ length: Math.round(AWAY_M / STEP_M) + 1 }, (_, k) => k * STEP_M);
  const run = gaps.slice(0, Math.round(RUN_M / STEP_M) + 1).reverse();
  return {
    coming: way(f.push_mj, f.pulled_mj, touchingM(setup.front), run),
    leaving: f.fires ? way(f.out_mj, f.leave_mj, touchingM(setup.behind - 1), gaps) : [],
  };
}

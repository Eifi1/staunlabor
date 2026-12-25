/**
 * The ship that brakes to catch up, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/orbital_rendezvous.py`: a ship near a space station on the same round orbit, its
 * drift between two pushes (the closed solution of the Clohessy–Wiltshire equations), the first moment it is at the station,
 * and the page's figures. Held to the engine by `simulate.test.ts`.
 *
 * Why here: the reader pushes while the ship flies, and the drawing follows at once. Closed forms, no time loop but the
 * search for the arrival, second by second. A change to the model is made in Python first.
 */

const MU_KM3_S2 = 398_600.4418;
const EARTH_KM = 6378.137;

export const HEIGHT_KM: readonly [number, number] = [200, 1000];
export const GAP_KM: readonly [number, number] = [1, 20];
export const PUSH_M_S: readonly [number, number] = [0.01, 2];
const LAPS: readonly [number, number] = [1, 3];

const THERE_M = 50;
export const MOST_LAPS = 5;
const HURRY_MIN = 10;
const EVEN_RAD = 1.275698109281126;

/** Along the orbit and up from the station, m, and the speeds, m/s. */
export type State = [number, number, number, number];

/** The engine's `Approach`: the station's height, the gap to the ship behind it, the size of a push, and the laps the
 *  catching up may take. */
export interface Approach {
  height_km: number;
  gap_km: number;
  push_m_s: number;
  laps: number;
}

/** The engine's `Push`: how long after the first one, s, and what it adds to the speed, m/s. */
export interface Push {
  at_s: number;
  ahead_m_s: number;
  up_m_s: number;
}

/** The engine's `DockingFigures`. */
export interface DockingFigures {
  lap_min: number;
  speed_km_s: number;
  brake_m_s: number;
  both_m_s: number;
  depth_m: number;
  shorter_s: number;
  lost_m: number;
  gain_m: number;
  gain_min: number;
  even_min: number;
  hurry_m_s: number;
}

/** The engine's `Approach.__post_init__`: the same bounds, the same refusals. */
function checkApproach(approach: Approach): void {
  const asked: [string, number, readonly [number, number]][] = [
    ["height", approach.height_km, HEIGHT_KM],
    ["gap", approach.gap_km, GAP_KM],
    ["push", approach.push_m_s, PUSH_M_S],
    ["number of laps", approach.laps, LAPS],
  ];
  for (const [name, value, [low, high]] of asked) {
    if (!(low <= value && value <= high)) throw new Error(`the ${name} is ${low} to ${high}`);
  }
  if (!Number.isInteger(approach.laps)) throw new Error("the laps are whole");
}

function motion(heightKm: number): number {
  return Math.sqrt(MU_KM3_S2 / (EARTH_KM + heightKm) ** 3);
}

function drift(n: number, [ahead, up, v, u]: State, seconds: number): State {
  const turn = n * seconds;
  const s = Math.sin(turn);
  const c = Math.cos(turn);
  return [
    ahead + 6 * (s - turn) * up + ((4 * s - 3 * turn) * v) / n + (2 * (c - 1) * u) / n,
    (4 - 3 * c) * up + (2 * (1 - c) * v) / n + (s * u) / n,
    6 * n * (c - 1) * up + (4 * c - 3) * v - 2 * s * u,
    3 * n * s * up + 2 * s * v + c * u,
  ];
}

/** When each push was given and how the ship flew right after it. */
function legsOf(approach: Approach, pushes: readonly Push[]): [number, State][] {
  checkApproach(approach);
  const n = motion(approach.height_km);
  let at = 0;
  let state: State = [-1000 * approach.gap_km, 0, 0, 0];
  const legs: [number, State][] = [[at, state]];
  for (const push of pushes) {
    if (!(push.at_s >= at)) throw new Error("the pushes come one after the other");
    const [ahead, up, v, u] = drift(n, state, push.at_s - at);
    at = push.at_s;
    state = [ahead, up, v + push.ahead_m_s, u + push.up_m_s];
    legs.push([at, state]);
  }
  return legs;
}

/** The ship as seen from the station at each of these times after the first push; a push given at that very moment counts. */
export function flyAt(approach: Approach, pushes: readonly Push[], times: readonly number[]): State[] {
  const n = motion(approach.height_km);
  const legs = legsOf(approach, pushes);
  return times.map((seconds) => {
    const given = legs.filter(([from]) => from <= seconds);
    const [at, state] = given[given.length - 1];
    return drift(n, state, seconds - at);
  });
}

/** The first whole second at which the ship is at the station, within `MOST_LAPS`; `null` if it never is. */
export function meetsS(approach: Approach, pushes: readonly Push[]): number | null {
  const n = motion(approach.height_km);
  const legs = legsOf(approach, pushes);
  const end = Math.floor((MOST_LAPS * 2 * Math.PI) / n);
  let leg = 0;
  for (let second = 0; second <= end; second += 1) {
    while (leg + 1 < legs.length && legs[leg + 1][0] <= second) leg += 1;
    const [ahead, up] = drift(n, legs[leg][1], second - legs[leg][0]);
    if (ahead * ahead + up * up <= THERE_M * THERE_M) return second;
  }
  return null;
}

function hurry(n: number, gapM: number): number {
  const turn = n * HURRY_MIN * 60;
  const s = Math.sin(turn);
  const c = Math.cos(turn);
  const both = s * (4 * s - 3 * turn) + 4 * (1 - c) ** 2;
  const v = (gapM * n * s) / both;
  const u = (-2 * gapM * n * (1 - c)) / both;
  const there = drift(n, [-gapM, 0, v, u], HURRY_MIN * 60);
  return Math.hypot(v, u) + Math.hypot(there[2], there[3]);
}

export function figures(approach: Approach): DockingFigures {
  checkApproach(approach);
  const n = motion(approach.height_km);
  const lap = (2 * Math.PI) / n;
  const speed = n * (EARTH_KM + approach.height_km);
  const gap = 1000 * approach.gap_km;
  const brake = gap / (3 * approach.laps * lap);
  const first = Math.acos(0.75);
  return {
    lap_min: lap / 60,
    speed_km_s: speed,
    brake_m_s: brake,
    both_m_s: 2 * brake,
    depth_m: (4 * brake) / n,
    shorter_s: approach.gap_km / (speed * approach.laps),
    lost_m: 3 * approach.push_m_s * lap,
    gain_m: ((4 * Math.sin(first) - 3 * first) * approach.push_m_s) / n,
    gain_min: first / n / 60,
    even_min: EVEN_RAD / n / 60,
    hurry_m_s: hurry(n, gap),
  };
}

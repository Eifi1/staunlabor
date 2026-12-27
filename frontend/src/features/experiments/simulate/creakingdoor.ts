/**
 * The creaking door in the browser: the engine's `stick_slip.py`, ported.
 *
 * A box on a belt, held back by a spring, that jerks when the belt runs slowly and glides when it runs fast; and sixty such boxes
 * in a row, a fault in the earth. The page follows the box at 60 frames a second, so `record` runs here; `simulate.test.ts` holds
 * every function to the engine (`cases/creakingdoor.json`). What the model leaves out stands in the engine's module.
 */

/** Standard gravity, m/s². */
const G0 = 9.80665;
/** The box's friction in fast sliding, the speed over which it falls to there, m/s, the drag, kg/s, and what is left of the extra
 *  friction at rest as the sliding begins: assumed. */
export const SLIDE_MU = 0.3;
const FALL_M_S = 0.03;
const DRAG_KG_S = 1.5;
const LEFT_SHARE = 0.3;
/** One step of the box's motion, s; two readings are so many steps apart. */
const STEP_S = 0.001;
const SAMPLE_STEPS = 10;
/** The time between two readings, s. */
export const READING_S = STEP_S * SAMPLE_STEPS;
const LONGEST_SLIP_S = 5;
const HALVINGS = 20;
const FASTEST_M_S = 1;
/** The springs for which the map's border is worked out, N/m. */
export const BORDER_N_M = [50, 75, 110, 160, 230, 330, 500] as const;

export const SPEEDS_M_S = [0.02, 0.5] as const;
export const SPRINGS_N_M = [50, 500] as const;
export const MASSES_KG = [0.5, 2] as const;
export const STICK_MUS = [0.3, 0.6] as const;

/** The fault: blocks, the stiffness between neighbours against that to the plate, how steeply friction falls, its drop at the
 *  start, the step in time, the quakes left out and those kept, and the seed of the start. */
export const BLOCKS = 60;
const NEIGHBOUR = 4;
const WEAKENING = 3;
const DROP = 0.01;
const FAULT_STEP = 0.04;
const RUN_IN = 200;
const QUAKES = 400;
const SEED = 7;

type Regime = "jerks" | "both" | "glides";

/** The belt's speed, the spring, the box's mass and its friction at rest. */
export interface Box {
  speed_m_s: number;
  spring_n_m: number;
  mass_kg: number;
  stick_mu: number;
}

/** How far the spring is stretched, m, how fast the box moves, m/s, and whether it sticks to the belt. */
export interface State {
  stretch_m: number;
  moves_m_s: number;
  sticks: boolean;
}

interface Jerk {
  rate_hz: number;
  slide_m: number;
  most_n: number;
  least_n: number;
}

export interface BoxFigures {
  regime: Regime;
  glide_from_m_s: number;
  jerk_until_m_s: number;
  curve: number[];
  jerk: Jerk | null;
  friction_n: number;
}

/** One quake: how far the plate had gone, the first and the last block that slid, and how far all slid together. */
interface Quake {
  plate: number;
  first: number;
  last: number;
  slip: number;
}

function check(box: Box): void {
  const bounds: [number, readonly [number, number], string][] = [
    [box.speed_m_s, SPEEDS_M_S, "the belt runs at 0.02 to 0.5 m/s"],
    [box.spring_n_m, SPRINGS_N_M, "the spring has 50 to 500 N/m"],
    [box.mass_kg, MASSES_KG, "the box weighs 0.5 to 2 kg"],
    [box.stick_mu, STICK_MUS, "the friction at rest is 0.3 to 0.6"],
  ];
  for (const [value, [low, high], says] of bounds) if (!(value >= low && value <= high)) throw new Error(says);
}

/** The most that friction holds at rest, N. */
export const holdN = (box: Box) => box.stick_mu * box.mass_kg * G0;

/** Friction at a sliding speed between box and belt, N. */
function frictionN(box: Box, slide_m_s: number): number {
  const load = box.mass_kg * G0;
  const more = LEFT_SHARE * (box.stick_mu - SLIDE_MU);
  return load * (SLIDE_MU + more / (1 + slide_m_s / FALL_M_S)) + DRAG_KG_S * slide_m_s;
}

/** One step of a sliding box by Runge and Kutta's rule. Which way it slides stays as it is all through the step. */
function slid(box: Box, x: number, u: number): [number, number] {
  const belt = box.speed_m_s;
  const way = u <= belt ? 1 : -1;
  const a = (stretch: number, moves: number) =>
    (way * frictionN(box, Math.max(0, way * (belt - moves))) - box.spring_n_m * stretch) / box.mass_kg;
  const h = STEP_S;
  const a1 = a(x, u);
  const u2 = u + (h / 2) * a1;
  const a2 = a(x + (h / 2) * u, u2);
  const u3 = u + (h / 2) * a2;
  const a3 = a(x + (h / 2) * u2, u3);
  const u4 = u + h * a3;
  const a4 = a(x + h * u3, u4);
  return [x + (h / 6) * (u + 2 * u2 + 2 * u3 + u4), u + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)];
}

/** The box one step on: it comes loose when the spring pulls harder than friction holds, and sticks once it is as fast as the belt
 *  and the spring can be held. */
function step(box: Box, state: State): State {
  const belt = box.speed_m_s;
  const hold = holdN(box);
  if (state.sticks) {
    const x = state.stretch_m + belt * STEP_S;
    return { stretch_m: x, moves_m_s: belt, sticks: box.spring_n_m * x <= hold };
  }
  const [x, u] = slid(box, state.stretch_m, state.moves_m_s);
  const caught = (belt - state.moves_m_s) * (belt - u) <= 0 && state.moves_m_s !== belt;
  if (caught && Math.abs(box.spring_n_m * x) <= hold) return { stretch_m: x, moves_m_s: belt, sticks: true };
  return { stretch_m: x, moves_m_s: u, sticks: false };
}

/** The box followed for `samples` readings, one every `SAMPLE_STEPS` steps, and where it is at the end. */
export function record(box: Box, start: State, samples: number): { readings: State[]; end: State } {
  check(box);
  const readings: State[] = [];
  let state = start;
  for (let i = 0; i < samples; i++) {
    readings.push(state);
    for (let k = 0; k < SAMPLE_STEPS; k++) state = step(box, state);
  }
  return { readings, end: state };
}

interface Slip {
  lasts_s: number;
  caught_m: number;
  most_m: number;
  least_m: number;
}

/** One jerk from the moment the box comes loose; `null` if the box swings back without catching on the belt. */
function oneSlip(box: Box): Slip | null {
  const belt = box.speed_m_s;
  let state: State = { stretch_m: holdN(box) / box.spring_n_m, moves_m_s: belt, sticks: false };
  let most = state.stretch_m;
  let least = state.stretch_m;
  let fell = false;
  const steps = Math.round(LONGEST_SLIP_S / STEP_S);
  for (let i = 1; i <= steps; i++) {
    const after = step(box, state);
    most = Math.max(most, after.stretch_m);
    least = Math.min(least, after.stretch_m);
    if (after.sticks) return { lasts_s: i * STEP_S, caught_m: after.stretch_m, most_m: most, least_m: least };
    // It stayed behind, caught up and stays behind again: the belt was not reached.
    const slower = after.moves_m_s < state.moves_m_s;
    if (fell && slower) return null;
    if (!slower && i > 1 && state.moves_m_s < belt) fell = true;
    state = after;
  }
  return null;
}

function glideFrom(box: Box): number {
  const drop = LEFT_SHARE * box.mass_kg * G0 * (box.stick_mu - SLIDE_MU);
  return FALL_M_S * (Math.sqrt(Math.max(1, drop / (DRAG_KG_S * FALL_M_S))) - 1);
}

function jerkUntil(box: Box, spring_n_m: number): number {
  if (box.stick_mu <= SLIDE_MU) return 0;
  let low = glideFrom(box);
  let high = FASTEST_M_S;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (oneSlip({ ...box, speed_m_s: middle, spring_n_m }) === null) high = middle;
    else low = middle;
  }
  return low;
}

/** The map's border for the last mass and friction asked for: neither the belt's speed nor the spring moves it. */
let kept: { key: string; border: number[] } | null = null;

function borderOf(box: Box): number[] {
  const key = `${box.mass_kg}/${box.stick_mu}`;
  if (kept?.key !== key) kept = { key, border: BORDER_N_M.map((spring) => jerkUntil(box, spring)) };
  return kept.border;
}

/** What the box does at this speed, and up to which speeds it does so, for its spring and for others. */
export function figures(box: Box): BoxFigures {
  check(box);
  const belt = box.speed_m_s;
  const glide_from_m_s = glideFrom(box);
  const jerk_until_m_s = jerkUntil(box, box.spring_n_m);
  const same = { glide_from_m_s, jerk_until_m_s, curve: borderOf(box), friction_n: frictionN(box, belt) };
  const slip = belt <= jerk_until_m_s ? oneSlip(box) : null;
  if (slip === null) return { ...same, regime: "glides", jerk: null };
  const round = (holdN(box) / box.spring_n_m - slip.caught_m) / belt + slip.lasts_s;
  const jerk = {
    rate_hz: 1 / round,
    slide_m: belt * round,
    most_n: box.spring_n_m * slip.most_m,
    least_n: box.spring_n_m * slip.least_m,
  };
  return { ...same, regime: belt >= glide_from_m_s ? "both" : "jerks", jerk };
}

/** What the springs pull block `i` of the fault with, in units of the friction at rest. */
function pullOn(plate: number, u: number[], i: number): number {
  const left = i > 0 ? u[i - 1] : u[i];
  const right = i < u.length - 1 ? u[i + 1] : u[i];
  return plate - u[i] + NEIGHBOUR * (right - 2 * u[i] + left);
}

/** A quake that begins at block `start`: slides the blocks until all stand again, and tells the first and the last that slid. */
function quake(plate: number, u: number[], v: number[], start: number): [number, number] {
  let first = start;
  let last = start;
  let begins = true;
  for (let slides = true; slides; begins = false) {
    slides = false;
    const low = Math.max(0, first - 1);
    const high = Math.min(BLOCKS - 1, last + 1);
    const pulls = Array.from({ length: high - low + 1 }, (_, k) => pullOn(plate, u, low + k));
    for (let i = low; i <= high; i++) {
      const pull = pulls[i - low];
      if (v[i] > 0 || pull > 1 || (begins && i === start)) {
        const friction = (1 - DROP) / (1 + (2 * WEAKENING * v[i]) / (1 - DROP));
        v[i] = Math.max(0, v[i] + FAULT_STEP * (pull - friction));
      }
      if (v[i] > 0) {
        u[i] += FAULT_STEP * v[i];
        slides = true;
        first = Math.min(first, i);
        last = Math.max(last, i);
      }
    }
  }
  return [first, last];
}

/** The fault's quakes one after the other, once the first ones have made it forget how it began. */
export function fault(): Quake[] {
  let draw = SEED;
  const u = Array.from({ length: BLOCKS }, () => {
    draw = (draw * 16807) % 2147483647;
    return draw / 2147483647;
  });
  const v = u.map(() => 0);
  let plate = 0;
  const quakes: Quake[] = [];
  for (let number = 0; number < RUN_IN + QUAKES; number++) {
    const pulls = u.map((_, i) => pullOn(plate, u, i));
    const most = Math.max(...pulls);
    plate += 1 - most;
    const before = [...u];
    const [first, last] = quake(plate, u, v, pulls.indexOf(most));
    const slip = u.reduce((sum, after, i) => sum + (after - before[i]), 0);
    if (number >= RUN_IN) quakes.push({ plate, first: first + 1, last: last + 1, slip });
  }
  return quakes;
}

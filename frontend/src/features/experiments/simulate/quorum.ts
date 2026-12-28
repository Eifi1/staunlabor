/**
 * Bacteria that wait for company, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/quorum_sensing.py`, held to it by
 * `simulate.test.ts`: the signal's making and loss, the balance and its two turning points, the rest it comes to, the run and the page's figures.
 *
 * Why here: the reader changes the number under way and the glow follows at 60 frames a second. A change to the model is made in Python first.
 */

const THRESHOLD_NM = 10;
const HILL = 2.5;
const GROWTH_H = 0.32;
const CULTURE = 18;
const MAKE_NM_H = (THRESHOLD_NM * GROWTH_H) / CULTURE;
export const CELLS = [0.1, 1000] as const;
export const LOSS_H = [0, 5] as const;
export const FEEDBACK = [0, 20] as const;
export const HOURS = [0, 48] as const;
const STEP_H = 0.01;
const ROUNDS = 20_000;
const CUBE_UM3 = 1e6;

/** The engine's `Setup`: bacteria in the cube, the water's exchange, 1/h, the amplification, and whether they multiply. */
export interface Setup {
  cells: number;
  loss_h: number;
  feedback: number;
  grows: boolean;
}

/** The engine's `State`: the hours gone, the bacteria in the cube and the signal, nmol/l. */
export interface State {
  hours: number;
  cells: number;
  signal_nm: number;
}

/** The engine's `QuorumFigures`. */
export interface QuorumFigures {
  light_pct: number;
  making: number;
  rest_nm: number | null;
  rest_pct: number | null;
  on_cells: number | null;
  off_cells: number | null;
  room_um: number | null;
  alone_h: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the bacteria in the cube", s.cells, CELLS],
    ["the water's exchange, 1/h,", s.loss_h, LOSS_H],
    ["the amplification", s.feedback, FEEDBACK],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(Number.isFinite(value) && value >= least && value <= most)) {
      throw new Error(`${name} is from ${least} to ${most}`);
    }
  }
}

export function share(signalNm: number): number {
  const power = (signalNm / THRESHOLD_NM) ** HILL;
  return power / (1 + power);
}

function made(cells: number, signalNm: number, feedback: number): number {
  return MAKE_NM_H * cells * (1 + feedback * share(signalNm));
}

export function balanceCells(signalNm: number, lossH: number, feedback: number): number {
  return (lossH * signalNm) / (MAKE_NM_H * (1 + feedback * share(signalNm)));
}

export function foldsNm(feedback: number): [number, number] | null {
  const middle = feedback * HILL - feedback - 2;
  const root = middle * middle - 4 * (1 + feedback);
  if (middle <= 0 || root < 0) return null;
  const at = (sign: number) => THRESHOLD_NM * ((middle + sign * Math.sqrt(root)) / (2 * (1 + feedback))) ** (1 / HILL);
  return [at(-1), at(1)];
}

function restNm(setup: Setup, state: State): number | null {
  if (setup.loss_h === 0) return null;
  let x = state.signal_nm;
  for (let i = 0; i < ROUNDS; i += 1) {
    const following = made(state.cells, x, setup.feedback) / setup.loss_h;
    if (Math.abs(following - x) <= 1e-13 * following) return following;
    x = following;
  }
  return x;
}

export function begin(setup: Setup): State {
  return { hours: 0, cells: setup.cells, signal_nm: 0 };
}

export function advance(setup: Setup, state: State, hours: number): State {
  checkSetup(setup);
  if (!(Number.isFinite(hours) && hours >= 0 && hours <= HOURS[1])) {
    throw new Error(`a run is from ${HOURS[0]} to ${HOURS[1]} hours`);
  }
  const rate = setup.grows ? GROWTH_H : 0;
  const steps = Math.ceil(hours / STEP_H);
  const dt = steps ? hours / steps : 0;
  const cells = (after: number) => Math.min(CELLS[1], state.cells * Math.exp(rate * after));
  const slope = (after: number, x: number) => made(cells(after), x, setup.feedback) - setup.loss_h * x;
  let x = state.signal_nm;
  for (let i = 0; i < steps; i += 1) {
    const t = i * dt;
    const k1 = slope(t, x);
    const k2 = slope(t + dt / 2, x + (dt / 2) * k1);
    const k3 = slope(t + dt / 2, x + (dt / 2) * k2);
    const k4 = slope(t + dt, x + dt * k3);
    x += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return { hours: state.hours + hours, cells: cells(hours), signal_nm: x };
}

export function figures(setup: Setup, state: State): QuorumFigures {
  checkSetup(setup);
  const light = share(state.signal_nm);
  const rest = restNm(setup, state);
  const folds = foldsNm(setup.feedback);
  const [on, off] = folds ? folds.map((x) => balanceCells(x, setup.loss_h, setup.feedback)) : [null, null];
  return {
    light_pct: 100 * light,
    making: 1 + setup.feedback * light,
    rest_nm: rest,
    rest_pct: rest === null ? null : 100 * share(rest),
    on_cells: on,
    off_cells: off,
    room_um: on ? (CUBE_UM3 / on) ** (1 / 3) : null,
    alone_h: folds ? 1 / balanceCells(folds[0], 1, setup.feedback) : null,
  };
}

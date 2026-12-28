/**
 * The blocked motor gets hot, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/motor_back_emf.py`: a small
 * direct-current motor, the voltage it makes of its own, the current that is left, and how warm its winding gets when the shaft is held; held
 * to it by `simulate.test.ts`.
 *
 * Why here: the page steps the motor's two temperatures at every frame, and the reader holds the shaft whenever he likes. A change to the
 * model is made in Python first.
 */

const R25_OHM = 2.18;
const K_NM_A = 0.0234;
const NO_LOAD_A = 0.026;
const INNER_K_W = 3.1;
const OUTER_K_W = 14;
const WINDING_S = 12;
const WINDING_J_K = WINDING_S / INNER_K_W;
const HOUSING_J_K = 130 * 0.449;
const ALPHA_PER_K = 0.00393 / (1 + 0.00393 * 5);
export const ROOM_C = 25;
export const LIMIT_C = 100;

const STEP_S = 0.05;
const HORIZON_S = 60;
const HALVINGS = 40;

export const VOLTS: readonly [number, number] = [1, 12];
export const LOAD_MNM: readonly [number, number] = [0, 60];
export const SECONDS: readonly [number, number] = [0, 600];

/** The engine's `Setup`. */
export interface Setup {
  volts: number;
  load_mnm: number;
  held: boolean;
  seconds: number;
}

/** The engine's `Heat`. */
export interface Heat {
  seconds: number;
  winding_c: number;
  housing_c: number;
}

/** The engine's `Heat()`: a cold motor. */
export const COLD: Heat = { seconds: 0, winding_c: ROOM_C, housing_c: ROOM_C };

/** The engine's `MotorFigures`. */
export interface MotorFigures {
  current_a: number;
  speed_rpm: number;
  back_v: number;
  rest_v: number;
  in_w: number;
  heat_w: number;
  out_w: number;
  efficiency: number;
  stall_a: number;
  stall_mnm: number;
  too_heavy: boolean;
}

/** The engine's `Outlook`. */
export interface Outlook {
  settled_c: number | null;
  limit_s: number | null;
  lasting_a: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the voltage", s.volts, VOLTS],
    ["the load, mN·m,", s.load_mnm, LOAD_MNM],
    ["the time, s,", s.seconds, SECONDS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

function resistance(windingC: number): number {
  return R25_OHM * (1 + ALPHA_PER_K * (windingC - ROOM_C));
}

function currentA(s: Setup, windingC: number): number {
  const stall = s.volts / resistance(windingC);
  return s.held ? stall : Math.min(stall, s.load_mnm / 1000 / K_NM_A + NO_LOAD_A);
}

export function figures(s: Setup, windingC: number): MotorFigures {
  checkSetup(s);
  const r = resistance(windingC);
  const stall = s.volts / r;
  const current = currentA(s, windingC);
  const tooHeavy = s.load_mnm / 1000 / K_NM_A + NO_LOAD_A >= stall;
  const rest = s.held || tooHeavy ? s.volts : current * r;
  const omega = (s.volts - rest) / K_NM_A;
  const out = (s.load_mnm / 1000) * omega;
  return {
    current_a: current,
    speed_rpm: (omega * 30) / Math.PI,
    back_v: s.volts - rest,
    rest_v: rest,
    in_w: s.volts * current,
    heat_w: current * rest,
    out_w: out,
    efficiency: out / (s.volts * current),
    stall_a: stall,
    stall_mnm: 1000 * K_NM_A * (stall - NO_LOAD_A),
    too_heavy: tooHeavy,
  };
}

function rates(s: Setup, windingC: number, housingC: number): [number, number] {
  const heat = currentA(s, windingC) ** 2 * resistance(windingC);
  const inner = (windingC - housingC) / INNER_K_W;
  return [(heat - inner) / WINDING_J_K, (inner - (housingC - ROOM_C) / OUTER_K_W) / HOUSING_J_K];
}

export function run(s: Setup, heat: Heat, seconds: number): Heat {
  checkSetup(s);
  if (!(seconds >= 0 && seconds <= SECONDS[1])) {
    throw new Error(`a run lasts ${SECONDS[0]} to ${SECONDS[1]} seconds`);
  }
  const steps = Math.ceil(seconds / STEP_S - 1e-9);
  let now = heat.seconds;
  let w = heat.winding_c;
  let g = heat.housing_c;
  for (let i = 0; i < steps; i += 1) {
    const h = seconds / steps;
    const [a1, b1] = rates(s, w, g);
    const [a2, b2] = rates(s, w + (h / 2) * a1, g + (h / 2) * b1);
    const [a3, b3] = rates(s, w + (h / 2) * a2, g + (h / 2) * b2);
    const [a4, b4] = rates(s, w + h * a3, g + h * b3);
    const nextW = w + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    const nextG = g + (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    if (nextW >= LIMIT_C) {
      const part = nextW > w ? (LIMIT_C - w) / (nextW - w) : 0;
      return { seconds: now + part * h, winding_c: LIMIT_C, housing_c: g + part * (nextG - g) };
    }
    now += h;
    w = nextW;
    g = nextG;
  }
  return { seconds: now, winding_c: w, housing_c: g };
}

function surplusK(s: Setup, windingC: number): number {
  const heat = currentA(s, windingC) ** 2 * resistance(windingC);
  return ROOM_C + (INNER_K_W + OUTER_K_W) * heat - windingC;
}

export function outlook(s: Setup): Outlook {
  let settled: number | null = null;
  if (surplusK(s, LIMIT_C) <= 0) {
    let low = ROOM_C;
    let high = LIMIT_C;
    for (let i = 0; i < HALVINGS; i += 1) {
      const middle = (low + high) / 2;
      if (surplusK(s, middle) > 0) low = middle;
      else high = middle;
    }
    settled = high;
  }
  const end = run(s, COLD, HORIZON_S);
  return {
    settled_c: settled,
    limit_s: end.winding_c >= LIMIT_C ? end.seconds : null,
    lasting_a: Math.sqrt((LIMIT_C - ROOM_C) / ((INNER_K_W + OUTER_K_W) * resistance(LIMIT_C))),
  };
}

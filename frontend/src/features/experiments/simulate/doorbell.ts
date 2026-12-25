/**
 * The bell that switches itself off, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/electric_bell.py` — the arm on its spring, the contact it opens itself, the current
 * that lags in the coil, the bounce off the gong, each piece written down exactly and its end found by bisection; the
 * magnet's work both ways, the page's figures, one round of the pull over the arm's place, and the trick's traces — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders while the bell runs. The page's start comes with the defaults. A change to the
 * model is made in Python first.
 */

export const MASS_KG = 0.01;
export const DAMPING = 0.05;
export const COIL_OHM = 8.0;
export const PULL_N_A2 = 0.4;
export const CONTACT_MM = 1.0;
export const BOUNCE = 0.5;
export const HOVER_M_S = 0.002;
export const BATTERY_V: readonly [number, number] = [1.0, 12.0];
export const SPRING_N_M: readonly [number, number] = [30.0, 200.0];
export const INDUCTANCE_MH: readonly [number, number] = [0.0, 100.0];
export const GONG_MM: readonly [number, number] = [1.5, 8.0];
export const SCAN_S = 1e-4;
export const MOST_RUN_S = 20.0;
export const RUN_IN_S = 4.0;
export const WATCH_S = 1.0;
export const MOST_ROUNDS = 12;
export const LEAST_MH = 1.0;

/** The engine's `Bell`. */
export interface Bell {
  battery_v: number;
  spring_n_m: number;
  inductance_mh: number;
  gong_mm: number;
}

/** The engine's `State`: place, m, speed, m/s, current, A, the contact, and what was counted since the press. */
export interface State {
  x: number;
  v: number;
  i: number;
  closed: boolean;
  hovers: boolean;
  t: number;
  breaks: number;
  strikes: number;
  spark_j: number;
  broke_t: number;
  struck_t: number;
  given_j: number;
  taken_j: number;
}

type Outcome = "rings" | "hums" | "stands" | "held";

/** The engine's `BellFigures`. */
export interface BellFigures {
  outcome: Outcome;
  strikes_hz: number;
  breaks_hz: number;
  own_hz: number;
  reach_mm: number;
  given_mj: number;
  taken_mj: number;
  gain_mj: number;
  spark_mj: number;
  end_a: number;
  lag_ms: number;
  loop: [number, number][];
}

export const START: State = {
  x: 0,
  v: 0,
  i: 0,
  closed: true,
  hovers: false,
  t: 0,
  breaks: 0,
  strikes: 0,
  spark_j: 0,
  broke_t: 0,
  struck_t: 0,
  given_j: 0,
  taken_j: 0,
};

/** The engine's `Bell.__post_init__`: the same bounds, the same refusals. */
function checkBell(bell: Bell): void {
  const bounds: [number, readonly [number, number], string, string][] = [
    [bell.battery_v, BATTERY_V, "the battery has", "V"],
    [bell.spring_n_m, SPRING_N_M, "the spring has", "N/m"],
    [bell.inductance_mh, INDUCTANCE_MH, "the coil has", "mH"],
    [bell.gong_mm, GONG_MM, "the gong is", "mm away"],
  ];
  for (const [value, [low, high], what, unit] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`${what} ${low} to ${high} ${unit}`);
    }
  }
  if (bell.inductance_mh > 0 && bell.inductance_mh < LEAST_MH) {
    throw new Error(`the coil has no inductance or at least ${LEAST_MH} mH`);
  }
}

const currentA = (bell: Bell) => bell.battery_v / COIL_OHM;
const lagS = (bell: Bell) => bell.inductance_mh / 1000 / COIL_OHM;

export function pullN(state: State): number {
  return PULL_N_A2 * state.i * state.i;
}

type Glide = (t: number) => [number, number, number];

function glide(bell: Bell, s: State): Glide {
  const k = bell.spring_n_m;
  const w2 = k / MASS_KG;
  const g = DAMPING * Math.sqrt(w2);
  const wd = Math.sqrt(w2 - g * g);
  const end = s.closed ? currentA(bell) : 0;
  const rest = (PULL_N_A2 * end * end) / k;
  const lag = lagS(bell);
  const short = lag === 0 || !s.closed ? 0 : s.i - end;
  const rate = short !== 0 ? 1 / lag : 0;
  const one = (PULL_N_A2 * 2 * end * short) / MASS_KG / (rate * rate - 2 * g * rate + w2);
  const two = (PULL_N_A2 * short * short) / MASS_KG / (4 * rate * rate - 4 * g * rate + w2);
  const a = s.x - rest - one - two;
  const b = (s.v + rate * one + 2 * rate * two + g * a) / wd;
  return (t) => {
    const dies = Math.exp(-g * t);
    const cos = Math.cos(wd * t);
    const sin = Math.sin(wd * t);
    const e = Math.exp(-rate * t);
    const x = rest + one * e + two * e * e + dies * (a * cos + b * sin);
    const v = -rate * one * e - 2 * rate * two * e * e + dies * ((b * wd - g * a) * cos - (a * wd + g * b) * sin);
    return [x, v, end + short * e];
  };
}

function worked(s: State, at: Glide, dt: number): State {
  const [x, v, i] = at(dt);
  if (!s.closed) return { ...s, x, v, i: 0, t: s.t + dt };
  const [, v0, i0] = at(0);
  const [, v1, i1] = at(dt / 2);
  const work = ((PULL_N_A2 * dt) / 6) * (i0 * i0 * v0 + 4 * i1 * i1 * v1 + i * i * v);
  const given_j = s.given_j + Math.max(0, work);
  const taken_j = s.taken_j + Math.min(0, work);
  return { ...s, x, v, i, t: s.t + dt, given_j, taken_j };
}

function flutters(bell: Bell): boolean {
  return bell.inductance_mh === 0 && PULL_N_A2 * currentA(bell) ** 2 > (bell.spring_n_m * CONTACT_MM) / 1000;
}

function event(bell: Bell, s: State): State {
  const x = CONTACT_MM / 1000;
  if (s.closed) {
    if (flutters(bell) && s.v < HOVER_M_S) return { ...s, x, v: 0, hovers: true };
    const spark_j = s.spark_j + (bell.inductance_mh / 2000) * s.i * s.i;
    return { ...s, x, i: 0, closed: false, breaks: s.breaks + 1, spark_j, broke_t: s.t };
  }
  if (s.v > 0) return { ...s, x: bell.gong_mm / 1000, v: -BOUNCE * s.v, strikes: s.strikes + 1, struck_t: s.t };
  return { ...s, x, closed: true };
}

function step(bell: Bell, from: State, dt: number): [State, number] {
  let s = from;
  if (s.hovers && flutters(bell)) {
    const i = Math.sqrt((bell.spring_n_m * CONTACT_MM) / 1000 / PULL_N_A2);
    return [{ ...s, i, t: s.t + dt }, 0];
  }
  if (s.hovers) s = { ...s, hovers: false, i: 0 };
  const at = glide(bell, s);
  const contact = CONTACT_MM / 1000;
  const gong = bell.gong_mm / 1000;
  const past = (t: number) => {
    const [x, v] = at(t);
    return s.closed ? x > contact && v > 0 : (x > gong && v > 0) || (x < contact && v < 0);
  };
  if (!past(dt)) return [worked(s, at, dt), 0];
  let [low, high] = [0, dt];
  for (let n = 0; n < 50; n += 1) {
    const middle = (low + high) / 2;
    if (past(middle)) high = middle;
    else low = middle;
  }
  return [event(bell, worked(s, at, high)), dt - high];
}

export function advance(bell: Bell, state: State, seconds: number): State {
  if (!(Number.isFinite(seconds) && seconds >= 0 && seconds <= MOST_RUN_S)) {
    throw new Error(`a run is naught to ${MOST_RUN_S} s`);
  }
  let now = state;
  let left = seconds;
  while (left > 1e-12) {
    const dt = Math.min(SCAN_S, left);
    const [after, rest] = step(bell, now, dt);
    now = after;
    left -= dt - rest;
  }
  return now;
}

function roundsOf(bell: Bell): State[][] {
  let state = advance(bell, START, RUN_IN_S);
  const until = state.t + WATCH_S;
  const rounds: State[][] = [];
  while (state.t < until && !state.hovers && rounds.length <= MOST_ROUNDS) {
    const [after] = step(bell, state, SCAN_S);
    if (after.breaks > state.breaks) rounds.push([]);
    if (rounds.length > 0) rounds[rounds.length - 1].push(after);
    state = after;
  }
  return rounds.slice(0, -1).map((round, n) => [...round, rounds[n + 1][0]]);
}

export function figures(bell: Bell): BellFigures {
  checkBell(bell);
  const rounds = roundsOf(bell);
  const lasting = {
    own_hz: Math.sqrt((bell.spring_n_m / MASS_KG) * (1 - DAMPING ** 2)) / (2 * Math.PI),
    end_a: currentA(bell),
    lag_ms: 1000 * lagS(bell),
  };
  if (rounds.length === 0) {
    const still = advance(bell, START, RUN_IN_S);
    const none = { strikes_hz: 0, breaks_hz: 0, given_mj: 0, taken_mj: 0, gain_mj: 0, spark_mj: 0, loop: [] };
    return { ...none, ...lasting, outcome: still.hovers ? "stands" : "held", reach_mm: 1000 * still.x };
  }
  const n = rounds.length;
  const first = rounds[0][0];
  const final = rounds[n - 1];
  const last = final[final.length - 1];
  const seconds = last.t - first.t;
  const strikes = (last.strikes - first.strikes) / seconds;
  const given = (last.given_j - first.given_j) / n;
  const taken = (last.taken_j - first.taken_j) / n;
  return {
    ...lasting,
    outcome: strikes > 0 ? "rings" : "hums",
    strikes_hz: strikes,
    breaks_hz: n / seconds,
    reach_mm: 1000 * rounds.flat().reduce((most, s) => Math.max(most, s.x), 0),
    given_mj: 1000 * given,
    taken_mj: 1000 * taken,
    gain_mj: 1000 * (given + taken),
    spark_mj: (1000 * (last.spark_j - first.spark_j)) / n,
    loop: rounds[0].map((s) => [1000 * s.x, pullN(s)]),
  };
}

/** From the press on: `[seconds, the arm's place in mm, the current in A]`. */
export function trace(bell: Bell, seconds: number, points: number): [number, number, number][] {
  if (!(Number.isFinite(seconds) && seconds > 0 && seconds <= MOST_RUN_S && points >= 1 && points <= 2000)) {
    throw new Error(`a trace is up to ${MOST_RUN_S} s in 1 to 2000 points`);
  }
  let state = START;
  const out: [number, number, number][] = [[0, 0, 0]];
  for (let n = 1; n <= points; n += 1) {
    state = advance(bell, state, seconds / points);
    out.push([(n * seconds) / points, 1000 * state.x, state.i]);
  }
  return out;
}

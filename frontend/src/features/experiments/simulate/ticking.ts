/**
 * What makes something tick by itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/relaxation_ticker.py` — the flasher's store that
 * heads for one goal in the dark and another while lit, its two thresholds, its own times,
 * the pulses from outside and how they are answered, and van der Pol's equation by classical
 * Runge–Kutta with the swing every other one ends at — held to it by `simulate.test.ts`.
 *
 * Why here: the flasher runs on frame by frame while the reader turns its parts, and both
 * drawings follow the sliders at once. Not ported: the page's start of van der Pol's
 * swing, which comes with the defaults. A change to the model
 * is made in Python first.
 */

export const MOST_V = 24.0;
export const LEAST_V = 0.5;
export const LEAST_GAP_V = 0.5;
export const LEAST_PART = 1.0;
export const MOST_PART = 1000.0;
export const MOST_PULSES = 200.0;
export const INDICATOR_PER_MIN: readonly [number, number] = [60.0, 120.0];
export const HEART_PER_MIN: readonly [number, number] = [60.0, 100.0];
export const WARM_PULSES = 60;
export const COUNTED_PULSES = 240;
export const STEP = 0.005;
export const SPAN = 60.0;
export const SETTLE = 60.0;
export const MOST_MU = 20.0;
export const LEAST_START = 0.01;
export const MOST_START = 5.0;
export const KEEP = 4;
export const ARRIVED = 0.02;

/** The engine's `Setup`: the battery, the two resistors in kΩ, the store in µF, the thresholds, the pulses a minute. */
export interface Setup {
  supply_v: number;
  fill_kohm: number;
  store_uf: number;
  upper_v: number;
  lower_v: number;
  drain_kohm: number;
  pulses_per_min: number;
}

export interface State {
  volts: number;
  lit: boolean;
  wait_s: number;
}

interface Later {
  state: State;
  own: number;
  answered: number;
  lost: number;
}

type Mode = "ticks" | "dark" | "lit" | "both";

/** The engine's `Figures`. */
export interface TickingFigures {
  mode: Mode;
  dark_s: number | null;
  lit_s: number | null;
  period_s: number | null;
  per_min: number | null;
  lit_share: number | null;
  lit_goal_v: number;
  least_kohm: number;
}

export interface Paced {
  per_min: number;
  own_per_min: number;
  lost_per_min: number;
  led: boolean;
}

export interface Cycle {
  period: number;
  amplitude: number;
  fastest: number;
  between: number;
  points: [number, number][];
}

export interface Swing {
  points: [number, number, number][];
  last: number;
  arrived: boolean | null;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
export function checkSetup(s: Setup): void {
  if (!(finite(s.supply_v) && s.supply_v >= 1 && s.supply_v <= MOST_V)) {
    throw new Error(`the battery has 1 to ${MOST_V} V`);
  }
  for (const part of [s.fill_kohm, s.store_uf, s.drain_kohm]) {
    if (!(finite(part) && part >= LEAST_PART && part <= MOST_PART)) {
      throw new Error(`the parts are ${LEAST_PART} to ${MOST_PART} kΩ and µF`);
    }
  }
  if (!(finite(s.lower_v) && s.lower_v >= LEAST_V)) {
    throw new Error(`the lower threshold is at least ${LEAST_V} V`);
  }
  if (!(finite(s.upper_v) && s.upper_v >= s.lower_v + LEAST_GAP_V && s.upper_v <= MOST_V)) {
    throw new Error(`the upper threshold is ${LEAST_GAP_V} V above the lower one, to ${MOST_V} V`);
  }
  if (!(finite(s.pulses_per_min) && s.pulses_per_min >= 0 && s.pulses_per_min <= MOST_PULSES)) {
    throw new Error(`naught to ${MOST_PULSES} pulses a minute`);
  }
}

export function goalV(s: Setup, lit: boolean): number {
  return lit ? (s.supply_v * s.drain_kohm) / (s.fill_kohm + s.drain_kohm) : s.supply_v;
}

function tauS(s: Setup, lit: boolean): number {
  const ohms = lit ? (s.fill_kohm * s.drain_kohm) / (s.fill_kohm + s.drain_kohm) : s.fill_kohm;
  return (ohms * s.store_uf) / 1000;
}

function untilS(s: Setup, volts: number, lit: boolean): number {
  const goal = goalV(s, lit);
  const edge = lit ? s.lower_v : s.upper_v;
  if (lit ? volts <= edge : volts >= edge) return 0;
  if (lit ? goal >= edge : goal <= edge) return Infinity;
  return tauS(s, lit) * Math.log((goal - volts) / (goal - edge));
}

function modeOf(s: Setup): Mode {
  const dark = goalV(s, false) <= s.upper_v;
  const lit = goalV(s, true) >= s.lower_v;
  if (dark) return lit ? "both" : "dark";
  return lit ? "lit" : "ticks";
}

function pulseS(s: Setup): number {
  return s.pulses_per_min > 0 ? 60 / s.pulses_per_min : Infinity;
}

export function advance(s: Setup, state: State, seconds: number): Later {
  checkSetup(s);
  if (!(finite(seconds) && seconds >= 0)) throw new Error("time goes on by naught or more");
  const gap = pulseS(s);
  let { volts, lit } = state;
  let wait = finite(gap) ? Math.min(state.wait_s, gap) : gap;
  let own = 0;
  let answered = 0;
  let lost = 0;
  let left = seconds;
  for (;;) {
    const tips = untilS(s, volts, lit);
    const step = Math.min(tips, wait, left);
    if (step > 0) {
      const goal = goalV(s, lit);
      volts = goal + (volts - goal) * Math.exp(-step / tauS(s, lit));
      wait -= step;
      left -= step;
    }
    if (step === tips) {
      // Set to the threshold itself, unless a slider had moved it past the voltage already.
      if (tips > 0) volts = lit ? Math.min(volts, s.lower_v) : Math.max(volts, s.upper_v);
      if (!lit) own += 1;
      lit = !lit;
    } else if (wait <= 0) {
      wait = gap;
      if (!lit && volts > s.lower_v) {
        lit = true;
        answered += 1;
      } else lost += 1;
    } else {
      return { state: { volts, lit, wait_s: finite(gap) ? wait : 0 }, own, answered, lost };
    }
  }
}

export function figures(s: Setup): TickingFigures {
  checkSetup(s);
  const dark = untilS(s, s.lower_v, false);
  const lit = untilS(s, s.upper_v, true);
  const mode = modeOf(s);
  const ticks = mode === "ticks";
  const period = dark + lit;
  return {
    mode,
    dark_s: finite(dark) ? dark : null,
    lit_s: finite(lit) ? lit : null,
    period_s: ticks ? period : null,
    per_min: ticks ? 60 / period : null,
    lit_share: ticks ? lit / period : null,
    lit_goal_v: goalV(s, true),
    least_kohm: Math.max(0, s.drain_kohm * (s.supply_v / s.lower_v - 1)),
  };
}

export function paced(s: Setup): Paced {
  checkSetup(s);
  if (s.pulses_per_min <= 0) throw new Error("there are no pulses to count");
  const gap = pulseS(s);
  const warm = advance(s, { volts: s.lower_v, lit: false, wait_s: gap / 2 }, WARM_PULSES * gap);
  const run = advance(s, warm.state, COUNTED_PULSES * gap);
  const share = s.pulses_per_min / COUNTED_PULSES;
  return {
    per_min: (run.own + run.answered) * share,
    own_per_min: run.own * share,
    lost_per_min: run.lost * share,
    led: run.own === 0 && run.lost === 0,
  };
}

function rungeKutta(mu: number, x: number, y: number, h: number): [number, number] {
  const ax = y;
  const ay = mu * (1 - x * x) * y - x;
  let px = x + (h / 2) * ax;
  let py = y + (h / 2) * ay;
  const bx = py;
  const by = mu * (1 - px * px) * py - px;
  px = x + (h / 2) * bx;
  py = y + (h / 2) * by;
  const cx = py;
  const cy = mu * (1 - px * px) * py - px;
  px = x + h * cx;
  py = y + h * cy;
  const dx = py;
  const dy = mu * (1 - px * px) * py - px;
  return [x + (h / 6) * (ax + 2 * bx + 2 * cx + dx), y + (h / 6) * (ay + 2 * by + 2 * cy + dy)];
}

function checkMu(mu: number): void {
  if (!(finite(mu) && mu >= 0 && mu <= MOST_MU)) throw new Error(`mu is naught to ${MOST_MU}`);
}

export function cycle(mu: number): Cycle {
  checkMu(mu);
  if (mu <= 0) throw new Error("without mu no swing is any other's goal");
  let x = 2;
  let y = 0;
  let t = 0;
  let start: number | null = null;
  let amplitude = 0;
  let fastest = 0;
  let between = 0;
  const points: [number, number][] = [];
  let k = 0;
  for (;;) {
    const [nx, ny] = rungeKutta(mu, x, y, STEP);
    if (t >= SETTLE && x < 0 && nx >= 0) {
      let part = -x / y;
      for (let i = 0; i < 6; i += 1) {
        const [ex, ey] = rungeKutta(mu, x, y, part);
        part -= ex / ey;
      }
      if (start !== null) {
        const period = t + part - start;
        return { period, amplitude, fastest, between: between / period, points };
      }
      start = t + part;
    }
    if (start !== null) {
      amplitude = Math.max(amplitude, Math.abs(nx));
      fastest = Math.max(fastest, Math.abs(ny));
      if (Math.abs(nx) < 1) between += STEP;
      if (k % KEEP === 0) points.push([nx, ny]);
      k += 1;
    }
    x = nx;
    y = ny;
    t += STEP;
  }
}

export function swing(mu: number, startX: number): Swing {
  checkMu(mu);
  if (!(finite(startX) && startX >= LEAST_START && startX <= MOST_START)) {
    throw new Error(`a swing starts from ${LEAST_START} to ${MOST_START}`);
  }
  const goal = mu > 0 ? cycle(mu) : null;
  const tail = SPAN - (goal ? goal.period : 2 * Math.PI);
  let x = startX;
  let y = 0;
  let last = 0;
  const points: [number, number, number][] = [[0, x, y]];
  const steps = Math.round(SPAN / STEP);
  for (let k = 1; k <= steps; k += 1) {
    [x, y] = rungeKutta(mu, x, y, STEP);
    if (k * STEP >= tail) last = Math.max(last, Math.abs(x));
    if (k % KEEP === 0) points.push([k * STEP, x, y]);
  }
  const arrived = goal ? Math.abs(last - goal.amplitude) <= ARRIVED * goal.amplitude : null;
  return { points, last, arrived };
}

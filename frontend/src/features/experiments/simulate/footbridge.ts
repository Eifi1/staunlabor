/**
 * The footbridge that began to sway, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/walking_bridge.py` — the number of people from which
 * a sway builds up, the sway that remains and how fast it grows, the engineers' own limit, a crowd drawn
 * from a seed, and the time loop of the bridge and its walkers — held to it by `simulate.test.ts`.
 *
 * Why here: the bridge moves at 60 frames a second under up to 300 people, and a crowd test of eleven
 * minutes is run ahead in a few seconds. Not ported: the page's start, which comes with the defaults.
 * `together` alone has no twin there: how far the steps agree is only looked at, nothing follows from it. A
 * change to the model is made in Python first.
 */

export const MASS_KG = 1.13e5;
export const STIFF_N_M = 4.73e6;
export const OMEGA = Math.sqrt(STIFF_N_M / MASS_KG);
export const PUSH_N = 30.0;
export const SHIFT = 16.0;
export const ARUP_K = 300.0;
export const GRAVITY = 9.80665;
export const PEOPLE = [10, 300] as const;
export const DAMPING = [0.005, 0.2] as const;
export const SPREAD_HZ = [0.05, 0.2] as const;
export const STEP_S = 0.04;
export const POINTS = 128;
export const TAIL = 6.0;
export const HALVINGS = 60;
export const SEED = 10;

/** The engine's `Setup`: the people on the span, the damping as a share of critical, the rhythms' spread in Hz. */
export interface Setup {
  people: number;
  damping: number;
  spread_hz: number;
}

/** The engine's `Walker`: the own rhythm in standard deviations from the bridge's, the place in the step. */
export interface Walker {
  off: number;
  phase: number;
}

/** The engine's `State`: the bridge's shift and speed, every walker's place in the step. */
export interface State {
  x_m: number;
  v_m_s: number;
  phases: readonly number[];
}

/** The engine's `BridgeFigures`. */
export interface BridgeFigures {
  critical: number;
  least: number;
  sways: boolean;
  steady_m: number;
  growth_s: number | null;
  arup: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;
  if (!(within(setup.people, PEOPLE) && Number.isInteger(setup.people))) {
    throw new Error("10 to 300 whole people walk on the bridge");
  }
  if (!within(setup.damping, DAMPING)) throw new Error("the damping is 0.5 to 20 per cent of critical");
  if (!within(setup.spread_hz, SPREAD_HZ)) throw new Error("the rhythms spread by 0.05 to 0.2 Hz");
}

function spread(setup: Setup): number {
  return 2 * Math.PI * setup.spread_hz;
}

function criticalPeople(setup: Setup): number {
  const peak = 1 / (spread(setup) * Math.sqrt(2 * Math.PI));
  return (((4 * setup.damping) / Math.PI) * STIFF_N_M) / (PUSH_N * SHIFT * peak);
}

function arupPeople(setup: Setup): number {
  return (8 * Math.PI * setup.damping * (OMEGA / (2 * Math.PI)) * MASS_KG) / ARUP_K;
}

/** The engine's `_held`: 1 for a bridge at rest, less the more it sways. */
function held(s: number): number {
  let total = 0;
  for (let i = 0; i < POINTS; i += 1) {
    const sine = Math.sin((Math.PI * i) / POINTS);
    total += (1 - sine * sine) * Math.exp(-2 * s * sine * sine);
  }
  return (2 * total) / POINTS;
}

export function steadyM(setup: Setup): number {
  const ratio = criticalPeople(setup) / setup.people;
  if (ratio >= 1) return 0;
  let low = 0;
  let high = 200;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (held(middle) > ratio) low = middle;
    else high = middle;
  }
  return (2 * spread(setup) * Math.sqrt((low + high) / 2)) / SHIFT;
}

/** The engine's `_tail`: `e^{z²}·erfc z`, by Simpson's rule. */
function tail(z: number): number {
  const h = TAIL / POINTS;
  let total = 1 + Math.exp(-TAIL * TAIL - 2 * z * TAIL);
  for (let i = 1; i < POINTS; i += 1) {
    const t = i * h;
    total += (i % 2 ? 4 : 2) * Math.exp(-t * t - 2 * z * t);
  }
  return ((2 / Math.sqrt(Math.PI)) * total * h) / 3;
}

function growthPerS(setup: Setup): number {
  const loss = setup.damping * OMEGA;
  const drive = (loss * setup.people) / criticalPeople(setup);
  if (drive <= loss) return 0;
  let low = 0;
  let high = drive;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (drive * tail(middle / (Math.SQRT2 * spread(setup))) > middle + loss) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export function figures(setup: Setup): BridgeFigures {
  checkSetup(setup);
  const critical = criticalPeople(setup);
  const growth = growthPerS(setup);
  return {
    critical,
    least: Math.floor(critical) + 1,
    sways: setup.people > critical,
    steady_m: steadyM(setup),
    growth_s: growth > 0 ? 1 / growth : null,
    arup: arupPeople(setup),
  };
}

/** Mulberry32 from `seed`: the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function crowd(seed: number): Walker[] {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const draw = mulberry(seed);
  return Array.from({ length: PEOPLE[1] }, () => {
    const size = Math.sqrt(-2 * Math.log(1 - draw()));
    const off = size * Math.cos(2 * Math.PI * draw());
    return { off, phase: 2 * Math.PI * draw() };
  });
}

/** The engine's `_slopes`: writes every walker's turn into `turns`, answers the bridge's acceleration. */
function slopes(
  x: number,
  v: number,
  phases: readonly number[],
  rhythms: readonly number[],
  loss: number,
  turns: number[],
): number {
  let push = 0;
  const along = (SHIFT * v) / OMEGA;
  const aside = SHIFT * x;
  for (let i = 0; i < phases.length; i += 1) {
    const sine = Math.sin(phases[i]);
    push += sine;
    turns[i] = rhythms[i] + along * Math.cos(phases[i]) + aside * sine;
  }
  return (PUSH_N * push) / MASS_KG - loss * v - OMEGA * OMEGA * x;
}

export function advance(setup: Setup, walkers: readonly Walker[], state: State, seconds: number): State {
  checkSetup(setup);
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("time runs forwards");
  const n = setup.people;
  let x = state.x_m;
  let v = state.v_m_s;
  const phases = [...state.phases.slice(0, n), ...walkers.slice(state.phases.length, n).map((w) => w.phase)];
  const rhythms = walkers.slice(0, n).map((w) => OMEGA + spread(setup) * w.off);
  const loss = 2 * setup.damping * OMEGA;
  const steps = Math.ceil(seconds / STEP_S);
  const h = steps ? seconds / steps : 0;
  const [t1, t2, t3, t4, at] = Array.from({ length: 5 }, () => new Array<number>(n).fill(0));
  /** Every walker `by` seconds on at the turns `turns`, written into `at`. */
  const on = (by: number, turns: readonly number[]) => {
    for (let i = 0; i < n; i += 1) at[i] = phases[i] + by * turns[i];
    return at;
  };
  for (let step = 0; step < steps; step += 1) {
    const a1 = slopes(x, v, phases, rhythms, loss, t1);
    const v2 = v + (h / 2) * a1;
    const a2 = slopes(x + (h / 2) * v, v2, on(h / 2, t1), rhythms, loss, t2);
    const v3 = v + (h / 2) * a2;
    const a3 = slopes(x + (h / 2) * v2, v3, on(h / 2, t2), rhythms, loss, t3);
    const v4 = v + h * a3;
    const a4 = slopes(x + h * v3, v4, on(h, t3), rhythms, loss, t4);
    x += (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    for (let i = 0; i < n; i += 1) phases[i] += (h / 6) * (t1[i] + 2 * t2[i] + 2 * t3[i] + t4[i]);
  }
  return { x_m: x, v_m_s: v, phases };
}

export function swayM(state: State): number {
  return Math.hypot(state.x_m, state.v_m_s / OMEGA);
}

export function milliG(sway: number): number {
  return (1000 * OMEGA * OMEGA * sway) / GRAVITY;
}

/** `R = |mean of e^{iΘ}|`: 1 if all step as one, near naught if the steps are scattered. */
export function together(state: State): number {
  const n = state.phases.length;
  const mean = (of: (phase: number) => number) => state.phases.reduce((sum, phase) => sum + of(phase), 0) / n;
  return Math.hypot(mean(Math.cos), mean(Math.sin));
}

export function carried(setup: Setup, walkers: readonly Walker[], sway: number): number {
  const width = spread(setup);
  const taken = walkers.slice(0, setup.people).filter((w) => width * Math.abs(w.off) <= SHIFT * sway);
  return taken.length / setup.people;
}

/**
 * The ball cannon's engine (`domain/experiments/cannon.py`), ported for the
 * page: every ball by Newton's second law at once, Hertz's contacts damped as
 * Flores gives them, RK4 in large steps in flight and small ones in contact,
 * the contacts' bookkeeping, the forces over the impact, and the top ball's
 * launch.
 *
 * Line for line, as the other ports are: `engine-cases.json` holds the
 * engine's answers and `simulate.test.ts` holds this file to them. The page
 * runs `Launching` and `Dropping` — the engine's `launch` and `drop` a slice
 * at a time — when the reader lets the stack go, and draws what they answer:
 * the flight, the squash and the forces. The tests run the same two classes,
 * whole and in slices, so what is held to the engine is what the page runs.
 * The comparison of the stack cut to one ball, two and on to five is the
 * server's.
 */

import { G } from "./constants";
import { roundHalfEven } from "./python";
import { rk4SecondOrder } from "./numerics";

export const RHO = 1.2;
export const CD = 0.47;
export const POISSON = 0.5;
export const STEP_S = 5e-4;
export const SUBSTEPS = 50;
export const CONTACT_STEP_S = STEP_S / SUBSTEPS;
export const SAMPLES_PER_S = 100;
export const MAX_S = 12.0;
export const MIN_CLOSING_M_S = 0.01;
export const RESTING_M_S = 1e-3;
export const SETTLING_SHARE = 0.01;
export const RESTING_SWING = 0.5;
export const IMPACT_EVERY = 10;
export const IMPACT_WINDOW_S = 0.03;
export const LAUNCH_WINDOW_S = 0.5;
export const LAUNCH_WORK = 12_500;
export const MAX_BALLS = 5;

export interface Ball {
  diameter_m: number;
  density_kg_m3: number;
}

export interface BallStack {
  /** Bottom first. */
  balls: Ball[];
  drop_m: number;
  gap_m: number;
  floor_restitution: number;
  ball_restitution: number;
  youngs_mpa: number;
}

const massKg = (ball: Ball) => ((ball.density_kg_m3 * Math.PI) / 6) * ball.diameter_m ** 3;

/** `k` in the drag's deceleration `k·v·|v|`: `ρ·C_d·A / (2m)`. */
const dragPerM = (ball: Ball) => (RHO * CD * Math.PI * ball.diameter_m ** 2) / 4 / (2 * massKg(ball));

function check(stack: BallStack): void {
  if (stack.balls.length < 1 || stack.balls.length > MAX_BALLS) throw new RangeError("a stack is one to five balls");
  for (const ball of stack.balls) {
    if (ball.diameter_m < 0.01 || ball.diameter_m > 0.4) throw new RangeError("a ball is between 1 and 40 cm across");
  }
  if (stack.drop_m < 0.05 || stack.drop_m > 3) throw new RangeError("the stack is dropped from between 5 cm and 3 m");
  if (stack.gap_m < 0 || stack.gap_m > 0.1) throw new RangeError("the gap between two balls is between 0 and 10 cm");
  for (const e of [stack.floor_restitution, stack.ball_restitution]) {
    if (e < 0.3 || e > 1) throw new RangeError("a coefficient of restitution is between 0.3 and 1 here");
  }
  if (stack.youngs_mpa < 0.5 || stack.youngs_mpa > 200)
    throw new RangeError("the elastomer's Young's modulus is between 0.5 and 200 MPa");
}

/** Hertz's `K` of contact `c`: `(4/3)·E*·√R*`, the floor rigid. */
function stiffness(stack: BallStack, c: number): number {
  const eBall = (stack.youngs_mpa * 1e6) / (1 - POISSON ** 2);
  if (c === 0) return (4 / 3) * eBall * Math.sqrt(stack.balls[0].diameter_m / 2);
  const ra = stack.balls[c - 1].diameter_m / 2;
  const rb = stack.balls[c].diameter_m / 2;
  return (4 / 3) * (eBall / 2) * Math.sqrt((ra * rb) / (ra + rb));
}

const gapOf = (balls: Ball[], y: readonly number[], c: number) =>
  c === 0 ? y[0] : y[c] - (y[c - 1] + balls[c - 1].diameter_m);
const closingOf = (v: readonly number[], c: number) => (c === 0 ? -v[0] : v[c - 1] - v[c]);

function forcesOf(
  stack: BallStack,
  ks: number[],
  y: readonly number[],
  v: readonly number[],
  closed: number[],
): number[] {
  return ks.map((k, c) => {
    const overlap = -gapOf(stack.balls, y, c);
    if (overlap <= 0) return 0;
    const rate = closingOf(v, c);
    const e = c === 0 ? stack.floor_restitution : stack.ball_restitution;
    // The engine's δ̇₀: the fastest the contact has been struck.
    const at = Math.max(closed[c], rate, MIN_CLOSING_M_S);
    const force = k * overlap ** 1.5 * (1 + (((8 * (1 - e)) / (5 * e)) * rate) / at);
    return Math.max(force, 0);
  });
}

/**
 * The engine's `_cut`: into how many equal steps a large step is cut for a
 * closed contact — `SUBSTEPS` while it is struck (faster than `RESTING_M_S`
 * and by more than `SETTLING_SHARE` of its overlap a large step), else as
 * many as its swing (`1.5·K·√δ` on the pair's reduced mass) and its damping
 * ask, one where they are slow.
 */
function cutFor(stack: BallStack, ks: number[], y: number[], v: number[], closed: number[], c: number): number {
  const rate = closingOf(v, c);
  const overlap = -gapOf(stack.balls, y, c);
  if (Math.abs(rate) > RESTING_M_S && Math.abs(rate) * STEP_S > SETTLING_SHARE * overlap) return SUBSTEPS;
  let mass: number;
  if (c === 0) mass = massKg(stack.balls[0]);
  else {
    const lower = massKg(stack.balls[c - 1]);
    const upper = massKg(stack.balls[c]);
    mass = (lower * upper) / (lower + upper);
  }
  const e = c === 0 ? stack.floor_restitution : stack.ball_restitution;
  const at = Math.max(closed[c], rate, MIN_CLOSING_M_S);
  const swing = Math.sqrt((1.5 * ks[c] * Math.sqrt(overlap)) / mass);
  const damping = (ks[c] * overlap ** 1.5 * 8 * (1 - e)) / (5 * e) / at / mass;
  return Math.min(SUBSTEPS, Math.max(1, Math.ceil((Math.max(swing, damping) * STEP_S) / RESTING_SWING)));
}

function accelerations(
  stack: BallStack,
  ks: number[],
  y: readonly number[],
  v: readonly number[],
  closed: number[],
): number[] {
  const forces = forcesOf(stack, ks, y, v, closed);
  const n = stack.balls.length;
  return stack.balls.map((ball, i) => {
    const above = i + 1 < n ? forces[i + 1] : 0;
    return -G - dragPerM(ball) * v[i] * Math.abs(v[i]) + (forces[i] - above) / massKg(ball);
  });
}

/** One step of the stack in contact, as the engine takes it (`rk4_second_order`). */
function rk4(
  stack: BallStack,
  ks: number[],
  y: number[],
  v: number[],
  closed: number[],
  h: number,
): [number[], number[]] {
  return rk4SecondOrder((x, s) => accelerations(stack, ks, x, s, closed), y, v, h);
}

export interface Contact {
  contact: number;
  start_s: number;
  end_s: number | null;
  closing_m_s: number;
  parting_m_s: number;
  peak_force_n: number;
  peak_overlap_m: number;
  impulse_n_s: number;
}

export interface Impact {
  t_ms: number[];
  force_n: number[][];
  overlap_mm: number[][];
  y_m: number[][];
}

export interface Drop {
  t: number[];
  y_m: number[][];
  v_m_s: number[][];
  contacts: Contact[];
  impact: Impact;
}

export function start(stack: Pick<BallStack, "balls" | "drop_m" | "gap_m">): number[] {
  const y: number[] = [];
  let at = stack.drop_m;
  for (const ball of stack.balls) {
    y.push(at);
    at += ball.diameter_m + stack.gap_m;
  }
  return y;
}

interface Episode {
  start: number;
  closing: number;
  peak: number;
  deep: number;
  impulse: number;
}

class Run {
  stack: BallStack;
  ks: number[];
  y: number[];
  v: number[];
  t = 0;
  closed: number[];
  parting: boolean[];
  openSince: (Episode | null)[];
  contacts: Contact[] = [];
  first: number | null = null;
  impactT: number[] = [];
  impactF: number[][];
  impactD: number[][];
  impactY: number[][];
  small = 0;
  /** The steps taken since the floor, in small steps' worth. */
  work = 0;

  constructor(stack: BallStack) {
    const n = stack.balls.length;
    this.stack = stack;
    this.ks = stack.balls.map((_, c) => stiffness(stack, c));
    this.y = start(stack);
    this.v = new Array<number>(n).fill(0);
    this.closed = new Array<number>(n).fill(0);
    this.parting = new Array<boolean>(n).fill(false);
    this.openSince = new Array<Episode | null>(n).fill(null);
    this.impactF = stack.balls.map(() => []);
    this.impactD = stack.balls.map(() => []);
    this.impactY = stack.balls.map(() => []);
  }

  /** The engine's `_cut_of`: `SUBSTEPS` where a contact is struck or about to
   *  close in a large step, else as many as the stiffest closed one asks. */
  private cutOf(): number {
    const balls = this.stack.balls;
    let cut = 1;
    for (let c = 0; c < balls.length; c += 1) {
      const gap = gapOf(balls, this.y, c);
      const rate = closingOf(this.v, c);
      if (gap < 0) cut = Math.max(cut, cutFor(this.stack, this.ks, this.y, this.v, this.closed, c));
      else if (rate > 0 && gap < 2 * rate * STEP_S + 1e-6) return SUBSTEPS;
    }
    return cut;
  }

  /** A large step, cut into `cut`, stands if it closed no contact and none still closed asks for finer ones. */
  private stands(ny: number[], nv: number[], cut: number): boolean {
    const balls = this.stack.balls;
    for (let c = 0; c < balls.length; c += 1) {
      if (gapOf(balls, ny, c) >= 0) continue;
      if (gapOf(balls, this.y, c) >= 0 || cutFor(this.stack, this.ks, ny, nv, this.closed, c) > cut) return false;
    }
    return true;
  }

  private book(h: number): void {
    const balls = this.stack.balls;
    const forces = forcesOf(this.stack, this.ks, this.y, this.v, this.closed);
    for (let c = 0; c < balls.length; c += 1) {
      const overlap = -gapOf(balls, this.y, c);
      let episode = this.openSince[c];
      if (overlap > 0 && episode === null) {
        const rate = Math.max(closingOf(this.v, c), MIN_CLOSING_M_S);
        this.closed[c] = rate;
        episode = { start: this.t, closing: rate, peak: 0, deep: 0, impulse: 0 };
        this.openSince[c] = episode;
        if (c === 0 && this.first === null) this.first = this.t;
      }
      if (episode === null) continue;
      if (overlap > 0) {
        // The engine's δ̇₀: the fastest strike of this compression, anew when
        // the contact is pressed again after it began to part.
        const rate = closingOf(this.v, c);
        if (rate < 0) this.parting[c] = true;
        else if (rate > 0 && this.parting[c]) {
          this.parting[c] = false;
          this.closed[c] = MIN_CLOSING_M_S;
        }
        this.closed[c] = Math.max(this.closed[c], rate);
        episode.peak = Math.max(episode.peak, forces[c]);
        episode.deep = Math.max(episode.deep, overlap);
        episode.impulse += forces[c] * h;
      } else {
        this.contacts.push({
          contact: c,
          start_s: episode.start,
          end_s: this.t,
          closing_m_s: episode.closing,
          parting_m_s: -closingOf(this.v, c),
          peak_force_n: episode.peak,
          peak_overlap_m: episode.deep,
          impulse_n_s: episode.impulse,
        });
        this.openSince[c] = null;
        this.closed[c] = 0;
        this.parting[c] = false;
      }
    }
    if (this.first !== null && this.t - this.first <= IMPACT_WINDOW_S + 1e-12) {
      if (this.small % IMPACT_EVERY === 0) {
        this.impactT.push((this.t - this.first) * 1000);
        for (let c = 0; c < balls.length; c += 1) {
          this.impactF[c].push(forces[c]);
          this.impactD[c].push(Math.max(-gapOf(balls, this.y, c), 0) * 1000);
          this.impactY[c].push(this.y[c]);
        }
      }
      this.small += 1;
    }
  }

  step(): void {
    const recording = this.first !== null && this.t - this.first <= IMPACT_WINDOW_S;
    const cut = recording ? SUBSTEPS : this.cutOf();
    if (cut < SUBSTEPS) {
      let ny = this.y;
      let nv = this.v;
      for (let k = 0; k < cut; k += 1) [ny, nv] = rk4(this.stack, this.ks, ny, nv, this.closed, STEP_S / cut);
      if (this.stands(ny, nv, cut)) {
        this.y = ny;
        this.v = nv;
        this.t += STEP_S;
        this.work += this.first !== null ? cut : 0;
        if (this.openSince.some((episode) => episode !== null)) this.book(STEP_S);
        return;
      }
    }
    const startT = this.t;
    this.work += this.first !== null ? SUBSTEPS : 0;
    for (let k = 1; k <= SUBSTEPS; k += 1) {
      [this.y, this.v] = rk4(this.stack, this.ks, this.y, this.v, this.closed, CONTACT_STEP_S);
      this.t = startT + k * CONTACT_STEP_S;
      this.book(CONTACT_STEP_S);
    }
  }

  stillOpen(): Contact[] {
    const out: Contact[] = [];
    this.openSince.forEach((e, c) => {
      if (e === null) return;
      out.push({
        contact: c,
        start_s: e.start,
        end_s: null,
        closing_m_s: e.closing,
        parting_m_s: 0,
        peak_force_n: e.peak,
        peak_overlap_m: e.deep,
        impulse_n_s: e.impulse,
      });
    });
    return out;
  }

  impact(): Impact {
    return { t_ms: this.impactT, force_n: this.impactF, overlap_mm: this.impactD, y_m: this.impactY };
  }
}

const checkDuration = (durationS: number) => {
  if (!(durationS > 0 && durationS <= MAX_S)) throw new RangeError(`a drop lasts between 0 and ${MAX_S} s`);
};

/**
 * The engine's `drop`, a slice at a time: the page steps it on frame by frame
 * ahead of its clock, so the stack falls at once. Five balls' whole drop took
 * the page up to 0.8 s on a laptop before the stack moved, two to three on a
 * phone (2026-12-17). The steps, the samples and the bookkeeping are the
 * engine's `drop`'s own, so a drop sliced anyhow answers what the engine
 * does, to the bit.
 */
export class Dropping {
  readonly t: number[] = [];
  readonly y_m: number[][];
  readonly v_m_s: number[][];
  private readonly run: Run;
  private readonly every = roundHalfEven(1 / (SAMPLES_PER_S * STEP_S));
  /** The steps taken, and the last: `MAX_S`'s until `end` says. */
  private k = 0;
  private steps = roundHalfEven(MAX_S / STEP_S);

  constructor(stack: BallStack) {
    check(stack);
    this.run = new Run(stack);
    this.y_m = stack.balls.map(() => []);
    this.v_m_s = stack.balls.map(() => []);
    this.sample();
  }

  private sample(): void {
    this.t.push(this.k * STEP_S);
    this.run.y.forEach((y, i) => {
      this.y_m[i].push(y);
      this.v_m_s[i].push(this.run.v[i]);
    });
  }

  /** Ends the drop at `durationS`, as the engine's `drop(stack, duration_s)` ends it; it must not be past that yet. */
  end(durationS: number): void {
    checkDuration(durationS);
    const steps = roundHalfEven(durationS / STEP_S);
    if (steps < this.k) throw new RangeError("the drop is past that already");
    this.steps = steps;
    if (this.k === steps && this.t[this.t.length - 1] !== steps * STEP_S) this.sample();
  }

  /** Steps on: at most `maxSteps` steps, and not past `untilS`. */
  advance(maxSteps = Infinity, untilS = Infinity): void {
    for (let i = 0; i < maxSteps && this.k < this.steps && this.k * STEP_S < untilS; i += 1) {
      this.run.step();
      this.k += 1;
      this.run.t = this.k * STEP_S;
      if (this.k % this.every === 0 || this.k === this.steps) this.sample();
    }
  }

  get done(): boolean {
    return this.k >= this.steps;
  }

  /** How far the run is stepped, and how far its samples reach. */
  get runS(): number {
    return this.k * STEP_S;
  }

  get sampledS(): number {
    return this.t[this.t.length - 1];
  }

  /** When the stack first met the floor, if it has yet. */
  get firstS(): number | null {
    return this.run.first;
  }

  /** The forces over the impact, as far as they are recorded. */
  get impact(): Impact {
    return this.run.impact();
  }

  /** The drop so far, done: what the engine's `drop` answers. The arrays are the run's own, read only. */
  result(): Drop {
    const contacts = [...this.run.contacts, ...this.run.stillOpen()];
    return { t: this.t, y_m: this.y_m, v_m_s: this.v_m_s, contacts, impact: this.impact };
  }
}

const textbookFactor = (balls: number) => 2 ** balls - 1;

function sequentialLaunch(stack: BallStack, impactMS: number, lossless = false): number {
  const eFloor = lossless ? 1 : stack.floor_restitution;
  const e = lossless ? 1 : stack.ball_restitution;
  let up = eFloor * impactMS;
  for (let i = 1; i < stack.balls.length; i += 1) {
    const ml = massKg(stack.balls[i - 1]);
    const mu = massKg(stack.balls[i]);
    up = (ml * up - mu * impactMS + ml * e * (up + impactMS)) / (ml + mu);
  }
  return up;
}

function free(ball: Ball, y: number, v: number, h: number): [number, number] {
  const a = (u: number) => -G - dragPerM(ball) * u * Math.abs(u);
  const a1 = a(v);
  const v2 = v + (h / 2) * a1;
  const a2 = a(v2);
  const v3 = v + (h / 2) * a2;
  const a3 = a(v3);
  const v4 = v + h * a3;
  const a4 = a(v4);
  return [y + (h / 6) * (v + 2 * v2 + 2 * v3 + v4), v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)];
}

function until(ball: Ball, y0: number, v0: number, done: (y: number, v: number) => boolean): [number, number] {
  let y = y0;
  let v = v0;
  for (;;) {
    const [ny, nv] = free(ball, y, v, STEP_S);
    if (done(ny, nv)) {
      let lo = 0;
      let hi = STEP_S;
      for (let k = 0; k < 48; k += 1) {
        const mid = (lo + hi) / 2;
        if (done(...free(ball, y, v, mid))) hi = mid;
        else lo = mid;
      }
      return free(ball, y, v, hi);
    }
    y = ny;
    v = nv;
  }
}

export const impactSpeed = (stack: BallStack) => -until(stack.balls[0], stack.drop_m, 0, (y) => y <= 0)[1];

export interface Launch {
  balls: number;
  launch_m_s: number;
  launch_height_m: number;
  apex_m: number;
  times_drop: number;
  sequential_launch_m_s: number;
  ideal_launch_m_s: number;
  textbook_launch_m_s: number;
}

/** The engine's `_flight`: the top ball, left at `speed` from `height`, alone until it turns. */
function flight(stack: BallStack, speed: number, height: number): Launch {
  const top = stack.balls[stack.balls.length - 1];
  let apex = height;
  if (speed > 0) apex = until(top, height, speed, (_, v) => v <= 0)[0];
  const impact = impactSpeed(stack);
  return {
    balls: stack.balls.length,
    launch_m_s: speed,
    launch_height_m: height,
    apex_m: apex,
    times_drop: (apex - height) / stack.drop_m,
    sequential_launch_m_s: sequentialLaunch(stack, impact),
    ideal_launch_m_s: sequentialLaunch(stack, impact, true),
    textbook_launch_m_s: textbookFactor(stack.balls.length) * impact,
  };
}

/**
 * The engine's `launch`, a slice at a time as `Dropping` is: the drop until
 * the top ball has left the stack for good (its contact open after closing,
 * going up faster than the ball under it), then the ball alone until it turns.
 */
export class Launching {
  private readonly run: Run;
  private readonly top: number;
  private answer: Launch | null = null;

  constructor(readonly stack: BallStack) {
    check(stack);
    this.run = new Run(stack);
    this.top = stack.balls.length - 1;
  }

  /** How far the run is. */
  get t(): number {
    return this.run.t;
  }

  /** Steps on, at most `maxSteps` steps: the launch, once the top ball has left. */
  advance(maxSteps = Infinity): Launch | null {
    const { run, top } = this;
    for (let i = 0; i < maxSteps && this.answer === null; i += 1) {
      run.step();
      if (run.first === null) continue;
      const left = run.openSince[top] === null && run.contacts.some((c) => c.contact === top);
      const faster = top === 0 || run.v[top] > run.v[top - 1];
      if ((left && faster && run.v[top] > 0) || run.t - run.first > LAUNCH_WINDOW_S || run.work > LAUNCH_WORK)
        this.answer = flight(this.stack, run.v[top], run.y[top]);
    }
    return this.answer;
  }
}

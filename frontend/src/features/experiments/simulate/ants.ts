/**
 * The ants on two bridges, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ant_bridge.py` — Goss et al.'s double
 * bridge ant by ant, Deneubourg's choice of the marks behind each fork, marks
 * that never fade, seeded Mulberry32, the minutes' crossings, the marks at a
 * moment, the share of the last ten minutes, a hundred runs — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader changes the bridge and the colony while the ants walk,
 * and the hundred runs beside them are some 360 000 choices. The generator is
 * 32-bit integer steps and the choice only additions, products and a quotient,
 * so the port lands on the engine's ants bit for bit. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python
 * first.
 */

export const SHORT_CM = 12.5;
export const GOSS_RATIO = 2.0;
export const SPEED_CM_S = 2.0;
export const TICK_S = 0.25;
export const TICKS_PER_MIN = 240;
export const THRESHOLD = 20.0;
/** The exponents the page offers: linear, the Argentine ant's, a corridor's. */
export const EXPONENTS: readonly number[] = [1, 2, 4];
export const MOST_EXPONENT = 4;
export const EXHIBIT_EXPONENT = 2;
export const EXHIBIT_SEED = 1989;
export const RUN_MIN = 30;
export const LATE_MIN = 30;
export const WINDOW_MIN = 10;
export const RUNS = 100;
export const BINS = 5;
export const DECIDED = 0.8;
/** Goss et al.'s runs by the short branch's share in fifths (Dorigo et al. 2000, Fig. 4): 14 runs, and 18 late. */
export const GOSS_BINS: readonly number[] = [0, 0, 0, 1, 13];
export const GOSS_LATE_BINS: readonly number[] = [8, 6, 2, 2, 0];
export const LONGEST_CM = 50.0;
export const LEAST_RATE = 1.0;
export const MOST_RATE = 600.0;
export const NEST = 0;
export const FOOD = 1;
export const SHORT = 0;
export const LONG = 1;

const MASK = 0xffffffff;

/** The engine's `Bridge`: the long branch (cm), the ants a minute, `n`, the short branch late, the seed. */
export interface Bridge {
  long_cm: number;
  ants_per_min: number;
  exponent: number;
  late: boolean;
  seed: number;
}

/** One choice: the tick, the fork chosen at, the branch taken. */
export type Choice = [number, number, number];
/** The marks behind each fork: `[fork][branch]`. */
export type Marks = [[number, number], [number, number]];

/** The engine's `AntRun`. */
export interface AntRun {
  bridge: Bridge;
  minutes: number;
  short: number[];
  total: number[];
  log: Choice[];
  marks: Marks;
  late_chance: number | null;
}

/** The engine's `AntFigures`. */
export interface AntFigures {
  ratio: number;
  short_s: number;
  long_s: number;
  lead_s: number;
  crossings: number;
  share: number;
  short_wins: boolean;
  decided_min: number | null;
  late_chance: number | null;
}

/** The engine's `Many`. */
export interface Many {
  bins: number[];
  wins: number;
  mean_share: number;
}

function checkExponent(exponent: number): void {
  if (!Number.isInteger(exponent) || exponent < 1 || exponent > MOST_EXPONENT)
    throw new Error(`the exponent n is a whole number from 1 to ${MOST_EXPONENT}`);
}

/** The engine's bounds, in its words. */
export function checkBridge(b: Bridge): void {
  const half = b.long_cm * 2;
  if (!(Number.isFinite(b.long_cm) && b.long_cm >= SHORT_CM && b.long_cm <= LONGEST_CM && half === Math.floor(half)))
    throw new Error(`the long branch is ${SHORT_CM} to ${LONGEST_CM} cm in half centimetres`);
  if (!(Number.isFinite(b.ants_per_min) && b.ants_per_min >= LEAST_RATE && b.ants_per_min <= MOST_RATE))
    throw new Error(`${LEAST_RATE} to ${MOST_RATE} ants leave the nest a minute`);
  checkExponent(b.exponent);
  if (typeof b.late !== "boolean") throw new Error("the short branch is there from the start or comes late");
  if (!Number.isInteger(b.seed) || b.seed < 0 || b.seed > MASK)
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
}

/** The ticks an ant takes over a branch of `cm`: half a centimetre a tick. */
export function crossingTicks(cm: number): number {
  return Math.round(cm / (SPEED_CM_S * TICK_S));
}

/** `r`: the long branch over the short one. */
export function ratio(b: Bridge): number {
  return b.long_cm / SHORT_CM;
}

/** The choice's arithmetic, unchecked: the colony's own ants call it some 7000 times a run. */
function chanceOf(shortMarks: number, longMarks: number, exponent: number): number {
  const a = THRESHOLD + shortMarks;
  const b = THRESHOLD + longMarks;
  let pa = a;
  let pb = b;
  for (let i = 1; i < exponent; i++) {
    pa *= a;
    pb *= b;
  }
  return pa / (pa + pb);
}

/** The chance an ant at a fork takes the short branch: `(k + A)ⁿ/((k + A)ⁿ + (k + B)ⁿ)`, by repeated products. */
export function choice(shortMarks: number, longMarks: number, exponent: number = EXHIBIT_EXPONENT): number {
  checkExponent(exponent);
  if (!(Number.isFinite(shortMarks) && Number.isFinite(longMarks) && shortMarks >= 0 && longMarks >= 0))
    throw new Error("the marks are naught or more");
  return chanceOf(shortMarks, longMarks, exponent);
}

/** The tick the `ant`-th ant (from naught) leaves the nest: `⌊i·240/f⌋`. */
export function departureTick(ant: number, antsPerMin: number): number {
  return Math.floor((ant * TICKS_PER_MIN) / antsPerMin);
}

/** Half an hour, or an hour with the short branch put in late. */
export function runMinutes(b: Bridge): number {
  return b.late ? LATE_MIN + RUN_MIN : RUN_MIN;
}

/** The ticks the ants on one branch arrive, first first: an array read from a head. */
class Queue {
  private items: number[] = [];
  private head = 0;
  push(tick: number) {
    this.items.push(tick);
  }
  peek(): number | undefined {
    return this.head < this.items.length ? this.items[this.head] : undefined;
  }
  pop() {
    this.head++;
  }
}

/** A run's moving parts, as the engine's `_Colony`. */
class Colony {
  marks: Marks = [
    [0, 0],
    [0, 0],
  ];
  going = [new Queue(), new Queue()];
  coming = [new Queue(), new Queue()];
  log: Choice[] = [];
  /** The crossings begun each minute on the short branch and on both, counted as they begin. */
  short: number[];
  total: number[];
  lateChance: number | null = null;
  private state: number;
  constructor(
    readonly bridge: Bridge,
    readonly ticks: [number, number],
    readonly opens: number,
    minutes: number,
    /** The hundred runs need only the counts: a log of every choice cost them half their time. */
    readonly keepLog: boolean,
  ) {
    this.state = bridge.seed >>> 0;
    this.short = new Array<number>(minutes).fill(0);
    this.total = new Array<number>(minutes).fill(0);
  }

  draw(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    const s = this.state;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  choose(fork: number, tick: number) {
    let branch = LONG;
    if (tick >= this.opens) {
      const chance = chanceOf(this.marks[fork][SHORT], this.marks[fork][LONG], this.bridge.exponent);
      if (fork === NEST && this.lateChance === null && this.bridge.late) this.lateChance = chance;
      branch = this.draw() < chance ? SHORT : LONG;
    }
    this.marks[fork][branch] += 1;
    (fork === NEST ? this.going : this.coming)[branch].push(tick + this.ticks[branch]);
    const minute = Math.floor(tick / TICKS_PER_MIN);
    this.total[minute]++;
    if (branch === SHORT) this.short[minute]++;
    if (this.keepLog) this.log.push([tick, fork, branch]);
  }

  arrivals(tick: number): number {
    let turning = 0;
    for (let branch = SHORT; branch <= LONG; branch++) {
      const back = this.coming[branch];
      while (back.peek() === tick) {
        back.pop();
        this.marks[NEST][branch] += 1;
      }
      const out = this.going[branch];
      while (out.peek() === tick) {
        out.pop();
        this.marks[FOOD][branch] += 1;
        turning++;
      }
    }
    return turning;
  }

  nextTick(departure: number): number {
    let next = departure;
    for (let branch = SHORT; branch <= LONG; branch++) {
      const out = this.going[branch].peek();
      const back = this.coming[branch].peek();
      if (out !== undefined && out < next) next = out;
      if (back !== undefined && back < next) next = back;
    }
    return next;
  }
}

/** The colony on the bridge for `runMinutes`, ant by ant. */
function walk(b: Bridge, keepLog: boolean): Colony {
  checkBridge(b);
  const minutes = runMinutes(b);
  const end = minutes * TICKS_PER_MIN;
  const opens = b.late ? LATE_MIN * TICKS_PER_MIN : 0;
  const colony = new Colony(b, [crossingTicks(SHORT_CM), crossingTicks(b.long_cm)], opens, minutes, keepLog);
  let ant = 0;
  let departure = 0;
  let tick = 0;
  while (tick < end) {
    const turning = colony.arrivals(tick);
    for (let i = 0; i < turning; i++) colony.choose(FOOD, tick);
    while (departure <= tick) {
      colony.choose(NEST, tick);
      ant++;
      departure = departureTick(ant, b.ants_per_min);
    }
    tick = colony.nextTick(departure);
  }
  return colony;
}

/** The colony on the bridge for `runMinutes`, ant by ant, with every choice logged. */
export function run(b: Bridge): AntRun {
  const colony = walk(b, true);
  const m = colony.marks;
  return {
    bridge: b,
    minutes: runMinutes(b),
    short: colony.short,
    total: colony.total,
    log: colony.log,
    marks: [
      [m[NEST][SHORT], m[NEST][LONG]],
      [m[FOOD][SHORT], m[FOOD][LONG]],
    ],
    late_chance: colony.lateChance,
  };
}

/** The marks behind each fork after `tick`: every ant that chose by then marked its fork, and the far one if it got there. */
export function marksAt(r: AntRun, tick: number): Marks {
  if (!Number.isInteger(tick) || tick < 0) throw new Error("a moment is a whole tick, naught or more");
  const ticks = [crossingTicks(SHORT_CM), crossingTicks(r.bridge.long_cm)];
  const m: Marks = [
    [0, 0],
    [0, 0],
  ];
  for (const [t, fork, branch] of r.log) {
    if (t > tick) break;
    m[fork][branch] += 1;
    if (t + ticks[branch] <= tick) m[1 - fork][branch] += 1;
  }
  return m;
}

/** The short branch's share of the crossings in the last `WINDOW_MIN` minutes of these counts. */
function windowShare(short: number[], total: number[]): number {
  const all = total.slice(-WINDOW_MIN).reduce((a, b) => a + b, 0);
  return all ? short.slice(-WINDOW_MIN).reduce((a, b) => a + b, 0) / all : 0;
}

/** The short branch's share of the crossings in the run's last `WINDOW_MIN` minutes. */
export function share(r: AntRun): number {
  return windowShare(r.short, r.total);
}

/** Which way a minute went: four fifths or more on the short branch, on the long, or neither. */
function sideOf(s: number, n: number): number | null {
  if (n === 0) return null;
  if (s >= DECIDED * n) return SHORT;
  return s <= (1 - DECIDED) * n ? LONG : null;
}

/** The minute from which every minute goes four fifths or more the same way; `null` if the last does not. */
export function decidedMin(r: AntRun): number | null {
  let side: number | null = null;
  let since: number | null = null;
  r.total.forEach((n, minute) => {
    const now = sideOf(r.short[minute], n);
    if (now === null || now !== side) since = now === null ? null : minute;
    side = now;
  });
  return since;
}

/** The page's numbers for the bridge `b` (its run if given). */
export function figures(b: Bridge, r: AntRun = run(b)): AntFigures {
  const shortS = SHORT_CM / SPEED_CM_S;
  const longS = b.long_cm / SPEED_CM_S;
  const s = share(r);
  return {
    ratio: ratio(b),
    short_s: shortS,
    long_s: longS,
    lead_s: longS - shortS,
    crossings: r.log.length,
    share: s,
    short_wins: s > 0.5,
    decided_min: decidedMin(r),
    late_chance: r.late_chance,
  };
}

/** The fifth a share falls in, a whole branch in the last. */
export function binOf(s: number): number {
  return Math.min(BINS - 1, Math.floor(s * BINS));
}

/** `runs` runs of the bridge from the seeds `seed`, `seed + 1`, … */
export function many(b: Bridge, runs: number = RUNS): Many {
  // The engine's bridge is checked as it is made, before its seeds wrap round.
  checkBridge(b);
  if (!Number.isInteger(runs) || runs < 1 || runs > 1000) throw new Error("1 to 1000 runs");
  const bins = new Array<number>(BINS).fill(0);
  let wins = 0;
  let total = 0;
  for (let j = 0; j < runs; j++) {
    const colony = walk({ ...b, seed: (b.seed + j) >>> 0 }, false);
    const s = windowShare(colony.short, colony.total);
    bins[binOf(s)]++;
    if (s > 0.5) wins++;
    total += s;
  }
  return { bins, wins, mean_share: total / runs };
}

/** An ant on the bridge at a moment: its branch, whether it walks to the food, how far along (0 to 1). */
export interface Walker {
  branch: number;
  out: boolean;
  along: number;
}

/**
 * The ants on the bridge at `tick` (fractions of a tick between), from the
 * log: each choice is an ant on its branch until it reaches the far fork. The
 * drawing's own reading of the run, so it is not in the engine.
 */
export function walkers(r: AntRun, tick: number): Walker[] {
  const ticks = [crossingTicks(SHORT_CM), crossingTicks(r.bridge.long_cm)];
  const out: Walker[] = [];
  // The log is in time order: start a little before the longest crossing.
  let lo = 0;
  let hi = r.log.length;
  const from = tick - ticks[LONG];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (r.log[mid][0] < from) lo = mid + 1;
    else hi = mid;
  }
  for (let i = lo; i < r.log.length && r.log[i][0] <= tick; i++) {
    const [t, fork, branch] = r.log[i];
    const along = (tick - t) / ticks[branch];
    if (along >= 0 && along < 1) out.push({ branch, out: fork === NEST, along });
  }
  return out;
}

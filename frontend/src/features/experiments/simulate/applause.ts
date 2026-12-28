/**
 * Applause that finds one beat, in the browser: a port of `backend/staunlabor/domain/experiments/clapping_rhythm.py`
 * (the evening's pace, the hall's draw, its steps by Runge and Kutta, the agreement a crowd settles at and the page's
 * figures), held to it by `simulate.test.ts`.
 *
 * Why here: a thousand hands go on at every frame, and the sliders change their paces while they do. A change to the
 * model is made in Python first.
 */

export const STEP_S = 0.02;
export const KEPT_S = 10.0;
const MEAN_S = 3.0;
export const HALF = 0.5;
const FAST_S = 6.0;
const SLOW_S = 12.0;
const HURRY_S = 16.0;
const WIDEST = 3.0;
const POINTS = 256;
const HALVINGS = 45;

const COUNT = [10, 1000] as const;
export const RATE_HZ = [1.0, 5.0] as const;
export const SPREAD_PCT = [5.0, 30.0] as const;
export const HEED_HZ = [0.0, 1.5] as const;

/** The pace asked for: the whole evening's, the fast one, or half as fast. */
export type Mode = "evening" | "fast" | "half";
const MODES: readonly string[] = ["evening", "fast", "half"];

/** The engine's `Hall`: how many, the mean fast pace and its spread, the heed for the others, the pace asked for. */
export interface Hall {
  count: number;
  rate_hz: number;
  spread_pct: number;
  heed_hz: number;
  mode: Mode;
}

/** The engine's `Run`: the hall at one moment, with the claps and the agreement of each step of the last ten seconds. */
export interface Run {
  steps: number;
  offsets: readonly number[];
  angles: readonly number[];
  beat: number;
  claps: readonly number[];
  orders: readonly number[];
}

/** The engine's `ApplauseFigures`. */
export interface ApplauseFigures {
  pace_hz: number;
  order: number;
  claps_hz: number;
  spread_hz: number;
  limit_hz: number;
  fast_limit_hz: number;
  settles: number;
  holds_to_hz: number;
}

const within = (value: number, [low, high]: readonly [number, number]) => value >= low && value <= high;

/** The engine's `Hall.__post_init__`: the same bounds, the same refusals. */
function checkHall({ count, rate_hz, spread_pct, heed_hz, mode }: Hall): void {
  if (!(Number.isInteger(count) && within(count, COUNT))) throw new Error("the hall holds 10 to 1000 people");
  if (!within(rate_hz, RATE_HZ)) throw new Error("the fast pace is 1 to 5 claps a second");
  if (!within(spread_pct, SPREAD_PCT)) throw new Error("the paces spread by 5 to 30 per cent");
  if (!within(heed_hz, HEED_HZ)) throw new Error("the heed is naught to 1.5 claps a second");
  if (!MODES.includes(mode)) throw new Error("the pace is fast, half or the evening's");
}

/** Which share of the fast pace is clapped `time` seconds into the run. */
function shareAt(mode: Mode, time: number): number {
  if (mode === "fast") return 1;
  if (mode === "half") return HALF;
  const now = time % (FAST_S + SLOW_S + HURRY_S);
  if (now < FAST_S) return 1;
  return HALF + ((1 - HALF) * Math.max(0, now - FAST_S - SLOW_S)) / HURRY_S;
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Everyone somewhere in a clap, with a pace of her own from the bell curve (Box and Muller's way). */
export function begin(count: number, seed: number): Run {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const draw = mulberry(seed);
  const offsets: number[] = [];
  const angles: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const far = Math.sqrt(-2 * Math.log(1 - draw())) * Math.cos(2 * Math.PI * draw());
    offsets.push(Math.max(-WIDEST, Math.min(WIDEST, far)));
    angles.push(2 * Math.PI * draw());
  }
  return { steps: 0, offsets, angles, beat: 0, claps: [], orders: [] };
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** How fast each hand turns, rad/s: `K·r·sin(ψ − θ)` written out, so that no angle ψ is needed; each sine taken once. */
function turning(angles: readonly number[], own: readonly number[], pull: number): number[] {
  const cosines = angles.map(Math.cos);
  const sines = angles.map(Math.sin);
  const across = sum(cosines) / angles.length;
  const up = sum(sines) / angles.length;
  return own.map((w, i) => w + pull * (up * cosines[i] - across * sines[i]));
}

/** All hands one step on, by Runge and Kutta. */
function stepped(angles: readonly number[], own: readonly number[], pull: number): number[] {
  const h = STEP_S;
  const k1 = turning(angles, own, pull);
  const k2 = turning(
    angles.map((a, i) => a + (h / 2) * k1[i]),
    own,
    pull,
  );
  const k3 = turning(
    angles.map((a, i) => a + (h / 2) * k2[i]),
    own,
    pull,
  );
  const k4 = turning(
    angles.map((a, i) => a + h * k3[i]),
    own,
    pull,
  );
  return angles.map((a, i) => a + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** The hall `steps` steps later. A hand that passes the top claps. */
export function advance(run: Run, hall: Hall, steps: number): Run {
  checkHall(hall);
  if (run.angles.length !== hall.count) throw new Error("another hall's run");
  if (!(Number.isInteger(steps) && steps >= 0)) throw new Error("time goes forwards, in whole steps");
  const turn = 2 * Math.PI;
  const mean = turn * hall.rate_hz;
  const full = run.offsets.map((far) => mean * (1 + (hall.spread_pct / 100) * far));
  let angles = run.angles;
  let beat = run.beat;
  const claps = [...run.claps];
  const orders = [...run.orders];
  for (let step = run.steps; step < run.steps + steps; step += 1) {
    const share = shareAt(hall.mode, (step + 0.5) * STEP_S);
    const moved = stepped(
      angles,
      full.map((w) => share * w),
      turn * hall.heed_hz,
    );
    claps.push(moved.reduce((many, a) => (a >= turn ? many + 1 : many), 0));
    angles = moved.map((a) => a - turn * Math.floor(a / turn));
    beat = (beat + share * mean * STEP_S) % turn;
    orders.push(Math.hypot(sum(angles.map(Math.cos)), sum(angles.map(Math.sin))) / angles.length);
  }
  const kept = Math.round(KEPT_S / STEP_S);
  return {
    steps: run.steps + steps,
    offsets: run.offsets,
    angles,
    beat,
    claps: claps.slice(-kept),
    orders: orders.slice(-kept),
  };
}

/** The agreement an endless crowd settles at, where the heed is `ratio` times the spread of the paces. */
export function steady(ratio: number): number {
  const excess = (r: number) => {
    let total = 0;
    for (let k = 0; k < POINTS; k += 1) {
      const angle = Math.PI * (k / POINTS - 0.5);
      total += Math.cos(angle) ** 2 * Math.exp(-((ratio * r * Math.sin(angle)) ** 2) / 2);
    }
    return (ratio * total * Math.PI) / POINTS / Math.sqrt(2 * Math.PI) - 1;
  };
  let low = 0;
  let high = 1;
  if (excess(low) <= 0) return 0;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (excess(middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The page's numbers for this moment. */
export function figures(run: Run, hall: Hall): ApplauseFigures {
  checkHall(hall);
  const share = shareAt(hall.mode, run.steps * STEP_S);
  const fast = (hall.rate_hz * hall.spread_pct) / 100;
  const limit = Math.sqrt(8 / Math.PI);
  const last = Math.round(MEAN_S / STEP_S);
  const claps = run.claps.slice(-last);
  const lasted = Math.max(1, claps.length);
  return {
    pace_hz: share * hall.rate_hz,
    order: sum(run.orders.slice(-last)) / lasted,
    claps_hz: sum(claps) / (lasted * STEP_S * hall.count),
    spread_hz: share * fast,
    limit_hz: limit * share * fast,
    fast_limit_hz: limit * fast,
    settles: steady(hall.heed_hz / (share * fast)),
    holds_to_hz: (hall.rate_hz * hall.heed_hz) / (limit * fast),
  };
}

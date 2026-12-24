/**
 * The fireflies that agree, in the browser: a port of `backend/staunlabor/domain/experiments/firefly_sync.py` —
 * the push of a clock, the meadow and who sees whom, the run from flash to flash, two fireflies' clocks round by
 * round and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: a thousand clocks go on at every frame, and the sliders change the rule while they do. A change to the
 * model is made in Python first.
 */

export const ROUND_S = 2.0;
export const MOST_FIREFLIES = 1000;
export const MOST_PUSH = 0.5;
export const MOST_BEND = 5.0;
export const LEAST_REACH_PCT = 2.0;
export const ALL_PCT = 100.0;
export const MEADOW = [2.0, 1.0] as const;
export const STEPS = [0.7548776662466927, 0.5698402909980532] as const;
export const REMEMBERED = 12;
export const CLOSE = 1e-12;
export const EARLY = 0.1;
export const LATE = 0.5;
export const NEVER = -1000.0;

/** The engine's `Swarm`: how many, the push of all one sees together, the bend of the rise, how far one sees. */
export interface Swarm {
  count: number;
  push: number;
  bend: number;
  reach_pct: number;
}

/** The engine's `Run`: a meadow at one moment, its time in rounds. */
export interface Run {
  time: number;
  clocks: readonly number[];
  lit: readonly number[];
  /** The flashes of the last rounds: when, and how many at once. */
  flashes: readonly (readonly [number, number])[];
  together_at: number | null;
  second: number | null;
}

/** The engine's `FireflyFigures`. */
export interface FireflyFigures {
  largest: number;
  flashes: number;
  together_s: number | null;
  islands: number;
  standoff: number;
  growth: number;
  early: number;
  late: number;
}

/** For each firefly those she sees; null where everyone sees everyone. */
type Sights = readonly (readonly number[])[] | null;

/** The engine's `Swarm.__post_init__`: the same bounds, the same refusals. */
function checkSwarm({ count, push, bend, reach_pct }: Swarm): void {
  if (!(Number.isInteger(count) && count >= 2 && count <= MOST_FIREFLIES)) {
    throw new Error(`the meadow holds 2 to ${MOST_FIREFLIES} fireflies`);
  }
  if (!(push >= 0 && push <= MOST_PUSH)) throw new Error("the push is naught to half the way to the flash");
  if (!(bend >= 0 && bend <= MOST_BEND)) throw new Error("the bend is naught to 5");
  if (!(reach_pct >= LEAST_REACH_PCT && reach_pct <= ALL_PCT)) {
    throw new Error("a firefly sees 2 to 100 per cent of the way across the meadow");
  }
}

/** The clock after a push of the readiness: a stretch and a shift, and for a straight rise the shift alone. */
export function pushed(clock: number, push: number, bend: number): number {
  if (bend === 0) return Math.min(1, clock + push);
  return Math.min(1, Math.exp(bend * push) * clock + Math.expm1(bend * push) / Math.expm1(bend));
}

/** Where the fireflies sit, spread evenly; the first in the middle. */
export function meadow(count: number): [number, number][] {
  return Array.from({ length: count }, (_, k) => [
    MEADOW[0] * ((0.5 + k * STEPS[0]) % 1),
    MEADOW[1] * ((0.5 + k * STEPS[1]) % 1),
  ]);
}

/** For each firefly those she sees; null where everyone sees everyone. */
export function sights(swarm: Swarm): Sights {
  checkSwarm(swarm);
  if (swarm.reach_pct === ALL_PCT) return null;
  const reach = (swarm.reach_pct / 100) * Math.hypot(...MEADOW);
  const places = meadow(swarm.count);
  return places.map(([x, y], i) => {
    const seen: number[] = [];
    places.forEach(([u, v], j) => {
      if (j !== i && (u - x) ** 2 + (v - y) ** 2 <= reach * reach) seen.push(j);
    });
    return seen;
  });
}

/** Into how many parts the meadow falls that see nothing of one another. */
export function islands(seen: Sights): number {
  if (seen === null) return 1;
  const found = seen.map(() => false);
  let parts = 0;
  for (let first = 0; first < seen.length; first += 1) {
    if (found[first]) continue;
    parts += 1;
    found[first] = true;
    const todo = [first];
    for (let i = todo.pop(); i !== undefined; i = todo.pop()) {
      for (const j of seen[i]) {
        if (found[j]) continue;
        found[j] = true;
        todo.push(j);
      }
    }
  }
  return parts;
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

/** Every clock at a moment of its own, drawn evenly over the round. */
export function begin(swarm: Swarm, seed: number): Run {
  checkSwarm(swarm);
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  }
  const draw = mulberry(seed);
  const clocks = Array.from({ length: swarm.count }, () => draw());
  return { time: 0, clocks, lit: clocks.map(() => NEVER), flashes: [], together_at: null, second: null };
}

/** Whom the flashes of `front` push, and how hard: those they see who have not flashed in this instant. */
function pushesOf(front: number[], fired: boolean[], swarm: Swarm, seen: Sights): [number, number][] {
  const hits: [number, number][] = [];
  if (seen === null) {
    const push = (swarm.push * front.length) / (swarm.count - 1);
    fired.forEach((now, i) => {
      if (!now) hits.push([i, push]);
    });
    return hits;
  }
  const counts = new Map<number, number>();
  for (const i of front) {
    for (const j of seen[i]) if (!fired[j]) counts.set(j, (counts.get(j) ?? 0) + 1);
  }
  counts.forEach((many, j) => hits.push([j, (swarm.push * many) / seen[j].length]));
  return hits;
}

/** All that flash in this instant, one setting off the other; `clocks` is changed in place. */
function flash(clocks: number[], swarm: Swarm, seen: Sights): boolean[] {
  const fired = clocks.map((clock) => clock >= 1 - CLOSE);
  let front = fired.flatMap((now, i) => (now ? [i] : []));
  while (front.length > 0) {
    const following: number[] = [];
    for (const [i, push] of pushesOf(front, fired, swarm, seen)) {
      clocks[i] = pushed(clocks[i], push, swarm.bend);
      if (clocks[i] >= 1 - CLOSE) following.push(i);
    }
    for (const i of following) fired[i] = true;
    front = following;
  }
  fired.forEach((now, i) => {
    if (now) clocks[i] = 0;
  });
  return fired;
}

/** The meadow `rounds` later, from flash to flash. */
export function advance(run: Run, swarm: Swarm, seen: Sights, rounds: number): Run {
  checkSwarm(swarm);
  if (!(Number.isFinite(rounds) && rounds >= 0)) throw new Error("time goes forwards");
  if (run.clocks.length !== swarm.count) throw new Error("another meadow's run");
  const end = run.time + rounds;
  const clocks = [...run.clocks];
  const lit = [...run.lit];
  const flashes = [...run.flashes];
  let { time, together_at, second } = run;
  for (;;) {
    const wait = 1 - clocks.reduce((most, clock) => Math.max(most, clock), 0);
    if (time + wait > end) break;
    time += wait;
    for (let i = 0; i < clocks.length; i += 1) clocks[i] += wait;
    const fired = flash(clocks, swarm, seen);
    let many = 0;
    for (let i = 0; i < fired.length; i += 1) {
      if (!fired[i]) continue;
      lit[i] = time;
      many += 1;
    }
    flashes.push([time, many]);
    if (many === swarm.count) together_at ??= time;
    if (swarm.count === 2 && fired[0]) second = clocks[1];
  }
  return {
    time: end,
    clocks: clocks.map((clock) => clock + end - time),
    lit,
    flashes: flashes.filter(([at]) => at > end - REMEMBERED),
    together_at,
    second,
  };
}

/** Of two fireflies, the second's clock right after the first's flash that comes back unchanged. */
function standoff(push: number, bend: number): number {
  if (bend === 0) return (1 + push) / 2;
  const stretch = Math.exp(bend * push);
  return (stretch + Math.expm1(bend * push) / Math.expm1(bend)) / (1 + stretch);
}

/** Two fireflies: the second's clock right after each flash of the first, until they flash as one (0 or 1). */
export function duel(second: number, swarm: Swarm, rounds: number): number[] {
  const clocks = [second];
  for (let round = 0; round < rounds; round += 1) {
    const first = pushed(1 - clocks[clocks.length - 1], swarm.push, swarm.bend);
    if (first >= 1 - CLOSE) return [...clocks, 0];
    const next = pushed(1 - first, swarm.push, swarm.bend);
    if (next >= 1 - CLOSE) return [...clocks, 1];
    clocks.push(next);
  }
  return clocks;
}

/** The page's numbers for this moment; `parts` is `islands`, which only the reach changes. */
export function figures(run: Run, swarm: Swarm, parts: number): FireflyFigures {
  const last = run.flashes.filter(([time]) => time > run.time - 1).map(([, many]) => many);
  return {
    largest: Math.max(0, ...last) / swarm.count,
    flashes: last.length,
    together_s: run.together_at === null ? null : run.together_at * ROUND_S,
    islands: parts,
    standoff: standoff(swarm.push, swarm.bend),
    growth: Math.exp(2 * swarm.push * swarm.bend),
    early: pushed(EARLY, swarm.push, swarm.bend) - EARLY,
    late: pushed(LATE, swarm.push, swarm.bend) - LATE,
  };
}

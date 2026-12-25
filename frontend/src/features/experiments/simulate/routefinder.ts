/**
 * How the satnav reckons, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/shortest_path.py` — the plan's streets, the search with
 * and without an aim, its figures and the averages over many trips — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the visitor drags start and goal and closes streets by a tap. Every street takes a
 * whole number of half seconds, so the sums are exact and equal routes are settled alike in both
 * languages. There is no route; a change is made in Python first.
 */

export type Method = "even" | "aimed" | "hasty";
export const METHODS: readonly Method[] = ["even", "aimed", "hasty"];

export const COLUMNS = 21;
export const ROWS = 17;
export const BLOCK_M = 500;
export const SLOW_KMH = 30;
export const FAST_KMH: readonly number[] = [30, 50, 80, 120];
export const FAST_ROWS: readonly number[] = [2];
export const FAST_COLUMNS: readonly number[] = [4, 16];
export const RIVER_ROW = 7;
export const BRIDGES: readonly number[] = [4, 11, 16];
export const MOST_CLOSED = 40;
export const TRIPS = 60;
export const SURVEY = {
  crossings: 18_000_000,
  even_looked: 9_326_696,
  even_ms: 2195.08,
  shortcuts_looked: 280,
  shortcuts_ms: 0.11,
};

/** The engine's `Setup`. */
export interface Setup {
  start: number;
  goal: number;
  fast_kmh: number;
  river: boolean;
  method: Method;
  closed: readonly number[];
}

/** The engine's `Search`. */
export interface Search {
  looked: readonly number[];
  route: readonly number[];
  time_s: number;
}

/** The engine's `Trip`. */
export interface Trip {
  looked: number;
  time_s: number;
  length_km: number;
}

/** The engine's `Figures`. */
export interface RouteFigures {
  found: boolean;
  trips: Record<Method, Trip>;
  shortest_km: number;
  hasty_bound: number;
}

const whole = (value: number, below: number) => Number.isInteger(value) && value >= 0 && value < below;

function check(setup: Setup): void {
  const { start, goal, fast_kmh, method, closed } = setup;
  if (!whole(start, COLUMNS * ROWS) || !whole(goal, COLUMNS * ROWS)) {
    throw new Error("start and goal must be crossings of the plan");
  }
  if (start === goal) throw new Error("start and goal must be two crossings");
  if (!FAST_KMH.includes(fast_kmh)) throw new Error("the through roads' speed must be 30, 50, 80 or 120 km/h");
  if (!METHODS.includes(method)) throw new Error(`the search must be one of ${METHODS.join(", ")}`);
  if (closed.length > MOST_CLOSED || !closed.every((s) => whole(s, 2 * COLUMNS * ROWS))) {
    throw new Error(`closed must name at most ${MOST_CLOSED} streets of the plan`);
  }
}

/** The street between two neighbouring crossings, as the engine's `street` numbers it. */
export function street(a: number, b: number): number {
  return 2 * Math.min(a, b) + (Math.abs(a - b) === COLUMNS ? 1 : 0);
}

/** How long a street takes, s; `Infinity` where there is none, or a closed one. */
export function streetS(number: number, setup: Setup): number {
  const cell = Math.floor(number / 2);
  const down = number % 2 === 1;
  const row = Math.floor(cell / COLUMNS);
  const column = cell % COLUMNS;
  const off = down ? row === ROWS - 1 : column === COLUMNS - 1;
  const wet = setup.river && down && row === RIVER_ROW && !BRIDGES.includes(column);
  if (off || wet || setup.closed.includes(number)) return Infinity;
  const fast = down ? FAST_COLUMNS.includes(column) : FAST_ROWS.includes(row);
  return (3.6 * BLOCK_M) / (fast ? setup.fast_kmh : SLOW_KMH);
}

function blocks(a: number, b: number): number {
  const rows = Math.abs(Math.floor(a / COLUMNS) - Math.floor(b / COLUMNS));
  return rows + Math.abs((a % COLUMNS) - (b % COLUMNS));
}

function guessS({ method, fast_kmh }: Setup): number {
  if (method === "even") return 0;
  return (3.6 * BLOCK_M) / (method === "hasty" ? SLOW_KMH : fast_kmh);
}

function neighbours(cell: number): number[] {
  const row = Math.floor(cell / COLUMNS);
  const column = cell % COLUMNS;
  const beside: number[] = [];
  if (row > 0) beside.push(cell - COLUMNS);
  if (column < COLUMNS - 1) beside.push(cell + 1);
  if (row < ROWS - 1) beside.push(cell + COLUMNS);
  if (column > 0) beside.push(cell - 1);
  return beside;
}

/** From the start outwards, always on from the open crossing with the least time so far plus guess. */
export function search(setup: Setup): Search {
  check(setup);
  const { start, goal } = setup;
  const guess = guessS(setup);
  const time = new Map<number, number>([[start, 0]]);
  const came = new Map<number, number>();
  const open = new Set<number>([start]);
  const settled = new Set<number>();

  /** Whether `a` is settled before `b`: less in all, then the goal, then the nearer one, then the first. */
  const before = (a: number, b: number): boolean => {
    const [aheadA, aheadB] = [guess * blocks(a, goal), guess * blocks(b, goal)];
    const [fullA, fullB] = [(time.get(a) ?? 0) + aheadA, (time.get(b) ?? 0) + aheadB];
    if (fullA !== fullB) return fullA < fullB;
    if (a === goal || b === goal) return a === goal;
    return aheadA === aheadB ? a < b : aheadA < aheadB;
  };

  while (open.size > 0 && !settled.has(goal)) {
    let here = -1;
    for (const cell of open) if (here < 0 || before(cell, here)) here = cell;
    open.delete(here);
    settled.add(here);
    if (here === goal) break;
    for (const there of neighbours(here)) {
      const after = (time.get(here) ?? 0) + streetS(street(here, there), setup);
      if (!settled.has(there) && after < (time.get(there) ?? Infinity)) {
        time.set(there, after);
        came.set(there, here);
        open.add(there);
      }
    }
  }
  const looked = [...settled];
  if (!settled.has(goal)) return { looked, route: [], time_s: 0 };
  const route = [goal];
  for (let from = came.get(goal); from !== undefined; from = came.get(from)) route.push(from);
  return { looked, route: route.reverse(), time_s: time.get(goal) ?? 0 };
}

function trip(setup: Setup): Trip {
  const run = search(setup);
  return {
    looked: run.looked.length,
    time_s: run.time_s,
    length_km: (BLOCK_M / 1000) * Math.max(0, run.route.length - 1),
  };
}

/** The three searches side by side, the shortest way and the hasty search's bound. */
export function figures(setup: Setup): RouteFigures {
  const by = (method: Method) => trip({ ...setup, method });
  const trips = { even: by("even"), aimed: by("aimed"), hasty: by("hasty") };
  return {
    found: trips.even.length_km > 0,
    trips,
    shortest_km: trip({ ...setup, method: "aimed", fast_kmh: SLOW_KMH }).length_km,
    hasty_bound: setup.fast_kmh / SLOW_KMH,
  };
}

/** The share of all crossings a search looks at, %, averaged over `TRIPS` trips strewn over the plan. */
export function averagePercent(method: Method, fast_kmh: number): number {
  const cells = COLUMNS * ROWS;
  let looked = 0;
  for (let k = 0; k < TRIPS; k++) {
    const start = (97 * k) % cells;
    const goal = (start + 1 + ((151 * k) % (cells - 1))) % cells;
    looked += search({ start, goal, fast_kmh, river: true, method, closed: [] }).looked.length;
  }
  return (100 * looked) / (TRIPS * cells);
}

/**
 * The calendar in the wood, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/tree_rings.py` — the woods
 * chance grows, their indices, the calendar of those fixed so far, the match at every position and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader slides a wood along the calendar, or lets it slide, and the curves and the numbers follow at once. No time loop.
 * Not ported: the page's start, which comes with the defaults. A change to the model is made in Python first.
 */

export const WOODS = 5;
export const LAST_YEAR = 2025;
export const RINGS: readonly [number, number] = [60, 160];
export const OVERLAP: readonly [number, number] = [30, 100];
export const SHARE_PCT: readonly [number, number] = [0, 90];
export const SEED: readonly [number, number] = [1, 999];
export const REACH = 20;
const LEAST = 30;
export const EDGE = 2;
export const NOTABLE_T = 3.5;
const OLD_MM = 0.8;
const YOUNG_MM = 2.2;
const FADES_YEARS = 50;
const SCATTER = 0.3;
const SPREAD = Math.sqrt(1.45);
const STEPS = 400;

/** The engine's `Setup`: a wood's rings, the years it shares with the one before, the weather's share, per cent, and the seed. */
export interface Setup {
  rings: number;
  overlap: number;
  share_pct: number;
  seed: number;
}

/** The engine's `Match`: the wood in hand at one position, `lag` years before the living tree's last ring. */
export interface Match {
  lag: number;
  compared: number;
  r: number;
  t: number;
}

/** The engine's `RingFigures`. */
export interface RingFigures {
  match: Match;
  best: Match;
  positions: number;
  chance_one: number;
  chance_any: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds = { rings: RINGS, overlap: OVERLAP, share_pct: SHARE_PCT, seed: SEED };
  for (const name of ["rings", "overlap", "share_pct", "seed"] as const) {
    const [low, high] = bounds[name];
    if (!Number.isInteger(s[name])) throw new Error(`${name} must be a whole number`);
    if (s[name] < low || s[name] > high) throw new Error(`${name} must be ${low} to ${high}`);
  }
  if (s.overlap > s.rings - REACH) throw new Error("overlap must be 20 or more below rings");
}

/** Normally distributed numbers from the site's generator, mulberry32, by Box and Muller's way. */
function normals(seed: number): () => number {
  let state = seed;
  const draw = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => {
    const far = Math.sqrt(-2 * Math.log(1 - draw()));
    return far * Math.cos(2 * Math.PI * draw());
  };
}

/** How many years before the living tree's last ring the wood's last ring grew. */
export const trueLag = (s: Setup, wood: number) => wood * (s.rings - s.overlap);

/** Every wood's ring widths, mm, counted from its last ring inwards. */
export function grow(s: Setup): number[][] {
  checkSetup(s);
  const normal = normals(s.seed);
  const weather = Array.from({ length: trueLag(s, WOODS - 1) + s.rings }, () => normal());
  const common = Math.sqrt(s.share_pct / 100);
  const own = Math.sqrt(1 - s.share_pct / 100);
  return Array.from({ length: WOODS }, (_, wood) =>
    Array.from({ length: s.rings }, (__, ring) => {
      const aged = OLD_MM + YOUNG_MM * Math.exp(-(s.rings - 1 - ring) / FADES_YEARS);
      return aged * Math.exp(SCATTER * (common * weather[trueLag(s, wood) + ring] + own * normal()));
    }),
  );
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Each width as the logarithm of its percentage of the mean of the five around it; the first is the third ring's. */
export function indices(widths: readonly number[]): number[] {
  return widths
    .slice(EDGE, widths.length - EDGE)
    .map((width, i) => Math.log((500 * width) / sum(widths.slice(i, i + 2 * EDGE + 1))));
}

/** How many years the calendar of the woods fixed so far has. */
export const reach = (s: Setup, placed: readonly number[]) => Math.max(...placed) + s.rings;

/** The engine's `_checked`: the living tree at naught, each next wood within the calendar before it. */
function checkPlaced(s: Setup, placed: readonly number[]): void {
  if (placed.length < 1 || placed.length > WOODS || placed[0] !== 0) {
    throw new Error("placed must begin with the living tree at 0 and hold 1 to 5 woods");
  }
  for (let wood = 1; wood < placed.length; wood += 1) {
    if (!(placed[wood] >= 0 && placed[wood] <= reach(s, placed.slice(0, wood)) - LEAST)) {
      throw new Error("every wood must overlap the calendar by 30 years or more");
    }
  }
}

/** The mean index of the woods fixed so far, year by year from the third-last ring of the living tree back. */
export function calendar(s: Setup, placed: readonly number[]): number[] {
  const woods = grow(s);
  checkPlaced(s, placed);
  const held: number[][] = Array.from({ length: reach(s, placed) - 2 * EDGE }, () => []);
  placed.forEach((lag, wood) => indices(woods[wood]).forEach((index, i) => held[lag + i].push(index)));
  return held.map((year) => sum(year) / year.length);
}

function correlation(xs: readonly number[], ys: readonly number[]): number {
  const xMean = sum(xs) / xs.length;
  const yMean = sum(ys) / ys.length;
  const both = sum(xs.map((x, i) => (x - xMean) * (ys[i] - yMean)));
  return both / Math.sqrt(sum(xs.map((x) => (x - xMean) ** 2)) * sum(ys.map((y) => (y - yMean) ** 2)));
}

/** The next wood at every position along the calendar of those fixed so far, the latest first. */
export function scan(s: Setup, placed: readonly number[]): Match[] {
  const held = calendar(s, placed);
  if (placed.length === WOODS) throw new Error("every wood is fixed");
  const wood = indices(grow(s)[placed.length]);
  return Array.from({ length: reach(s, placed) - LEAST + 1 }, (_, lag) => {
    const beside = held.slice(lag, lag + wood.length);
    const r = correlation(beside, wood.slice(0, beside.length));
    return { lag, compared: beside.length, r, t: (r * Math.sqrt(beside.length - 2)) / Math.sqrt(1 - r * r) };
  });
}

/** How often Student's t is `t` or more: with `t = √ν·tan θ` its density goes as `cos^(ν−1) θ`. */
function tail(t: number, freedom: number): number {
  const area = (low: number, high: number) => {
    const step = (high - low) / STEPS;
    let total = Math.cos(low) ** (freedom - 1) + Math.cos(high) ** (freedom - 1);
    for (let k = 1; k < STEPS; k += 1) total += (k % 2 ? 4 : 2) * Math.cos(low + k * step) ** (freedom - 1);
    return (total * step) / 3;
  };
  const beyond = area(Math.atan(Math.abs(t) / Math.sqrt(freedom)), Math.PI / 2) / area(0, Math.PI / 2) / 2;
  return t >= 0 ? beyond : 1 - beyond;
}

/** How often at least one of so many independent tries comes in, each with the chance `p`. */
const anyOf = (p: number, tries: number) => -Math.expm1(tries * Math.log1p(-p));

/** The page's numbers for the next wood at `lag`, from all its positions (`scan`): the engine's `figures`, which scans itself. */
export function figures(found: readonly Match[], lag: number): RingFigures {
  if (!Number.isInteger(lag) || lag < 0 || lag >= found.length) {
    throw new Error("lag must be a whole number within the positions tried");
  }
  const match = found[lag];
  const one = tail(match.t / SPREAD, match.compared - 2);
  return {
    match,
    best: found.reduce((best, next) => (next.t > best.t ? next : best)),
    positions: found.length,
    chance_one: one,
    chance_any: anyOf(one, found.length),
  };
}

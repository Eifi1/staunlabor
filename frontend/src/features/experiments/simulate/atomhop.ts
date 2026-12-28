/**
 * Atoms that wander through solid metal, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/vacancy_diffusion.py`: how
 * fast gold and lead diffuse in lead, how deep they get, how often a lead atom hops, and the picture's atoms hop by hop; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the rods follow the sliders at once and the atoms hop with the clock. A change to the model is made in Python first.
 */

const R_CAL = 8.314462618 / 4.184;
const ZERO_C_K = 273.15;
const YEAR_S = 365.25 * 86400;
const GOLD: readonly [number, number] = [5.2e-3, 9230];
const LEAD: readonly [number, number] = [0.281, 24210];
const NEIGHBOUR_CM = 494.99e-10 / Math.sqrt(2);
const CORRELATION = 0.7815;
const CUTS_MM = [0, 0.75, 3.05, 5.35, 7.65] as const;

export const CELSIUS: readonly [number, number] = [0, 320];
export const YEARS: readonly [number, number] = [0.01, 100];

export const COLUMNS = 14;
export const ROWS = 8;
export const MOST_HOPS = 2400;
const GOLD_ATOMS = ROWS - 1;
export const MOST_SEED = 4294967295;
/** Mulberry32's step. */
const STEP = 0x6d2b79f5;
/** From here on `erfc` is reckoned by its continued fraction: one minus the series would lose the digits of a small rest. */
const TAIL_FROM = 2;

/** What hops in the picture: lead into the empty place, or gold from gap to gap. */
export type Way = "lead" | "gold";

/** The engine's `Setup`. */
export interface Setup {
  way: Way;
  celsius: number;
  years: number;
  seed: number;
}

/** The engine's `HopFigures`. */
export interface HopFigures {
  gold_cm2_s: number;
  lead_cm2_s: number;
  ratio: number;
  gold_mm: number;
  lead_mm: number;
  wait_s: number;
  gold_to_mm_s: number;
  layers: number[];
}

/** The engine's `Picture`: places and gaps counted row by row. */
export interface Picture {
  marked: number[];
  hole: number | null;
  last: [number, number] | null;
  far: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.way !== "lead" && s.way !== "gold") throw new Error("what hops is lead or gold");
  const bounds: [string, number, readonly [number, number]][] = [
    ["the temperature, °C,", s.celsius, CELSIUS],
    ["the time, years,", s.years, YEARS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
  if (!(Number.isInteger(s.seed) && s.seed >= 0 && s.seed <= MOST_SEED)) {
    throw new Error(`the draw is a whole number from 0 to ${MOST_SEED}`);
  }
}

const rate = ([most, energy]: readonly [number, number], celsius: number) =>
  most * Math.exp(-energy / (R_CAL * (celsius + ZERO_C_K)));

/** The complementary error function, which the browser lacks: Python's `math.erfc` to some fifteen digits, a tiny rest's too. */
function erfc(z: number): number {
  if (z > TAIL_FROM) {
    let below = z;
    for (let k = 60; k > 0; k -= 1) below = z + k / 2 / below;
    return Math.exp(-z * z) / Math.sqrt(Math.PI) / below;
  }
  let term = z;
  let total = z;
  let n = 0;
  while (term > 1e-17 * total) {
    n += 1;
    term *= (2 * z * z) / (2 * n + 1);
    total += term;
  }
  return 1 - (2 / Math.sqrt(Math.PI)) * Math.exp(-z * z) * total;
}

const under = (z: number) => z * erfc(z) - Math.exp(-z * z) / Math.sqrt(Math.PI);

export function share(xMm: number, depthMm: number): number {
  if (!(xMm >= 0 && depthMm > 0)) {
    throw new Error("a place in the lead is naught or more from the contact, the depth more than naught");
  }
  return erfc(xMm / depthMm);
}

export function figures(s: Setup): HopFigures {
  checkSetup(s);
  const gold = rate(GOLD, s.celsius);
  const lead = rate(LEAD, s.celsius);
  const seconds = s.years * YEAR_S;
  const goldMm = 20 * Math.sqrt(gold * seconds);
  const means = CUTS_MM.slice(1).map((end, i) => {
    const start = CUTS_MM[i];
    return (goldMm * (under(end / goldMm) - under(start / goldMm))) / (end - start);
  });
  return {
    gold_cm2_s: gold,
    lead_cm2_s: lead,
    ratio: gold / lead,
    gold_mm: goldMm,
    lead_mm: 20 * Math.sqrt(lead * seconds),
    wait_s: (CORRELATION * NEIGHBOUR_CM ** 2) / (6 * lead),
    gold_to_mm_s: 0.01 / (4 * gold),
    layers: means.map((mean) => mean / means[0]),
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The places left, right, above and below. */
function beside(place: number, columns: number, rows: number): number[] {
  const column = place % columns;
  const row = Math.floor(place / columns);
  const near: number[] = [];
  if (column > 0) near.push(place - 1);
  if (column < columns - 1) near.push(place + 1);
  if (row > 0) near.push(place - columns);
  if (row < rows - 1) near.push(place + columns);
  return near;
}

const sorted = (places: Iterable<number>) => [...places].sort((a, b) => a - b);

function leadPicture(seed: number, hops: number): Picture {
  const places = Array.from({ length: COLUMNS * ROWS }, (_, place) => place);
  const marked = new Set(places.filter((place) => place % COLUMNS < COLUMNS / 2));
  let hole = (ROWS / 2) * COLUMNS + COLUMNS / 2;
  let last: Picture["last"] = null;
  for (let hop = 0; hop < hops; hop += 1) {
    const near = beside(hole, COLUMNS, ROWS);
    const mover = near[Math.floor(draw(seed, hop) * near.length)];
    if (marked.delete(mover)) marked.add(hole);
    last = [mover, hole];
    hole = mover;
  }
  return {
    marked: sorted(marked),
    hole,
    last,
    far: [...marked].filter((place) => place % COLUMNS >= COLUMNS / 2).length,
  };
}

function goldPicture(seed: number, hops: number): Picture {
  const columns = COLUMNS - 1;
  const atoms = Array.from({ length: GOLD_ATOMS }, (_, row) => row * columns);
  let last: Picture["last"] = null;
  for (let hop = 0; hop < hops; hop += 1) {
    const one = Math.floor(draw(seed, 2 * hop) * GOLD_ATOMS);
    const free = beside(atoms[one], columns, ROWS - 1).filter((gap) => !atoms.includes(gap));
    last = null;
    if (free.length > 0) {
      const to = free[Math.floor(draw(seed, 2 * hop + 1) * free.length)];
      last = [atoms[one], to];
      atoms[one] = to;
    }
  }
  return { marked: sorted(atoms), hole: null, last, far: Math.max(...atoms.map((gap) => gap % columns)) + 1 };
}

export function picture(way: Way, seed: number, hops: number): Picture {
  if (!(Number.isInteger(hops) && hops >= 0 && hops <= MOST_HOPS)) {
    throw new Error(`the picture has 0 to ${MOST_HOPS} hops`);
  }
  return way === "gold" ? goldPicture(seed, hops) : leadPicture(seed, hops);
}

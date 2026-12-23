/**
 * The black pen drawn apart by water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/paper_chromatography.py` — the water's
 * height by the root of the time, each dye's share of time in it, its spot after
 * a chance walk, how well two neighbours are apart, and the molecules drawn by
 * lot — held to it by `simulate.test.ts`.
 *
 * Why here: the page lets the water climb and moves its sliders frame by frame,
 * and walks every molecule drawn anew at each. There is no route; a change is made
 * in Python first.
 */

/** The strip above the water, and the stroke's height on it, in mm. */
export const PAPER_MM = 160;
export const START_MM = 15;
/** The paper's flow rate: so many mm in so many minutes. */
const FLOW_MM = 130;
const FLOW_MIN = 30;
/** Each dye's share of time in the water on the page's paper: invented. */
const DYES = { blue: 0.7, red: 0.5, yellow: 0.3, turquoise: 0.8, violet: 0.6, orange: 0.35 } as const;
export type Dye = keyof typeof DYES;
export type Pen = "black" | "other" | "green" | "red";
/** What each pen is mixed of, the farthest travelled first: invented. */
export const PENS: Record<Pen, readonly Dye[]> = {
  black: ["blue", "red", "yellow"],
  other: ["turquoise", "violet", "orange"],
  green: ["blue", "yellow"],
  red: ["red"],
};
/** The bounds: minutes, the factor on the hold, a piece and the stroke in mm. */
export const TIME = [0, 40] as const;
export const HOLD = [0.1, 10] as const;
export const STEP = [0.2, 2] as const;
export const STROKE = [0, 10] as const;
/** From this resolution on two dyes count as apart. */
export const APART = 1.5;
/** How many molecules of each dye are drawn by lot. */
const MOLECULES = 150;
/** Seeds between one dye's first molecule and the next dye's. */
const LANE = 1000;

/** The pen, the minutes in the water, how hard the paper holds, a piece's length
 *  and the stroke's width. */
export interface Strip {
  pen: Pen;
  time_min: number;
  hold: number;
  step_mm: number;
  stroke_mm: number;
}

/** One dye on the strip, measured from the stroke. */
export interface Spot {
  dye: Dye;
  /** Its share of time in the water. */
  rf: number;
  /** Where its middle is, and how wide it is (four standard deviations), in mm. */
  way_mm: number;
  width_mm: number;
}

/** What the page shows of a strip. */
export interface StripFigures {
  front_mm: number;
  way_mm: number;
  pieces: number;
  spots: Spot[];
  /** The two neighbours least apart; null for a single dye. */
  gap_mm: number | null;
  width_mm: number | null;
  resolution: number | null;
  astray: number | null;
  /** The water's way past the stroke, and the minutes, until all are apart. */
  apart_mm: number | null;
  apart_min: number | null;
}

function within(value: number, [low, high]: readonly [number, number], what: string): void {
  if (!(low <= value && value <= high)) throw new Error(what);
}

function check(s: Strip): void {
  if (!(s.pen in PENS)) throw new Error("the pen is one of the page's");
  within(s.time_min, TIME, "the strip stands 0 to 40 minutes in the water");
  within(s.hold, HOLD, "the paper's hold is 0.1 to 10 times the page's");
  within(s.step_mm, STEP, "a piece of way is 0.2 to 2 mm");
  within(s.stroke_mm, STROKE, "the stroke is 0 to 10 mm wide");
}

/** How high the water stands in the paper: √(W·t). */
const frontMm = (timeMin: number) => FLOW_MM * Math.sqrt(timeMin / FLOW_MIN);

/** When the water is that high. */
const minutesTo = (heightMm: number) => FLOW_MIN * (heightMm / FLOW_MM) ** 2;

/** 1/(1 + k) with the dye's k = (1 − rf)/rf times `hold`. */
const retardation = (rf: number, hold: number) => 1 / (1 + (hold * (1 - rf)) / rf);

/** A dye after the water has gone `wayMm` past the stroke: the stroke's variance and the chance walk's. */
function spot(dye: Dye, wayMm: number, s: Strip): Spot {
  const rf = retardation(DYES[dye], s.hold);
  const sigma = Math.sqrt((s.stroke_mm / 4) ** 2 + s.step_mm * wayMm * rf * (1 - rf));
  return { dye, rf, way_mm: rf * wayMm, width_mm: 4 * sigma };
}

interface Pair {
  gap: number;
  width: number;
  rs: number;
}

/** Two neighbours' distance, mean width and resolution, the one over the other. */
export function pair(first: Dye, second: Dye, wayMm: number, s: Strip): Pair {
  const a = spot(first, wayMm, s);
  const b = spot(second, wayMm, s);
  const gap = a.way_mm - b.way_mm;
  const rs = gap === 0 ? 0 : (2 * gap) / (a.width_mm + b.width_mm);
  return { gap, width: (a.width_mm + b.width_mm) / 2, rs };
}

/** The share of a bell curve more than 2·Rs standard deviations to one side, by Simpson's rule. */
function astrayOf(rs: number): number {
  const z = Math.min(2 * rs, 8);
  const h = z / 200;
  let total = 1 + Math.exp((-z * z) / 2);
  for (let i = 1; i < 200; i++) {
    const x = i * h;
    total += (i % 2 ? 4 : 2) * Math.exp((-x * x) / 2);
  }
  return Math.max(0, 0.5 - (total * h) / 3 / Math.sqrt(2 * Math.PI));
}

/** The way of the water at which two neighbours reach `APART`, by halving. */
function apartAt(first: Dye, second: Dye, s: Strip): number {
  let low = 0;
  let high = 1;
  while (pair(first, second, high, s).rs < APART) high *= 2;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (pair(first, second, middle, s).rs < APART) low = middle;
    else high = middle;
  }
  return high;
}

/** The water, the spots and how well the two closest are apart. */
export function figures(s: Strip): StripFigures {
  check(s);
  const front = frontMm(s.time_min);
  const way = Math.max(0, front - START_MM);
  const dyes: readonly Dye[] = PENS[s.pen];
  const water = {
    front_mm: front,
    way_mm: way,
    pieces: way / s.step_mm,
    spots: dyes.map((dye) => spot(dye, way, s)),
  };
  if (dyes.length < 2) {
    return { ...water, gap_mm: null, width_mm: null, resolution: null, astray: null, apart_mm: null, apart_min: null };
  }
  const neighbours = dyes.slice(1).map((dye, i) => [dyes[i], dye] as const);
  const closest = neighbours.map(([a, b]) => pair(a, b, way, s)).reduce((least, p) => (p.rs < least.rs ? p : least));
  const apart = Math.max(...neighbours.map(([a, b]) => apartAt(a, b, s)));
  return {
    ...water,
    gap_mm: closest.gap,
    width_mm: closest.width,
    resolution: closest.rs,
    astray: astrayOf(closest.rs),
    apart_mm: apart,
    apart_min: minutesTo(START_MM + apart),
  };
}

/** Mulberry32 from `seed`: a function that gives the next draw in [0, 1). */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The molecules of the pen's dye number `lane`, each walked by lot over the whole
 *  pieces the water has gone: `[up, across]`, mm from the stroke's middle and a place
 *  across from 0 to 1. A longer way continues the shorter one. */
export function drawn(s: Strip, lane: number, seed: number): [number, number][] {
  if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32) throw new Error("a seed is a whole number of 32 bits");
  check(s);
  const rf = retardation(DYES[PENS[s.pen][lane]], s.hold);
  const pieces = Math.floor(Math.max(0, frontMm(s.time_min) - START_MM) / s.step_mm + 1e-9);
  return Array.from({ length: MOLECULES }, (_, m) => {
    const draw = draws(seed + LANE * lane + m);
    const across = draw();
    const inside = Math.sqrt(-2 * Math.log(1 - draw())) * Math.cos(2 * Math.PI * draw());
    let rides = 0;
    for (let i = 0; i < pieces; i++) if (draw() < rf) rides += 1;
    return [(s.stroke_mm / 4) * inside + s.step_mm * rides, across];
  });
}

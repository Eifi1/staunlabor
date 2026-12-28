/**
 * The machine that writes, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cam_writer.py` — the page's
 * words, the hand's way and the pen's lift, the three rims a round file cuts from it, the places of the round tips on them, what is
 * written, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader writes his own word and moves the sliders, and the discs and the writing follow at once. A change to the model
 * is made in Python first.
 */

export const PLACES = 600;
const LEVER = 3.0;
const LIFT_MM = 4.0;
export const TOUCH_MM = 1.0;
const RAMP = 0.25;
export const PAPER_MM = [60.0, 40.0] as const;
export const MOST_POINTS = 1500;
export const SHORTEST_MM = 5.0;
const ARC_PIECES = 24;
export const SHAPES = ["hi", "a", "w"] as const;

export type Shape = (typeof SHAPES)[number];
export type Point = readonly [number, number];
export type Strokes = readonly (readonly Point[])[];

/** The engine's `Machine`: the lowest place of the tip's middle over the axle, mm; how round the tip is, mm; the pieces a turn. */
export interface Machine {
  base_mm: number;
  tip_mm: number;
  pieces: number;
}

/** The engine's `Place`: the hand at one moment, mm, and how far the third disc raises its tip, mm. */
export interface Place {
  x: number;
  y: number;
  lift: number;
}

/** The engine's `Disc`: where the tip's middle should be, the rim, and where the tip's middle is, mm from the axle. */
export interface Disc {
  meant: readonly number[];
  rim: readonly number[];
  felt: readonly number[];
}

/** The engine's `Work`: a piece of writing on its three discs, and what they make of it. */
export interface Work {
  meant: readonly Place[];
  written: readonly Place[];
  discs: readonly [Disc, Disc, Disc];
  way_mm: number;
}

/** The engine's `WriterFigures`. */
export interface WriterFigures {
  furthest_mm: number;
  dragged: number;
  steepest_deg: number;
  largest_mm: number;
  room_mm: number;
  way_mm: number;
}

/** A straight piece of the whole way: from, to, through the air or on the paper, its length. */
interface Leg {
  from: Point;
  to: Point;
  air: boolean;
  length: number;
}

const within = (v: number, lowest: number, highest: number) => Number.isFinite(v) && v >= lowest && v <= highest;

/** The engine's `Machine.__post_init__`: the same bounds, the same refusals. */
function checkMachine(m: Machine): void {
  if (!within(m.base_mm, 15, 60)) throw new Error("base_mm must be 15 to 60");
  if (!within(m.tip_mm, 0.2, 2)) throw new Error("tip_mm must be 0.2 to 2");
  if (!Number.isInteger(m.pieces) || !within(m.pieces, 1, 40)) {
    throw new Error("pieces must be a whole number from 1 to 40");
  }
}

function arc([x, y]: Point, radius: number, startDeg: number, endDeg: number): Point[] {
  const turn = (endDeg - startDeg) / ARC_PIECES;
  return Array.from({ length: ARC_PIECES + 1 }, (_, k) => {
    const a = ((startDeg + k * turn) * Math.PI) / 180;
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)] as const;
  });
}

export function word(shape: Shape): Strokes {
  if (shape === "hi") {
    return [
      [[2, 30], [2, 0], ...arc([9, 11], 7, 180, 0), [16, 0]],
      [
        [25, 18],
        [25, 0],
      ],
      [
        [25, 25],
        [25, 26],
      ],
    ];
  }
  if (shape === "a") return [[...arc([13, 12], 10, 45, 360), [23, 22], ...arc([27, 5], 4, 180, 300)]];
  if (shape === "w") {
    return [
      [
        [0, 15],
        [8, 0],
        [16, 15],
        [24, 0],
        [32, 15],
      ],
    ];
  }
  throw new Error(`the words are ${SHAPES.join(", ")}`);
}

function legsOf(strokes: Strokes): Leg[] {
  const points = strokes.flat();
  if (strokes.some((stroke) => stroke.length === 0) || !within(points.length, 2, MOST_POINTS)) {
    throw new Error(`the strokes have 2 to ${MOST_POINTS} points, none is empty`);
  }
  if (!points.every(([x, y]) => within(x, 0, PAPER_MM[0]) && within(y, 0, PAPER_MM[1]))) {
    throw new Error("the points lie on the paper");
  }
  const leg = (from: Point, to: Point, air: boolean): Leg => ({
    from,
    to,
    air,
    length: Math.hypot(to[0] - from[0], to[1] - from[1]),
  });
  const legs = strokes
    .flatMap((stroke, k) => [
      ...stroke.slice(1).map((to, i) => leg(stroke[i], to, false)),
      leg(stroke[stroke.length - 1], strokes[(k + 1) % strokes.length][0], true),
    ])
    .filter(({ length }) => length > 0);
  if (legs.reduce((sum, { length }) => sum + length, 0) < SHORTEST_MM) {
    throw new Error(`the way is at least ${SHORTEST_MM} mm long`);
  }
  return legs;
}

function way(strokes: Strokes): { places: Place[]; whole: number } {
  const legs = legsOf(strokes);
  const whole = legs.reduce((sum, { length }) => sum + length, 0);
  const places: Place[] = [];
  let at = 0;
  let before = 0;
  for (let j = 0; j < PLACES; j++) {
    const gone = (whole * j) / PLACES;
    while (at < legs.length - 1 && before + legs[at].length <= gone) {
      before += legs[at].length;
      at += 1;
    }
    const { from, to, air, length } = legs[at];
    const u = (gone - before) / length;
    places.push({
      x: from[0] + u * (to[0] - from[0]),
      y: from[1] + u * (to[1] - from[1]),
      lift: air ? LIFT_MM * Math.min(1, u / RAMP, (1 - u) / RAMP) : 0,
    });
  }
  return { places, whole };
}

const stepOf = (m: Machine) => (2 * Math.PI) / (m.pieces * PLACES);

/** The engine's `_touching`: a circle as round as the tip against the points `radii`, from inside (the file) or outside (the tip). */
function touching(m: Machine, radii: readonly number[], file: boolean): number[] {
  const step = stepOf(m);
  const reach = Math.trunc(Math.asin(m.tip_mm / Math.min(...radii)) / step);
  const turns = Array.from({ length: 2 * reach + 1 }, (_, i) => {
    const k = i - reach;
    // One whole number of rounds added, so that the place never falls below naught.
    return { k: k + PLACES * Math.ceil(reach / PLACES), c: Math.cos(k * step), s: Math.sin(k * step) };
  });
  return radii.map((_, j) => {
    let best = file ? Infinity : 0;
    for (const { k, c, s } of turns) {
      const r = radii[(j + k) % PLACES];
      const left = m.tip_mm ** 2 - (r * s) ** 2;
      if (left < 0) continue;
      best = file ? Math.min(best, r * c - Math.sqrt(left)) : Math.max(best, r * c + Math.sqrt(left));
    }
    return best;
  });
}

const discOf = (m: Machine, rises: readonly number[]): Disc => {
  const meant = rises.map((s) => m.base_mm + s);
  const rim = touching(m, meant, true);
  return { meant, rim, felt: touching(m, rim, false) };
};

export function work(strokes: Strokes, m: Machine): Work {
  checkMachine(m);
  const { places: meant, whole } = way(strokes);
  const left = Math.min(...meant.map(({ x }) => x));
  const low = Math.min(...meant.map(({ y }) => y));
  const across = discOf(
    m,
    meant.map(({ x }) => (x - left) / LEVER),
  );
  const up = discOf(
    m,
    meant.map(({ y }) => (y - low) / LEVER),
  );
  const lift = discOf(
    m,
    meant.map((p) => p.lift),
  );
  const written = across.felt.map((x, j) => ({
    x: left + LEVER * (x - m.base_mm),
    y: low + LEVER * (up.felt[j] - m.base_mm),
    lift: lift.felt[j] - m.base_mm,
  }));
  return { meant, written, discs: [across, up, lift], way_mm: whole };
}

function steepness(m: Machine, radii: readonly number[]): number {
  const step = stepOf(m);
  return Math.max(
    ...radii.map((a, j) => {
      const b = radii[(j + 1) % PLACES];
      return Math.abs(b - a) / (Math.min(a, b) * step);
    }),
  );
}

export function figures(m: Machine, w: Work): WriterFigures {
  const pairs = w.meant.map((p, j) => ({ p, q: w.written[j] }));
  const air = pairs.filter(({ p }) => p.lift > TOUCH_MM);
  const down = pairs.filter(({ p }) => p.lift <= TOUCH_MM);
  return {
    furthest_mm: Math.max(...down.map(({ p, q }) => Math.hypot(q.x - p.x, q.y - p.y))),
    dragged: air.length > 0 ? air.filter(({ q }) => q.lift <= TOUCH_MM).length / air.length : 0,
    steepest_deg: (Math.atan(Math.max(...w.discs.map(({ meant }) => steepness(m, meant)))) * 180) / Math.PI,
    largest_mm: Math.max(...w.discs.map(({ meant }) => Math.max(...meant))),
    room_mm: (2 * Math.PI * m.base_mm) / m.pieces,
    way_mm: w.way_mm,
  };
}

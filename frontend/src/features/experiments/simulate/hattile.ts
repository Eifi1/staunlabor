/**
 * The hat that never repeats, in the browser: a port of
 * `backend/staunlabor/domain/experiments/einstein_hat.py` — the hat's corners
 * and kites as whole-number points of the kite grid, the floor grown from the
 * cluster H step by step, its hats counted plain and mirrored, and a copy
 * moved over it, counted hat on hat — held to it by `simulate.test.ts`.
 *
 * Why here: the copy follows a finger, and up to 7921 hats are looked up at
 * every place. So the one difference from the engine is how a point is looked
 * up: here it is packed into one number (`key`), and a move adds one number to
 * all of them. There is no route; a change is made in Python first.
 */

/** A corner of the grid, `x + y·ζ`, `ζ = e^(iπ/3)`; the length 1 is the hat's short side. */
export type Point = readonly [number, number];
/** Where a hat lies: turns by 60°, mirrored (1) or not (0) before that, and moved by `x` and `y`. */
export type Place = readonly [number, number, number, number];
type Kind = "H" | "T" | "P" | "F";

/** The hat's thirteen corners, in order round it. */
export const OUTLINE: readonly Point[] = [
  [0, 0],
  [-1, -1],
  [0, -2],
  [2, -2],
  [2, -1],
  [4, -2],
  [5, -1],
  [4, 0],
  [3, 0],
  [2, 2],
  [0, 3],
  [0, 2],
  [-1, 2],
];
/** One grid point inside each of the hat's eight kites, and in no other kite. */
export const KITES: readonly Point[] = [
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 2],
  [2, 1],
  [3, -1],
  [4, -1],
];

/** The hats of the four clusters the growth starts from. */
export const CLUSTERS: Readonly<Record<Kind, readonly Place[]>> = {
  H: [
    [0, 0, 0, 0],
    [0, 0, -6, 6],
    [4, 0, -4, 2],
    [4, 1, -2, 4],
  ],
  T: [[0, 0, 0, 0]],
  P: [
    [0, 0, 0, 0],
    [5, 0, -4, 2],
  ],
  F: [
    [0, 0, 0, 0],
    [5, 0, -4, 2],
  ],
};
/** What each cluster is joined of at every step, the first part the one the others are placed by. */
export const PARTS: Readonly<Record<Kind, string>> = { H: "HHHTPFPFPF", T: "H", P: "FHPHF", F: "FHPHFF" };
/** Where the parts lie, step by step: turns by 60°, `x` and `y`. */
export const PLACES: readonly Readonly<Record<Kind, readonly (readonly [number, number, number])[]>>[] = [
  {
    H: [
      [0, 0, 0],
      [0, -8, 10],
      [4, -14, 4],
      [5, -10, 8],
      [0, -8, -2],
      [0, 2, -4],
      [2, 0, 6],
      [2, -8, 16],
      [1, -16, 14],
      [4, -18, 6],
    ],
    T: [[0, 0, 0]],
    P: [
      [0, 0, 0],
      [0, -2, 4],
      [2, -2, 10],
      [1, 2, 14],
      [3, -4, 20],
    ],
    F: [
      [0, 0, 0],
      [0, -2, 4],
      [2, -2, 10],
      [1, 2, 14],
      [1, 6, 12],
      [3, -4, 20],
    ],
  },
  {
    H: [
      [0, 0, 0],
      [0, -18, 24],
      [4, -38, 10],
      [5, -22, 14],
      [5, -30, -6],
      [5, -6, -12],
      [1, 8, 8],
      [1, -10, 32],
      [0, -40, 26],
      [3, -50, 28],
    ],
    T: [[0, 0, 0]],
    P: [
      [0, 0, 0],
      [1, -12, 18],
      [2, -20, 34],
      [2, -40, 56],
      [3, -56, 64],
    ],
    F: [
      [0, 0, 0],
      [1, -12, 18],
      [2, -20, 34],
      [2, -40, 56],
      [1, -22, 50],
      [3, -56, 64],
    ],
  },
  {
    H: [
      [0, 0, 0],
      [0, -46, 62],
      [4, -100, 26],
      [5, -56, 34],
      [4, -90, -6],
      [4, -28, -22],
      [0, 22, 10],
      [0, -24, 72],
      [5, -114, 66],
      [2, -122, 76],
    ],
    T: [[0, 0, 0]],
    P: [
      [0, 0, 0],
      [2, -50, 28],
      [2, -82, 50],
      [3, -150, 54],
      [3, -172, 44],
    ],
    F: [
      [0, 0, 0],
      [2, -50, 28],
      [2, -82, 50],
      [3, -150, 54],
      [1, -122, 76],
      [3, -172, 44],
    ],
  },
  {
    H: [
      [0, 0, 0],
      [0, -120, 162],
      [4, -262, 68],
      [5, -146, 88],
      [3, -238, -4],
      [3, -76, -46],
      [5, 48, 24],
      [5, -72, 186],
      [4, -310, 182],
      [1, -308, 190],
    ],
    T: [[0, 0, 0]],
    P: [
      [0, 0, 0],
      [3, -76, -46],
      [2, -124, -70],
      [4, -144, -240],
      [3, -120, -312],
    ],
    F: [
      [0, 0, 0],
      [3, -76, -46],
      [2, -124, -70],
      [4, -144, -240],
      [1, -190, -118],
      [3, -120, -312],
    ],
  },
];
/** The most steps: 7921 hats. */
export const MOST_STEPS = PLACES.length;

/** The copy's farthest moves either way: columns, 3 apart, and rows, 2√3 apart, in the hat's short sides. */
export const MOST_COLUMNS = 40;
export const MOST_ROWS = 40;

function checkWhole(name: string, value: number, lowest: number, highest: number): void {
  if (!Number.isInteger(value) || value < lowest || value > highest)
    throw new Error(`the ${name} are a whole number from ${lowest} to ${highest}`);
}

function turned([x, y]: Point, turns: number): Point {
  let [a, b] = [x, y];
  for (let i = 0; i < turns % 6; i++) [a, b] = [-b, a + b];
  return [a, b];
}

/** The hat's own point `p` where the hat lies at `place`. */
export function moved([turns, mirrored, x, y]: Place, p: Point): Point {
  const [a, b] = turned(mirrored ? [p[0] + p[1], -p[1]] : p, turns);
  return [a + x, b + y];
}

const clusters = new Map<string, readonly Place[]>();

function cluster(kind: Kind, steps: number): readonly Place[] {
  if (steps === 0) return CLUSTERS[kind];
  const name = `${kind}${steps}`;
  const known = clusters.get(name);
  if (known) return known;
  const out: Place[] = [];
  PLACES[steps - 1][kind].forEach(([turns, x, y], i) => {
    for (const [own, mirrored, px, py] of cluster(PARTS[kind][i] as Kind, steps - 1)) {
      const [a, b] = turned([px, py], turns);
      out.push([(turns + own) % 6, mirrored, a + x, b + y]);
    }
  });
  clusters.set(name, out);
  return out;
}

/** The floor after `steps` steps: the cluster H, grown. The hats of the step before come first, unmoved. */
export function patch(steps: number): readonly Place[] {
  checkWhole("steps", steps, 0, MOST_STEPS);
  return cluster("H", steps);
}

export interface Count {
  hats: number;
  mirrored: number;
  plain: number;
  /** Plain hats per mirrored one. */
  ratio: number;
}

/** The floor's hats, plain and mirrored. */
export function count(steps: number): Count {
  const hats = patch(steps);
  const mirrored = hats.reduce((sum, place) => sum + place[1], 0);
  return { hats: hats.length, mirrored, plain: hats.length - mirrored, ratio: (hats.length - mirrored) / mirrored };
}

/** A point as one number, so that a move is one addition: no patch reaches a quarter of `SPAN`. */
const SPAN = 8192;
const key = (x: number, y: number) => x * SPAN + y;

interface Covered {
  /** Every hat's place as a number, among those of its turn and hand; and its kites. */
  hats: readonly { set: ReadonlySet<number>; at: number; kites: readonly number[] }[];
  kites: ReadonlySet<number>;
}

const covers = new Map<number, Covered>();

function covered(steps: number): Covered {
  const known = covers.get(steps);
  if (known) return known;
  const sets = Array.from({ length: 12 }, () => new Set<number>());
  const kites = new Set<number>();
  const hats = patch(steps).map((place) => {
    const set = sets[2 * place[0] + place[1]];
    const at = key(place[2], place[3]);
    set.add(at);
    const own = KITES.map((p) => key(...moved(place, p)));
    for (const k of own) kites.add(k);
    return { set, at, kites: own };
  });
  const out = { hats, kites };
  covers.set(steps, out);
  return out;
}

/** The copy's move on the grid: `3·columns` to the right, `√3·(2·rows + (columns odd))` up. */
export function shift(columns: number, rows: number): Point {
  checkWhole("columns", columns, -MOST_COLUMNS, MOST_COLUMNS);
  checkWhole("rows", rows, -MOST_ROWS, MOST_ROWS);
  const up = rows - Math.floor(columns / 2);
  return [2 * columns - 2 * up, 2 * columns + 4 * up];
}

/** What the page asks: the steps grown, and the copy's move in columns and rows. */
export interface Floor {
  steps: number;
  columns: number;
  rows: number;
}

export interface Fit {
  /** How far the copy is moved, in the hat's short sides. */
  length: number;
  /** The copy's hats that lie wholly on the floor, and those of them that fall on a hat. */
  inside: number;
  matched: number;
  /** `matched/inside`; none if no hat of the copy lies wholly on the floor. */
  share: number | null;
}

/** Which hats of the moved copy, in the patch's order, fall exactly on a hat of the floor. */
export function matches({ steps, columns, rows }: Floor): boolean[] {
  const by = key(...shift(columns, rows));
  return covered(steps).hats.map((hat) => hat.set.has(hat.at + by));
}

/** A copy of the floor moved over it: how many of its hats fall exactly on hats. */
export function fit({ steps, columns, rows }: Floor): Fit {
  const [x, y] = shift(columns, rows);
  const by = key(x, y);
  const { hats, kites } = covered(steps);
  let inside = 0;
  let matched = 0;
  for (const hat of hats) {
    if (hat.set.has(hat.at + by)) {
      matched++;
      inside++;
    } else if (hat.kites.every((k) => kites.has(k + by))) inside++;
  }
  return { length: Math.sqrt(x * x + x * y + y * y), inside, matched, share: inside ? matched / inside : null };
}

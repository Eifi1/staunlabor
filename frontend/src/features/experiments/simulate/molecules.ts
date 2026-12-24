/**
 * Why water is bent, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/electron_repulsion.py` — the pairs of electrons as
 * points on a ball that push one another away, one step of their descent, the places where
 * nothing pushes any more, the deepest valley, what is read off them (the shape, the angles
 * between the bonds, the bonds' sum) and the real molecules' measured angles — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader adds and takes away pairs and sees them push each other into place,
 * a few steps a frame. Not ported: the steeper laws and the push a real angle would need,
 * which the tests ask of the engine. A change to the model is made in Python first.
 */

export const MOST_PAIRS = 6;
export const LEAST_BONDS = 2;
export const MOST_LONE = 3;
export const LEAST_PUSH = 1;
export const MOST_PUSH = 2.5;
const MOST_SEED = 2 ** 31 - 1;
const STEP = 0.1;
const MOST_MOVE = 0.2;
const REST = 1e-9;
const MOST_STEPS = 20_000;
const SAME = 1e-9;
const DEEPER = 1e-6;

/** A direction from the central atom: a point on the ball of radius one. */
export type Vec3 = readonly [number, number, number];

/** The engine's `Shape`. */
type Shape =
  | "line"
  | "bent"
  | "triangle"
  | "t"
  | "pyramid"
  | "tetrahedron"
  | "square"
  | "seesaw"
  | "tripod"
  | "canopy"
  | "bipyramid"
  | "open"
  | "octahedron";

/** The engine's `Shell`: pairs that hold an atom, pairs that hold none, and how hard a lone one pushes. */
export interface Shell {
  bonds: number;
  lone: number;
  push: number;
}

/** The engine's `Molecule`: a real one, its shape and the smallest angle between two bonds as measured. */
export interface Molecule {
  formula: string;
  shape: Shape;
  angle_deg: number | null;
}

/** The engine's `Look`. */
export interface Look {
  shape: Shape;
  angles_deg: number[];
  one_sided: number;
  energy: number;
  deeper: boolean;
}

/** By bonds and lone pairs: NIST's CCCBDB; the shapes of ClF₃ and XeF₂ after Wikipedia. */
export const MEASURED: Record<string, readonly Molecule[]> = {
  "2,0": [{ formula: "CO₂", shape: "line", angle_deg: 180 }],
  "2,1": [{ formula: "SO₂", shape: "bent", angle_deg: 119.5 }],
  "2,2": [
    { formula: "H₂O", shape: "bent", angle_deg: 104.48 },
    { formula: "H₂S", shape: "bent", angle_deg: 92.11 },
  ],
  "2,3": [{ formula: "XeF₂", shape: "line", angle_deg: 180 }],
  "3,0": [{ formula: "BF₃", shape: "triangle", angle_deg: 120 }],
  "3,1": [
    { formula: "NH₃", shape: "pyramid", angle_deg: 106.67 },
    { formula: "NF₃", shape: "pyramid", angle_deg: 102.37 },
  ],
  "3,2": [{ formula: "ClF₃", shape: "t", angle_deg: null }],
  "4,0": [{ formula: "CH₄", shape: "tetrahedron", angle_deg: 109.47 }],
  "4,1": [{ formula: "SF₄", shape: "seesaw", angle_deg: 87.81 }],
  "4,2": [{ formula: "XeF₄", shape: "square", angle_deg: 90 }],
  "5,0": [{ formula: "PF₅", shape: "bipyramid", angle_deg: 90 }],
  "5,1": [{ formula: "BrF₅", shape: "open", angle_deg: 84.8 }],
  "6,0": [{ formula: "SF₆", shape: "octahedron", angle_deg: 90 }],
};

const HALF = Math.sqrt(3) / 2;
const CORNER = 1 / Math.sqrt(3);
const POLES: readonly Vec3[] = [
  [0, 0, 1],
  [0, 0, -1],
];
const TRIANGLE: readonly Vec3[] = [
  [1, 0, 0],
  [-0.5, HALF, 0],
  [-0.5, -HALF, 0],
];
const CORNERS: Record<number, readonly Vec3[]> = {
  2: [
    [1, 0, 0],
    [-1, 0, 0],
  ],
  3: TRIANGLE,
  4: [
    [CORNER, CORNER, CORNER],
    [CORNER, -CORNER, -CORNER],
    [-CORNER, CORNER, -CORNER],
    [-CORNER, -CORNER, CORNER],
  ],
  5: [...POLES, ...TRIANGLE],
  6: [...POLES, [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]],
};

/** The engine's `Shell.__post_init__`: the same bounds, the same refusals. */
function checkShell({ bonds, lone, push }: Shell): void {
  if (!(Number.isInteger(bonds) && bonds >= LEAST_BONDS && bonds <= MOST_PAIRS)) {
    throw new Error(`the bonds are ${LEAST_BONDS} to ${MOST_PAIRS}`);
  }
  if (!(Number.isInteger(lone) && lone >= 0 && lone <= MOST_LONE)) {
    throw new Error(`the lone pairs are 0 to ${MOST_LONE}`);
  }
  if (bonds + lone > MOST_PAIRS) throw new Error(`bonds and lone pairs are at most ${MOST_PAIRS} together`);
  if (!(push >= LEAST_PUSH && push <= MOST_PUSH)) {
    throw new Error(`the push of a lone pair is ${LEAST_PUSH} to ${MOST_PUSH}`);
  }
}

export function weights(shell: Shell): number[] {
  checkShell(shell);
  return Array.from({ length: shell.bonds + shell.lone }, (_, i) => (i < shell.bonds ? 1 : shell.push));
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function unit(x: number, y: number, z: number): Vec3 {
  const size = Math.sqrt(x * x + y * y + z * z);
  return [x / size, y / size, z / size];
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

/** So many places on the ball at random, every direction as likely as any other. */
export function thrown(pairs: number, seed: number): Vec3[] {
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED)) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
  if (!(pairs >= 1 && pairs <= MOST_PAIRS)) throw new Error(`so many pairs cannot be thrown: 1 to ${MOST_PAIRS}`);
  const draw = draws(seed);
  const places: Vec3[] = [];
  while (places.length < pairs) {
    const x = 2 * draw() - 1;
    const y = 2 * draw() - 1;
    const z = 2 * draw() - 1;
    const square = x * x + y * y + z * z;
    if (square > 0.01 && square <= 1) places.push(unit(x, y, z));
  }
  return places;
}

function energy(places: readonly Vec3[], weighed: readonly number[]): number {
  let total = 0;
  places.forEach((a, i) => {
    for (let j = 0; j < i; j += 1) {
      const b = places[j];
      total += (weighed[i] * weighed[j]) / Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    }
  });
  return total;
}

/** What the others push each pair with along the ball, the part that points off it left out. */
function pushes(places: readonly Vec3[], weighed: readonly number[]): Vec3[] {
  const total = places.map(() => [0, 0, 0]);
  for (let i = 0; i < places.length; i += 1) {
    const a = places[i];
    for (let j = 0; j < i; j += 1) {
      const b = places[j];
      const x = a[0] - b[0];
      const y = a[1] - b[1];
      const z = a[2] - b[2];
      const square = Math.max(x * x + y * y + z * z, 1e-12);
      const f = (weighed[i] * weighed[j]) / (square * Math.sqrt(square));
      total[i][0] += f * x;
      total[i][1] += f * y;
      total[i][2] += f * z;
      total[j][0] -= f * x;
      total[j][1] -= f * y;
      total[j][2] -= f * z;
    }
  }
  return total.map(([x, y, z], i) => {
    const p = places[i];
    const off = x * p[0] + y * p[1] + z * p[2];
    return [x - off * p[0], y - off * p[1], z - off * p[2]];
  });
}

/** Every pair a small way where it is pushed, and how hard the hardest was. */
export function step(places: readonly Vec3[], weighed: readonly number[]): { places: Vec3[]; hardest: number } {
  let hardest = 0;
  const along = pushes(places, weighed);
  const after = places.map((p, i) => {
    const f = along[i];
    const size = Math.sqrt(dot(f, f));
    hardest = Math.max(hardest, size);
    const go = STEP * size <= MOST_MOVE ? STEP : MOST_MOVE / size;
    return unit(p[0] + go * f[0], p[1] + go * f[1], p[2] + go * f[2]);
  });
  return { places: after, hardest };
}

/** The places where nothing pushes any more, reached from these, and the steps it took. */
export function settle(places: readonly Vec3[], weighed: readonly number[]): { places: Vec3[]; steps: number } {
  let now = [...places];
  for (let k = 0; k < MOST_STEPS; k += 1) {
    const next = step(now, weighed);
    now = next.places;
    if (next.hardest < REST) return { places: now, steps: k + 1 };
  }
  return { places: now, steps: MOST_STEPS };
}

/** Every choice of `lone` of the first `pairs` numbers, in order. */
function choices(pairs: number, lone: number, from = 0): number[][] {
  if (lone === 0) return [[]];
  const out: number[][] = [];
  for (let first = from; first <= pairs - lone; first += 1) {
    for (const rest of choices(pairs, lone - 1, first + 1)) out.push([first, ...rest]);
  }
  return out;
}

/** Every way of putting the lone pairs on the corners of equal pairs' shape that differs in
 *  energy, each a little off, so that no descent stays on a ridge by symmetry. */
function starts(shell: Shell): Vec3[][] {
  const pairs = shell.bonds + shell.lone;
  const corners = CORNERS[pairs];
  const nudge = thrown(pairs, 1);
  const weighed = weights(shell);
  const out: Vec3[][] = [];
  const seen = new Set<number>();
  for (const chosen of choices(pairs, shell.lone)) {
    const bonds = corners.filter((_, i) => !chosen.includes(i));
    const places = [...bonds, ...chosen.map((i) => corners[i])];
    const mark = Math.round(1e6 * energy(places, weighed));
    if (seen.has(mark)) continue;
    seen.add(mark);
    out.push(
      places.map((p, i) => {
        const off = nudge[i];
        return unit(p[0] + 0.05 * off[0], p[1] + 0.05 * off[1], p[2] + 0.05 * off[2]);
      }),
    );
  }
  return out;
}

/** The places with the least energy, and that energy; of two as deep but for a rounding, the first. */
export function deepest(shell: Shell): { places: Vec3[]; energy: number } {
  const weighed = weights(shell);
  const found = starts(shell)
    .map((start) => settle(start, weighed).places)
    .map((places) => ({ places, energy: energy(places, weighed) }));
  const least = Math.min(...found.map((one) => one.energy));
  return found.find((one) => one.energy <= least + SAME)!;
}

const degrees = (cosine: number) => (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;

function bondAngles(places: readonly Vec3[], bonds: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < bonds; i += 1) {
    for (let j = 0; j < i; j += 1) out.push(degrees(dot(places[i], places[j])));
  }
  return out.sort((a, b) => a - b);
}

/** The bonds' sum as arrows, in bonds. */
export function bondSum(places: readonly Vec3[], bonds: number): Vec3 {
  const held = places.slice(0, bonds);
  const sum = (k: 0 | 1 | 2) => held.reduce((total, p) => total + p[k], 0);
  return [sum(0), sum(1), sum(2)];
}

/** Whether three arrows from the middle lie in one plane. */
function flat([a, b, c]: readonly Vec3[]): boolean {
  const cross: Vec3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return Math.abs(dot(cross, c)) < 1e-3;
}

function shapeOfFour(angles: readonly number[]): Shape {
  if (angles[5] - angles[0] < 0.1) return "tetrahedron";
  if (angles[4] > 179.9) return "square";
  if (angles[3] > 100) return "tripod";
  return angles[5] - angles[4] > 1 ? "seesaw" : "canopy";
}

function shapeOf(places: readonly Vec3[], bonds: number, angles: readonly number[]): Shape {
  const least = angles[0];
  const most = angles[angles.length - 1];
  if (bonds === 2) return most > 179.9 ? "line" : "bent";
  if (bonds === 3) {
    if (!flat(places)) return "pyramid";
    return most - least < 0.1 ? "triangle" : "t";
  }
  if (bonds === 4) return shapeOfFour(angles);
  if (bonds === 5) return angles[angles.length - 2] < 121 ? "bipyramid" : "open";
  return "octahedron";
}

/** What is read off the pairs where they lie; `least` is the deepest valley's energy. */
export function look(shell: Shell, places: readonly Vec3[], least = deepest(shell).energy): Look {
  if (places.length !== shell.bonds + shell.lone) throw new Error("there is one place for every pair");
  const now = energy(places, weights(shell));
  const angles = bondAngles(places, shell.bonds);
  const sum = bondSum(places, shell.bonds);
  return {
    shape: shapeOf(places, shell.bonds, angles),
    angles_deg: angles,
    one_sided: Math.floor(Math.sqrt(dot(sum, sum)) * 1e7 + 0.5) / 1e7,
    energy: now,
    deeper: least < now - DEEPER,
  };
}

/**
 * The sheet of argon atoms that melts, in the browser: Newton's equations for 224 atoms with the Lennard-Jones potential,
 * in a box without edges that breathes under no pressure, heated at a set rate; a port of
 * `domain/experiments/melting_crystal.py`.
 *
 * The page draws every frame from it and asks no route. A change to the model is made in the engine first;
 * `simulate/cases/melting.json` holds the port to it. Atoms that push each other forget where they came from, so the
 * port does the same operations in the same order as the engine, and only such that every machine rounds alike
 * (`+ − × ÷ √`): then both go the same way to the last bit, however long.
 */

/** Argon in the potential, its atom's mass, the SI's constants. */
const EPS_K = 120;
export const SIGMA_NM = 0.34;
const MASS_U = 39.948;
const BOLTZMANN = 1.380649e-23;
const AVOGADRO = 6.02214076e23;
const U_KG = 1.66053906892e-27;
/** One ε for every atom, kJ/mol, and the unit of time, ns. */
const KJ_MOL = (EPS_K * BOLTZMANN * AVOGADRO) / 1000;
const UNIT_NS = SIGMA_NM * Math.sqrt((MASS_U * U_KG) / (EPS_K * BOLTZMANN));

const COLUMNS = 14;
const ROWS = 16;
const CUT = 2.5;
const SKIN = 0.4;
const SHIFT = 4 * (1 / CUT ** 12 - 1 / CUT ** 6);
const SPACING = 1.1132013035564605;
const NEAR = 1.5;

const STEP = 0.01;
const READING = 400;
const SETTLE = 800;
const INERTIA = 4;
const GIVEN_K = 20;
const TOP = -1.65;
const COLD_K = 5;
export const HEAT = [-4, 4] as const;
const MOST_SEED = 4_294_967_295;
const MOST_STEPS = 5000;

/** Two recorded runs at the page's start, whole and with the hole, a row for every 1200 steps: the heat put in, kJ/mol, the
 *  temperature, K, the share of atoms with six neighbours, and the energy stored, kJ/mol. */
export type Row = readonly [number, number, number, number];
export const WHOLE: readonly Row[] = [
  [0.0344, 11.17, 1.0, 0.0141],
  [0.0861, 14.15, 1.0, 0.0417],
  [0.1377, 17.0, 1.0, 0.0697],
  [0.1893, 19.76, 1.0, 0.0983],
  [0.241, 22.57, 1.0, 0.1269],
  [0.2926, 25.22, 1.0, 0.1564],
  [0.3442, 27.78, 1.0, 0.1866],
  [0.3959, 30.4, 1.0, 0.2167],
  [0.4475, 32.77, 1.0, 0.248],
  [0.4991, 35.32, 1.0, 0.2789],
  [0.5508, 37.7, 0.997, 0.3108],
  [0.6024, 39.96, 0.9881, 0.3443],
  [0.654, 41.96, 0.9792, 0.3789],
  [0.7057, 44.01, 0.9911, 0.4133],
  [0.7573, 46.14, 0.9494, 0.4475],
  [0.8089, 47.85, 0.9494, 0.4854],
  [0.8606, 49.6, 0.9256, 0.5219],
  [0.9122, 50.79, 0.8333, 0.5642],
  [0.9638, 52.25, 0.8051, 0.6042],
  [1.0155, 53.09, 0.7188, 0.649],
  [1.0671, 50.15, 0.6295, 0.7254],
  [1.1187, 48.79, 0.4717, 0.7878],
  [1.1704, 48.11, 0.4033, 0.8456],
  [1.222, 47.69, 0.3229, 0.9005],
  [1.2736, 49.18, 0.3408, 0.9397],
  [1.3253, 49.07, 0.2411, 0.992],
  [1.3597, 48.92, 0.2857, 1.0337],
];
export const HOLE: readonly Row[] = [
  [0.0344, 11.18, 0.9122, 0.0138],
  [0.0861, 14.1, 0.9122, 0.0413],
  [0.1377, 16.9, 0.9122, 0.0695],
  [0.1893, 19.72, 0.9122, 0.0983],
  [0.241, 22.42, 0.9122, 0.1273],
  [0.2926, 25.11, 0.9122, 0.1566],
  [0.3442, 27.62, 0.9106, 0.1875],
  [0.3959, 30.17, 0.9122, 0.2182],
  [0.4475, 32.73, 0.9057, 0.2488],
  [0.4991, 34.78, 0.8992, 0.2831],
  [0.5508, 37.19, 0.8894, 0.3147],
  [0.6024, 39.37, 0.8943, 0.3481],
  [0.654, 41.22, 0.8846, 0.3844],
  [0.7057, 42.81, 0.8341, 0.4228],
  [0.7573, 44.38, 0.8423, 0.4614],
  [0.8089, 46.53, 0.8146, 0.4959],
  [0.8606, 47.41, 0.7691, 0.54],
  [0.9122, 48.28, 0.6927, 0.5845],
  [0.9638, 47.96, 0.6293, 0.6385],
  [1.0155, 45.82, 0.4992, 0.7081],
  [1.0671, 46.5, 0.4146, 0.7547],
  [1.1187, 46.57, 0.3902, 0.8054],
  [1.1704, 48.44, 0.3382, 0.8407],
  [1.222, 50.89, 0.3317, 0.873],
  [1.2679, 51.01, 0.2862, 0.9207],
];

/** The box's height over its width; the resting lattice's area for every atom. */
export const RATIO = (ROWS * (Math.sqrt(3) / 2)) / COLUMNS;
const AREA = (SPACING * SPACING * Math.sqrt(3)) / 2;
/** The resting sheet's width, in σ. */
const WIDTH = COLUMNS * SPACING;

export interface Setup {
  heat_kj_mol_ns: number;
  hole: boolean;
  seed: number;
}

export interface Reading {
  kelvin: number;
  heat: number;
  stored: number;
  order: number;
  neighbours: readonly number[];
  tremble: number;
  area: number;
  hot: boolean;
  cold: boolean;
}

export interface Run {
  x: number[];
  y: number[];
  vx: number[];
  vy: number[];
  fx: number[];
  fy: number[];
  box: number;
  growth: number;
  motion: number;
  stored: number;
  virial: number;
  pairs: number[];
  listed_x: number[];
  listed_y: number[];
  listed_box: number;
  steps: number;
  heat: number;
  motion_sum: number;
  stored_sum: number;
  base: number;
  reading: Reading;
}

function check({ heat_kj_mol_ns, seed }: Setup) {
  if (!(heat_kj_mol_ns >= HEAT[0] && heat_kj_mol_ns <= HEAT[1])) {
    throw new Error(`the heater gives ${HEAT[0]} to ${HEAT[1]} kJ/mol a nanosecond`);
  }
  if (!(Number.isInteger(seed) && seed >= 0 && seed <= MOST_SEED)) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
}

/** Mulberry32, as the engine draws. */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function places(hole: boolean): [number[], number[]] {
  const high = SPACING * (Math.sqrt(3) / 2);
  const [middleX, middleY] = [SPACING * (COLUMNS / 2), high * (ROWS / 2)];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const [x, y] = [SPACING * (column + (row % 2) / 2), high * row];
      const [dx, dy] = [x - middleX, y - middleY];
      if (hole && dx * dx + dy * dy < 4.5 * SPACING * SPACING) continue;
      xs.push(x);
      ys.push(y);
    }
  }
  return [xs, ys];
}

/** Every atom back into the box, and the pairs nearer than the cut and the skin. */
function listPairs(run: Run) {
  const wide = run.box;
  const high = run.box * RATIO;
  const x = run.x.map((v) => v - wide * Math.floor(v / wide));
  const y = run.y.map((v) => v - high * Math.floor(v / high));
  const reach = (CUT + SKIN) * (CUT + SKIN);
  const halfW = wide / 2;
  const halfH = high / 2;
  const pairs: number[] = [];
  for (let i = 1; i < x.length; i++) {
    for (let j = 0; j < i; j++) {
      let dy = y[i] - y[j];
      if (dy > halfH) dy -= high;
      else if (dy < -halfH) dy += high;
      let dx = x[i] - x[j];
      if (dx > halfW) dx -= wide;
      else if (dx < -halfW) dx += wide;
      if (dx * dx + dy * dy < reach) pairs.push(i, j);
    }
  }
  run.x = x;
  run.y = y;
  run.pairs = pairs;
  run.listed_x = [...x];
  run.listed_y = [...y];
  run.listed_box = wide;
}

function stale(run: Run): boolean {
  if (run.pairs.length === 0) return true;
  const grown = run.box / run.listed_box;
  if (grown > 1.015 || grown < 0.985) return true;
  for (let i = 0; i < run.x.length; i++) {
    const dx = run.x[i] - run.listed_x[i] * grown;
    const dy = run.y[i] - run.listed_y[i] * grown;
    if (dx * dx + dy * dy > 0.022) return true;
  }
  return false;
}

/** The force on every atom, the stored energy and the virial, from the pairs nearer than the cut. */
function forces(run: Run) {
  if (stale(run)) listPairs(run);
  const { x, y, pairs } = run;
  const wide = run.box;
  const high = run.box * RATIO;
  const halfW = wide / 2;
  const halfH = high / 2;
  const cut = CUT * CUT;
  const fx = new Array<number>(x.length).fill(0);
  const fy = new Array<number>(x.length).fill(0);
  let stored = 0;
  let virial = 0;
  for (let m = 0; m < pairs.length; m += 2) {
    const i = pairs[m];
    const j = pairs[m + 1];
    let dx = x[i] - x[j];
    let dy = y[i] - y[j];
    if (dx > halfW) dx -= wide;
    else if (dx < -halfW) dx += wide;
    if (dy > halfH) dy -= high;
    else if (dy < -halfH) dy += high;
    const r2 = dx * dx + dy * dy;
    if (r2 < cut) {
      const q = 1 / r2;
      const s = q * q * q;
      stored += 4 * s * (s - 1) - SHIFT;
      const w = 24 * s * (2 * s - 1);
      virial += w;
      const f = w * q;
      fx[i] += f * dx;
      fy[i] += f * dy;
      fx[j] -= f * dx;
      fy[j] -= f * dy;
    }
  }
  run.fx = fx;
  run.fy = fy;
  run.stored = stored;
  run.virial = virial;
}

/** Half a step of the forces and of the box's drag; the energy of motion after it. */
function kick(run: Run): number {
  const { vx, vy, fx, fy } = run;
  const half = STEP / 2;
  const c = (STEP / 8) * run.growth * (1 + 1 / vx.length);
  const drag = (1 - c) / (1 + c);
  let motion = 0;
  for (let i = 0; i < vx.length; i++) {
    const a = (vx[i] * drag + half * fx[i]) * drag;
    const b = (vy[i] * drag + half * fy[i]) * drag;
    vx[i] = a;
    vy[i] = b;
    motion += (a * a + b * b) / 2;
  }
  return motion;
}

function breathe(run: Run) {
  const n = run.x.length;
  run.growth += ((STEP / 2) * (2 * run.motion * (1 + 1 / n) + run.virial)) / (INERTIA * n);
}

/** One step and its heat: `power` in ε an atom and unit of time. */
function step(run: Run, power: number) {
  const n = run.x.length;
  breathe(run);
  kick(run);
  const c = (STEP / 2) * run.growth;
  const stretch = (1 + c) / (1 - c);
  const drift = STEP / (1 - c);
  for (let i = 0; i < n; i++) {
    run.x[i] = run.x[i] * stretch + drift * run.vx[i];
    run.y[i] = run.y[i] * stretch + drift * run.vy[i];
  }
  run.box *= stretch;
  forces(run);
  run.motion = kick(run);
  breathe(run);
  if (power !== 0) {
    const more = Math.sqrt((run.motion + power * STEP * n) / run.motion);
    for (let i = 0; i < n; i++) {
      run.vx[i] *= more;
      run.vy[i] *= more;
    }
    run.motion *= more * more;
    run.heat += power * STEP;
  }
  run.steps += 1;
  run.motion_sum += run.motion;
  run.stored_sum += run.stored;
}

/** Every atom's neighbours nearer than `1.5σ`, and the scatter of their distances over the mean. */
function neighboursOf(run: Run): [number[], number] {
  const wide = run.box;
  const high = run.box * RATIO;
  const count = new Array<number>(run.x.length).fill(0);
  let total = 0;
  let squares = 0;
  let bonds = 0;
  for (let m = 0; m < run.pairs.length; m += 2) {
    const i = run.pairs[m];
    const j = run.pairs[m + 1];
    let dx = run.x[i] - run.x[j];
    let dy = run.y[i] - run.y[j];
    dx -= wide * Math.floor(dx / wide + 0.5);
    dy -= high * Math.floor(dy / high + 0.5);
    const r2 = dx * dx + dy * dy;
    if (r2 < NEAR * NEAR) {
      count[i] += 1;
      count[j] += 1;
      bonds += 1;
      total += Math.sqrt(r2);
      squares += r2;
    }
  }
  const mean = total / bonds;
  return [count, Math.sqrt(Math.max(0, squares / bonds - mean * mean)) / mean];
}

/** The reading at the end of 400 steps, and the sums begun again; `first` sets the stored energy it counts from. */
function read(run: Run, first = false) {
  const n = run.x.length;
  const [neighbours, tremble] = neighboursOf(run);
  const kelvin = (EPS_K * run.motion_sum) / (READING * n);
  const stored = run.stored_sum / (READING * n);
  if (first) run.base = stored;
  const energy = (run.motion + run.stored + (INERTIA * n * run.growth * run.growth) / 2) / n;
  run.reading = {
    kelvin,
    heat: KJ_MOL * run.heat,
    stored: KJ_MOL * (stored - run.base),
    order: neighbours.filter((c) => c === 6).length / n,
    neighbours,
    tremble,
    area: (run.box * run.box * RATIO) / (n * AREA),
    hot: energy >= TOP,
    cold: kelvin <= COLD_K,
  };
  run.motion_sum = 0;
  run.stored_sum = 0;
}

const UNREAD: Reading = {
  kelvin: 0,
  heat: 0,
  stored: 0,
  order: 1,
  neighbours: [],
  tremble: 0,
  area: 1,
  hot: false,
  cold: false,
};

/** The resting lattice, its atoms given 20 K of motion in random directions, settled for 800 steps without heat. */
export function begin(setup: Setup): Run {
  check(setup);
  const [x, y] = places(setup.hole);
  const n = x.length;
  const draw = mulberry(setup.seed);
  const vx: number[] = [];
  const vy: number[] = [];
  let meanX = 0;
  let meanY = 0;
  for (let i = 0; i < n; i++) {
    vx.push(draw() - 0.5);
    vy.push(draw() - 0.5);
    meanX += vx[i] / n;
    meanY += vy[i] / n;
  }
  let motion = 0;
  for (let i = 0; i < n; i++) {
    vx[i] -= meanX;
    vy[i] -= meanY;
    motion += (vx[i] * vx[i] + vy[i] * vy[i]) / 2;
  }
  const more = Math.sqrt(((GIVEN_K / EPS_K) * n) / motion);
  const run: Run = {
    x,
    y,
    vx: vx.map((v) => v * more),
    vy: vy.map((v) => v * more),
    fx: [],
    fy: [],
    box: WIDTH,
    growth: 0,
    motion: (GIVEN_K / EPS_K) * n,
    stored: 0,
    virial: 0,
    pairs: [],
    listed_x: [],
    listed_y: [],
    listed_box: 1,
    steps: 0,
    heat: 0,
    motion_sum: 0,
    stored_sum: 0,
    base: 0,
    reading: UNREAD,
  };
  forces(run);
  for (let k = 0; k < SETTLE - READING; k++) step(run, 0);
  run.motion_sum = 0;
  run.stored_sum = 0;
  for (let k = 0; k < READING; k++) step(run, 0);
  read(run, true);
  run.steps = 0;
  return run;
}

/** `run` after `steps` more, heated at the setup's rate unless the heater has gone off by itself. */
export function advance(run: Run, setup: Setup, steps: number): Run {
  check(setup);
  if (!(Number.isInteger(steps) && steps >= 0 && steps <= MOST_STEPS)) {
    throw new Error(`one call goes on by 0 to ${MOST_STEPS} steps`);
  }
  const after: Run = { ...run, x: [...run.x], y: [...run.y], vx: [...run.vx], vy: [...run.vy] };
  const power = (setup.heat_kj_mol_ns * UNIT_NS) / KJ_MOL;
  for (let k = 0; k < steps; k++) {
    const off = power > 0 ? after.reading.hot : after.reading.cold;
    step(after, off ? 0 : power);
    if (after.steps % READING === 0) read(after);
  }
  return after;
}

/** How long the sheet has been watched, ns. */
export function elapsedNs(run: Run): number {
  return run.steps * STEP * UNIT_NS;
}

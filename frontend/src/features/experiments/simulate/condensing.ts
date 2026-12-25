/**
 * The gas that turns liquid, in the browser: Newton's equations for 216 argon atoms with the Lennard-Jones potential, in a
 * box without walls that is squeezed and held at one temperature, and van der Waals' equation for carbon dioxide; a port of
 * `domain/experiments/gas_condensation.py`.
 *
 * The page draws every frame from it and asks no route. A change to the model is made in the engine first;
 * `simulate/cases/condensing.json` holds the port to it. Atoms that push each other forget where they came from, so the
 * port does the same operations in the same order as the engine, and only such that every machine rounds alike
 * (`+ − × ÷ √`): then both go the same way to the last bit, however long.
 */

/** The SI's constants, argon and its potential, as the engine explains them. */
const BOLTZMANN = 1.380649e-23;
const AVOGADRO = 6.02214076e23;
const U_KG = 1.66053906892e-27;
export const CRITICAL_K = 150.687;
const CRITICAL = 1.0779;
const EPS_K = CRITICAL_K / CRITICAL;
export const SIGMA_NM = 0.34;
const MASS_U = 39.948;
/** The unit of time, ns, and of pressure, bar; litres a mole for one σ³ an atom. */
const UNIT_NS = SIGMA_NM * Math.sqrt((MASS_U * U_KG) / (EPS_K * BOLTZMANN));
const UNIT_BAR = (EPS_K * BOLTZMANN) / (SIGMA_NM * 1e-9) ** 3 / 1e5;
const UNIT_L_MOL = (SIGMA_NM * 1e-9) ** 3 * AVOGADRO * 1000;

const EDGE = 6;
const ATOMS = EDGE * EDGE * EDGE;
const CUT = 2.5;
const SKIN = 0.5;
const SHIFT = 4 * (1 / CUT ** 12 - 1 / CUT ** 6);
const NEAR = 1.5;
/** With so many neighbours an atom counts as crowded. */
export const CROWD = 6;

const STEP = 0.01;
export const READING = 400;
const BATH = 0.5;
const SQUEEZE = 0.0002;
export const KELVIN = [95, 220] as const;
export const WIDTH_NM = [3.2, 7.5] as const;
const MOST_SEED = 4_294_967_295;
const MOST_STEPS = 5000;

/** Carbon dioxide in van der Waals' equation, L²·bar/mol² and L/mol, and the gas constant, L·bar/(mol·K). */
const CO2_A = 3.637;
const CO2_B = 0.0427;
const GAS_L_BAR = (BOLTZMANN * AVOGADRO) / 100;
const VDW_COLDEST_K = 230;
const FARTHEST_L = 20;
const LEAST_BAR = 1;
const HALVINGS = 60;

/** Two recorded squeezes, one bath cool and one warm, K, a row a width, nm: the volume, L/mol, the pressure, bar, and the
 *  share of crowded atoms; every row a run of its own: 20 000 steps to settle, then the mean of 50 readings. */
export type Row = readonly [number, number, number, number];
export const COOL_K = 120;
export const COOL: readonly Row[] = [
  [7.5, 1.1762, 7.58, 0.0],
  [6.5, 0.7657, 10.9, 0.0],
  [5.7, 0.5163, 14.22, 0.005],
  [5.0, 0.3485, 17.85, 0.033],
  [4.5, 0.2541, 19.15, 0.079],
  [4.0, 0.1784, 17.24, 0.305],
  [3.6, 0.1301, 14.17, 0.409],
  [3.2, 0.0914, 5.46, 0.556],
];
export const WARM_K = 180;
export const WARM: readonly Row[] = [
  [7.5, 1.1762, 12.08, 0.0],
  [6.5, 0.7657, 18.13, 0.0],
  [5.7, 0.5163, 25.84, 0.0],
  [5.0, 0.3485, 36.32, 0.002],
  [4.5, 0.2541, 46.84, 0.005],
  [4.0, 0.1784, 60.3, 0.021],
  [3.6, 0.1301, 75.18, 0.056],
  [3.2, 0.0914, 93.47, 0.184],
];

export interface Setup {
  kelvin: number;
  width_nm: number;
  seed: number;
}

export interface Reading {
  kelvin: number;
  bar: number;
  volume: number;
  crowded: number;
  neighbours: readonly number[];
}

/** The engine's `Run`: places, speeds and forces lie three an atom. */
export interface Run {
  x: number[];
  v: number[];
  f: number[];
  box: number;
  motion: number;
  stored: number;
  virial: number;
  pairs: number[];
  listed: number[];
  listed_box: number;
  steps: number;
  motion_sum: number;
  push_sum: number;
  reading: Reading;
}

function check({ kelvin, width_nm, seed }: Setup) {
  if (!(kelvin >= KELVIN[0] && kelvin <= KELVIN[1])) throw new Error(`the bath holds ${KELVIN[0]} to ${KELVIN[1]} K`);
  if (!(width_nm >= WIDTH_NM[0] && width_nm <= WIDTH_NM[1])) {
    throw new Error(`the box is ${WIDTH_NM[0]} to ${WIDTH_NM[1]} nm wide`);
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

/** A difference of places the short way round the box. */
function short(d: number, box: number, half: number): number {
  if (d > half) return d - box;
  return d < -half ? d + box : d;
}

/** Every atom back into the box, and the pairs nearer than the cut and the skin. */
function listPairs(run: Run) {
  const { box } = run;
  const half = box / 2;
  const x = run.x.map((c) => c - box * Math.floor(c / box));
  const reach = (CUT + SKIN) * (CUT + SKIN);
  const pairs: number[] = [];
  for (let i = 3; i < x.length; i += 3) {
    for (let j = 0; j < i; j += 3) {
      const dx = short(x[i] - x[j], box, half);
      const dy = short(x[i + 1] - x[j + 1], box, half);
      const dz = short(x[i + 2] - x[j + 2], box, half);
      if (dx * dx + dy * dy + dz * dz < reach) pairs.push(i, j);
    }
  }
  run.x = x;
  run.pairs = pairs;
  run.listed = [...x];
  run.listed_box = box;
}

/** Whether an atom or the box has moved so far that a pair may be missing from the list. */
function stale(run: Run): boolean {
  if (run.listed.length === 0) return true;
  const grown = run.box / run.listed_box;
  if (grown > 1.015 || grown < 0.985) return true;
  const { x, listed } = run;
  for (let i = 0; i < x.length; i += 3) {
    const dx = x[i] - listed[i] * grown;
    const dy = x[i + 1] - listed[i + 1] * grown;
    const dz = x[i + 2] - listed[i + 2] * grown;
    if (dx * dx + dy * dy + dz * dz > 0.04) return true;
  }
  return false;
}

/** The force on every atom, the stored energy and the virial, from the pairs nearer than the cut. */
function forces(run: Run) {
  if (stale(run)) listPairs(run);
  const { x, pairs, box } = run;
  const half = box / 2;
  const cut = CUT * CUT;
  const f = new Array<number>(x.length).fill(0);
  let stored = 0;
  let virial = 0;
  for (let m = 0; m < pairs.length; m += 2) {
    const i = pairs[m];
    const j = pairs[m + 1];
    const dx = short(x[i] - x[j], box, half);
    const dy = short(x[i + 1] - x[j + 1], box, half);
    const dz = short(x[i + 2] - x[j + 2], box, half);
    const r2 = dx * dx + dy * dy + dz * dz;
    if (r2 < cut) {
      const q = 1 / r2;
      const s = q * q * q;
      stored += 4 * s * (s - 1) - SHIFT;
      const w = 24 * s * (2 * s - 1);
      virial += w;
      const g = w * q;
      f[i] += g * dx;
      f[i + 1] += g * dy;
      f[i + 2] += g * dz;
      f[j] -= g * dx;
      f[j + 1] -= g * dy;
      f[j + 2] -= g * dz;
    }
  }
  run.f = f;
  run.stored = stored;
  run.virial = virial;
}

/** One step: half a push, the way, half a push; the box towards `wide`, the bath towards `warm`, in ε/k. */
function step(run: Run, warm: number, wide: number) {
  const half = STEP / 2;
  const { v, x } = run;
  const before = run.f;
  const ratio = Math.min(1 + SQUEEZE, Math.max(1 - SQUEEZE, wide / run.box));
  for (let i = 0; i < x.length; i++) {
    v[i] += half * before[i];
    x[i] = (x[i] + STEP * v[i]) * ratio;
  }
  run.box *= ratio;
  forces(run);
  const after = run.f;
  let motion = 0;
  for (let i = 0; i < v.length; i++) {
    v[i] += half * after[i];
    motion += (v[i] * v[i]) / 2;
  }
  const aim = 1.5 * (v.length / 3) * warm;
  const more = Math.sqrt(1 + (STEP / BATH) * (aim / motion - 1));
  for (let i = 0; i < v.length; i++) v[i] *= more;
  run.motion = motion * more * more;
  run.steps += 1;
  run.motion_sum += run.motion;
  run.push_sum += (2 * run.motion + run.virial) / (3 * run.box * run.box * run.box);
}

/** The reading over the last `steps`, and the sums begun again. */
function read(run: Run, steps: number) {
  const { x, pairs, box } = run;
  const n = x.length / 3;
  const count = new Array<number>(n).fill(0);
  for (let m = 0; m < pairs.length; m += 2) {
    let r2 = 0;
    for (let k = 0; k < 3; k++) {
      let d = x[pairs[m] + k] - x[pairs[m + 1] + k];
      d -= box * Math.floor(d / box + 0.5);
      r2 += d * d;
    }
    if (r2 < NEAR * NEAR) {
      count[pairs[m] / 3] += 1;
      count[pairs[m + 1] / 3] += 1;
    }
  }
  run.reading = {
    kelvin: (EPS_K * run.motion_sum) / (1.5 * steps * n),
    bar: (UNIT_BAR * run.push_sum) / steps,
    volume: (UNIT_L_MOL * box * box * box) / n,
    crowded: count.filter((c) => c >= CROWD).length / n,
    neighbours: count,
  };
  run.motion_sum = 0;
  run.push_sum = 0;
}

/** The atoms in rows, evenly through a box of the set width, pushed at random with the set temperature's motion. */
export function begin(setup: Setup): Run {
  check(setup);
  const n = ATOMS;
  const box = setup.width_nm / SIGMA_NM;
  const x: number[] = [];
  for (let i = 0; i < n; i++) {
    for (const place of [i % EDGE, Math.floor(i / EDGE) % EDGE, Math.floor(i / (EDGE * EDGE))]) {
      x.push((box * (place + 0.5)) / EDGE);
    }
  }
  const draw = mulberry(setup.seed);
  const v = x.map(() => draw() - 0.5);
  const mean = [0, 0, 0];
  for (let i = 0; i < v.length; i++) mean[i % 3] += v[i] / n;
  let motion = 0;
  for (let i = 0; i < v.length; i++) {
    v[i] -= mean[i % 3];
    motion += (v[i] * v[i]) / 2;
  }
  const aim = (1.5 * n * setup.kelvin) / EPS_K;
  const more = Math.sqrt(aim / motion);
  const run: Run = {
    x,
    v: v.map((c) => c * more),
    f: [],
    box,
    motion: aim,
    stored: 0,
    virial: 0,
    pairs: [],
    listed: [],
    listed_box: box,
    steps: 0,
    motion_sum: 0,
    push_sum: 0,
    reading: { kelvin: 0, bar: 0, volume: 0, crowded: 0, neighbours: [] },
  };
  forces(run);
  run.motion_sum = run.motion;
  run.push_sum = (2 * run.motion + run.virial) / (3 * box * box * box);
  read(run, 1);
  return run;
}

/** `run` after `steps` more in the setup's bath, its box on the way to the setup's width; `run` itself stays as it is. */
export function advance(run: Run, setup: Setup, steps: number): Run {
  check(setup);
  if (!(Number.isInteger(steps) && steps >= 0 && steps <= MOST_STEPS)) {
    throw new Error(`one call goes on by 0 to ${MOST_STEPS} steps`);
  }
  const after: Run = { ...run, x: [...run.x], v: [...run.v] };
  const warm = setup.kelvin / EPS_K;
  const wide = setup.width_nm / SIGMA_NM;
  for (let k = 0; k < steps; k++) {
    step(after, warm, wide);
    if (after.steps % READING === 0) read(after, READING);
  }
  return after;
}

/** The time the atoms have moved, ns. */
export const elapsedNs = (run: Run) => run.steps * STEP * UNIT_NS;

/** Van der Waals' pressure of carbon dioxide, bar, at `volume` L/mol. */
export function vdwBar(kelvin: number, volume: number): number {
  if (!(volume > CO2_B && kelvin > 0)) throw new Error("more volume than the molecules' own, and more than 0 K");
  return (GAS_L_BAR * kelvin) / (volume - CO2_B) - CO2_A / (volume * volume);
}

/** The critical temperature, K, and pressure, bar, of van der Waals' equation with carbon dioxide's constants. */
export const vdwCritical = (): [number, number] => [
  (8 * CO2_A) / (27 * GAS_L_BAR * CO2_B),
  CO2_A / (27 * CO2_B * CO2_B),
];

/** Where `more` turns from true to false between `low` and `high`. */
function halve(low: number, high: number, more: (v: number) => boolean): number {
  let [a, b] = [low, high];
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (a + b) / 2;
    if (more(middle)) a = middle;
    else b = middle;
  }
  return (a + b) / 2;
}

/** Maxwell's line for carbon dioxide: the pressure, bar, and the liquid's and the gas's volume, L/mol, at its two ends:
 *  between them the loop above the line has the area of the loop below it. */
export function vdwSaturation(kelvin: number): [number, number, number] {
  if (!(kelvin >= VDW_COLDEST_K && kelvin < vdwCritical()[0])) {
    throw new Error(`a line from ${VDW_COLDEST_K} K to below the critical temperature`);
  }
  const falls = (volume: number) => {
    const free = volume - CO2_B;
    return GAS_L_BAR * kelvin * volume ** 3 > 2 * CO2_A * free * free;
  };
  const dip = halve(CO2_B, 3 * CO2_B, falls);
  const peak = halve(3 * CO2_B, FARTHEST_L, (v) => !falls(v));
  const ends = (bar: number): [number, number] => [
    halve(CO2_B * (1 + 1e-9), dip, (v) => vdwBar(kelvin, v) > bar),
    halve(peak, FARTHEST_L, (v) => vdwBar(kelvin, v) > bar),
  ];
  const tooLow = (bar: number) => {
    const [liquid, gas] = ends(bar);
    const area = GAS_L_BAR * kelvin * Math.log((gas - CO2_B) / (liquid - CO2_B)) + CO2_A * (1 / gas - 1 / liquid);
    return area > bar * (gas - liquid);
  };
  const bar = halve(Math.max(LEAST_BAR, vdwBar(kelvin, dip)), vdwBar(kelvin, peak), tooLow);
  return [bar, ...ends(bar)];
}

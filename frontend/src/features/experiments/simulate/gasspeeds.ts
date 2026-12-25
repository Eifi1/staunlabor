/**
 * The speeds of a gas's molecules in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/molecular_speeds.py` — two hundred balls that collide in a flat box, the spread of
 * their speeds, Maxwell's curve and what it says of six gases — held to it by `simulate.test.ts`.
 *
 * Why here: the balls move at 60 frames a second. A change to the model is made in Python first.
 */

const BOLTZMANN = 1.380649e-23;
const AVOGADRO = 6.02214076e23;
const PRESSURE = 101_325;
const ZERO_C = 273.15;

export type GasName = "hydrogen" | "helium" | "nitrogen" | "oxygen" | "carbon_dioxide" | "xenon";
/** Each gas: grams a mole and kinetic diameter, pm. */
export const GASES: Record<GasName, [number, number]> = {
  hydrogen: [2.016, 289],
  helium: [4.0026, 260],
  nitrogen: [28.014, 364],
  oxygen: [31.998, 346],
  carbon_dioxide: [44.009, 330],
  xenon: [131.29, 396],
};
/** All equally fast, or one in ten with all the energy. */
type Start = "equal" | "few";
export const STARTS: Start[] = ["equal", "few"];
export const TEMPERATURE_C: [number, number] = [-50, 200];
export const LIMIT: [number, number] = [1, 3.5];
export const MOST_SEED = 9999;

const COUNT = 200;
const ROW = 20;
export const HALF_WIDTH = 1.2;
export const RADIUS = 0.02;
const DEPTH = 0.03;
const STEP = 0.005;
const FEW = 10;
export const BIN = 0.18;
const BINS = 20;
const LOOK = 10;
const MEMORY = 8;
export const SETTLED = 20;

/** The engine's `Setup`: the gas, its temperature, °C, from how many times the mean speed "fast" is, the start and the draw. */
export interface Setup {
  gas: GasName;
  temperature_c: number;
  limit: number;
  start: Start;
  seed: number;
}

/** A ball: x from −1.2 to 1.2, y from 0 to 1, z, and the three parts of its velocity in units of the root mean square. */
type Ball = [x: number, y: number, z: number, u: number, v: number, w: number];

/** The engine's `Gas`: the balls, steps and collisions since the start, the running means of the bins' shares and of the mean
 *  speed. */
export interface Gas {
  balls: Ball[];
  steps: number;
  hits: number;
  shares: number[];
  mean: number;
}

/** The engine's `Figures`: speeds in m/s, the share faster than the limit, the free path in nm, collisions a nanosecond. */
export interface SpeedFigures {
  probable_ms: number;
  mean_ms: number;
  rms_ms: number;
  faster: number;
  path_nm: number;
  hits_ns: number;
}

function checkSetup({ gas, temperature_c, limit, start, seed }: Setup): void {
  if (!Object.hasOwn(GASES, gas)) throw new Error(`the gas is one of ${Object.keys(GASES).join(", ")}`);
  if (!(temperature_c >= TEMPERATURE_C[0] && temperature_c <= TEMPERATURE_C[1])) {
    throw new Error(`the gas is at ${TEMPERATURE_C[0]} to ${TEMPERATURE_C[1]} °C`);
  }
  if (!(limit >= LIMIT[0] && limit <= LIMIT[1])) {
    throw new Error(`fast begins at ${LIMIT[0]} to ${LIMIT[1]} times the mean speed`);
  }
  if (!STARTS.includes(start)) throw new Error(`the balls start as one of ${STARTS.join(", ")}`);
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
}

/** Mulberry32 from `seed`: each call gives the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Any direction in space, all alike: a point in the unit ball, drawn again until it is in it. */
function direction(draw: () => number): [number, number, number] {
  for (;;) {
    const a = 2 * draw() - 1;
    const b = 2 * draw() - 1;
    const c = 2 * draw() - 1;
    const r = Math.sqrt(a * a + b * b + c * c);
    if (r > 0.01 && r <= 1) return [a / r, b / r, c / r];
  }
}

/** A ball's speed, the root mean square being the unit. */
export const speedOf = ([, , , u, v, w]: Ball) => Math.sqrt(u * u + v * v + w * w);

/** This moment's shares in the bins, the last one with all that is faster, and its mean speed. */
function look(balls: readonly Ball[]): { shares: number[]; mean: number } {
  const shares = new Array<number>(BINS).fill(0);
  let total = 0;
  for (const ball of balls) {
    const speed = speedOf(ball);
    shares[Math.min(BINS - 1, Math.floor(speed / BIN))] += 1 / COUNT;
    total += speed;
  }
  return { shares, mean: total / COUNT };
}

/** The balls in rows, their depth and directions drawn. */
export function fresh(setup: Setup): Gas {
  checkSetup(setup);
  const draw = mulberry(setup.seed);
  const pitch = (2 * HALF_WIDTH) / ROW;
  const rise = ROW / COUNT;
  const balls = Array.from({ length: COUNT }, (_, i): Ball => {
    const z = DEPTH * draw();
    const [a, b, c] = direction(draw);
    const speed = setup.start === "equal" ? 1 : i % FEW === FEW / 2 ? Math.sqrt(FEW) : 0;
    const x = ((i % ROW) + 0.5) * pitch - HALF_WIDTH;
    const y = (Math.floor(i / ROW) + 0.5) * rise;
    return [x, y, z, speed * a, speed * b, speed * c];
  });
  return { balls, steps: 0, hits: 0, ...look(balls) };
}

const WALLS = [
  [RADIUS - HALF_WIDTH, HALF_WIDTH - RADIUS],
  [RADIUS, 1 - RADIUS],
  [0, DEPTH],
] as const;

/** One step straight on; the walls throw back like a mirror. */
function fly(balls: Ball[]): void {
  for (const ball of balls) {
    for (let axis = 0; axis < 3; axis++) {
      const [low, high] = WALLS[axis];
      let at = ball[axis] + ball[axis + 3] * STEP;
      if (at < low) {
        at = 2 * low - at;
        ball[axis + 3] = -ball[axis + 3];
      } else if (at > high) {
        at = 2 * high - at;
        ball[axis + 3] = -ball[axis + 3];
      }
      ball[axis] = at;
    }
  }
}

/** Two balls that overlap and approach swap their speeds along the line between them: 1 if they did. */
function hit(p: Ball, q: Ball): number {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const apart = dx * dx + dy * dy + dz * dz;
  if (apart >= 4 * RADIUS * RADIUS) return 0;
  const closing = (q[3] - p[3]) * dx + (q[4] - p[4]) * dy + (q[5] - p[5]) * dz;
  if (closing >= 0) return 0;
  const swap = closing / apart;
  p[3] += swap * dx;
  p[4] += swap * dy;
  p[5] += swap * dz;
  q[3] -= swap * dx;
  q[4] -= swap * dy;
  q[5] -= swap * dz;
  return 1;
}

/** Every pair that touches, found from left to right: how many collisions. */
function collide(balls: readonly Ball[]): number {
  const row = [...balls].sort((a, b) => a[0] - b[0]);
  let hits = 0;
  for (let i = 0; i < COUNT; i++) {
    for (let j = i + 1; j < COUNT && row[j][0] - row[i][0] < 2 * RADIUS; j++) hits += hit(row[i], row[j]);
  }
  return hits;
}

/** The gas `steps` steps on. */
export function advance(gas: Gas, steps: number): Gas {
  const balls = gas.balls.map((ball): Ball => [...ball]);
  let { hits, shares, mean } = gas;
  for (let k = gas.steps + 1; k <= gas.steps + steps; k++) {
    fly(balls);
    hits += collide(balls);
    if (k % LOOK === 0) {
      const now = look(balls);
      shares = shares.map((old, i) => old + (now.shares[i] - old) / MEMORY);
      mean += (now.mean - mean) / MEMORY;
    }
  }
  return { balls, steps: gas.steps + steps, hits, shares, mean };
}

/** How often a ball has hit another since the start, on average: each collision has two. */
export const collisionsEach = (gas: Gas) => (2 * gas.hits) / COUNT;

/** On until every ball has had `SETTLED` collisions on average. */
export function settle(from: Gas): Gas {
  let gas = from;
  while (collisionsEach(gas) < SETTLED) gas = advance(gas, LOOK);
  return gas;
}

/** Maxwell's spread: the share per unit of speed, the root mean square being the unit. */
export function density(speed: number): number {
  return (4 / Math.sqrt(Math.PI)) * 1.5 ** 1.5 * speed * speed * Math.exp(-1.5 * speed * speed);
}

/** The share of the molecules faster than `limit` times the mean speed, summed by Simpson's rule. */
function shareAbove(limit: number): number {
  const low = (2 * limit) / Math.sqrt(Math.PI);
  const slices = 400;
  const width = 4;
  let total = 0;
  for (let i = 0; i <= slices; i++) {
    const x = low + (i * width) / slices;
    const weight = i === 0 || i === slices ? 1 : i % 2 === 1 ? 4 : 2;
    total += weight * x * x * Math.exp(-x * x);
  }
  return (((total * width) / slices / 3) * 4) / Math.sqrt(Math.PI);
}

/** What the page says of the gas once it has settled. */
export function figures(setup: Setup): SpeedFigures {
  checkSetup(setup);
  const [grams, diameterPm] = GASES[setup.gas];
  const warmth = BOLTZMANN * (setup.temperature_c + ZERO_C);
  const square = (warmth * AVOGADRO) / (grams / 1000);
  const mean = Math.sqrt((8 * square) / Math.PI);
  const diameter = diameterPm * 1e-12;
  const path = (warmth / (Math.sqrt(2) * Math.PI * diameter * diameter * PRESSURE)) * 1e9;
  return {
    probable_ms: Math.sqrt(2 * square),
    mean_ms: mean,
    rms_ms: Math.sqrt(3 * square),
    faster: shareAbove(setup.limit),
    path_nm: path,
    hits_ns: mean / path,
  };
}

/**
 * Why a cloud becomes a disc, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/star_birth_disc.py` — the cloud drawn from a seed, the run of clumps that
 * circle the middle and bump into one another, the page's figures, two clumps that stick, and the planets' common
 * plane — held to it by `simulate.test.ts`.
 *
 * Why here: the reader watches the clumps at 60 frames a second and draws new clouds. The run holds nothing but sums,
 * products and roots, and sorts as the engine does, so both give the same clumps. A change to the model is made in
 * Python first.
 */

export const CLUMPS = 800;
export const TOUCH = 0.06;
export const INNER = 0.5;
export const STAR_RADIUS = 0.1;
export const FAR = 3.0;
export const HARD = 0.1;
export const STEPS_A_ROUND = 600;
export const ROUNDS = 10;
export const DT = (2 * Math.PI) / STEPS_A_ROUND;
export const MOST_SEED = 2 ** 32 - 1;
export const SUN_GM = 1.32712e20;
export const SUN_MASS = 1_988_400.0;
export const SUN_SPIN = 1.92e41;
export const AU_M = 1.495978707e11;
export const PLANETS = {
  mercury: [0.330103, 0.38709927, 0.20563593, 7.00497902, 48.33076593],
  venus: [4.86731, 0.72333566, 0.00677672, 3.39467605, 76.67984255],
  earth: [5.97217, 1.00000261, 0.01671123, -0.00001531, 0.0],
  mars: [0.641691, 1.52371034, 0.0933941, 1.84969142, 49.55953891],
  jupiter: [1898.125, 5.202887, 0.04838624, 1.30439695, 100.47390909],
  saturn: [568.317, 9.53667594, 0.05386179, 2.48599187, 113.66242448],
  uranus: [86.8099, 19.18916464, 0.04725744, 0.77263783, 74.01692503],
  neptune: [102.4092, 30.06992276, 0.00859048, 1.77004347, 131.78422574],
};

const MULBERRY = 0x6d2b79f5;

export type PlanetName = keyof typeof PLANETS;
export const PLANET_NAMES = Object.keys(PLANETS) as PlanetName[];

/** The engine's `Setup`. */
export interface Setup {
  share_pct: number;
  bounce: number;
  seed: number;
}

/** A clump: its place, then its velocity. */
type Clump = number[];

/** The engine's `State`. */
export interface State {
  clumps: Clump[];
  start_spin: number;
  start_motion: number;
  steps: number;
  bumps: number;
  heat: number;
  swallowed: number;
  flung: number;
  swallowed_spin: number;
  flung_spin: number;
}

function checkSetup(s: Setup): void {
  if (!(Number.isInteger(s.share_pct) && s.share_pct >= 50 && s.share_pct <= 100)) {
    throw new Error("50 to 100 whole clumps of a hundred go round one way");
  }
  if (!(s.bounce >= 0 && s.bounce <= 1)) throw new Error("a bump gives back naught to all of the closing speed");
  if (!(Number.isInteger(s.seed) && s.seed >= 0 && s.seed <= MOST_SEED)) {
    throw new Error("a seed is a whole number of 32 bits");
  }
}

function mulberry(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + MULBERRY) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function inBall(draw: () => number): [number, number, number, number] {
  for (;;) {
    const x = 2 * draw() - 1;
    const y = 2 * draw() - 1;
    const z = 2 * draw() - 1;
    const r = Math.sqrt(x * x + y * y + z * z);
    if (r >= 0.01 && r <= 1) return [x, y, z, r];
  }
}

function onCircle(draw: () => number, r: number, [px, py, pz]: [number, number, number]): Clump {
  let x: number;
  let y: number;
  let z: number;
  let size: number;
  do {
    [x, y, z] = inBall(draw);
    const along = x * px + y * py + z * pz;
    x -= along * px;
    y -= along * py;
    z -= along * pz;
    size = Math.sqrt(x * x + y * y + z * z);
  } while (size < 0.01);
  x /= size;
  y /= size;
  z /= size;
  const v = 1 / Math.sqrt(r);
  return [r * x, r * y, r * z, v * (py * z - pz * y), v * (pz * x - px * z), v * (px * y - py * x)];
}

/** A clump's angular momentum about the axis, for each unit of its mass. */
export const spin = (c: Clump): number => c[0] * c[4] - c[1] * c[3];

const sum = (values: number[]): number => values.reduce((all, one) => all + one, 0);

export function cloud(setup: Setup): State {
  checkSetup(setup);
  const draw = mulberry(setup.seed);
  const fours = CLUMPS / 4;
  const against = Math.floor(((100 - setup.share_pct) * 2 * fours) / 100 + 0.5);
  const clumps: Clump[] = [];
  for (let four = 0; four < fours; four += 1) {
    let r = 0;
    while (r < INNER) r = inBall(draw)[3];
    const [x, y, z, size] = inBall(draw);
    const pole = [x / size, y / size, Math.abs(z) / size];
    for (const sign of [1, four < against ? -1 : 1]) {
      for (const side of [1, -1]) {
        clumps.push(onCircle(draw, r, [side * pole[0], side * pole[1], sign * pole[2]]));
      }
    }
  }
  return {
    clumps,
    start_spin: sum(clumps.map(spin)),
    start_motion: sum(clumps.map((c) => c[3] * c[3] + c[4] * c[4] + c[5] * c[5])) / 2,
    steps: 0,
    bumps: 0,
    heat: 0,
    swallowed: 0,
    flung: 0,
    swallowed_spin: 0,
    flung_spin: 0,
  };
}

function move(c: Clump): void {
  let [x, y, z] = c;
  let q = x * x + y * y + z * z;
  let g = DT / 2 / (q * Math.sqrt(q));
  const u = c[3] - g * x;
  const v = c[4] - g * y;
  const w = c[5] - g * z;
  x += DT * u;
  y += DT * v;
  z += DT * w;
  q = x * x + y * y + z * z;
  g = DT / 2 / (q * Math.sqrt(q));
  c[0] = x;
  c[1] = y;
  c[2] = z;
  c[3] = u - g * x;
  c[4] = v - g * y;
  c[5] = w - g * z;
}

/** The engine's `bump`: how fast they closed in, or null where the two do not touch or do not close in. */
function bump(a: Clump, b: Clump, bounce: number): number | null {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  if (dy > TOUCH || dy < -TOUCH) return null;
  const q = dx * dx + dy * dy + dz * dz;
  if (q > TOUCH * TOUCH) return null;
  const closing = (b[3] - a[3]) * dx + (b[4] - a[4]) * dy + (b[5] - a[5]) * dz;
  if (closing >= 0) return null;
  const g = (((1 + bounce) / 2) * closing) / q;
  a[3] += g * dx;
  a[4] += g * dy;
  a[5] += g * dz;
  b[3] -= g * dx;
  b[4] -= g * dy;
  b[5] -= g * dz;
  return -closing / Math.sqrt(q);
}

function step(state: State, bounce: number): void {
  const kept: Clump[] = [];
  for (const c of state.clumps) {
    move(c);
    const q = c[0] * c[0] + c[1] * c[1] + c[2] * c[2];
    if (q < STAR_RADIUS * STAR_RADIUS) {
      state.swallowed += 1;
      state.swallowed_spin += spin(c);
    } else if (q > FAR * FAR) {
      state.flung += 1;
      state.flung_spin += spin(c);
    } else {
      kept.push(c);
    }
  }
  kept.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < kept.length; i += 1) {
    for (let j = i + 1; j < kept.length && kept[j][0] - kept[i][0] <= TOUCH; j += 1) {
      const speed = bump(kept[i], kept[j], bounce);
      if (speed !== null) {
        state.heat += ((1 - bounce * bounce) / 4) * speed * speed;
        if (speed > HARD) state.bumps += 1;
      }
    }
  }
  state.clumps = kept;
  state.steps += 1;
}

export function later(state: State, bounce: number, steps: number): State {
  if (!(state.steps + steps >= 0 && state.steps + steps <= ROUNDS * STEPS_A_ROUND)) {
    throw new Error(`a run takes naught to ${ROUNDS * STEPS_A_ROUND} steps`);
  }
  const after = { ...state, clumps: state.clumps.map((c) => [...c]) };
  for (let k = 0; k < steps; k += 1) step(after, bounce);
  return after;
}

/** The engine's `DiscFigures`. */
export interface DiscFigures {
  rounds: number;
  left: number;
  swallowed: number;
  flung: number;
  same_way: number | null;
  angle_deg: number | null;
  spin: number | null;
  swallowed_spin: number | null;
  left_spin: number | null;
  bumps_each: number;
  heat: number;
}

const degrees = (radians: number) => (radians * 180) / Math.PI;

export function figures(setup: Setup, state: State): DiscFigures {
  const { clumps } = state;
  const n = clumps.length;
  const heights = clumps
    .map((c) => Math.abs(c[2]) / Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]))
    .sort((a, b) => a - b);
  const circling = sum(clumps.map(spin));
  const share = (part: number) => (setup.share_pct > 50 ? part / state.start_spin : null);
  return {
    rounds: state.steps / STEPS_A_ROUND,
    left: n,
    swallowed: state.swallowed,
    flung: state.flung,
    same_way: n > 0 ? clumps.filter((c) => spin(c) > 0).length / n : null,
    angle_deg: n > 0 ? degrees(Math.asin(heights[Math.floor(n / 2)])) : null,
    spin: share(circling + state.swallowed_spin + state.flung_spin),
    swallowed_spin: share(state.swallowed_spin),
    left_spin: share(circling),
    bumps_each: (2 * state.bumps) / CLUMPS,
    heat: state.heat / state.start_motion,
  };
}

/** The engine's `Meeting`. */
export interface Meeting {
  speed: number;
  size: number;
}

export function meeting(tiltDeg: number): Meeting {
  if (!(tiltDeg >= 0 && tiltDeg <= 90)) throw new Error("a circle is tilted by naught to 90 degrees");
  const speed = Math.cos((tiltDeg * Math.PI) / 180);
  return { speed, size: speed * speed };
}

/** The engine's `SolarSystem`. */
export interface SolarSystem {
  tilts: Record<PlanetName, number>;
  spins: Record<PlanetName, number>;
  sun_spin: number;
  sun_mass: number;
}

export function solar(): SolarSystem {
  const planets = PLANET_NAMES.map((name) => {
    const [mass, a, e, tilt, node] = PLANETS[name];
    const i = (tilt * Math.PI) / 180;
    const o = (node * Math.PI) / 180;
    return {
      name,
      mass,
      spin: mass * 1e24 * Math.sqrt(SUN_GM * a * AU_M * (1 - e * e)),
      pole: [Math.sin(i) * Math.sin(o), -Math.sin(i) * Math.cos(o), Math.cos(i)],
    };
  });
  const total = [0, 1, 2].map((axis) => sum(planets.map((p) => p.spin * p.pole[axis])));
  const size = Math.sqrt(sum(total.map((part) => part * part)));
  const whole = size + SUN_SPIN;
  const along = planets.map((p) => sum(p.pole.map((part, axis) => part * total[axis])) / size);
  const named = (values: number[]) =>
    Object.fromEntries(PLANET_NAMES.map((name, k) => [name, values[k]])) as Record<PlanetName, number>;
  return {
    tilts: named(along.map((c) => degrees(Math.acos(Math.min(1, c))))),
    spins: named(planets.map((p, k) => (p.spin * along[k]) / whole)),
    sun_spin: SUN_SPIN / whole,
    sun_mass: SUN_MASS / (SUN_MASS + sum(planets.map((p) => p.mass))),
  };
}

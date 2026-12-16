/**
 * The branching ink, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ink_fractal.py` — the seeded generator
 * (Mulberry32), the walkers launched on a ring, stepping two bits at a time and
 * jumping far from the cluster, the sticking try, the radius of gyration as the
 * cluster grows and the fit of its dimension, the newest particles' places, and
 * the ink's fastest-growing finger width and Saffman and Taylor's finger —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the page grows thousands of particles while the reader watches,
 * a few dozen a frame. Every step is an integer one (`Math.imul`, `>>>`, a
 * product below 2⁵³), so a seed grows the same cluster here as in the engine,
 * place for place; the fit's logarithms may differ in their last bit between
 * two libraries, so its numbers are held to a part in 10⁹. There is no route; a
 * change is made in Python first. Not ported: the engine's search of the
 * fastest wave and its growth rate, which only the checks read; the refusals,
 * which the page's sliders keep clear of; the exhibit's run, which comes with
 * the defaults the page fetches; and the engine's list of draws, which the
 * tests read from `Growth`'s own generator.
 */

/** The most particles one run grows, and the least sticking probability. */
export const MOST_PARTICLES = 5000;
export const LEAST_STICKING = 0.05;
/** Walkers start this far beyond the farthest particle; removed at this many launch radii. */
export const LAUNCH_GAP = 5;
export const KILL_FACTOR = 3;
/** The fit's counts: a quarter of a doubling apart from 50 on, each doubled. */
export const FIT_BASE = [50, 59, 71, 84] as const;
/** DLA's dimension in the plane. */
export const DLA_DIMENSION = 1.71;
/** The measured cell's silicone oil, its gap and its boundary's speed, SI
 *  units, and the page's gap and speed ranges. */
export const OIL_VISCOSITY_PA_S = 0.0506;
export const OIL_TENSION_N_M = 0.0205;
export const CELL_GAP_M = 0.000508;
export const CELL_SPEED_M_S = 0.0025;
export const GAP_RANGE_M = [0.00005, 0.002] as const;
export const SPEED_RANGE_M_S = [0.0001, 0.1] as const;
/** The share of a long channel one finger fills. */
export const FINGER_SHARE = 0.5;

const STEP = 0x6d2b79f5;
const TWO_32 = 4294967296;
/** The distance map: a square of this half-width round the seed, far beyond
 *  any cluster of `MOST_PARTICLES` (it is read only next to the cluster), each
 *  place its lattice distance to the nearest particle, up to `NEAR`. */
const HALF = 512;
const SIDE = 2 * HALF;
const NEAR = 16;
const DX = [1, -1, 0, 0];
const DY = [0, 0, 1, -1];

/** The ones in a 32-bit word. */
function popcount(word: number): number {
  let v = word - ((word >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

/**
 * One run, grown a few particles at a time: the generator, the occupied
 * places, each particle in the order it stuck (the seed first), and the
 * walkers' counts.
 */
export class Growth {
  readonly xs: number[] = [0];
  readonly ys: number[] = [0];
  walkers = 0;
  killed = 0;
  contacts = 0;
  steps = 0;
  /** The farthest particle's squared distance from the seed. */
  reach2 = 0;
  private readonly sticking: number;
  private state: number;
  private bits = 0;
  private left = 0;
  private readonly near = new Uint8Array(SIDE * SIDE).fill(NEAR);

  constructor(sticking: number, seed: number) {
    this.sticking = sticking;
    this.state = seed >>> 0;
    this.mark(0, 0);
  }

  word(): number {
    this.state = (this.state + STEP) >>> 0;
    const s = this.state;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  /** Grows until the cluster holds `count` particles. */
  grow(count: number): void {
    while (this.xs.length < count) this.walk();
  }

  private nearAt(x: number, y: number): number {
    return this.near[(x + HALF) * SIDE + y + HALF];
  }

  /** A new particle: every place fewer than `NEAR` steps from it learns how
   *  near the cluster now is (0 on it, 1 next to it). */
  private mark(x: number, y: number): void {
    for (let dx = 1 - NEAR; dx < NEAR; dx++) {
      const span = NEAR - 1 - Math.abs(dx);
      const row = (x + dx + HALF) * SIDE + y + HALF;
      for (let dy = -span; dy <= span; dy++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (this.near[row + dy] > d) this.near[row + dy] = d;
      }
    }
  }

  private binomial(k: number): number {
    let total = 0;
    while (k >= 32) {
      total += popcount(this.word());
      k -= 32;
    }
    if (k > 0) total += popcount(this.word() >>> (32 - k));
    return total;
  }

  private launch(radius: number): [number, number] {
    this.walkers += 1;
    const span = 2 * radius + 3;
    const low = radius * radius;
    const high = (radius + 1) * (radius + 1);
    for (;;) {
      const x = Math.floor((this.word() * span) / TWO_32) - radius - 1;
      const y = Math.floor((this.word() * span) / TWO_32) - radius - 1;
      const d2 = x * x + y * y;
      if (low <= d2 && d2 < high) return [x, y];
    }
  }

  private jump(x: number, y: number, k: number): [number, number] {
    const u = 2 * this.binomial(k) - k;
    const v = 2 * this.binomial(k) - k;
    this.steps += k;
    return [x + (u + v) / 2, y + (u - v) / 2];
  }

  private step(x: number, y: number): [number, number] {
    if (this.left === 0) {
      this.bits = this.word();
      this.left = 16;
    }
    const d = this.bits & 3;
    this.bits >>>= 2;
    this.left -= 1;
    this.steps += 1;
    const nx = x + DX[d];
    const ny = y + DY[d];
    return this.nearAt(nx, ny) === 0 ? [x, y] : [nx, ny];
  }

  private sticks(x: number, y: number): boolean {
    if (this.nearAt(x, y) !== 1) return false;
    this.contacts += 1;
    return this.sticking >= 1 || this.word() / TWO_32 < this.sticking;
  }

  private walk(): void {
    const reach = Math.floor(Math.sqrt(this.reach2)) + 1;
    const radius = reach + LAUNCH_GAP;
    const kill2 = (KILL_FACTOR * radius) ** 2;
    let [x, y] = this.launch(radius);
    for (;;) {
      const d2 = x * x + y * y;
      if (d2 > kill2) {
        this.killed += 1;
        [x, y] = this.launch(radius);
        continue;
      }
      let k = Math.floor(Math.sqrt(d2)) - reach - 1;
      if (k < 2) k = this.nearAt(x, y) - 2;
      if (k >= 2) {
        [x, y] = this.jump(x, y, k);
        continue;
      }
      [x, y] = this.step(x, y);
      if (this.sticks(x, y)) break;
    }
    this.mark(x, y);
    this.xs.push(x);
    this.ys.push(y);
    this.reach2 = Math.max(this.reach2, x * x + y * y);
  }
}

/** A cluster of `particles`, grown at once. */
export function grow(particles: number, sticking: number, seed: number): Growth {
  const run = new Growth(sticking, seed);
  run.grow(particles);
  return run;
}

/** The radius of gyration of the first n particles, n from 1 on. */
export function gyrationRadii(xs: readonly number[], ys: readonly number[]): number[] {
  const out: number[] = [];
  let sx = 0;
  let sy = 0;
  let s2 = 0;
  for (let i = 0; i < xs.length; i++) {
    const n = i + 1;
    sx += xs[i];
    sy += ys[i];
    s2 += xs[i] * xs[i] + ys[i] * ys[i];
    const mx = sx / n;
    const my = sy / n;
    out.push(Math.sqrt(Math.max(0, s2 / n - mx * mx - my * my)));
  }
  return out;
}

/** The fit's counts up to `particles`: 50, 59, 71, 84, then each doubled. */
export function ladder(particles: number): number[] {
  const counts: number[] = [];
  for (const base of FIT_BASE) for (let j = 0; j < 16; j++) counts.push(base * 2 ** j);
  return counts.sort((a, b) => a - b).filter((n) => n <= particles);
}

/** The least-squares line of ln N against ln R_g. */
export interface Fit {
  dimension: number;
  meanLogRadius: number;
  meanLogCount: number;
  points: number;
}

/** The slope of ln N against ln R_g(N) over the ladder's counts; null below 71 particles. */
export function fit(xs: readonly number[], ys: readonly number[]): Fit | null {
  const counts = ladder(xs.length);
  if (counts.length < 3) return null;
  const radii = gyrationRadii(xs, ys);
  const lx = counts.map((n) => Math.log(radii[n - 1]));
  const ly = counts.map((n) => Math.log(n));
  const mx = lx.reduce((a, b) => a + b, 0) / lx.length;
  const my = ly.reduce((a, b) => a + b, 0) / ly.length;
  let sxy = 0;
  let sxx = 0;
  lx.forEach((a, k) => {
    sxy += (a - mx) * (ly[k] - my);
    sxx += (a - mx) ** 2;
  });
  return { dimension: sxy / sxx, meanLogRadius: mx, meanLogCount: my, points: counts.length };
}

/** Where the newest tenth of the particles stuck: the shares of them within
 *  `inner` and beyond `outer` of the cluster's reach as each arrived, and the
 *  share of all particles within `inner` of the final reach. */
export function newestPlaces(
  xs: readonly number[],
  ys: readonly number[],
  inner = 0.5,
  outer = 0.8,
): { inside: number; outside: number; allInside: number } {
  const first = xs.length - Math.max(1, Math.floor(xs.length / 10));
  let reach2 = 0;
  for (let i = 0; i < first; i++) reach2 = Math.max(reach2, xs[i] * xs[i] + ys[i] * ys[i]);
  let inside = 0;
  let outside = 0;
  for (let i = first; i < xs.length; i++) {
    const d2 = xs[i] * xs[i] + ys[i] * ys[i];
    if (d2 < inner * inner * reach2) inside += 1;
    if (d2 > outer * outer * reach2) outside += 1;
    reach2 = Math.max(reach2, d2);
  }
  let everyone = 0;
  for (let i = 0; i < xs.length; i++) if (xs[i] * xs[i] + ys[i] * ys[i] < inner * inner * reach2) everyone += 1;
  const count = xs.length - first;
  return { inside: inside / count, outside: outside / count, allInside: everyone / xs.length };
}

/** The fastest-growing wavelength, λc = π·b·√(σ/(µ·V)), in metres. */
export function fastestWavelengthM(
  gapM: number,
  speedMS: number,
  viscosityPaS = OIL_VISCOSITY_PA_S,
  tensionNM = OIL_TENSION_N_M,
): number {
  return Math.PI * gapM * Math.sqrt(tensionNM / (viscosityPaS * speedMS));
}

/** Saffman and Taylor's finger in a channel of half-width 1, tip at the origin:
 *  its half-width at x ≤ 0. */
export function fingerHalfWidth(x: number, share = FINGER_SHARE): number {
  return ((2 * share) / Math.PI) * Math.acos(Math.exp((Math.PI * x) / (2 * (1 - share))));
}

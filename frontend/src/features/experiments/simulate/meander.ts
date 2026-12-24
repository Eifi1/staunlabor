/**
 * Why a river winds, ported from the engine (`river_meander.py`), which has the model, its sources and what it leaves
 * out: a river's centre line moved sideways by its own bends and those upstream, its loops cut off where two reaches
 * meet. Held to the engine by `engine-cases.json`.
 */

/** How the river begins: one small bend, slightly crooked all along, or even bends. */
export type Start = "one" | "crooked" | "even";
/** The bank's rate, m a year; the weights of the bend here and of those upstream; the bed's friction factor. */
export const ERODE_M_YR = 60.0;
export const HERE = -1.0;
export const UPSTREAM = 2.5;
export const FRICTION = 0.011;
/** Two reaches nearer than this many widths join. */
export const NECK_WIDTHS = 2.0;
/** The valley's computed piece, the points' spacing, m, the step and the page's longest run, years. */
export const VALLEY_M = 12_000.0;
export const SPACING_M = 50.0;
export const STEP_YR = 0.04;
export const MOST_YR = 300.0;
/** After this many steps the necks are looked at and the points spread evenly again. */
export const TIDY_STEPS = 5;
export const LOOP_NECKS = 3.0;
/** From this sinuosity on a river is called meandering. */
export const MEANDERING = 1.5;
export const BEND_M = 600.0;
export const CROOKED_WAVES = [3, 24] as const;

export const NARROWEST_M = 100.0;
export const WIDEST_M = 300.0;
export const SHALLOWEST_M = 5.0;
export const DEEPEST_M = 10.0;
export const SMALLEST_M = 5.0;
export const LARGEST_M = 400.0;
export const FEWEST_BENDS = 3;
export const MOST_BENDS = 15;

export interface Setup {
  start: Start;
  /** How far the river first strays from the straight line, m. */
  size_m: number;
  /** The even bends along the valley. */
  bends: number;
  width_m: number;
  depth_m: number;
}

/** A loop cut off: its points, and the step it was cut at. */
export interface Loop {
  x: readonly number[];
  y: readonly number[];
  step: number;
}

export interface River {
  /** The centre line's points, downstream; after the last comes the first, one valley further on. */
  x: readonly number[];
  y: readonly number[];
  steps: number;
  cut: readonly Loop[];
}

export interface RiverFigures {
  years: number;
  sinuosity: number;
  length_km: number;
  belt_m: number;
  cut_offs: number;
  memory_m: number;
  fastest_m: number;
  fastest_widths: number;
  growth_percent: number;
  shortest_m: number;
  drift_m_yr: number;
  even_m: number | null;
  even_percent: number | null;
}

/** The engine's `Setup.__post_init__`. */
export function checkSetup(setup: Setup): void {
  const inside = (v: number, lo: number, hi: number) => v >= lo && v <= hi;
  if (!["one", "crooked", "even"].includes(setup.start))
    throw new Error("the river starts with one bend, crooked or in even bends");
  if (!inside(setup.size_m, SMALLEST_M, LARGEST_M)) throw new Error("the first bend is 5 to 400 m high");
  if (!Number.isInteger(setup.bends) || !inside(setup.bends, FEWEST_BENDS, MOST_BENDS))
    throw new Error("there are 3 to 15 even bends");
  if (!inside(setup.width_m, NARROWEST_M, WIDEST_M)) throw new Error("the river is 100 to 300 m wide");
  if (!inside(setup.depth_m, SHALLOWEST_M, DEEPEST_M)) throw new Error("the river is 5 to 10 m deep");
}

/** `ℓ = D/(2·C_f)`: how far down the river a bend is still felt, to 1/e. */
const memoryM = (setup: Setup) => setup.depth_m / (2 * FRICTION);

/** `2πℓ/√(√Γ - 1)`: the bends that grow fastest. */
const fastestM = (setup: Setup) => (2 * Math.PI * memoryM(setup)) / Math.sqrt(Math.sqrt(UPSTREAM) - 1);

/** `2πℓ/√(Γ - 1)`: closer bends than these fade. */
const shortestM = (setup: Setup) => (2 * Math.PI * memoryM(setup)) / Math.sqrt(UPSTREAM + HERE);

/** `σ`: how fast slight bends of this wavelength grow, a year. */
function growth(setup: Setup, waveM: number): number {
  const q = (2 * Math.PI) / waveM;
  const felt = UPSTREAM / (1 + (q * memoryM(setup)) ** 2);
  return ERODE_M_YR * setup.width_m * q * q * (felt + HERE);
}

/** The same from one year to the next, per cent: `e^σ - 1`. */
const percent = (setup: Setup, waveM: number) => 100 * (Math.exp(growth(setup, waveM)) - 1);

/** How fast slight bends of this wavelength move down the valley, m a year. */
function drift(setup: Setup, waveM: number): number {
  const ql = ((2 * Math.PI) / waveM) * memoryM(setup);
  return (ERODE_M_YR * setup.width_m * UPSTREAM * ql * ql) / (1 + ql * ql) / memoryM(setup);
}

/** The growth of slight bends, in per cent a year, for each wavelength: the page's chart. */
export function growthCurve(setup: Setup, wavesM: readonly number[]): number[] {
  return wavesM.map((wave) => percent(setup, wave));
}

/** The river's first line over the valley, m aside of straight. */
function firstLine(setup: Setup, x: number): number {
  const turn = (2 * Math.PI * x) / VALLEY_M;
  if (setup.start === "even") return setup.size_m * Math.sin(setup.bends * turn);
  if (setup.start === "one") {
    const u = (x - VALLEY_M / 4) / BEND_M;
    return Math.abs(u) < 1 ? setup.size_m * (1 - u * u) ** 3 : 0;
  }
  const [first, last] = CROOKED_WAVES;
  let waves = 0;
  for (let n = first; n <= last; n += 1) waves += Math.sin(n * turn + 2.4 * n * n);
  return (setup.size_m * waves) / Math.sqrt((last - first + 1) / 2) / 2;
}

/** The river before the first year. */
export function start(setup: Setup): River {
  checkSetup(setup);
  const n = Math.round(VALLEY_M / SPACING_M);
  const x = Array.from({ length: n }, (_, k) => (k * VALLEY_M) / n);
  return spread({ x, y: x.map((at) => firstLine(setup, at)), steps: 0, cut: [] });
}

/** From each point to the one before it, m; the first one's is one valley back. */
function gapsOf({ x, y }: River): number[] {
  const last = x.length - 1;
  return x.map((at, i) => {
    const dx = at - (i ? x[i - 1] : x[last] - VALLEY_M);
    const dy = y[i] - y[i ? i - 1 : last];
    return Math.sqrt(dx * dx + dy * dy);
  });
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** The slope at each point of the parabola through it and its neighbours. */
function slopes({ x, y }: River, gaps: readonly number[]): { tx: number[]; ty: number[] } {
  const n = x.length;
  const tx: number[] = [];
  const ty: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const [a, b] = [gaps[i], gaps[j]];
    const bx = x[i] - (i ? x[i - 1] : x[n - 1] - VALLEY_M);
    const fx = (j ? x[j] : x[0] + VALLEY_M) - x[i];
    const by = y[i] - y[i ? i - 1 : n - 1];
    const fy = y[j] - y[i];
    tx.push(((bx / a) * b + (fx / b) * a) / (a + b));
    ty.push(((by / a) * b + (fy / b) * a) / (a + b));
  }
  return { tx, ty };
}

/** The points spread evenly along the river again, on a smooth line through the old ones. */
function spread(river: River): River {
  const { x, y } = river;
  const n = x.length;
  const gaps = gapsOf(river);
  const { tx, ty } = slopes(river, gaps);
  const total = sum(gaps);
  // The river is never so short that Python's rounding of a half to even would differ.
  const count = Math.round(total / SPACING_M);
  const outX: number[] = [];
  const outY: number[] = [];
  let i = 0;
  let passed = 0;
  for (let k = 0; k < count; k += 1) {
    const at = (k * total) / count;
    while (i < n - 1 && passed + gaps[(i + 1) % n] <= at) {
      passed += gaps[(i + 1) % n];
      i += 1;
    }
    const j = (i + 1) % n;
    const h = gaps[j];
    const u = (at - passed) / h;
    const endX = j ? x[j] : x[0] + VALLEY_M;
    // Hermite's cubic between the two points and their slopes.
    const p = (1 + 2 * u) * (1 - u) ** 2;
    const q = u * u * (3 - 2 * u);
    const r = u * (1 - u) ** 2 * h;
    const s = u * u * (u - 1) * h;
    outX.push(p * x[i] + q * endX + r * tx[i] + s * tx[j]);
    outY.push(p * y[i] + q * y[j] + r * ty[i] + s * ty[j]);
  }
  return { x: outX, y: outY, steps: river.steps, cut: river.cut };
}

/** The curvature at each point, 1/m, left bends positive, and the direction downstream there. */
function bendsOf({ x, y }: River, gaps: readonly number[]): { curve: number[]; dx: number[]; dy: number[] } {
  const n = x.length;
  const curve: number[] = [];
  const dx: number[] = [];
  const dy: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const ax = x[i] - (i ? x[i - 1] : x[n - 1] - VALLEY_M);
    const bx = (j ? x[j] : x[0] + VALLEY_M) - x[i];
    const ay = y[i] - y[i ? i - 1 : n - 1];
    const by = y[j] - y[i];
    const [cx, cy] = [ax + bx, ay + by];
    const chord = Math.sqrt(cx * cx + cy * cy);
    // One over the radius of the circle through three points.
    curve.push((2 * (ax * by - ay * bx)) / (gaps[i] * gaps[j] * chord));
    dx.push(cx / chord);
    dy.push(cy / chord);
  }
  return { curve, dx, dy };
}

/** The curvature averaged upstream with `e^(-ξ/ℓ)`, all round the ring. */
function feltOf(curve: readonly number[], gaps: readonly number[], memory: number): number[] {
  const keep = gaps.map((gap) => Math.exp(-gap / memory));
  const mean = (i: number) => (curve[i] + curve[i ? i - 1 : curve.length - 1]) / 2;
  let value = 0;
  let whole = 1;
  keep.forEach((k, i) => {
    value = k * value + (1 - k) * mean(i);
    whole *= k;
  });
  // What one trip round leaves is what the next one starts with.
  value /= 1 - whole;
  return keep.map((k, i) => (value = k * value + (1 - k) * mean(i)));
}

/** The river's points and once more the same, one valley further on. */
const twice = ({ x, y }: River) => ({ x: [...x, ...x.map((at) => at + VALLEY_M)], y: [...y, ...y] });

/** The first two points, as their numbers down the river, whose reaches have come within two widths. */
function neckOf(river: River, width: number): [number, number] | null {
  const n = river.x.length;
  const { x, y } = twice(river);
  const longest = Math.max(...gapsOf(river));
  const near = NECK_WIDTHS * width;
  const apart = Math.ceil((LOOP_NECKS * near) / SPACING_M);
  for (let i = 0; i < n; i += 1) {
    let j = i + apart;
    while (j < i + n - apart) {
      const gap = Math.sqrt((x[j] - x[i]) ** 2 + (y[j] - y[i]) ** 2);
      if (gap < near) return [i, j];
      // No point nearer along the river than what is missing can be the one.
      j += Math.max(1, Math.floor((gap - near) / longest));
    }
  }
  return null;
}

/** The loop from `i` to `j` left behind, the river straight across its neck. */
function cutLoop(river: River, i: number, j: number): River {
  const n = river.x.length;
  const { x, y } = twice(river);
  const back = j >= n ? VALLEY_M : 0;
  const loop: Loop = { x: x.slice(i, j + 1), y: y.slice(i, j + 1), step: river.steps };
  return {
    x: x.slice(j, i + n + 1).map((at) => at - back),
    y: y.slice(j, i + n + 1),
    steps: river.steps,
    cut: [...river.cut, loop],
  };
}

/** Every loop whose neck has closed cut off, and the points spread again. */
function tidy(setup: Setup, river: River): River {
  let now = river;
  let neck = neckOf(now, setup.width_m);
  while (neck) {
    now = spread(cutLoop(now, ...neck));
    neck = neckOf(now, setup.width_m);
  }
  return spread(now);
}

/** One step on: every point aside by its own bend and those upstream. */
function step(setup: Setup, river: River): River {
  const gaps = gapsOf(river);
  const { curve, dx, dy } = bendsOf(river, gaps);
  const felt = feltOf(curve, gaps, memoryM(setup));
  const slower = (sum(gaps) / VALLEY_M) ** (-2 / 3);
  const reach = ERODE_M_YR * setup.width_m * slower * STEP_YR;
  // To the right of a left bend: its outer bank.
  const aside = curve.map((here, i) => reach * (HERE * here + UPSTREAM * felt[i]));
  const moved: River = {
    x: river.x.map((at, i) => at + aside[i] * dy[i]),
    y: river.y.map((at, i) => at - aside[i] * dx[i]),
    steps: river.steps + 1,
    cut: river.cut,
  };
  return moved.steps % TIDY_STEPS ? moved : tidy(setup, moved);
}

/** `steps` steps on. */
export function run(setup: Setup, river: River, steps: number): River {
  if (!Number.isInteger(steps) || steps < 0 || steps > MOST_YR / STEP_YR)
    throw new Error("the river runs a whole number of steps, 300 years at the most");
  let now = river;
  for (let k = 0; k < steps; k += 1) now = step(setup, now);
  return now;
}

/** The page's numbers for the river as it lies. */
export function figures(setup: Setup, river: River): RiverFigures {
  checkSetup(setup);
  const length = sum(gapsOf(river));
  const fastest = fastestM(setup);
  const even = setup.start === "even" ? VALLEY_M / setup.bends : null;
  return {
    years: river.steps * STEP_YR,
    sinuosity: length / VALLEY_M,
    length_km: length / 1000,
    belt_m: Math.max(...river.y) - Math.min(...river.y),
    cut_offs: river.cut.length,
    memory_m: memoryM(setup),
    fastest_m: fastest,
    fastest_widths: fastest / setup.width_m,
    growth_percent: percent(setup, fastest),
    shortest_m: shortestM(setup),
    drift_m_yr: drift(setup, fastest),
    even_m: even,
    even_percent: even === null ? null : percent(setup, even),
  };
}

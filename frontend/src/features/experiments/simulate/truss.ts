/**
 * The truss bridge, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/truss_forces.py` — the joints and rods of
 * Warren's, Pratt's and Howe's bridge, the joints' equations solved at once, a rod's
 * force with the load on each deck joint in turn, Euler's load, and the shapes the
 * bridge goes through once a rod is out — held to it by `simulate.test.ts`.
 *
 * Why here: the load goes over the bridge at 60 frames a second and the rods' pulls
 * and pushes follow it. The linear solver is the inverted pendulum's
 * (`cartpole-matrix.ts`), as the engine's is. A change to the model is made in Python first.
 */
import { solve, transpose, type Matrix } from "./cartpole-matrix";

export type Kind = "warren" | "pratt" | "howe";
export type Spread = "one" | "all";
export type Part = "lower" | "upper" | "end" | "upright" | "diagonal";
export type Point = readonly [number, number];

export const KINDS: readonly Kind[] = ["warren", "pratt", "howe"];
export const SPREADS: readonly Spread[] = ["one", "all"];
export const STEEL_GPA = 200.0;
export const WATER_M = 6.0;
export const MOST_PANELS = 8;
export const STEP_M = 0.2;
export const MOST_STEPS = 400;
export const NAUGHT = 1e-9;
export const RESTS = 0.01;

/** The engine's `Bridge`. */
export interface Bridge {
  kind: Kind;
  panels: number;
  panel_m: number;
  height_m: number;
  load_kn: number;
  spread: Spread;
  at_m: number;
  rod_mm: number;
  out: number;
}

/** The engine's `Rod`. */
export interface Rod {
  a: number;
  b: number;
  part: Part;
}

/** The engine's `TrussFigures`. */
export interface TrussFigures {
  joints: number;
  rods: number;
  span_m: number;
  forces_kn: number[];
  lengths_m: number[];
  left_kn: number;
  right_kn: number;
  pull_kn: number;
  pull_rod: number;
  push_kn: number;
  push_rod: number;
  weakest_rod: number;
  breaks_kn: number | null;
  state: "stands" | "buckles" | "folds" | "loose";
}

export function rodCount(kind: Kind, panels: number): number {
  return 4 * panels - (kind === "warren" ? 1 : 3);
}

export function waysToMove(jointCount: number, rodsIn: number): number {
  return 2 * jointCount - 3 - rodsIn;
}

/** The engine's `Bridge.__post_init__`: the same bounds, the same refusals. */
function checkBridge(b: Bridge): void {
  if (!KINDS.includes(b.kind)) throw new Error(`the bridge is one of ${KINDS.join(", ")}`);
  if (!SPREADS.includes(b.spread)) throw new Error(`the load is one of ${SPREADS.join(", ")}`);
  if (!(Number.isInteger(b.panels) && b.panels >= 2 && b.panels <= MOST_PANELS && b.panels % 2 === 0)) {
    throw new Error(`the bridge has an even number of panels, 2 to ${MOST_PANELS}`);
  }
  const bounds: [string, number, number, number][] = [
    ["a panel's length", b.panel_m, 1, 20],
    ["the height", b.height_m, 1, 20],
    ["the load in kN", b.load_kn, 1, 10_000],
    ["the load's place", b.at_m, 0, b.panels * b.panel_m],
    ["a rod's thickness in mm", b.rod_mm, 10, 500],
  ];
  for (const [name, value, least, most] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
  if (!(Number.isInteger(b.out) && b.out >= 0 && b.out <= rodCount(b.kind, b.panels))) {
    throw new Error("the rod taken out is one of the bridge's, or 0 for none");
  }
}

export function joints(b: Bridge): Point[] {
  const { panels: n, panel_m: a, height_m: h } = b;
  const deck = Array.from({ length: n + 1 }, (_, i): Point => [i * a, 0]);
  const upper =
    b.kind === "warren"
      ? Array.from({ length: n }, (_, i): Point => [(i + 0.5) * a, h])
      : Array.from({ length: n - 1 }, (_, i): Point => [(i + 1) * a, h]);
  return [...deck, ...upper];
}

export function rods(b: Bridge): Rod[] {
  const n = b.panels;
  const out: Rod[] = Array.from({ length: n }, (_, i) => ({ a: i, b: i + 1, part: "lower" }));
  if (b.kind === "warren") {
    const top = n + 1;
    for (let i = 0; i < n - 1; i++) out.push({ a: top + i, b: top + i + 1, part: "upper" });
    for (let i = 0; i < n; i++) {
      out.push({ a: i, b: top + i, part: i === 0 ? "end" : "diagonal" });
      out.push({ a: top + i, b: i + 1, part: i === n - 1 ? "end" : "diagonal" });
    }
    return out;
  }
  for (let i = 1; i < n - 1; i++) out.push({ a: n + i, b: n + i + 1, part: "upper" });
  out.push({ a: 0, b: n + 1, part: "end" });
  for (let i = 1; i < n; i++) {
    out.push({ a: i, b: n + i, part: "upright" });
    if (i < n - 1) {
      const falls = i < n / 2 === (b.kind === "pratt");
      out.push(falls ? { a: n + i, b: i + 1, part: "diagonal" } : { a: i, b: n + i + 1, part: "diagonal" });
    }
  }
  out.push({ a: 2 * n - 1, b: n, part: "end" });
  return out;
}

export function jointLoadsKn(b: Bridge): number[] {
  const n = b.panels;
  const loads = joints(b).map(() => 0);
  if (b.spread === "all") {
    for (let i = 0; i <= n; i++) loads[i] = b.load_kn / n / (i > 0 && i < n ? 1 : 2);
    return loads;
  }
  const i = Math.min(n - 1, Math.floor(b.at_m / b.panel_m));
  const part = b.at_m / b.panel_m - i;
  loads[i] = b.load_kn * (1 - part);
  loads[i + 1] = b.load_kn * part;
  return loads;
}

/** The joints' equations: a column for each rod's pull, the pin's two pushes and the roller's one. */
function balance(at: readonly Point[], frame: readonly Rod[], right: number): Matrix {
  const a = Array.from({ length: 2 * at.length }, () => new Array<number>(frame.length + 3).fill(0));
  frame.forEach((r, k) => {
    const dx = at[r.b][0] - at[r.a][0];
    const dy = at[r.b][1] - at[r.a][1];
    const length = Math.sqrt(dx * dx + dy * dy);
    a[2 * r.a][k] = dx / length;
    a[2 * r.a + 1][k] = dy / length;
    a[2 * r.b][k] = -dx / length;
    a[2 * r.b + 1][k] = -dy / length;
  });
  const k = frame.length;
  a[0][k] = a[1][k + 1] = a[2 * right + 1][k + 2] = 1;
  return a;
}

function solved(b: Bridge, loads: readonly number[]): number[] {
  const down = loads.flatMap((w) => [0, w]);
  return solve(balance(joints(b), rods(b), b.panels), down).map((x) => (Math.abs(x) <= NAUGHT * b.load_kn ? 0 : x));
}

export function rodForcesKn(b: Bridge): number[] {
  return solved(b, jointLoadsKn(b)).slice(0, rodCount(b.kind, b.panels));
}

/** The force in rod `rod` (from 1) with the one load on each deck joint in turn. */
export function influenceKn(b: Bridge, rod: number): number[] {
  checkBridge(b);
  if (!(Number.isInteger(rod) && rod >= 1 && rod <= rodCount(b.kind, b.panels))) {
    throw new Error("the rod is one of the bridge's, counted from 1");
  }
  return Array.from(
    { length: b.panels + 1 },
    (_, i) => rodForcesKn({ ...b, spread: "one", at_m: i * b.panel_m })[rod - 1],
  );
}

export function bucklingKn(lengthM: number, rodMm: number): number {
  if (!(lengthM > 0 && rodMm > 0)) throw new Error("a rod has a length and a thickness");
  const secondMoment = (Math.PI * (rodMm / 1000) ** 4) / 64;
  return (Math.PI ** 2 * STEEL_GPA * 1e6 * secondMoment) / lengthM ** 2;
}

/** The one motion left without the rod `out`, the fastest joint at 1, and how fast the loads sink. */
function velocity(
  at: readonly Point[],
  b: Bridge,
  loads: readonly number[],
  along: readonly number[] | null,
): [number[], number] {
  const wanted = Array.from({ length: 2 * at.length }, (_, i) => (i === b.out - 1 ? 1 : 0));
  const v = solve(transpose(balance(at, rods(b), b.panels)), wanted);
  const fastest = Math.max(...at.map((_, i) => Math.sqrt(v[2 * i] ** 2 + v[2 * i + 1] ** 2)));
  const total = loads.reduce((s, w) => s + w, 0);
  const sinks = -loads.reduce((s, w, i) => s + w * v[2 * i + 1], 0) / total / fastest;
  const ahead = along ? v.reduce((s, p, i) => s + p * along[i], 0) : sinks;
  const sign = ahead >= 0 ? 1 : -1;
  return [v.map((x) => (sign * x) / fastest), sign * sinks];
}

const moved = (at: readonly Point[], v: readonly number[], s: number) =>
  at.map(([x, y], i): Point => [x + s * v[2 * i], y + s * v[2 * i + 1]]);

/** One Runge–Kutta step along the fold: the mean velocity, or none where the loads lie as low as
 *  they come or the rods have come into one line. */
function step(at: readonly Point[], b: Bridge, loads: readonly number[], way: number[] | null): number[] | null {
  try {
    const [v1, sinks] = velocity(at, b, loads, way);
    if (way && sinks < RESTS) return null;
    const [v2] = velocity(moved(at, v1, STEP_M / 2), b, loads, v1);
    const [v3] = velocity(moved(at, v2, STEP_M / 2), b, loads, v1);
    const [v4] = velocity(moved(at, v3, STEP_M), b, loads, v1);
    return v1.map((p, i) => (p + 2 * v2[i] + 2 * v3[i] + v4[i]) / 6);
  } catch {
    return null;
  }
}

/** The bridge's shapes as it folds without rod `out`, from the straight one on. */
export function fold(b: Bridge): Point[][] {
  checkBridge(b);
  let at = joints(b);
  const shapes = [at];
  if (b.out === 0 || rodForcesKn(b)[b.out - 1] === 0) return shapes;
  const loads = jointLoadsKn(b);
  let way: number[] | null = null;
  for (let i = 0; i < MOST_STEPS; i++) {
    way = step(at, b, loads, way);
    if (!way) break;
    at = moved(at, way, STEP_M);
    shapes.push(at);
    if (Math.min(...at.map(([, y]) => y)) <= -WATER_M) break;
  }
  return shapes;
}

function hardest(values: readonly number[]): [number, number] {
  const most = Math.max(...values);
  return most > 0 ? [most, values.findIndex((x) => x >= most * (1 - 1e-9)) + 1] : [0, 0];
}

export function figures(b: Bridge): TrussFigures {
  checkBridge(b);
  const at = joints(b);
  const frame = rods(b);
  const found = solved(b, jointLoadsKn(b));
  const forces = found.slice(0, frame.length);
  const lengths = frame.map((r) => Math.sqrt((at[r.b][0] - at[r.a][0]) ** 2 + (at[r.b][1] - at[r.a][1]) ** 2));
  const [pull, pullRod] = hardest(forces);
  const [push, pushRod] = hardest(forces.map((x) => -x));
  const [used, weakest] = hardest(forces.map((x, i) => -x / bucklingKn(lengths[i], b.rod_mm)));
  const folds = b.out !== 0 && forces[b.out - 1] !== 0;
  // Also without an idle rod too heavy a load buckles one: the others carry what they carried with it.
  const holds = used >= 1 ? "buckles" : b.out ? "loose" : "stands";
  return {
    joints: at.length,
    rods: frame.length,
    span_m: b.panels * b.panel_m,
    forces_kn: forces,
    lengths_m: lengths,
    left_kn: found[frame.length + 1],
    right_kn: found[frame.length + 2],
    pull_kn: pull,
    pull_rod: pullRod,
    push_kn: push,
    push_rod: pushRod,
    weakest_rod: weakest,
    breaks_kn: weakest ? b.load_kn / used : null,
    state: folds ? "folds" : holds,
  };
}

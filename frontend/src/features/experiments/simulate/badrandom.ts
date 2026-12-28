/**
 * Chance with stripes in the browser: `domain/experiments/bad_random.py`, function for function (`cases/badrandom.json`, checked from
 * both sides). The page asks no route. The engine's docstring has the model and its sources; this file only the arithmetic. Every
 * product stays below 2^53, so plain numbers reckon it exactly.
 */

export type MachineName = "randu" | "minstd" | "tiny";

/** `x' = (a·x + c) mod m`, how many numbers it gives before it starts over, and `s`, the planes' normal. */
interface Machine {
  a: number;
  c: number;
  m: number;
  period: number;
  normal: readonly [number, number, number];
}

const MACHINES: Readonly<Record<MachineName, Machine>> = {
  randu: { a: 65539, c: 0, m: 2147483648, period: 536870912, normal: [9, -6, 1] },
  minstd: { a: 16807, c: 0, m: 2147483647, period: 2147483646, normal: [90, -44, 631] },
  tiny: { a: 37, c: 1, m: 128, period: 128, normal: [2, 1, 1] },
};
export const POINTS = [200, 4000] as const;
export const YAW_DEG = [0, 360] as const;
export const TILT_DEG = [0, 90] as const;
/** The largest start; only odd ones. */
export const MOST_SEED = 2147483645;
const SLICE_HALF = 0.01;
const SLICE_OF = 30000;

/** The machine, its first number, how many points, and the look, degrees. */
export interface Setup {
  machine: MachineName;
  seed: number;
  points: number;
  yaw_deg: number;
  tilt_deg: number;
}

export interface Figures {
  different: number;
  planes: number;
  planes_used: number;
  most_planes: number;
  gap: number;
  period: number;
  sixes: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
/** The remainder with the divisor's sign, as Python's. */
const mod = (value: number, by: number) => ((value % by) + by) % by;

function machineOf(name: MachineName): Machine {
  if (!Object.hasOwn(MACHINES, name)) throw new Error(`no such machine: ${name}`);
  return MACHINES[name];
}

/** The machine's first `count` numbers `x`, from its start on. */
function numbers(machine: MachineName, seed: number, count: number): number[] {
  const k = machineOf(machine);
  if (!Number.isInteger(seed) || seed < 1 || seed > MOST_SEED || seed % 2 === 0)
    throw new Error(`a start is an odd number from 1 to ${MOST_SEED}`);
  let x = seed % k.m;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(x);
    x = (k.a * x + k.c) % k.m;
  }
  return out;
}

/** The same numbers as fractions of `m`, from 0 to 1. */
export function fractions(machine: MachineName, seed: number, count: number): number[] {
  const { m } = machineOf(machine);
  return numbers(machine, seed, count).map((x) => x / m);
}

function look(yawDeg: number, tiltDeg: number): void {
  if (!(yawDeg >= YAW_DEG[0] && yawDeg <= YAW_DEG[1])) throw new Error("the turn is 0 to 360 degrees");
  if (!(tiltDeg >= TILT_DEG[0] && tiltDeg <= TILT_DEG[1])) throw new Error("the tilt is 0 to 90 degrees");
}

/** What the page says of the points drawn and of the machine behind them. */
export function figures(s: Setup): Figures {
  if (!Number.isInteger(s.points) || s.points < POINTS[0] || s.points > POINTS[1])
    throw new Error(`the points are a whole number from ${POINTS[0]} to ${POINTS[1]}`);
  look(s.yaw_deg, s.tilt_deg);
  const x = numbers(s.machine, s.seed, s.points + 2);
  const { a, c, m, period, normal } = machineOf(s.machine);
  const [p, q, r] = normal;
  const shift = mod(q * c + r * (a * c + c), m);
  const used = new Set<number>();
  let sixes = 0;
  for (let i = 0; i < s.points; i++) {
    used.add((p * x[i] + q * x[i + 1] + r * x[i + 2] - shift) / m);
    if (6 * x[i] >= 5 * m) sixes += 1;
  }
  const low = normal.reduce((sum, n) => sum + Math.min(n, 0), 0);
  const high = normal.reduce((sum, n) => sum + Math.max(n, 0), 0);
  return {
    different: new Set(x.slice(0, s.points)).size,
    planes: high - low - (shift ? 0 : 1),
    planes_used: used.size,
    most_planes: Math.floor((6 * m) ** (1 / 3)),
    gap: 1 / Math.sqrt(p * p + q * q + r * r),
    period,
    sixes: sixes / s.points,
  };
}

/** The angle between the line of sight and the machine's planes: naught where they are seen from their edge. */
export function offDeg(machine: MachineName, yawDeg: number, tiltDeg: number): number {
  look(yawDeg, tiltDeg);
  const [p, q, r] = machineOf(machine).normal;
  const yaw = radians(yawDeg);
  const tilt = radians(tiltDeg);
  const along = (p * Math.cos(yaw) + q * Math.sin(yaw)) * Math.cos(tilt) + r * Math.sin(tilt);
  return degrees(Math.asin(Math.min(1, Math.abs(along) / Math.sqrt(p * p + q * q + r * r))));
}

/** The turn nearest to `yawDeg` that shows the planes from their edge, or comes closest where the look is too steep for it. */
export function edgeYaw(machine: MachineName, yawDeg: number, tiltDeg: number): number {
  look(yawDeg, tiltDeg);
  const [p, q, r] = machineOf(machine).normal;
  const ratio = Math.max(-1, Math.min(1, (-r * Math.tan(radians(tiltDeg))) / Math.hypot(p, q)));
  const middle = degrees(Math.atan2(q, p));
  const side = degrees(Math.acos(ratio));
  const [one, other] = [mod(middle + side, 360), mod(middle - side, 360)];
  const away = (at: number) => Math.abs(mod(at - yawDeg + 180, 360) - 180);
  return away(other) < away(one) ? other : one;
}

/** First and third number of every point whose middle number is almost a half. */
export function sliceThrough(machine: MachineName, seed: number): [number, number][] {
  const u = fractions(machine, seed, SLICE_OF + 2);
  const out: [number, number][] = [];
  for (let i = 0; i < SLICE_OF; i++) if (Math.abs(u[i + 1] - 0.5) <= SLICE_HALF) out.push([u[i], u[i + 2]]);
  return out;
}

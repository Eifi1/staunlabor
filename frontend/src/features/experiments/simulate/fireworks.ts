/**
 * The ball of sparks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/firework_shell.py` — a star's way through the air, all the stars of a burst, the
 * ball's outline, its width as it grows, the stars' speed that fits a shell, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the burst and the chart follow at once. The page's start comes with the
 * defaults. A change to the model is made in Python first.
 */

const AIR_KG_M3 = 1.205;
const G_M_S2 = 9.8;
const DRAG = 0.5;
export const SPEED_M_S: readonly [number, number] = [10, 150];
export const SCATTER: readonly [number, number] = [0, 0.5];
export const DRIFT_M_S: readonly [number, number] = [0, 40];
const STARS = 160;
const RIM = 72;
export const STEPS = 60;

/** The engine's `Shell`: its diameter, a star's mass, diameter and burning time, the height of the burst, the ball's width. */
interface Shell {
  across_cm: number;
  star_g: number;
  star_mm: number;
  burn_s: number;
  height_m: number;
  ball_m: number;
}

/** The engine's shells, by their size. */
export type ShellSize = "2.5" | "4" | "5" | "6";

export const SHELLS: Record<ShellSize, Shell> = {
  "2.5": { across_cm: 6.9, star_g: 0.965, star_mm: 10.78, burn_s: 1.468, height_m: 85, ball_m: 55 },
  "4": { across_cm: 11.4, star_g: 1.94, star_mm: 13.47, burn_s: 1.932, height_m: 165, ball_m: 115 },
  "5": { across_cm: 14.2, star_g: 2.753, star_mm: 15.19, burn_s: 1.9, height_m: 195, ball_m: 155 },
  "6": { across_cm: 17.1, star_g: 3.84, star_mm: 16.88, burn_s: 2.42, height_m: 220, ball_m: 190 },
};

/** The engine's `Burst`: the shell, the stars' speed, by what share it differs from star to star, the shell's own speed, air. */
export interface Burst {
  shell: ShellSize;
  speed_m_s: number;
  scatter: number;
  drift_m_s: number;
  air: boolean;
}

/** The engine's `Figures`: the ball as its stars burn out. */
export interface FireworksFigures {
  width_m: number;
  height_m: number;
  free_m: number;
  fall_m: number;
  drift_m: number;
  near_m: number;
  far_m: number;
  end_m_s: number;
  burn_s: number;
}

/** A star at a moment: sideways, up, towards the eye, and its speed. */
export type Point = readonly [number, number, number, number];
type Vector = readonly [number, number, number];

function within(value: number, [lowest, highest]: readonly [number, number], says: string): void {
  if (!(value >= lowest && value <= highest)) throw new Error(`${says} ${lowest} to ${highest}`);
}

function check(burst: Burst): void {
  if (!Object.hasOwn(SHELLS, burst.shell)) throw new Error("the shell is one of 2.5, 4, 5, 6");
  within(burst.speed_m_s, SPEED_M_S, "the stars' speed in m/s is");
  within(burst.scatter, SCATTER, "the scatter is");
  within(burst.drift_m_s, DRIFT_M_S, "the shell's speed in m/s is");
}

/** `k = ½ρ·C_D·A/m`: by what share of itself a star's speed falls on each metre. */
const dragPerM = ({ star_g, star_mm }: Shell) =>
  (AIR_KG_M3 * DRAG * Math.PI * (star_mm / 1000) ** 2) / 8 / (star_g / 1000);

/** The speed at which a star gets as far as the table's ball is wide. */
export function fittingSpeed(shell: ShellSize): number {
  const s = SHELLS[shell];
  const k = dragPerM(s);
  return Math.expm1((k * s.ball_m) / 2) / (k * s.burn_s);
}

const size = (v: Vector) => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
const on = (v: Vector, by: number, a: Vector): Vector => [v[0] + by * a[0], v[1] + by * a[1], v[2] + by * a[2]];

/** A star's way from the burst, gravity and the air upon it: `STEPS` steps, the start first. */
function fly(k: number, start: Vector, time_s: number): Point[] {
  const h = time_s / STEPS;
  const pull = (v: Vector): Vector => {
    const brake = k * size(v);
    return [-brake * v[0], -G_M_S2 - brake * v[1], -brake * v[2]];
  };
  let at: Vector = [0, 0, 0];
  let v = start;
  const way: Point[] = [[...at, size(v)]];
  for (let i = 0; i < STEPS; i += 1) {
    const a = pull(v);
    const b = pull(on(v, h / 2, a));
    const c = pull(on(v, h / 2, b));
    const d = pull(on(v, h, c));
    at = on(on(on(on(at, h, v), (h * h) / 6, a), (h * h) / 6, b), (h * h) / 6, c);
    v = on(on(on(on(v, h / 6, a), h / 3, b), h / 3, c), h / 6, d);
    way.push([...at, size(v)]);
  }
  return way;
}

const drag = (burst: Burst) => (burst.air ? dragPerM(SHELLS[burst.shell]) : 0);

/** Every star's way. They start evenly spread over all directions, on a spiral from pole to pole by the golden angle. */
export function stars(burst: Burst): Point[][] {
  check(burst);
  const k = drag(burst);
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: STARS }, (_, i) => {
    const up = 1 - (2 * i + 1) / STARS;
    const out = Math.sqrt(1 - up * up);
    const share = i * Math.SQRT2 - Math.floor(i * Math.SQRT2);
    const v = burst.speed_m_s * (1 + burst.scatter * (2 * share - 1));
    const start: Vector = [v * out * Math.cos(golden * i) + burst.drift_m_s, v * up, v * out * Math.sin(golden * i)];
    return fly(k, start, SHELLS[burst.shell].burn_s);
  });
}

/** The ball's outline: the ways of stars that leave at exactly the set speed, all round in the upright plane. */
export function rim(burst: Burst): Point[][] {
  check(burst);
  const k = drag(burst);
  return Array.from({ length: RIM }, (_, i) => {
    const a = (2 * Math.PI * i) / RIM;
    const start: Vector = [burst.speed_m_s * Math.cos(a) + burst.drift_m_s, burst.speed_m_s * Math.sin(a), 0];
    return fly(k, start, SHELLS[burst.shell].burn_s);
  });
}

/** Width, height and centre of an outline. */
export function box(outline: readonly Point[]): [number, number, number, number] {
  const xs = outline.map((p) => p[0]);
  const ys = outline.map((p) => p[1]);
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return [right - left, high - low, (left + right) / 2, (low + high) / 2];
}

/** The ball's width at every step, from the ways of `rim`. */
export const growth = (outline: readonly Point[][]): number[] =>
  Array.from({ length: STEPS + 1 }, (_, j) => box(outline.map((way) => way[j]))[0]);

/** The page's numbers, all for the moment the stars burn out. */
export function figures(burst: Burst): FireworksFigures {
  const ends = rim(burst).map((way) => way[STEPS]);
  const [width, height, x, y] = box(ends);
  const away = stars(burst).map((way) => Math.hypot(way[STEPS][0] - x, way[STEPS][1] - y, way[STEPS][2]));
  const burn = SHELLS[burst.shell].burn_s;
  return {
    width_m: width,
    height_m: height,
    free_m: 2 * burst.speed_m_s * burn,
    fall_m: -y,
    drift_m: x,
    near_m: Math.min(...away),
    far_m: Math.max(...away),
    end_m_s: ends[0][3],
    burn_s: burn,
  };
}

/**
 * When a slope lets go, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/snow_avalanche.py` — the forces on a
 * slab of snow on a weak layer, the angle friction alone can hold, the block's
 * first metres and Voellmy's flow down to its stop by Runge–Kutta, and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the slope and the slab, and the avalanche runs at
 * 60 frames a second. A run is computed once per setting and read off as the
 * clock runs. The slope angles people's avalanches were measured at come along
 * for the trick's chart. A change to the model is made in Python first.
 */

export const G = 9.81;
export const SNOW_KG_M3 = 200;
export const GLUE_PA = 1000;
export const CRACK = 0.57;
export const CRACK_LEAST = 0.52;
export const CRACK_MOST = 0.68;
export const FLOW = { small: 0.3, large: 0.155 } as const;
export const TURBULENT = 1000;
export const SLOPE_M = 200;
export const BEND_M = 50;
export const BLOCK_M = 20;
export const STEP_S = 0.05;
export const BLOCK_STEPS = 24;
export const FLATTEST_DEG = 15;
export const STEEPEST_DEG = 60;
export const THINNEST_M = 0.1;
export const THICKEST_M = 3;
/** The slope angle of 617 avalanches people set off: a quarter below the first, half below the second. */
export const OBSERVED_DEG = [36, 38, 40] as const;
export const LOOSE_DEG = 40;

export type Size = keyof typeof FLOW;

/** The engine's `Snowpack`: the slope, the slab square to it, the cracked layer's friction, the flow's. */
export interface Snowpack {
  slope_deg: number;
  slab_m: number;
  friction: number;
  size: Size;
}

/** The engine's `Run`: when, how far along the ground and how fast; one entry for a slab that stays. */
export interface Run {
  times: readonly number[];
  ways: readonly number[];
  speeds: readonly number[];
}

/** The engine's `AvalancheFigures`. */
export interface AvalancheFigures {
  pull_pa: number;
  grip_pa: number;
  glue_pa: number;
  holds: number;
  rest_deg: number;
  slides: boolean;
  start_ms2: number;
  end_ms: number;
  top_ms: number;
  top_s: number;
  run_s: number;
  beyond_m: number;
}

const within = (value: number, low: number, high: number) => Number.isFinite(value) && value >= low && value <= high;

function checkSnow(snow: Snowpack): void {
  if (!within(snow.slope_deg, FLATTEST_DEG, STEEPEST_DEG)) throw new Error("the slope is 15 to 60 degrees steep");
  if (!within(snow.slab_m, THINNEST_M, THICKEST_M)) throw new Error("the slab is 0.1 to 3 m thick");
  if (!within(snow.friction, CRACK_LEAST, CRACK_MOST)) {
    throw new Error("the cracked layer's friction is 0.52 to 0.68");
  }
  if (!(snow.size in FLOW)) throw new Error("an avalanche is small or large");
}

const radians = (deg: number) => (deg * Math.PI) / 180;

/** How a cracked slab gathers speed, m/s²; below naught it stays. */
export function startMs2(slope: number, friction: number): number {
  const angle = radians(slope);
  return G * (Math.sin(angle) - friction * Math.cos(angle));
}

/** The ground's angle, in radians, `way` metres from where the slab began. */
export function angleAt(slope: number, way: number): number {
  const share = Math.min(1, Math.max(0, (way - SLOPE_M) / BEND_M));
  return radians(slope) * (1 - share);
}

/** The speed at which the flow gathers no more of it. */
function endMs(snow: Snowpack): number {
  const angle = radians(snow.slope_deg);
  const left = Math.sin(angle) - FLOW[snow.size] * Math.cos(angle);
  return Math.sqrt(TURBULENT * snow.slab_m * Math.max(0, left));
}

/** The flowing snow's dv/dt. */
function gain(snow: Snowpack, way: number, v: number): number {
  const angle = angleAt(snow.slope_deg, way);
  return G * (Math.sin(angle) - FLOW[snow.size] * Math.cos(angle) - (v * v) / (TURBULENT * snow.slab_m));
}

/** The slab let go by a crack: a block at first, then the flow until it stops. */
export function run(snow: Snowpack): Run {
  checkSnow(snow);
  const a = startMs2(snow.slope_deg, snow.friction);
  if (a <= 0) return { times: [0], ways: [0], speeds: [0] };
  const whole = Math.sqrt((2 * BLOCK_M) / a);
  const times = Array.from({ length: BLOCK_STEPS + 1 }, (_, k) => (whole * k) / BLOCK_STEPS);
  const ways = times.map((t) => (a * t * t) / 2);
  const speeds = times.map((t) => a * t);
  let t = times[BLOCK_STEPS];
  let s = BLOCK_M;
  let v = speeds[BLOCK_STEPS];
  ways[BLOCK_STEPS] = s;
  const h = STEP_S;
  while (v > 0) {
    const k1 = gain(snow, s, v);
    const k2 = gain(snow, s + (h / 2) * v, v + (h / 2) * k1);
    const k3 = gain(snow, s + (h / 2) * v + ((h * h) / 4) * k1, v + (h / 2) * k2);
    const k4 = gain(snow, s + h * v + ((h * h) / 2) * k2, v + h * k3);
    const faster = v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (faster <= 0) {
      const rest = (h * v) / (v - faster);
      t += rest;
      s += (v * rest) / 2;
      v = 0;
    } else {
      t += h;
      s += h * v + ((h * h) / 6) * (k1 + k2 + k3);
      v = faster;
    }
    times.push(t);
    ways.push(s);
    speeds.push(v);
  }
  return { times, ways, speeds };
}

/** How far and how fast `t` seconds after the crack. */
export function stateAt(way: Run, t: number): [number, number] {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("the clock starts at naught");
  const last = way.times.length - 1;
  if (t >= way.times[last]) return [way.ways[last], way.speeds[last]];
  // The last entry not after `t` (Python's `bisect_right − 1`).
  let low = 0;
  let high = last;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (t < way.times[middle]) high = middle;
    else low = middle;
  }
  const f = (t - way.times[low]) / (way.times[low + 1] - way.times[low]);
  return [
    way.ways[low] + f * (way.ways[low + 1] - way.ways[low]),
    way.speeds[low] + f * (way.speeds[low + 1] - way.speeds[low]),
  ];
}

/** The page's figures; `way` is `snow`'s run, where the page has it already. */
export function figures(snow: Snowpack, way: Run = run(snow)): AvalancheFigures {
  const angle = radians(snow.slope_deg);
  const weight = SNOW_KG_M3 * G * snow.slab_m;
  const pull = weight * Math.sin(angle);
  const grip = snow.friction * weight * Math.cos(angle);
  const last = way.times.length - 1;
  const top = Math.max(...way.speeds);
  const slides = last > 0;
  return {
    pull_pa: pull,
    grip_pa: grip,
    glue_pa: GLUE_PA,
    holds: (GLUE_PA + grip) / pull,
    rest_deg: (Math.atan(snow.friction) * 180) / Math.PI,
    slides,
    start_ms2: Math.max(0, startMs2(snow.slope_deg, snow.friction)),
    end_ms: endMs(snow),
    top_ms: top,
    top_s: way.times[way.speeds.indexOf(top)],
    run_s: way.times[last],
    beyond_m: slides ? way.ways[last] - SLOPE_M : 0,
  };
}

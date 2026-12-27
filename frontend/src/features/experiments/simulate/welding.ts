/**
 * The seam of liquid steel, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/arc_welding.py` — Rosenthal's travelling point of heat with its mirror images in
 * the plate, the strip it melts, and the two paces between which the seam goes through and stays in place — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the cut and the pool follow the sliders. No time loop: the heat is a sum, what it melts is found by halving. A
 * change to the model is made in Python first.
 */

const CONDUCTIVITY = 44;
const DIFFUSIVITY = 6.2e-6;
/** The steel's melting point, °C. */
export const MELTS_C = 1503;
const PLATE_C = 23;
/** Above it steel changes its structure, °C. */
export const ALTERS_C = 727;
const VOLTS = 24;
const EFFICIENCY = 0.8;
const SKIN = 0.88;
const LIQUID = 7030;
const GRAVITY = 9.80665;
/** The settings' ends: the plate, mm, the current, A, and the arc's pace, mm/s. */
export const THINNEST_MM = 2;
export const THICKEST_MM = 12;
export const LEAST_A = 100;
export const MOST_A = 350;
export const SLOWEST_MM_S = 1;
export const FASTEST_MM_S = 30;

const GOLDEN = (Math.sqrt(5) - 1) / 2;
const NEAR_M = 1e-5;
const FAR_M = 10;
const WIDEST_M = 1;
const CRAWL_M_S = 1e-4;
const RUSH_M_S = 0.2;

/** The engine's `Setup`. */
export interface Setup {
  plate_mm: number;
  current_a: number;
  speed_mm_s: number;
}

/** The engine's `WeldingFigures`. */
export interface WeldingFigures {
  power_w: number;
  energy_kj_mm: number;
  depth_mm: number;
  top_mm: number;
  root_mm: number;
  bears_mm: number;
  altered_mm: number;
  least_mm_s: number;
  most_mm_s: number;
  outcome: "shallow" | "good" | "falls";
}

/** The setup in SI units: W into the plate, m/s, m. */
interface Arc {
  power: number;
  speed: number;
  plate: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(setup: Setup): void {
  if (!(setup.plate_mm >= THINNEST_MM && setup.plate_mm <= THICKEST_MM)) {
    throw new Error(`the plate is ${THINNEST_MM} to ${THICKEST_MM} mm thick`);
  }
  if (!(setup.current_a >= LEAST_A && setup.current_a <= MOST_A)) {
    throw new Error(`the current is ${LEAST_A} to ${MOST_A} A`);
  }
  if (!(setup.speed_mm_s >= SLOWEST_MM_S && setup.speed_mm_s <= FASTEST_MM_S)) {
    throw new Error(`the arc travels at ${SLOWEST_MM_S} to ${FASTEST_MM_S} mm/s`);
  }
}

function arc(setup: Setup): Arc {
  check(setup);
  return {
    power: EFFICIENCY * VOLTS * setup.current_a,
    speed: setup.speed_mm_s / 1000,
    plate: setup.plate_mm / 1000,
  };
}

/** How far above the cold plate it is there, K: the arc and its mirror images above and below the plate. */
function warming(run: Arc, ahead: number, aside: number, below: number): number {
  const c = run.speed / (2 * DIFFUSIVITY);
  const flat = ahead * ahead + aside * aside;
  const term = (z: number) => {
    const r = Math.sqrt(flat + z * z);
    // Behind the arc `ahead + r` is a small difference of large numbers: written without it.
    const path = ahead > 0 ? ahead + r : (aside * aside + z * z) / (r - ahead);
    return Math.exp(-c * path) / r;
  };
  let total = term(below);
  for (let n = 1; ; n += 1) {
    const more = term(2 * n * run.plate - below) + term(2 * n * run.plate + below);
    total += more;
    if (more <= 1e-10 * total) return (run.power / (2 * Math.PI * CONDUCTIVITY)) * total;
  }
}

/** The most that a line along the seam ever warms, K: the golden section over the distance behind the arc. */
function peak(run: Arc, aside: number, below: number): number {
  let low = Math.log(NEAR_M);
  let high = Math.log(FAR_M);
  const at = (u: number) => warming(run, -Math.exp(u), aside, below);
  let left = high - GOLDEN * (high - low);
  let right = low + GOLDEN * (high - low);
  let one = at(left);
  let two = at(right);
  for (let i = 0; i < 34; i += 1) {
    if (one > two) {
      [high, right, two] = [right, left, one];
      left = high - GOLDEN * (high - low);
      one = at(left);
    } else {
      [low, left, one] = [left, right, two];
      right = low + GOLDEN * (high - low);
      two = at(right);
    }
  }
  return Math.max(one, two);
}

/** The furthest that it still holds, by halving. */
function last(holds: (v: number) => boolean, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let i = 0; i < 46; i += 1) {
    const middle = (low + high) / 2;
    if (holds(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** How broad the strip is, at a depth, that was ever as hot as that, m. */
function widthM(run: Arc, below: number, celsius: number): number {
  const top = celsius - PLATE_C;
  if (below > 0 && peak(run, 0, below) < top) return 0;
  return 2 * last((y) => peak(run, y, below) >= top, 0, WIDEST_M);
}

/** How deep it melts, m: the whole plate at the most. */
function depthM(run: Arc): number {
  const top = MELTS_C - PLATE_C;
  if (peak(run, 0, run.plate) >= top) return run.plate;
  return last((z) => peak(run, 0, z) >= top, 0, run.plate);
}

/** `2γ/(ρ·g·d)`: the broadest strip of liquid that its own skin holds up at the underside, m. */
function bearsM(plate: number): number {
  return (2 * SKIN) / (LIQUID * GRAVITY * plate);
}

/** The fastest pace that still melts the underside so far from the joint, m/s. */
function pace(run: Arc, aside: number): number {
  const top = MELTS_C - PLATE_C;
  return last((speed) => peak({ ...run, speed }, aside, run.plate) >= top, CRAWL_M_S, RUSH_M_S);
}

/** The two paces between which the seam goes through and stays in place, mm/s: slower it falls out, faster it does not
 *  reach the underside. */
export function paces(setup: Setup): [number, number] {
  const run = arc(setup);
  return [1000 * pace(run, bearsM(run.plate) / 2), 1000 * pace(run, 0)];
}

/** The cut across the seam: depth and breadth of what was once as hot as that, mm, from the top down. */
export function section(setup: Setup, celsius: number, steps: number): [number, number][] {
  const run = arc(setup);
  const top = celsius - PLATE_C;
  const through = peak(run, 0, run.plate) >= top;
  const deep = through ? run.plate : last((z) => peak(run, 0, z) >= top, 0, run.plate);
  const cut = Array.from({ length: steps }, (_, i): [number, number] => {
    const z = deep * Math.sin(((Math.PI / 2) * i) / steps);
    return [1000 * z, 1000 * widthM(run, z, celsius)];
  });
  return [...cut, [1000 * deep, through ? 1000 * widthM(run, deep, celsius) : 0]];
}

/** The liquid seen from above: distance ahead of the arc and breadth, mm, from the tip back to the tail. */
export function pool(setup: Setup, steps: number): [number, number][] {
  const run = arc(setup);
  const top = MELTS_C - PLATE_C;
  const tip = last((x) => warming(run, x, 0, 0) >= top, 0, WIDEST_M);
  const tail = last((x) => warming(run, -x, 0, 0) >= top, 0, FAR_M);
  const between = Array.from({ length: steps - 1 }, (_, i): [number, number] => {
    const x = (tip - tail) / 2 + ((tip + tail) / 2) * Math.cos((Math.PI * (i + 1)) / steps);
    return [1000 * x, 2000 * last((y) => warming(run, x, y, 0) >= top, 0, WIDEST_M)];
  });
  return [[1000 * tip, 0], ...between, [-1000 * tail, 0]];
}

export function figures(setup: Setup): WeldingFigures {
  const run = arc(setup);
  const [least, most] = paces(setup);
  const top = widthM(run, 0, MELTS_C);
  const held = setup.speed_mm_s < least ? "falls" : "good";
  return {
    power_w: run.power,
    energy_kj_mm: run.power / setup.speed_mm_s / 1000,
    depth_mm: 1000 * depthM(run),
    top_mm: 1000 * top,
    root_mm: 1000 * widthM(run, run.plate, MELTS_C),
    bears_mm: 1000 * bearsM(run.plate),
    altered_mm: 500 * (widthM(run, 0, ALTERS_C) - top),
    least_mm_s: least,
    most_mm_s: most,
    outcome: setup.speed_mm_s > most ? "shallow" : held,
  };
}

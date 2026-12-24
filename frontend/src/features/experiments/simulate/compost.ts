/**
 * The compost heap that heats itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/compost_heap.py` — Rosso's cardinal
 * temperature factor, the core's heat balance and its food stepped by
 * Runge–Kutta every hour for twelve weeks, the turnings, the steady
 * temperature and the figures the page states — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the heap at the moment the clock shows and moves
 * the sliders while it runs; a whole course is some two thousand steps, well
 * within a frame. Not ported: the page's heap, which comes with the defaults.
 * A change to the model is made in Python first.
 */

export const T_MIN_C = 5.0;
export const T_OPT_C = 55.0;
export const T_MAX_C = 80.0;
export const RATE_PER_DAY = 0.05;
export const GLUCOSE_J_MOL = 2_805_000.0;
export const GLUCOSE_KG_MOL = 0.180156;
export const OXYGEN_KG_MOL = 0.031998;
export const OXYGEN_PER_GLUCOSE = 6;
export const HEAT_J_KG = GLUCOSE_J_MOL / GLUCOSE_KG_MOL;
export const OXYGEN_KG_KG = (OXYGEN_PER_GLUCOSE * OXYGEN_KG_MOL) / GLUCOSE_KG_MOL;
export const DENSITY_KG_M3 = 500.0;
export const WATER_SHARE = 0.6;
export const WATER_J_KG_K = 4184.0;
export const DRY_J_KG_K = 1350.0;
export const LOSS_W_M2_K = 1.5;
export const RIM_M = 0.15;
export const STEP_S = 3600.0;
export const SAMPLE_EVERY = 6;
export const DAYS = 84;
export const MOST_TURNS = 6;
export const HOT_C = 55.0;
export const WARM_C = 50.0;
export const VOLUME_M3 = [0.1, 8.0] as const;
export const AIR_C = [-10.0, 35.0] as const;
export const FOOD_SHARE = [0.1, 0.8] as const;
export const DAY_S = 86400.0;
export const SCAN_K = 0.1;
export const HALVINGS = 60;

/** The engine's `Heap`: its volume, the air round it, the share of its dry matter that is food. */
export interface Heap {
  volume_m3: number;
  air_c: number;
  food: number;
}

/** The engine's `State`: the core's temperature and the food left in the core and in the rim. */
export interface State {
  temp_c: number;
  core_kg: number;
  rim_kg: number;
}

/** The engine's `CompostFigures`. */
export interface CompostFigures {
  radius_m: number;
  surface_m2: number;
  surface_per_m3: number;
  core_share: number;
  steady_c: number;
  peak_c: number;
  peak_d: number;
  hot_d: number;
  warm_d: number | null;
  most_w: number;
  uptake_g_kg_h: number;
  eaten: number;
  heat_j: number;
}

/** The engine's `CompostRun`. */
export interface CompostRun {
  day: number[];
  temp_c: number[];
  food_left: number[];
  turns: number[];
  figures: CompostFigures;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Heap.__post_init__`: the same bounds, the same refusals. */
export function checkHeap(heap: Heap): void {
  if (!within(heap.volume_m3, VOLUME_M3)) throw new Error("the heap is 0.1 to 8 cubic metres");
  if (!within(heap.air_c, AIR_C)) throw new Error("the air is −10 to 35 °C");
  if (!within(heap.food, FOOD_SHARE)) throw new Error("the food is a tenth to four fifths of the dry matter");
}

/** `R = (3V/(2π))^(1/3)`. */
export function radiusM(heap: Heap): number {
  return ((3 * heap.volume_m3) / (2 * Math.PI)) ** (1 / 3);
}

/** `A = 2πR²`. */
export function surfaceM2(heap: Heap): number {
  return 2 * Math.PI * radiusM(heap) ** 2;
}

/** The core inside the cool rim, a hemisphere of `R − 0.15 m`. */
export function coreM3(heap: Heap): number {
  const inner = radiusM(heap) - RIM_M;
  return (2 * Math.PI * inner ** 3) / 3;
}

/** `s·ρ·(1 − w)`. */
export function foodKgM3(heap: Heap): number {
  return heap.food * DENSITY_KG_M3 * (1 - WATER_SHARE);
}

/** The core's heat capacity. */
export function heatCapacityJK(heap: Heap): number {
  const perKg = WATER_SHARE * WATER_J_KG_K + (1 - WATER_SHARE) * DRY_J_KG_K;
  return coreM3(heap) * DENSITY_KG_M3 * perKg;
}

/** Rosso's cardinal temperature model with inflection; naught outside `T_min` to `T_max`. */
export function rateFactor(tempC: number): number {
  if (!Number.isFinite(tempC)) throw new Error("a temperature is a number");
  if (tempC <= T_MIN_C || tempC >= T_MAX_C) return 0.0;
  const span = T_OPT_C - T_MIN_C;
  const below = (tempC - T_MAX_C) * (tempC - T_MIN_C) ** 2;
  return below / (span * (span * (tempC - T_OPT_C) - (T_OPT_C - T_MAX_C) * (T_OPT_C + T_MIN_C - 2 * tempC)));
}

/** `k·f(T)`. */
export function ratePerS(tempC: number): number {
  return (RATE_PER_DAY / DAY_S) * rateFactor(tempC);
}

/** `H·k·f(T)·B`. */
export function productionW(tempC: number, foodKg: number): number {
  return HEAT_J_KG * ratePerS(tempC) * foodKg;
}

/** `U·A·(T − T_a)`. */
export function lossW(heap: Heap, tempC: number): number {
  return LOSS_W_M2_K * surfaceM2(heap) * (tempC - heap.air_c);
}

/** The heap as built: at the air's temperature, all its food in it. */
export function built(heap: Heap): State {
  checkHeap(heap);
  const food = foodKgM3(heap);
  const core = coreM3(heap);
  return { temp_c: heap.air_c, core_kg: food * core, rim_kg: food * (heap.volume_m3 - core) };
}

function slopes(heap: Heap, temp: number, core: number, rim: number): [number, number, number] {
  const eat = ratePerS(temp) * core;
  const heat = (HEAT_J_KG * eat - lossW(heap, temp)) / heatCapacityJK(heap);
  return [heat, -eat, -ratePerS(heap.air_c) * rim];
}

/** One classical Runge–Kutta step of `h` seconds. */
export function advance(heap: Heap, s: State, h: number = STEP_S): State {
  if (!(Number.isFinite(h) && h > 0 && h <= STEP_S)) throw new Error("a step is more than naught and at most an hour");
  const a = slopes(heap, s.temp_c, s.core_kg, s.rim_kg);
  const b = slopes(heap, s.temp_c + (h / 2) * a[0], s.core_kg + (h / 2) * a[1], s.rim_kg + (h / 2) * a[2]);
  const c = slopes(heap, s.temp_c + (h / 2) * b[0], s.core_kg + (h / 2) * b[1], s.rim_kg + (h / 2) * b[2]);
  const d = slopes(heap, s.temp_c + h * c[0], s.core_kg + h * c[1], s.rim_kg + h * c[2]);
  return {
    temp_c: s.temp_c + (h / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]),
    core_kg: s.core_kg + (h / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]),
    rim_kg: s.rim_kg + (h / 6) * (a[2] + 2 * b[2] + 2 * c[2] + d[2]),
  };
}

/** The heap turned: core and rim mixed, the core's heat shared with the rim and lost with it. */
export function turned(heap: Heap, s: State): State {
  const share = coreM3(heap) / heap.volume_m3;
  const food = s.core_kg + s.rim_kg;
  return {
    temp_c: heap.air_c + share * (s.temp_c - heap.air_c),
    core_kg: share * food,
    rim_kg: (1 - share) * food,
  };
}

/** The lowest temperature above the air's where a core full of food makes as much heat as the heap loses. */
export function steadyC(heap: Heap): number {
  const full = built(heap).core_kg;
  const gains = (temp: number) => productionW(temp, full) > lossW(heap, temp);
  if (!gains(heap.air_c + 1e-9)) return heap.air_c;
  let lo = heap.air_c + 1e-9;
  while (gains(lo + SCAN_K)) lo += SCAN_K;
  let hi = lo + SCAN_K;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (gains(mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The turnings at whole hours, in order; refused past the run or too many. */
function hoursOf(turns: readonly number[]): number[] {
  if (turns.length > MOST_TURNS) throw new Error(`a heap is turned at most ${MOST_TURNS} times`);
  for (const t of turns) {
    if (!(Number.isFinite(t) && t >= 0 && t <= DAYS)) throw new Error(`a turning is on a day from naught to ${DAYS}`);
  }
  // Python's round() rounds a half to even; the half-hour a turning could fall
  // on is never one the page offers, but the port rounds as the engine does.
  return turns.map((t) => roundHalfEven(t * 24)).sort((x, y) => x - y);
}

function roundHalfEven(x: number): number {
  const r = Math.round(x);
  return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}

/** Where the core passes 50 °C between the hour before `hour` and `hour`, on a straight line. */
function warmD(before: number, after: number, hour: number): number {
  return (hour - 1 + (WARM_C - before) / (after - before)) / 24;
}

/** The heap from the air's temperature for twelve weeks, turned at `turns` (days). */
export function run(heap: Heap, turns: readonly number[] = []): CompostRun {
  const hours = hoursOf(turns);
  let s = built(heap);
  const startKg = s.core_kg + s.rim_kg;
  const day = [0.0];
  const temps = [s.temp_c];
  const left = [1.0];
  let peak = s.temp_c;
  let peakH = 0;
  let hotH = 0;
  let warm: number | null = null;
  let most = productionW(s.temp_c, s.core_kg);
  for (let hour = 1; hour <= DAYS * 24; hour++) {
    for (const h of hours) if (h === hour - 1) s = turned(heap, s);
    const before = s.temp_c;
    s = advance(heap, s);
    most = Math.max(most, productionW(s.temp_c, s.core_kg));
    if (s.temp_c > peak) {
      peak = s.temp_c;
      peakH = hour;
    }
    if (s.temp_c >= HOT_C) hotH += 1;
    if (warm === null && s.temp_c >= WARM_C) warm = warmD(before, s.temp_c, hour);
    if (hour % SAMPLE_EVERY === 0) {
      day.push(hour / 24);
      temps.push(s.temp_c);
      left.push((s.core_kg + s.rim_kg) / startKg);
    }
  }
  const eaten = 1 - (s.core_kg + s.rim_kg) / startKg;
  const organic = coreM3(heap) * DENSITY_KG_M3 * (1 - WATER_SHARE);
  const figures: CompostFigures = {
    radius_m: radiusM(heap),
    surface_m2: surfaceM2(heap),
    surface_per_m3: surfaceM2(heap) / heap.volume_m3,
    core_share: coreM3(heap) / heap.volume_m3,
    steady_c: steadyC(heap),
    peak_c: peak,
    peak_d: peakH / 24,
    hot_d: hotH / 24,
    warm_d: warm,
    most_w: most,
    uptake_g_kg_h: ((most / HEAT_J_KG) * OXYGEN_KG_KG * 1000 * 3600) / organic,
    eaten,
    heat_j: eaten * startKg * HEAT_J_KG,
  };
  return { day, temp_c: temps, food_left: left, turns: hours.map((h) => h / 24), figures };
}

/**
 * Fire from air, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/fire_piston.py` — the air squeezed by
 * a piston at an even speed, its temperature and the work stepped by
 * Runge–Kutta while the wall drains its heat with the time constant of the
 * slowest conduction pattern, standard air's conductivity from the TPRC's
 * table, the closed forms without loss and at the room's temperature, the
 * least squeeze and the slowest push that reach a tinder's ignition
 * temperature, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the squeeze, the push's time and the bore, and
 * the temperature's curve, the drawing and the figures follow at once; a push
 * is a few hundred to a few thousand steps, a search forty pushes. Not
 * ported: the page's start, which the page takes from the defaults. A change
 * to the model is made in Python first.
 */

export const GAMMA = 7 / 5;
export const OUTSIDE_PA = 101_325.0;
export const ZERO_C_K = 273.15;
export const J01 = 2.404825557695773;
export const AIR_W_M_K: readonly (readonly [number, number])[] = [
  [100.0, 0.00922],
  [150.0, 0.01375],
  [200.0, 0.0181],
  [250.0, 0.02226],
  [300.0, 0.02614],
  [350.0, 0.0297],
  [400.0, 0.03305],
  [450.0, 0.03633],
  [500.0, 0.03951],
  [600.0, 0.0456],
  [700.0, 0.0513],
  [800.0, 0.0569],
  [900.0, 0.0625],
  [1000.0, 0.0672],
  [1100.0, 0.0717],
  [1200.0, 0.0759],
  [1300.0, 0.0797],
  [1400.0, 0.0835],
  [1500.0, 0.087],
];

export function fahrenheitK(degreesF: number): number {
  return ((degreesF - 32) * 5) / 9 + ZERO_C_K;
}

export type Tinder = "cotton" | "paper" | "charcloth";
export type Wall = "cools" | "insulates";

export const TINDERS: readonly (readonly [Tinder, number])[] = [
  ["cotton", fahrenheitK(455.0)],
  ["paper", 506.0],
  ["charcloth", ZERO_C_K + 349.0],
];
export const LEAST_BORE_M = 0.003;
export const MOST_BORE_M = 0.03;
export const LEAST_LENGTH_M = 0.05;
export const MOST_LENGTH_M = 0.5;
export const MOST_RATIO = 40.0;
export const FASTEST_S = 0.001;
export const SLOWEST_S = 20.0;
export const COLDEST_K = 223.15;
export const WARMEST_K = 333.15;
export const SAMPLES = 120;
export const LEAST_STEPS = 480;
export const HALVINGS = 40;

/** The engine's `Piston`: the bore and the air column, the squeeze and the push's time, the room, the wall. */
export interface Piston {
  bore_m: number;
  length_m: number;
  ratio: number;
  stroke_s: number;
  room_k: number;
  wall: Wall;
}

/** The engine's `PistonRun`: samples over the push and the hold, the hottest, the stroke's end. */
export interface PistonRun {
  t_s: number[];
  temp_k: number[];
  work_j: number[];
  peak_k: number;
  end_k: number;
  end_work_j: number;
  steps: number;
}

/** The engine's `PistonFigures`. */
export interface PistonFigures {
  peak_k: number;
  end_k: number;
  adiabatic_k: number;
  ignition_k: number;
  lights: boolean;
  end_pa: number;
  adiabatic_pa: number;
  isothermal_pa: number;
  force_n: number;
  work_j: number;
  adiabatic_work_j: number;
  isothermal_work_j: number;
  kept_j: number;
  lost_j: number;
  start_tau_s: number;
  end_tau_s: number;
  least_ratio: number | null;
  adiabatic_ratio: number;
  slowest_s: number | null;
  volume_m3: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Piston.__post_init__`: the same bounds, the same refusals. */
export function checkPiston(p: Piston): void {
  if (!(finite(p.bore_m) && p.bore_m >= LEAST_BORE_M && p.bore_m <= MOST_BORE_M)) {
    throw new Error("the bore is 3 to 30 mm");
  }
  if (!(finite(p.length_m) && p.length_m >= LEAST_LENGTH_M && p.length_m <= MOST_LENGTH_M)) {
    throw new Error("the air column is 5 to 50 cm long");
  }
  if (!(finite(p.ratio) && p.ratio >= 1 && p.ratio <= MOST_RATIO)) {
    throw new Error(`the push squeezes the air 1 to ${MOST_RATIO} times`);
  }
  if (!(finite(p.stroke_s) && p.stroke_s >= FASTEST_S && p.stroke_s <= SLOWEST_S)) {
    throw new Error(`a push takes ${FASTEST_S} to ${SLOWEST_S} s`);
  }
  if (!(finite(p.room_k) && p.room_k >= COLDEST_K && p.room_k <= WARMEST_K)) {
    throw new Error("the room is −50 to 60 °C");
  }
  if (p.wall !== "cools" && p.wall !== "insulates") throw new Error("the wall cools or insulates");
}

export function ignitionK(tinder: Tinder): number {
  const found = TINDERS.find(([name]) => name === tinder);
  if (!found) throw new Error(`no tinder '${tinder}'`);
  return found[1];
}

export function conductivity(tK: number): number {
  if (!(finite(tK) && tK >= AIR_W_M_K[0][0] && tK <= AIR_W_M_K[AIR_W_M_K.length - 1][0])) {
    throw new Error("the table runs from 100 to 1500 K");
  }
  for (let i = 0; i + 1 < AIR_W_M_K.length; i++) {
    const [t1, k1] = AIR_W_M_K[i];
    const [t2, k2] = AIR_W_M_K[i + 1];
    if (tK <= t2) return k1 + ((k2 - k1) * (tK - t1)) / (t2 - t1);
  }
  return AIR_W_M_K[AIR_W_M_K.length - 1][1];
}

export function areaM2(p: Piston): number {
  return (Math.PI * p.bore_m ** 2) / 4;
}

export function volumeM3(p: Piston): number {
  return areaM2(p) * p.length_m;
}

export function adiabaticK(p: Piston): number {
  return p.room_k * p.ratio ** (GAMMA - 1);
}

export function adiabaticPa(p: Piston): number {
  return OUTSIDE_PA * p.ratio ** GAMMA;
}

export function isothermalPa(p: Piston): number {
  return OUTSIDE_PA * p.ratio;
}

export function adiabaticWorkJ(p: Piston): number {
  return (OUTSIDE_PA * volumeM3(p) * (p.ratio ** (GAMMA - 1) - 1)) / (GAMMA - 1);
}

export function isothermalWorkJ(p: Piston): number {
  return OUTSIDE_PA * volumeM3(p) * Math.log(p.ratio);
}

export function heatCapacityJK(p: Piston): number {
  return (OUTSIDE_PA * volumeM3(p)) / ((GAMMA - 1) * p.room_k);
}

export function share(p: Piston, tS: number): number {
  if (tS >= p.stroke_s) return 1 / p.ratio;
  return 1 - ((1 - 1 / p.ratio) * Math.max(0.0, tS)) / p.stroke_s;
}

function pulls(p: Piston): readonly [number, number] {
  return [(J01 / (p.bore_m / 2)) ** 2, (Math.PI / p.length_m) ** 2];
}

export function timeConstantS(p: Piston, v: number, tK: number): number {
  if (!(finite(v) && v > 0 && v <= 1)) {
    throw new Error("the share of the volume is more than naught and at most one");
  }
  const [a, b] = pulls(p);
  return OUTSIDE_PA / p.room_k / (v * (GAMMA - 1) * conductivity(tK) * (a + b / v ** 2));
}

export function steps(p: Piston): number {
  if (p.wall === "insulates") return LEAST_STEPS;
  const [a, b] = pulls(p);
  const pull = Math.max(a + b, a / p.ratio + b * p.ratio);
  const shortest = OUTSIDE_PA / p.room_k / ((GAMMA - 1) * conductivity(adiabaticK(p)) * pull);
  const wanted = Math.max(LEAST_STEPS, Math.ceil(p.stroke_s / (shortest / 4)));
  return SAMPLES * Math.ceil(wanted / SAMPLES);
}

function rates(p: Piston, tS: number, tempK: number, pushing: boolean): readonly [number, number] {
  const rate = pushing ? (1 - 1 / p.ratio) / p.stroke_s : 0.0;
  const v = pushing ? share(p, tS) : 1 / p.ratio;
  const loss = p.wall === "insulates" ? 0.0 : (tempK - p.room_k) / timeConstantS(p, v, tempK);
  const squeeze = ((GAMMA - 1) * tempK * rate) / v;
  const work = (OUTSIDE_PA * volumeM3(p) * rate * tempK) / (p.room_k * v);
  return [squeeze - loss, work];
}

function rk4(p: Piston, tS: number, y: readonly [number, number], h: number, pushing: boolean): [number, number] {
  const k1 = rates(p, tS, y[0], pushing);
  const k2 = rates(p, tS + h / 2, y[0] + (h / 2) * k1[0], pushing);
  const k3 = rates(p, tS + h / 2, y[0] + (h / 2) * k2[0], pushing);
  const k4 = rates(p, tS + h, y[0] + h * k3[0], pushing);
  return [
    y[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    y[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
  ];
}

/** The stroke in `n` steps: the end's temperature and work, the hottest, a sample every `n/SAMPLES` steps. */
function stroke(p: Piston, n: number) {
  const h = p.stroke_s / n;
  const every = n / SAMPLES;
  let y: [number, number] = [p.room_k, 0.0];
  let hottest = y[0];
  const kept: [number, number, number][] = [[0.0, y[0], y[1]]];
  for (let i = 0; i < n; i++) {
    y = rk4(p, i * h, y, h, true);
    hottest = Math.max(hottest, y[0]);
    if ((i + 1) % every === 0) kept.push([(i + 1) * h, y[0], y[1]]);
  }
  return { endK: y[0], work: y[1], hottest, kept };
}

export function peakK(p: Piston): number {
  checkPiston(p);
  return stroke(p, steps(p)).hottest;
}

export function run(p: Piston): PistonRun {
  checkPiston(p);
  const n = steps(p);
  const { endK, work, hottest, kept } = stroke(p, n);
  const h = p.stroke_s / n;
  const every = n / SAMPLES;
  let y: [number, number] = [endK, work];
  for (let i = 0; i < n; i++) {
    y = rk4(p, p.stroke_s + i * h, y, h, false);
    if ((i + 1) % every === 0) kept.push([p.stroke_s + (i + 1) * h, y[0], y[1]]);
  }
  return {
    t_s: kept.map((s) => s[0]),
    temp_k: kept.map((s) => s[1]),
    work_j: kept.map((s) => s[2]),
    peak_k: hottest,
    end_k: endK,
    end_work_j: work,
    steps: n,
  };
}

function ignitionOk(kelvin: number): void {
  if (!(finite(kelvin) && kelvin > 0)) throw new Error("an ignition temperature is above naught kelvin");
}

export function leastRatio(p: Piston, ignition: number): number | null {
  ignitionOk(ignition);
  if (p.room_k >= ignition) return 1.0;
  if (peakK({ ...p, ratio: MOST_RATIO }) < ignition) return null;
  let lo = 1.0;
  let hi = MOST_RATIO;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (peakK({ ...p, ratio: mid }) >= ignition) hi = mid;
    else lo = mid;
  }
  return hi;
}

export function slowestS(p: Piston, ignition: number): number | null {
  ignitionOk(ignition);
  if (peakK({ ...p, stroke_s: FASTEST_S }) < ignition) return null;
  if (peakK({ ...p, stroke_s: SLOWEST_S }) >= ignition) return SLOWEST_S;
  let lo = Math.log(FASTEST_S);
  let hi = Math.log(SLOWEST_S);
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (peakK({ ...p, stroke_s: Math.exp(mid) }) >= ignition) lo = mid;
    else hi = mid;
  }
  return Math.exp(lo);
}

export function figures(p: Piston, tinder: Tinder): PistonFigures {
  checkPiston(p);
  const hot = ignitionK(tinder);
  const { endK, work, hottest } = stroke(p, steps(p));
  const endPa = (OUTSIDE_PA * p.ratio * endK) / p.room_k;
  const kept = heatCapacityJK(p) * (endK - p.room_k);
  return {
    peak_k: hottest,
    end_k: endK,
    adiabatic_k: adiabaticK(p),
    ignition_k: hot,
    lights: hottest >= hot,
    end_pa: endPa,
    adiabatic_pa: adiabaticPa(p),
    isothermal_pa: isothermalPa(p),
    force_n: (endPa - OUTSIDE_PA) * areaM2(p),
    work_j: work,
    adiabatic_work_j: adiabaticWorkJ(p),
    isothermal_work_j: isothermalWorkJ(p),
    kept_j: kept,
    lost_j: work - kept,
    start_tau_s: timeConstantS(p, 1.0, p.room_k),
    end_tau_s: timeConstantS(p, 1 / p.ratio, endK),
    least_ratio: leastRatio(p, hot),
    adiabatic_ratio: (hot / p.room_k) ** (1 / (GAMMA - 1)),
    slowest_s: slowestS(p, hot),
    volume_m3: volumeM3(p),
  };
}

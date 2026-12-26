/**
 * Oil calms the waves, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/oil_on_waves.py` (how fast
 * waves of one length die on clean water and under a film one molecule thin, and how the water swings in the thin layer below),
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the waves follow at once. Not ported: the page's start, which comes with the
 * defaults. A change to the model is made in Python first.
 */

/** The engine's `Setup`: the waves' length and the film's stiffness. */
export interface Setup {
  wave_cm: number;
  film_mn_m: number;
}

/** The engine's `OilwaveFigures`. */
export interface OilwaveFigures {
  hz: number;
  layer_mm: number;
  times: number;
  clean_half_s: number;
  oil_half_s: number;
  clean_run_m: number;
  oil_run_m: number;
  best_mn_m: number;
  best_times: number;
  stiff_times: number;
  most_cm: number | null;
  most_hz: number | null;
  most_times: number | null;
  swell_times: number;
  swell_half_h: number;
}

/** The engine's `Moment`: how high the waves still are, as a share of their height at the start. */
export interface Moment {
  clean: number;
  oiled: number;
}

const GRAVITY_M_S2 = 9.81;
const DENSITY_KG_M3 = 1000.0;
const VISCOSITY_PA_S = 0.001;
const TENSION_N_M = 0.0728;
const NARROWINGS = 32;

/** The swell the short waves ride on, m. */
export const SWELL_M = 3.0;
/** How long the run is shown, s. */
export const END_S = 30.0;

/** The sliders' ends, which the engine keeps to as well, and the waves the chart shows. */
export const WAVE_CM: readonly [number, number] = [2.0, 60.0];
export const FILM_MN_M: readonly [number, number] = [0.0, 50.0];
export const CHART_CM: readonly [number, number] = [1.0, 300.0];

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!within(setup.wave_cm, WAVE_CM)) throw new Error("the waves are 2 to 60 cm long");
  if (!within(setup.film_mn_m, FILM_MN_M)) throw new Error("the film's stiffness is 0 to 50 mN/m");
}

/** The wave number, 1/m, and the angular frequency, 1/s. */
function wave(length_m: number) {
  const k = (2 * Math.PI) / length_m;
  return { k, omega: Math.sqrt(GRAVITY_M_S2 * k + (TENSION_N_M * k ** 3) / DENSITY_KG_M3) };
}

/** `X`: how hard the film pulls back against the rubbing in the layer below it. */
const stretch = (film_mn_m: number, k: number, omega: number) =>
  ((film_mn_m / 1000) * k ** 2) / Math.sqrt(2 * DENSITY_KG_M3 * VISCOSITY_PA_S * omega ** 3);

/** `Y/X`, the same for every film. */
const gain = (k: number, omega: number) => Math.sqrt((2 * DENSITY_KG_M3 * omega) / VISCOSITY_PA_S) / (4 * k);

/** How many times faster waves of this length die under the film than on clean water. */
export function timesFaster(film_mn_m: number, wave_cm: number): number {
  const { k, omega } = wave(wave_cm / 100);
  const x = stretch(film_mn_m, k, omega);
  return (1 - x + gain(k, omega) * x ** 2) / (1 - 2 * x + 2 * x ** 2);
}

/** Stokes: the share of its height a wave loses in a second on clean water. */
const cleanRate = (k: number) => ((2 * VISCOSITY_PA_S) / DENSITY_KG_M3) * k ** 2;

/** The `X` at which `timesFaster` is greatest. */
function best(k: number, omega: number): number {
  const c = gain(k, omega);
  return (c - 2 + Math.sqrt(c ** 2 - 2 * c + 2)) / (2 * (c - 1));
}

/** The length of the waves the film damps most, by narrowing the chart's range third by third; none at the range's end. */
function mostDampedCm(film_mn_m: number): number | null {
  let [low, high] = [Math.log(CHART_CM[0]), Math.log(CHART_CM[1])];
  for (let k = 0; k < NARROWINGS; k += 1) {
    const third = (high - low) / 3;
    if (timesFaster(film_mn_m, Math.exp(low + third)) < timesFaster(film_mn_m, Math.exp(high - third))) low += third;
    else high -= third;
  }
  const most = Math.exp((low + high) / 2);
  return most > 1.01 * CHART_CM[0] ? most : null;
}

export function moment(setup: Setup, at_s: number): Moment {
  checkSetup(setup);
  if (!within(at_s, [0, END_S])) throw new Error("a moment of the 30 s shown");
  const rate = cleanRate(wave(setup.wave_cm / 100).k);
  return {
    clean: Math.exp(-rate * at_s),
    oiled: Math.exp(-rate * timesFaster(setup.film_mn_m, setup.wave_cm) * at_s),
  };
}

const layerM = (omega: number) => Math.sqrt((2 * VISCOSITY_PA_S) / (DENSITY_KG_M3 * omega));

/** How the water swings along the surface at a depth, on clean water and under the film, against clean water's swing at the top.
 *  The engine reckons with complex numbers; here the held part's size and turn stand apart. */
export function drift(setup: Setup, depth_mm: number, phase: number): readonly [number, number] {
  const { k, omega } = wave(setup.wave_cm / 100);
  const x = stretch(setup.film_mn_m, k, omega);
  const depth = depth_mm / 1000;
  const swing = Math.exp(-k * depth);
  const deep = depth / layerM(omega);
  const held = ((2 * x) / Math.hypot(2 * x - 1, 1)) * Math.exp(-deep);
  const turn = Math.atan2(1, 2 * x - 1) + deep - phase;
  return [swing * Math.cos(phase), swing * Math.cos(phase) - held * Math.cos(turn)];
}

export function figures(setup: Setup): OilwaveFigures {
  checkSetup(setup);
  const { k, omega } = wave(setup.wave_cm / 100);
  const times = timesFaster(setup.film_mn_m, setup.wave_cm);
  const cleanHalf = Math.log(2) / cleanRate(k);
  // The waves' energy, and with it their front, runs at dω/dk.
  const run = (GRAVITY_M_S2 + (3 * TENSION_N_M * k ** 2) / DENSITY_KG_M3) / (2 * omega);
  const strongest = best(k, omega) / stretch(1, k, omega);
  const most = mostDampedCm(setup.film_mn_m);
  const swellTimes = timesFaster(setup.film_mn_m, 100 * SWELL_M);
  return {
    hz: omega / (2 * Math.PI),
    layer_mm: 1000 * layerM(omega),
    times,
    clean_half_s: cleanHalf,
    oil_half_s: cleanHalf / times,
    clean_run_m: run * cleanHalf,
    oil_run_m: (run * cleanHalf) / times,
    best_mn_m: strongest,
    best_times: timesFaster(strongest, setup.wave_cm),
    stiff_times: gain(k, omega) / 2,
    most_cm: most,
    most_hz: most === null ? null : wave(most / 100).omega / (2 * Math.PI),
    most_times: most === null ? null : timesFaster(setup.film_mn_m, most),
    swell_times: swellTimes,
    swell_half_h: Math.log(2) / (cleanRate(wave(SWELL_M).k) * swellTimes) / 3600,
  };
}

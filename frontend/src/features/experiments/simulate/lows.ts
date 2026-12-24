/**
 * The wind that goes round, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/geostrophic_wind.py` — air let go from
 * rest round a low, by Runge–Kutta, the winds it swings about and the page's
 * figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the low's depth, the latitude, the drag and their
 * parcel's start, and two dozen parcels move at 60 frames a second. A way is
 * computed once per distance and setting and read off as the clock runs. A
 * change to the model is made in Python first.
 */

export const EARTH_RAD_S = 7.292e-5;
export const AIR_KG_M3 = 1.2;
export const WIDTH_M = 500_000.0;
export const ARRIVED_M = 50_000.0;
export const LEAST_HPA = 5.0;
export const MOST_HPA = 40.0;
export const MOST_DRAG_H = 0.5;
export const NEAREST_START_KM = 100.0;
export const FARTHEST_START_KM = 1200.0;
export const BALANCE_FROM_DEG = 10.0;
export const STEP_S = 300.0;
export const SPAN_S = 72 * 3600.0;

/** East and north of the middle, m, and the speeds that way, m/s. */
export type State = readonly [number, number, number, number];

/** The engine's `Weather`: the low's depth, the latitude, the drag, the reader's parcel's start. */
export interface Weather {
  low_hpa: number;
  latitude_deg: number;
  drag_per_h: number;
  start_km: number;
}

/** The engine's `Path`: where a parcel is, and how fast, every `STEP_S`, and when it arrived. */
export interface Path {
  states: readonly State[];
  arrived_s: number | null;
}

/** The engine's `LowsFigures`. */
export interface LowsFigures {
  slope_hpa_100km: number;
  geostrophic_ms: number | null;
  gradient_ms: number | null;
  crossing_deg: number;
  swing_h: number | null;
  arrived_h: number | null;
  nearest_km: number;
  fastest_ms: number;
}

function between(value: number, low: number, high: number, words: string): void {
  if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(words);
}

function checkWeather(w: Weather): void {
  between(w.low_hpa, LEAST_HPA, MOST_HPA, "the low is 5 to 40 hPa deep");
  between(w.latitude_deg, -90, 90, "the latitude is -90 to 90 degrees");
  between(w.drag_per_h, 0, MOST_DRAG_H, "the ground takes 0 to 0.5 of the speed an hour");
  between(w.start_km, NEAREST_START_KM, FARTHEST_START_KM, "a parcel starts 100 to 1200 km out");
}

/** `f = 2Ω·sin φ`, 1/s: naught at the equator, negative south of it. */
export const coriolis = (latitude: number): number => 2 * EARTH_RAD_S * Math.sin((latitude * Math.PI) / 180);

/** The pressure's push per kilogram towards the middle, m/s², `r` metres from it. */
export function pull(low_hpa: number, r: number): number {
  return ((low_hpa * 100) / (AIR_KG_M3 * WIDTH_M ** 2)) * r * Math.exp((-r * r) / (2 * WIDTH_M ** 2));
}

/** The wind along straight isobars as close as those where the parcel starts. */
function geostrophicMs(w: Weather): number | null {
  if (Math.abs(w.latitude_deg) < BALANCE_FROM_DEG) return null;
  return pull(w.low_hpa, w.start_km * 1000) / Math.abs(coriolis(w.latitude_deg));
}

/** The wind that keeps circling where the parcel starts; none at the equator. */
function gradientMs(w: Weather): number | null {
  const f = Math.abs(coriolis(w.latitude_deg));
  if (f === 0) return null;
  const r = w.start_km * 1000;
  return (-f * r) / 2 + Math.sqrt(((f * r) / 2) ** 2 + r * pull(w.low_hpa, r));
}

/** How far the drag turns the wind from straight isobars towards the low, degrees. */
function crossingDeg(w: Weather): number {
  const f = Math.abs(coriolis(w.latitude_deg));
  return f === 0 ? 90 : (Math.atan(w.drag_per_h / 3600 / f) * 180) / Math.PI;
}

function swingH(latitude: number): number | null {
  const f = Math.abs(coriolis(latitude));
  return f === 0 ? null : (2 * Math.PI) / f / 3600;
}

/** The parcel let go from rest east of the middle, three days long or until it arrives. */
export function path(w: Weather): Path {
  checkWeather(w);
  const f = coriolis(w.latitude_deg);
  const k = w.drag_per_h / 3600;
  const push = (w.low_hpa * 100) / (AIR_KG_M3 * WIDTH_M ** 2);
  const around = 2 * WIDTH_M ** 2;
  const change = ([x, y, u, v]: State): State => {
    const p = push * Math.exp(-(x * x + y * y) / around);
    return [u, v, -p * x + f * v - k * u, -p * y - f * u - k * v];
  };
  const ahead = (s: State, d: State, h: number): State => [
    s[0] + h * d[0],
    s[1] + h * d[1],
    s[2] + h * d[2],
    s[3] + h * d[3],
  ];
  let state: State = [w.start_km * 1000, 0, 0, 0];
  const states = [state];
  const steps = Math.round(SPAN_S / STEP_S);
  for (let n = 0; n < steps; n += 1) {
    const a = change(state);
    const b = change(ahead(state, a, STEP_S / 2));
    const c = change(ahead(state, b, STEP_S / 2));
    const d = change(ahead(state, c, STEP_S));
    const before = Math.hypot(state[0], state[1]);
    state = ahead(ahead(ahead(ahead(state, a, STEP_S / 6), b, STEP_S / 3), c, STEP_S / 3), d, STEP_S / 6);
    states.push(state);
    const now = Math.hypot(state[0], state[1]);
    if (now <= ARRIVED_M) return { states, arrived_s: (n + (before - ARRIVED_M) / (before - now)) * STEP_S };
  }
  return { states, arrived_s: null };
}

/** Where the parcel is, and how fast, `seconds` after the start; held where it arrived and at the end. */
export function stateAt(way: Path, seconds: number): State {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the clock starts at naught");
  const last = way.states.length - 1;
  const at = Math.min(seconds, way.arrived_s ?? last * STEP_S) / STEP_S;
  const i = Math.min(Math.floor(at), last - 1);
  const g = at - i;
  const [from, to] = [way.states[i], way.states[i + 1]];
  const mixed = (k: 0 | 1 | 2 | 3) => from[k] + g * (to[k] - from[k]);
  return [mixed(0), mixed(1), mixed(2), mixed(3)];
}

/** The page's figures; `way` is the parcel's of this weather, where the page has it already. */
export function figures(w: Weather, way: Path = path(w)): LowsFigures {
  checkWeather(w);
  const nearest = Math.min(...way.states.map(([x, y]) => Math.hypot(x, y)));
  return {
    slope_hpa_100km: pull(w.low_hpa, w.start_km * 1000) * AIR_KG_M3 * 1000,
    geostrophic_ms: geostrophicMs(w),
    gradient_ms: gradientMs(w),
    crossing_deg: crossingDeg(w),
    swing_h: swingH(w.latitude_deg),
    arrived_h: way.arrived_s === null ? null : way.arrived_s / 3600,
    nearest_km: (way.arrived_s === null ? nearest : ARRIVED_M) / 1000,
    fastest_ms: Math.max(...way.states.map(([, , u, v]) => Math.hypot(u, v))),
  };
}

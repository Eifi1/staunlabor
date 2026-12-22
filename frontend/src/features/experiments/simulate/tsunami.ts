/**
 * The wave nobody notices at sea, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/shallow_water_wave.py` — a tsunami's
 * speed and height by its depth, the run of one wave from the deep sea up a
 * rising floor to the coast on a grid as wide as the wave gets in one step, the
 * wind's wave beside it, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the run is drawn step by step, and every slider starts it anew at
 * once. A change to the model is made in Python first.
 */

const G = 9.81;
const EARTH_KM = 6371.0;
export const OCEAN_KM = 400.0;
export const SHIP_KM = 200.0;
export const STRIP_KM = 30.0;
const STEPS = 60;
export const SMALL = 0.1;
export const WIND_S = 8.0;
const VALDIVIA: Place = [-38.24, -73.05];
const HILO: Place = [19 + 42 / 60 + 20 / 3600, -(155 + 5 / 60 + 9 / 3600)];

const LEAST_SEA_M = 1000.0;
const MOST_SEA_M = 8000.0;
const LEAST_COAST_M = 5.0;
const MOST_COAST_M = 1000.0;
const MOST_RISE_KM = 600.0;
const LEAST_HEIGHT_M = 0.01;
const MOST_HEIGHT_M = 5.0;
const LEAST_PERIOD_MIN = 5.0;
const MOST_PERIOD_MIN = 60.0;

type Place = readonly [number, number];

/** The engine's `Tsunami`: one wave and the sea floor it runs over. */
export interface Tsunami {
  /** The depth of the open sea and off the coast, m. */
  sea_m: number;
  coast_m: number;
  /** Over how many km the floor rises from the one to the other; 0 is an edge. */
  rise_km: number;
  /** The crest above the still water, out at sea, m. */
  height_m: number;
  /** From crest to crest, minutes. */
  period_min: number;
  /** Whether the trough comes first. */
  trough_first: boolean;
}

/** Whether a value lies between two bounds, both allowed. */
const within = (v: number, least: number, most: number) => Number.isFinite(v) && v >= least && v <= most;

function checkTsunami(t: Tsunami): void {
  if (!within(t.sea_m, LEAST_SEA_M, MOST_SEA_M))
    throw new Error(`the open sea is ${LEAST_SEA_M} to ${MOST_SEA_M} m deep`);
  if (!within(t.coast_m, LEAST_COAST_M, MOST_COAST_M))
    throw new Error(`the water off the coast is ${LEAST_COAST_M} to ${MOST_COAST_M} m deep`);
  if (!within(t.rise_km, 0, MOST_RISE_KM)) throw new Error(`the floor rises over naught to ${MOST_RISE_KM} km`);
  if (!within(t.height_m, LEAST_HEIGHT_M, MOST_HEIGHT_M))
    throw new Error(`the crest is ${LEAST_HEIGHT_M} to ${MOST_HEIGHT_M} m high at sea`);
  if (!within(t.period_min, LEAST_PERIOD_MIN, MOST_PERIOD_MIN))
    throw new Error(`a period is ${LEAST_PERIOD_MIN} to ${MOST_PERIOD_MIN} minutes`);
}

/** `c = √(g·h)`, m/s. */
export function speed(depthM: number): number {
  if (!(Number.isFinite(depthM) && depthM > 0)) throw new Error("a depth is above naught");
  return Math.sqrt(G * depthM);
}

/** `k` of `ω² = g·k·tanh(k·h)`, 1/m, by Newton's steps from the long wave's or
 *  the deep sea's, whichever is larger. */
function wavenumber(periodS: number, depthM: number): number {
  const omega = (2 * Math.PI) / periodS;
  let k = Math.max(omega / speed(depthM), (omega * omega) / G);
  for (let i = 0; i < 50; i++) {
    const th = Math.tanh(k * depthM);
    const step = (G * k * th - omega * omega) / (G * th + G * k * depthM * (1 - th * th));
    k -= step;
    if (Math.abs(step) <= 1e-14 * k) break;
  }
  return k;
}

/** `c_g = dω/dk`: how fast a wave's energy moves, m/s. */
function energySpeed(periodS: number, depthM: number): number {
  const k = wavenumber(periodS, depthM);
  const kh = k * depthM;
  const share = (4 * kh * Math.exp(-2 * kh)) / (1 - Math.exp(-4 * kh));
  return (Math.PI / periodS / k) * (1 + share);
}

/** How many times higher a wave is over `toM` than over `fromM`, its energy's
 *  flow unchanged, whatever its length. */
export function shoaling(periodS: number, fromM: number, toM: number): number {
  return Math.sqrt(energySpeed(periodS, fromM) / energySpeed(periodS, toM));
}

/** Green's law: `(h₁/h₂)^¼`, for a wave short against the rise. */
export function green(seaM: number, coastM: number): number {
  return Math.sqrt(speed(seaM) / speed(coastM));
}

/** At an edge in the floor: `2√h₁/(√h₁ + √h₂)`. */
function edge(seaM: number, coastM: number): number {
  const [out, near] = [speed(seaM), speed(coastM)];
  return (2 * out) / (out + near);
}

/** Down to which depth Green's wave stays below `SMALL` of it, m. */
function leastDepth(seaM: number, heightM: number): number {
  return ((heightM * seaM ** 0.25) / SMALL) ** 0.8;
}

/** The shortest way over the globe between two places, km. */
function distanceKm(a: Place, b: Place): number {
  const [lat1, lon1, lat2, lon2] = [...a, ...b].map((deg) => (deg * Math.PI) / 180);
  const half = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(half));
}

/** How long the wave takes over the rise, s. */
function riseS(t: Tsunami): number {
  const [out, near] = [speed(t.sea_m), speed(t.coast_m)];
  return 1000 * t.rise_km * (out !== near ? Math.log(out / near) / (out - near) : 1 / out);
}

/** From the left edge to the coast, s. */
function totalS(t: Tsunami): number {
  return (1000 * OCEAN_KM) / speed(t.sea_m) + riseS(t) + (1000 * STRIP_KM) / speed(t.coast_m);
}

/** Where the wave is `tau` seconds after the left edge, km, and its speed there, m/s. */
function place(t: Tsunami, tau: number): Place {
  const [out, near] = [speed(t.sea_m), speed(t.coast_m)];
  const after = tau - (1000 * OCEAN_KM) / out;
  if (after <= 0) return [(tau * out) / 1000, out];
  const rise = riseS(t);
  if (after < rise) {
    const falls = (out - near) / (1000 * t.rise_km);
    const here = out * Math.exp(-falls * after);
    const gone = falls ? (out - here) / falls / 1000 : (out * after) / 1000;
    return [OCEAN_KM + gone, here];
  }
  return [OCEAN_KM + t.rise_km + ((after - rise) * near) / 1000, near];
}

/** The still water's depth `xKm` from the left edge, m. */
export function depthAt(t: Tsunami, xKm: number): number {
  if (xKm <= OCEAN_KM) return t.sea_m;
  if (xKm >= OCEAN_KM + t.rise_km) return t.coast_m;
  const [out, near] = [speed(t.sea_m), speed(t.coast_m)];
  const here = out + ((near - out) * (xKm - OCEAN_KM)) / t.rise_km;
  return (here * here) / G;
}

/** The wave as it comes in at the left edge: one period of a sine, m. */
function incoming(t: Tsunami, seconds: number): number {
  const share = seconds / (60 * t.period_min);
  if (!(share > 0 && share < 1)) return 0;
  return (t.trough_first ? -1 : 1) * t.height_m * Math.sin(2 * Math.PI * share);
}

/** The engine's `Crossing`: the cells' places and the water's level at every step. */
export interface Crossing {
  /** Seconds from one step to the next. */
  step_s: number;
  /** The cells' places, km. */
  x_km: readonly number[];
  /** The water above its still level, m: one row a step. */
  levels: readonly (readonly number[])[];
  /** Which cell the ship is in, and the last one at sea before the rise. */
  ship: number;
  brink: number;
}

/** The wave let run from the left edge until it has passed the coast; see the
 *  engine for the grid and why its steps are stable. */
export function crossing(t: Tsunami): Crossing {
  checkTsunami(t);
  const dt = (60 * t.period_min) / STEPS;
  const cells = Math.ceil(totalS(t) / dt);
  const sides = Array.from({ length: cells }, (_, i) => place(t, (i + 0.5) * dt)[1]);
  const inside = sides.slice(1).map((side, i) => 2 / (sides[i] + side));
  const level = new Array<number>(cells + 1).fill(0);
  const flow = new Array<number>(cells).fill(0);
  const rows: number[][] = [level.slice()];
  for (let n = 1; n <= cells + STEPS; n++) {
    const back = level[1] - incoming(t, (n - 2) * dt);
    const last = level[cells - 1];
    for (let i = 0; i < cells; i++) flow[i] -= sides[i] * (level[i + 1] - level[i]);
    for (let i = 1; i < cells; i++) level[i] -= inside[i - 1] * (flow[i] - flow[i - 1]);
    level[0] = incoming(t, n * dt) + back;
    level[cells] = last;
    rows.push(level.slice());
  }
  const out = speed(t.sea_m);
  return {
    step_s: dt,
    x_km: Array.from({ length: cells + 1 }, (_, i) => place(t, i * dt)[0]),
    levels: rows,
    ship: Math.round((1000 * SHIP_KM) / out / dt),
    brink: Math.floor((1000 * OCEAN_KM) / out / dt),
  };
}

/** The engine's `TsunamiFigures`; each field's meaning stands there. */
export interface TsunamiFigures {
  sea_speed: number;
  coast_speed: number;
  full_speed: number;
  sea_length_km: number;
  coast_length_km: number;
  crest_m: number;
  trough_m: number;
  green_m: number;
  edge_m: number;
  back_m: number;
  lift: number;
  sea_current: number;
  coast_current: number;
  share: number;
  least_depth_m: number;
  water_m3: number;
  ship_min: number;
  coast_min: number;
  hilo_h: number;
}

/** The page's numbers for one wave and its run. */
export function figures(t: Tsunami, run: Crossing): TsunamiFigures {
  const [out, near] = [speed(t.sea_m), speed(t.coast_m)];
  const period = 60 * t.period_min;
  const coast = run.levels.map((row) => row[row.length - 1]);
  const ship = run.levels.map((row) => row[run.ship]);
  const most = (of: readonly number[]) => of.reduce((a, b) => Math.max(a, b), -Infinity);
  const crest = most(coast);
  const back = most(run.levels.map((row, n) => row[run.brink] - incoming(t, (n - run.brink) * run.step_s)));
  return {
    sea_speed: out,
    coast_speed: near,
    full_speed: (2 * Math.PI) / period / wavenumber(period, t.sea_m),
    sea_length_km: (out * period) / 1000,
    coast_length_km: (near * period) / 1000,
    crest_m: crest,
    trough_m: -most(coast.map((level) => -level)),
    green_m: t.height_m * green(t.sea_m, t.coast_m),
    edge_m: t.height_m * edge(t.sea_m, t.coast_m),
    back_m: Math.max(0, back),
    lift: (2 * Math.PI * t.height_m) / period,
    sea_current: (t.height_m * G) / out,
    coast_current: (crest * G) / near,
    share: crest / t.coast_m,
    least_depth_m: leastDepth(t.sea_m, t.height_m),
    water_m3: near * run.step_s * coast.reduce((sum, level) => sum + Math.max(0, level), 0),
    ship_min: (ship.indexOf(most(ship)) * run.step_s) / 60,
    coast_min: (coast.indexOf(crest) * run.step_s) / 60,
    hilo_h: (distanceKm(VALDIVIA, HILO) * 1000) / out / 3600,
  };
}

/**
 * A cable wrapped in itself, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cable_reel.py` (50 m of
 * extension cable on its reel or off it, its layers warmed by the current), held to it by `simulate.test.ts`.
 *
 * Why here: the page follows the sliders and runs the hours in seconds. A change to the model is made in Python first.
 */

/** `blowing_fuse.py`'s copper: J/(kg·K), the resistance's rise a kelvin; PVC's highest in a short circuit, °C. */
const HEAT = 24.44 / 0.063546;
const RISE = 0.00393;
export const SHORT_C = 160.0;

const OHM_M = 0.0133;
const RATED_A = 16.0;
const RATED_AIR_C = 30.0;
export const LASTING_C = 60.0;
const THICK_M = 0.0082;
const COPPER_KG_M = 0.043;
const PLASTIC_KG_M = 0.072;
const PLASTIC_HEAT = 900.0;
const CONDUCTS = 0.2;
const MAINS_V = 230.0;
const LENGTH_M = 50.0;
const CORE_M = 0.155;
export const TURNS = 13;
export const MOST_LAYERS = 6;

export const WATTS = [100.0, 3600.0] as const;
export const ROOM_C = [0.0, 40.0] as const;

const STEP_S = 10.0;
const KEPT = 6;
const MOST_MIN = 480;
const STILL_K = 0.002;

const PAIR_OHM = 2 * OHM_M;
const CAPACITY = COPPER_KG_M * HEAT + PLASTIC_KG_M * PLASTIC_HEAT;
const LOSS = (RATED_A ** 2 * PAIR_OHM * (1 + RISE * (LASTING_C - 20))) / (LASTING_C - RATED_AIR_C);

/** The engine's `Setup`. */
export interface Setup {
  watts: number;
  layers: number;
  room_c: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ watts, layers, room_c }: Setup): void {
  if (!(Number.isFinite(watts) && WATTS[0] <= watts && watts <= WATTS[1]))
    throw new Error(`the device draws ${WATTS[0]} to ${WATTS[1]} W`);
  if (!(Number.isInteger(layers) && layers >= 0 && layers <= MOST_LAYERS))
    throw new Error(`the reel holds 0 to ${MOST_LAYERS} layers`);
  if (!(Number.isFinite(room_c) && ROOM_C[0] <= room_c && room_c <= ROOM_C[1]))
    throw new Error(`the air is ${ROOM_C[0]} to ${ROOM_C[1]} °C`);
}

const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

/** The cable off the reel, then each layer from the core outwards, m. */
function lengthsM(layers: number): number[] {
  const wound: number[] = [];
  for (let k = 0; k < layers; k += 1) {
    const turn = Math.PI * (CORE_M + (2 * k + 1) * THICK_M);
    wound.push(Math.min(TURNS * turn, LENGTH_M - sum(wound)));
  }
  return [LENGTH_M - sum(wound), ...wound];
}

/** What a metre of each layer loses to the air, W/K: a flat side is `1/π` of the round skin. */
function layerLosses(layers: number): number[] {
  const side = LOSS / Math.PI;
  return Array.from({ length: layers }, (_, k) => side * (Number(k === 0) + Number(k === layers - 1)));
}

/** What the current brings a metre of cable at 20 °C, W. */
const heatW = (watts: number) => (watts / MAINS_V) ** 2 * PAIR_OHM;

/** Where the layers beside one another come to rest, °C; null where they never do. Thomas's sweep. */
function atRest(watts: number, losses: readonly number[], roomC: number): number[] | null {
  const power = heatW(watts);
  const gets = power * (1 + RISE * (roomC - 20));
  const pivots: number[] = [];
  const sides: number[] = [];
  const last = losses.length - 1;
  for (let k = 0; k <= last; k += 1) {
    const links = CONDUCTS * (Number(k > 0) + Number(k < last));
    const pivot = losses[k] + links - power * RISE - (k ? CONDUCTS ** 2 / pivots[k - 1] : 0);
    // A pivot of naught or less: the resistance's growth outruns the loss, the heat runs away.
    if (pivot <= 0) return null;
    sides.push(gets + (k ? (CONDUCTS * sides[k - 1]) / pivots[k - 1] : 0));
    pivots.push(pivot);
  }
  const above = new Array<number>(last + 1);
  above[last] = sides[last] / pivots[last];
  for (let k = last - 1; k >= 0; k -= 1) above[k] = (sides[k] + CONDUCTS * above[k + 1]) / pivots[k];
  return above.map((theta) => roomC + theta);
}

/** The hottest metre once nothing changes any more, °C; null where the heat runs away. */
function restC(watts: number, layers: number, roomC: number): number | null {
  const rows = atRest(watts, layers ? layerLosses(layers) : [LOSS], roomC);
  return rows === null ? null : Math.max(...rows);
}

/** What the device may draw for good so that no metre passes 60 °C, W. */
export function bearsW(layers: number, roomC: number): number {
  let [low, high] = [0, 10_000];
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    const rest = restC(middle, layers, roomC);
    if (rest !== null && rest <= LASTING_C) low = middle;
    else high = middle;
  }
  return low;
}

/** The engine's `Course`: every minute's temperatures, °C (the cable off the reel, then the layers from the core outwards), and when the
 *  hottest metre passes 60 °C and 160 °C, s; null where it does not within the run. */
export interface Course {
  rows: number[][];
  lasting_s: number | null;
  short_s: number | null;
  /** The voltage the whole cable keeps for itself at each row, V. */
  lost_v: number[];
}

/** The warming from the moment of switching on: until 160 °C, until nothing changes any more, or for eight hours. */
export function course(setup: Setup): Course {
  checkSetup(setup);
  const power = heatW(setup.watts);
  const room = setup.room_c;
  // The cable off the reel is stepped beside the layers and linked to none.
  const losses = [LOSS, ...layerLosses(setup.layers)];
  const last = losses.length - 1;
  const slope = (at: readonly number[]) =>
    at.map((theta, k) => {
      let gain = power * (1 + RISE * (room + theta - 20)) - losses[k] * theta;
      if (k > 1) gain += CONDUCTS * (at[k - 1] - theta);
      if (k > 0 && k < last) gain += CONDUCTS * (at[k + 1] - theta);
      return gain / CAPACITY;
    });
  const moved = (at: readonly number[], by: readonly number[], seconds: number) =>
    at.map((theta, k) => theta + seconds * by[k]);

  let above = losses.map(() => 0);
  const rows = [losses.map(() => room)];
  let lasting: number | null = null;
  let short: number | null = null;
  for (let step = 0; step < MOST_MIN * KEPT; step += 1) {
    const before = Math.max(...above);
    const a = slope(above);
    const b = slope(moved(above, a, STEP_S / 2));
    const c = slope(moved(above, b, STEP_S / 2));
    const d = slope(moved(above, c, STEP_S));
    above = above.map((theta, k) => theta + (STEP_S / 6) * (a[k] + 2 * b[k] + 2 * c[k] + d[k]));
    const after = Math.max(...above);
    const passes = (mark: number) =>
      room + after >= mark ? STEP_S * (step + (mark - room - before) / (after - before)) : null;
    lasting ??= passes(LASTING_C);
    short ??= passes(SHORT_C);
    if ((step + 1) % KEPT !== 0) continue;
    const was = rows[rows.length - 1];
    const row = above.map((theta) => room + theta);
    rows.push(row);
    if (short !== null || Math.max(...row.map((c1, k) => Math.abs(c1 - was[k]))) < STILL_K) break;
  }
  return { rows, lasting_s: lasting, short_s: short, lost_v: rows.map((row) => lostV(setup, row)) };
}

/** The voltage the whole cable keeps for itself at a row of temperatures, V. */
function lostV(setup: Setup, row: readonly number[]): number {
  const ohms = sum(lengthsM(setup.layers).map((m, k) => m * PAIR_OHM * (1 + RISE * (row[k] - 20))));
  return (setup.watts / MAINS_V) * ohms;
}

/** The engine's `CablereelFigures`. */
export interface CablereelFigures {
  amps: number;
  off_m: number;
  rest_c: number | null;
  bears_w: number;
  bears_unrolled_w: number;
}

/** All the page shows of a setup besides the course. */
export function figures(setup: Setup): CablereelFigures {
  checkSetup(setup);
  return {
    amps: setup.watts / MAINS_V,
    off_m: lengthsM(setup.layers)[0],
    rest_c: restC(setup.watts, setup.layers, setup.room_c),
    bears_w: bearsW(setup.layers, setup.room_c),
    bears_unrolled_w: bearsW(0, setup.room_c),
  };
}

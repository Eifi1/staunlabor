/**
 * How a cloud charges itself, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/thundercloud_charging.py`: the
 * touches of soft hail and ice crystals, the charge they part, slice by slice as the crystals rise out of the layer, the field between the two
 * charges and the flashes; held to it by `simulate.test.ts`.
 *
 * Why here: the cloud, its hour's chart and the clock follow the sliders at once. A change to the model is made in Python first.
 */

const G = 9.81;
const EPS0 = 8.8541878128e-12;
const AIR_KG_M3 = 0.66;
const GRAUPEL_KG_M3 = 400;
const DRAG = 0.6;
const PARTED = 0.1;
const REVERSAL_C = -15;
const RAMP_C = 5;
export const ZONE_M = 1500;
export const TOP_M = 5000;
const RADIUS_M = 1000;
export const FLASH_V_M = 186000;
const TAKEN = 0.4;
export const WATCH_S = 3600;
const SLICE_M = 25;
const ZONE_SLICES = 60;
const SLICES = 200;
const BAND = 10;

export const TEMP_C: readonly [number, number] = [-30, -5];
export const CHARGE_FC: readonly [number, number] = [5, 50];
export const SIZE_MM: readonly [number, number] = [1, 5];
export const GRAUPEL_M3: readonly [number, number] = [50, 1000];
export const CRYSTALS_L: readonly [number, number] = [10, 200];

/** The engine's `Setup`. */
export interface Setup {
  temp_c: number;
  charge_fc: number;
  size_mm: number;
  graupel_m3: number;
  crystals_l: number;
}

/** The engine's `Flash`. */
interface Flash {
  t_s: number;
  charge_c: number;
}

/** The engine's `Point`. */
interface Point {
  t_s: number;
  kv_m: number;
}

/** The engine's `Band`. */
export interface Band {
  height_m: number;
  graupel: number;
  crystals: number;
}

/** The engine's `ChargeFigures`. */
export interface ChargeFigures {
  graupel_fc: number;
  fall_m_s: number;
  touches_s: number;
  parted_c_km3_min: number;
  graupel_g_m3: number;
  course: readonly Point[];
  flashes: readonly Flash[];
  interval_s: number | null;
  parted_c: number | null;
}

/** The engine's `Moment`. */
export interface Moment {
  kv_m: number;
  flashes: number;
  since_s: number | null;
  parted_c: number;
  bands: readonly Band[];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the temperature, °C,", s.temp_c, TEMP_C],
    ["the charge of a touch, fC,", s.charge_fc, CHARGE_FC],
    ["soft hail's diameter, mm,", s.size_mm, SIZE_MM],
    ["soft hail in a cubic metre", s.graupel_m3, GRAUPEL_M3],
    ["ice crystals in a litre", s.crystals_l, CRYSTALS_L],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

const touchFc = (s: Setup): number => s.charge_fc * Math.min(1, Math.max(-1, (s.temp_c - REVERSAL_C) / RAMP_C));

const fallOf = (s: Setup): number => Math.sqrt((4 * G * GRAUPEL_KG_M3 * s.size_mm) / 1000 / (3 * DRAG * AIR_KG_M3));

const touchesOf = (s: Setup): number =>
  ((PARTED * Math.PI) / 4) * (s.size_mm / 1000) ** 2 * fallOf(s) * 1000 * s.crystals_l;

const reach = (distance: number): number => distance - Math.hypot(distance, RADIUS_M);
const WEIGHTS: readonly number[] = Array.from(
  { length: SLICES },
  (_, i) => (reach((i + 1) * SLICE_M) - reach(i * SLICE_M)) / (2 * EPS0),
);

/** The engine's `_Cloud`. */
interface Cloud {
  graupel: number;
  crystals: number[];
  top: number;
}

const emptyCloud = (): Cloud => ({ graupel: 0, crystals: Array<number>(SLICES).fill(0), top: 0 });

function fieldOf(cloud: Cloud): number {
  let above = 0;
  let below = 0;
  for (let i = ZONE_SLICES; i < SLICES; i += 1) above += WEIGHTS[i - ZONE_SLICES] * cloud.crystals[i];
  for (let i = 0; i < ZONE_SLICES; i += 1) {
    below += WEIGHTS[i] * (cloud.crystals[ZONE_SLICES - 1 - i] + cloud.graupel);
  }
  return above - below + WEIGHTS[SLICES - ZONE_SLICES] * cloud.top;
}

function partedOf(cloud: Cloud): number {
  let over = 0;
  for (let i = ZONE_SLICES; i < SLICES; i += 1) over += cloud.crystals[i];
  return Math.PI * RADIUS_M ** 2 * SLICE_M * (over + cloud.top);
}

/** The engine's `_steps`: `visit` has the cloud after each step and says whether to go on. */
function steps(s: Setup, visit: (t_s: number, volts: number, flash: Flash | null, cloud: Cloud) => boolean): void {
  const step_s = SLICE_M / fallOf(s);
  const gain = -touchFc(s) * 1e-15 * touchesOf(s) * s.graupel_m3 * step_s;
  let cloud = emptyCloud();
  let before = 0;
  for (let n = 1; ; n += 1) {
    const { crystals } = cloud;
    const next = Array<number>(SLICES);
    next[0] = gain / 2;
    for (let i = 1; i < SLICES; i += 1) {
      const leaves = crystals[i - 1] + (i <= ZONE_SLICES ? gain / 2 : 0);
      next[i] = leaves + (i < ZONE_SLICES ? gain / 2 : 0);
    }
    cloud = { graupel: cloud.graupel - gain, crystals: next, top: cloud.top + crystals[SLICES - 1] };
    let now = fieldOf(cloud);
    let flash: Flash | null = null;
    if (Math.abs(now) >= FLASH_V_M) {
      const share = (FLASH_V_M - Math.abs(before)) / (Math.abs(now) - Math.abs(before));
      flash = {
        t_s: (n - 1 + share) * step_s,
        charge_c: TAKEN * Math.abs(partedOf(cloud)),
      };
      const left = 1 - TAKEN;
      cloud = { graupel: cloud.graupel * left, crystals: next.map((c) => c * left), top: cloud.top * left };
      now *= left;
    }
    if (!visit(n * step_s, now, flash, cloud)) return;
    before = now;
  }
}

function courseOf(s: Setup): { course: Point[]; flashes: Flash[] } {
  const course: Point[] = [{ t_s: 0, kv_m: 0 }];
  const flashes: Flash[] = [];
  steps(s, (t_s, volts, flash) => {
    if (flash) {
      flashes.push(flash);
      const top = (Math.sign(volts) * FLASH_V_M) / 1000;
      course.push({ t_s: flash.t_s, kv_m: top }, { t_s: flash.t_s, kv_m: top * (1 - TAKEN) });
    }
    course.push({ t_s, kv_m: volts / 1000 });
    return t_s < WATCH_S;
  });
  return { course, flashes: flashes.filter((f) => f.t_s <= WATCH_S) };
}

export function moment(s: Setup, shown: ChargeFigures, t_s: number): Moment {
  if (!(t_s >= 0 && t_s <= WATCH_S)) throw new Error(`the time is from 0 to ${WATCH_S} s`);
  let cloud = emptyCloud();
  steps(s, (at, _volts, _flash, then) => {
    if (at > t_s) return false;
    cloud = then;
    return true;
  });
  const later = shown.course.findIndex((p, i) => i > 0 && p.t_s >= t_s);
  const a = shown.course[later - 1];
  const b = shown.course[later];
  const gone = shown.flashes.filter((f) => f.t_s <= t_s);
  const bands: Band[] = [];
  for (let i = 0; i < SLICES; i += BAND) {
    const sum = cloud.crystals.slice(i, i + BAND).reduce((all, c) => all + c, 0);
    bands.push({
      height_m: (i + BAND / 2) * SLICE_M,
      graupel: i < ZONE_SLICES ? 1e9 * cloud.graupel : 0,
      crystals: (1e9 * (sum + (i + BAND === SLICES ? cloud.top : 0))) / BAND,
    });
  }
  return {
    kv_m: a.kv_m + ((b.kv_m - a.kv_m) * (t_s - a.t_s)) / (b.t_s - a.t_s),
    flashes: gone.length,
    since_s: gone.length > 0 ? t_s - gone[gone.length - 1].t_s : null,
    parted_c: Math.abs(partedOf(cloud)),
    bands,
  };
}

export function figures(s: Setup): ChargeFigures {
  checkSetup(s);
  const { course, flashes } = courseOf(s);
  const touches = touchesOf(s);
  const gone = flashes.length - 1;
  return {
    graupel_fc: touchFc(s),
    fall_m_s: fallOf(s),
    touches_s: touches,
    parted_c_km3_min: Math.abs(touchFc(s)) * 1e-15 * touches * s.graupel_m3 * 1e9 * 60,
    graupel_g_m3: ((1000 * GRAUPEL_KG_M3 * Math.PI) / 6) * (s.size_mm / 1000) ** 3 * s.graupel_m3,
    course,
    flashes,
    interval_s: gone > 0 ? (flashes[gone].t_s - flashes[0].t_s) / gone : null,
    parted_c: flashes.length > 0 ? flashes[0].charge_c / TAKEN : null,
  };
}

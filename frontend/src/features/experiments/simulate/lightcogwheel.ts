/**
 * The cogwheel that times light, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/fizeau_wheel.py`, held to
 * it by `simulate.test.ts`.
 *
 * Why here: the slowed-down light runs at sixty frames a second and answers the sliders at once. No time loop: everything is closed form.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const AIR_KM_S = 299792.458 / 1.000296;
export const DARK_PCT = 5.0;
export const FIZEAU_MOST = 41.0;

type Ends = readonly [number, number];
export const TURNS: Ends = [1.0, 90.0];
export const DISTANCE_KM: Ends = [1.0, 25.0];
export const TEETH: Ends = [100, 1000];

/** The engine's `Setup`: the wheel's turns a second, the way to the mirror in km, the wheel's teeth. */
export interface Setup {
  turns: number;
  distance_km: number;
  teeth: number;
}

/** The engine's `WheelFigures`. */
export interface WheelFigures {
  travel_us: number;
  tooth_us: number;
  widths: number;
  brightness_pct: number;
  flashes: number;
  first_dark: number;
  order: number;
  reading_km_s: number;
  error_pct: number;
  blur_pct: number;
}

/** The engine's `Corner`. */
export interface Corner {
  turns: number;
  brightness_pct: number;
}

/** A stretch of the way from the wheel (0) to the mirror (1). */
export type Stretch = readonly [number, number];

/** The engine's `Film`. */
export interface Film {
  out: Stretch[];
  back: Stretch[];
  seen: boolean;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the turns a second", s.turns, TURNS],
    ["the kilometres to the mirror", s.distance_km, DISTANCE_KM],
    ["the teeth", s.teeth, TEETH],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} are ${least} to ${most}`);
  if (!Number.isInteger(s.teeth)) throw new Error("the teeth are a whole number");
}

export function figures(s: Setup): WheelFigures {
  check(s);
  const first = AIR_KM_S / (4 * s.teeth * s.distance_km);
  const widths = s.turns / first;
  const order = Math.floor(widths / 2) + 1;
  const odd = 2 * order - 1;
  return {
    travel_us: (2e6 * s.distance_km) / AIR_KM_S,
    tooth_us: 1e6 / (2 * s.teeth * s.turns),
    widths,
    brightness_pct: 100 * Math.abs(widths - odd),
    flashes: s.teeth * s.turns,
    first_dark: first,
    order,
    reading_km_s: (4 * s.teeth * s.distance_km * s.turns) / odd,
    error_pct: 100 * (widths / odd - 1),
    blur_pct: DARK_PCT / odd,
  };
}

export function corners(s: Setup): Corner[] {
  const first = figures(s).first_dark;
  const last = Math.floor(TURNS[1] / first);
  const out = Array.from({ length: last + 1 }, (_, k) => ({ turns: k * first, brightness_pct: k % 2 ? 0 : 100 }));
  return [...out, { turns: TURNS[1], brightness_pct: figures({ ...s, turns: TURNS[1] }).brightness_pct }];
}

/** The light once `passed` gaps have gone by: a gap stands in the beam for the first half of each, a tooth for the second. */
export function film(s: Setup, passed: number): Film {
  if (!(Number.isFinite(passed) && passed >= 0)) throw new Error("the gaps gone by are a number from 0");
  const underWay = figures(s).widths / 2;
  const turned = passed - underWay / 2;
  const out: Stretch[] = [];
  const back: Stretch[] = [];
  for (let k = Math.floor(passed - underWay); k <= Math.floor(passed); k += 1) {
    // What left through gap k: gone out since `turned`, on its way back if it left before.
    let [newest, oldest] = [Math.min(k + 0.5, passed), Math.max(k, turned)];
    if (newest > oldest) out.push([(2 * (passed - newest)) / underWay, (2 * (passed - oldest)) / underWay]);
    [newest, oldest] = [Math.min(k + 0.5, turned), Math.max(k, passed - underWay)];
    if (newest > oldest)
      back.push([(2 * (oldest - passed + underWay)) / underWay, (2 * (newest - passed + underWay)) / underWay]);
  }
  const left = passed - underWay;
  return { out, back, seen: passed - Math.floor(passed) < 0.5 && left - Math.floor(left) < 0.5 };
}

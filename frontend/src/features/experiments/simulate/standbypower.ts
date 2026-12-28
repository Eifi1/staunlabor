/**
 * The light that never goes out, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/standby.py`,
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the days along and the bars grow at once. No time loop: every day is like the one before.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

const DAY_H = 24.0;
export const YEAR_DAYS = 365;
const WATER_J_KG_K = 4184.0;
const KETTLE_K = 80.0;
export const KETTLE_W = 2000.0;
const SHOWER_L_MIN = 45 / 4;
const SHOWER_K = 27.0;
const HOME_KWH = 2190.0;

type Ends = readonly [number, number];
const DEVICES: Ends = [0, 50];
const POWER_W: Ends = [0.1, 10.0];
const OFF_H: Ends = [0.0, 24.0];
const KETTLE_L: Ends = [0.0, 5.0];
const SHOWER_MIN: Ends = [0.0, 30.0];
const DAYS: Ends = [1, YEAR_DAYS];

/** The engine's `Setup`: the devices, what each draws, W, hours a day unplugged; litres boiled and minutes showered a day; days gone by. */
export interface Setup {
  devices: number;
  power_w: number;
  off_h: number;
  kettle_l: number;
  shower_min: number;
  days: number;
}

/** The engine's `StandbypowerFigures`. */
export interface StandbypowerFigures {
  standby_w: number;
  standby_kwh: number;
  kettle_kwh: number;
  shower_kwh: number;
  home_share: number;
  litres: number;
  shower_s: number;
  kettle_min: number;
  shower_w: number;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  const rows: [string, number, Ends][] = [
    ["the devices", s.devices, DEVICES],
    ["each one's power, W,", s.power_w, POWER_W],
    ["the hours unplugged", s.off_h, OFF_H],
    ["the water boiled, litres,", s.kettle_l, KETTLE_L],
    ["the shower, minutes,", s.shower_min, SHOWER_MIN],
    ["the days", s.days, DAYS],
  ];
  for (const [name, value, [least, most]] of rows)
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  if (s.devices % 1 !== 0 || s.days % 1 !== 0) throw new Error("devices and days are whole numbers");
}

export function figures(s: Setup): StandbypowerFigures {
  check(s);
  const standbyW = s.devices * s.power_w;
  const boilJ = WATER_J_KG_K * KETTLE_K;
  const showerW = (SHOWER_L_MIN / 60) * WATER_J_KG_K * SHOWER_K;
  // A day's worth of each, J.
  const standbyJ = standbyW * (DAY_H - s.off_h) * 3600;
  const kettleJ = s.kettle_l * boilJ;
  const showerJ = s.shower_min * 60 * showerW;
  const toKwh = s.days / 3.6e6;
  return {
    standby_w: standbyW,
    standby_kwh: standbyJ * toKwh,
    kettle_kwh: kettleJ * toKwh,
    shower_kwh: showerJ * toKwh,
    home_share: (standbyJ * YEAR_DAYS) / 3.6e6 / HOME_KWH,
    litres: standbyJ / boilJ,
    shower_s: standbyJ / showerW,
    kettle_min: kettleJ / KETTLE_W / 60,
    shower_w: showerW,
  };
}

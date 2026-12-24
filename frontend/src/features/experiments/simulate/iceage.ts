/**
 * The beat of the ice ages, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/milankovitch_cycles.py` — the earth's
 * tilt, the shape of its path and the season of its nearest point from Berger's
 * sums of sines, the midsummer light at a latitude, the mud's record and the
 * beats in both — held to it by `simulate.test.ts`. The numbers of the sums and
 * of the record are in `iceage-series.ts`.
 *
 * Why here: ten thousand years pass a second. Closed forms, no time steps. A
 * change to the model is made in Python first.
 */

import { MUD, MUD_STEP_KA, ORBIT_TERMS, TILT_TERMS, TURN_TERMS, type Term } from "./iceage-series";

export const SUN_W_M2 = 1361;
export const MEAN_DISTANCE_GM = 149.5978707;
export const TILT_MIDDLE_DEG = 23.320556;
export const TURN_ARCSEC = 50.439273;
export const TURN_FROM_DEG = 3.392506;
export const FIRST_KA = -800;
export const LAST_KA = 100;
export const START_KA = -240;
export const START_LAT_DEG = 65;
export const MOVES = ["all", "tilt", "turn", "shape"] as const;
export const MUCH_ICE = 2 / 3;
export const LITTLE_ICE = 1 / 3;
export const FEWEST_A_MA = 5;
export const MOST_A_MA = 65;
export const BEAT_STEP_A_MA = 0.25;

export type Moves = (typeof MOVES)[number];

/** The engine's `Setup`: thousands of years from 1950, the latitude, and what changes. */
export interface Setup {
  at_ka: number;
  lat_deg: number;
  moves: Moves;
}

/** The engine's `Path`: the eccentricity, the tilt, the nearest point's place among the seasons. */
interface Path {
  eccentricity: number;
  tilt_deg: number;
  nearest_deg: number;
}

type IceWord = "much" | "between" | "little" | "none";

/** The engine's `Figures`. */
export interface IceageFigures {
  path: Path;
  light_w_m2: number;
  over_today_pct: number;
  june_gm: number;
  mud: number | null;
  ice: number | null;
  ice_word: IceWord;
}

/** The engine's `Beats`. */
interface Beats {
  periods_ka: number[];
  light: number[];
  mud: number[];
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const angle = (term: Term, years: number) => rad((term[1] / 3600) * years + term[2]);

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!(Number.isFinite(setup.at_ka) && setup.at_ka >= FIRST_KA && setup.at_ka <= LAST_KA)) {
    throw new Error("the time runs from 800,000 years back to 100,000 ahead");
  }
  if (!(Number.isFinite(setup.lat_deg) && setup.lat_deg >= 0 && setup.lat_deg <= 90)) {
    throw new Error("the latitude is from the equator to the north pole");
  }
  if (!MOVES.includes(setup.moves)) throw new Error(`what changes is one of ${MOVES.join(", ")}`);
}

export function pathAt(atKa: number): Path {
  const years = 1000 * atKa;
  const tilt = TILT_MIDDLE_DEG + sum(TILT_TERMS.map((term) => term[0] * Math.cos(angle(term, years)))) / 3600;
  const across = sum(ORBIT_TERMS.map((term) => term[0] * Math.sin(angle(term, years))));
  const along = sum(ORBIT_TERMS.map((term) => term[0] * Math.cos(angle(term, years))));
  let turned = (TURN_ARCSEC / 3600) * years + TURN_FROM_DEG;
  turned += sum(TURN_TERMS.map((term) => term[0] * Math.sin(angle(term, years)))) / 3600;
  const nearest = (Math.atan2(across, along) * 180) / Math.PI + turned + 180;
  return { eccentricity: Math.hypot(across, along), tilt_deg: tilt, nearest_deg: ((nearest % 360) + 360) % 360 };
}

/** The path of 1950, which every setup is compared with. */
const TODAY = pathAt(0);

function pathOf(setup: Setup): Path {
  const then = pathAt(setup.at_ka);
  if (setup.moves === "all") return then;
  return {
    eccentricity: (setup.moves === "shape" ? then : TODAY).eccentricity,
    tilt_deg: (setup.moves === "tilt" ? then : TODAY).tilt_deg,
    nearest_deg: (setup.moves === "turn" ? then : TODAY).nearest_deg,
  };
}

function nearness(path: Path): number {
  const e = path.eccentricity;
  return (1 + e * Math.sin(rad(path.nearest_deg))) / (1 - e * e);
}

export function lightWM2(path: Path, latDeg: number): number {
  const [lat, tilt] = [rad(latDeg), rad(path.tilt_deg)];
  const setAt = Math.acos(Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(tilt))));
  const height = setAt * Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.sin(setAt);
  return (SUN_W_M2 / Math.PI) * nearness(path) ** 2 * height;
}

export function mudAt(atKa: number): number | null {
  if (atKa > 0) return null;
  const place = -atKa / MUD_STEP_KA;
  const k = Math.min(Math.trunc(place), MUD.length - 2);
  return (MUD[k] + (place - k) * (MUD[k + 1] - MUD[k])) / 100;
}

function iceWord(ice: number | null): IceWord {
  if (ice === null) return "none";
  return ice >= MUCH_ICE ? "much" : ice <= LITTLE_ICE ? "little" : "between";
}

/** The record's lowest and highest value, per mil. */
export const MUD_LOW = Math.min(...MUD) / 100;
export const MUD_HIGH = Math.max(...MUD) / 100;

export function figures(setup: Setup): IceageFigures {
  checkSetup(setup);
  const path = pathOf(setup);
  const light = lightWM2(path, setup.lat_deg);
  const mud = mudAt(setup.at_ka);
  const ice = mud === null ? null : (mud - MUD_LOW) / (MUD_HIGH - MUD_LOW);
  return {
    path,
    light_w_m2: light,
    over_today_pct: 100 * (light / lightWM2(TODAY, setup.lat_deg) - 1),
    june_gm: MEAN_DISTANCE_GM / nearness(path),
    mud,
    ice,
    ice_word: iceWord(ice),
  };
}

export function lightRecord(latDeg: number, moves: Moves): number[] {
  const count = Math.round(LAST_KA - FIRST_KA);
  return Array.from({ length: count + 1 }, (_, k) =>
    lightWM2(pathOf({ at_ka: FIRST_KA + k, lat_deg: latDeg, moves }), latDeg),
  );
}

export function beat(record: readonly number[], stepKa: number, periodKa: number): number {
  if (record.length < 3 || !(stepKa > 0 && periodKa > 0)) throw new Error("a beat needs three values and a period");
  const last = record.length - 1;
  const mean = record.reduce((a, b) => a + b, 0) / record.length;
  let along = 0;
  let across = 0;
  record.forEach((value, k) => {
    const faded = ((value - mean) * (1 - Math.cos((2 * Math.PI * k) / last))) / 2;
    const at = (2 * Math.PI * k * stepKa) / periodKa;
    along += faded * Math.cos(at);
    across += faded * Math.sin(at);
  });
  return (4 * Math.hypot(along, across)) / record.length;
}

export function beats(): Beats {
  const count = Math.round((MOST_A_MA - FEWEST_A_MA) / BEAT_STEP_A_MA);
  const periods = Array.from({ length: count + 1 }, (_, k) => 1000 / (FEWEST_A_MA + k * BEAT_STEP_A_MA));
  const then = MUD.map((_, k) => lightWM2(pathAt(-MUD_STEP_KA * k), START_LAT_DEG));
  const againstMost = (record: readonly number[]) => {
    const found = periods.map((period) => beat(record, MUD_STEP_KA, period));
    const most = Math.max(...found);
    return found.map((value) => value / most);
  };
  return { periods_ka: periods, light: againstMost(then), mud: againstMost(MUD.map((value) => value / 100)) };
}

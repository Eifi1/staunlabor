/**
 * The gears that know eclipses, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gear_train_calendar.py`: the trains of teeth, the pin and slot, the signs of the Saros
 * dial and the machine's drift, held to it by `simulate.test.ts`.
 *
 * Why here: the pointers turn with every frame. Closed forms, no time loop. A change to the model is made in Python first.
 */

type Train = readonly (readonly [number, number])[];

export const MOON_TRAIN: Train = [
  [64, 38],
  [48, 24],
];
export const LAST_WHEEL = 32;
export const APOGEE_TRAIN: Train = [
  [64, 38],
  [53, 96],
  [27, 223],
];
export const SAROS_TRAIN: Train = [
  [188, 53],
  [30, 54],
];
export const PIN_MM = 9.6;
export const YEAR_D = 365.2422;
export const SYNODIC_D = 29.530588861;
export const CENTRE_ARCSEC = [22639, 769, 36] as const;
export const SAROS_MONTHS = 223;
export const SAROS_TURNS = 4;
export const MONTH_UNITS = 38;
export const ECLIPSE_YEAR_UNITS = 446;
export const FULL_AT = 17;
export const NEW_AT = 36;
export const NODES = [66, 289] as const;
export const NEAR = 20;
export const NEAR_SOUTH = 7;
export const EARLY = 1e-6;

/** The engine's `Setup`: whole years and days cranked, the teeth of the last driver, the axles' distance in mm. */
export interface Setup {
  years: number;
  day: number;
  teeth: number;
  offset_mm: number;
}

/** The engine's `Glyph`. */
export interface Glyph {
  month: number;
  lunar: boolean;
  solar: boolean;
}

/** The engine's `MoonFigures`. */
export interface MoonFigures {
  turns: number;
  apogee_turns: number;
  sidereal_d: number;
  anomalistic_d: number;
  synodic_d: number;
  rounds: number;
  months: number;
  saros_turns: number;
  saros_month: number;
  saros_over: number;
  sun_deg: number;
  moon_deg: number;
  phase_deg: number;
  lit: number;
  anomaly_deg: number;
  wobble_deg: number;
  most_deg: number;
  sky_deg: number;
  drift_deg: number;
  drift_d: number;
  day_off_y: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && lo <= x && x <= hi;
/** Python's `%`: never negative for a positive `n`. */
const mod = (x: number, n: number) => ((x % n) + n) % n;
const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (angle: number) => (angle * 180) / Math.PI;
const ratio = (train: Train) => train.reduce((out, [driver, driven]) => out * (driver / driven), 1);

function checkSetup(s: Setup): void {
  if (!Number.isInteger(s.years) || !within(s.years, 0, 500)) {
    throw new Error("the machine is cranked on by 0 to 500 whole years");
  }
  if (!within(s.day, 0, 366)) throw new Error("a year has 0 to 366 days");
  if (!Number.isInteger(s.teeth) || !within(s.teeth, 120, 134)) {
    throw new Error("the wheel has 120 to 134 whole teeth");
  }
  if (!within(s.offset_mm, 0, 2)) throw new Error("the axles lie 0 to 2 mm apart");
}

export function wobbleDeg(anomalyDeg: number, offsetMm: number): number {
  const rho = offsetMm / PIN_MM;
  const angle = rad(anomalyDeg);
  return deg(Math.atan2(rho * Math.sin(angle), 1 - rho * Math.cos(angle)));
}

export function moonWobbleDeg(anomalyDeg: number): number {
  const angle = rad(anomalyDeg);
  return CENTRE_ARCSEC.reduce((sum, term, k) => sum + term * Math.sin((k + 1) * angle), 0) / 3600;
}

/** How many units a moon stands from the nearer node, and whether north of it. */
function fromNode(unit: number): [number, boolean] {
  const half = ECLIPSE_YEAR_UNITS / 2;
  const [down, up] = NODES.map((node) => mod(unit - node + half, ECLIPSE_YEAR_UNITS) - half);
  return Math.abs(down) <= Math.abs(up) ? [Math.abs(down), down <= 0] : [Math.abs(up), up >= 0];
}

export function glyphs(): Glyph[] {
  const out: Glyph[] = [];
  let lunarBefore = false;
  for (let month = 1; month <= SAROS_MONTHS; month += 1) {
    const start = MONTH_UNITS * (month - 1);
    const [full] = fromNode((start + FULL_AT) % ECLIPSE_YEAR_UNITS);
    const [fresh, north] = fromNode((start + NEW_AT) % ECLIPSE_YEAR_UNITS);
    const lunar: boolean = full <= NEAR && !lunarBefore;
    const solar = fresh <= (north ? NEAR : NEAR_SOUTH);
    lunarBefore = lunar;
    if (lunar || solar) out.push({ month, lunar, solar });
  }
  return out;
}

export function figures(s: Setup): MoonFigures {
  checkSetup(s);
  const t = s.years + s.day / YEAR_D;
  const turns = (ratio(MOON_TRAIN) * s.teeth) / LAST_WHEEL;
  const apogee = ratio(APOGEE_TRAIN);
  const saros = apogee * ratio(SAROS_TRAIN) * t;
  const dial = (saros / SAROS_TURNS) * SAROS_MONTHS + EARLY;
  const anomaly = 360 * (((turns - apogee) * t) % 1);
  const ahead = wobbleDeg(anomaly, s.offset_mm);
  const moon = mod(360 * ((turns * t) % 1) + ahead, 360);
  const sun = 360 * (t % 1);
  const phase = mod(moon - sun, 360);
  const aYear = turns - 1 - YEAR_D / SYNODIC_D;
  return {
    turns,
    apogee_turns: apogee,
    sidereal_d: YEAR_D / turns,
    anomalistic_d: YEAR_D / (turns - apogee),
    synodic_d: YEAR_D / (turns - 1),
    rounds: turns * t,
    months: (turns - 1) * t,
    saros_turns: saros,
    saros_month: Math.floor(dial % SAROS_MONTHS) + 1,
    saros_over: Math.floor(dial / SAROS_MONTHS),
    sun_deg: sun,
    moon_deg: moon,
    phase_deg: phase,
    lit: (1 - Math.cos(rad(phase))) / 2,
    anomaly_deg: anomaly,
    wobble_deg: ahead,
    most_deg: deg(Math.asin(s.offset_mm / PIN_MM)),
    sky_deg: moonWobbleDeg(anomaly),
    drift_deg: 360 * aYear * t,
    drift_d: aYear * t * SYNODIC_D,
    day_off_y: 1 / Math.abs(aYear * SYNODIC_D),
  };
}

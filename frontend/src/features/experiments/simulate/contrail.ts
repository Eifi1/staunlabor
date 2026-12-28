/**
 * The line in the sky, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/contrail_formation.py`: two jets at one
 * height, the way their exhaust takes as it mixes with cold air, whether it draws a line, where that begins and when it is gone; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the sky and the charts follow the sliders at once. A change to the model is made in Python first.
 */

const KELVIN = 273.15;

const SEA_PA = 101325;
const SEA_K = 288.15;
const LAPSE_K_KM = 6.5;
const TROPOPAUSE_KM = 11;
const G_M_S2 = 9.80665;
const AIR_J_KG_K = 287.05287;

const WATER_KG_KG = 1.223;
const HEAT_J_KG = 43.2e6;
const CP_J_KG_K = 1004;
const EPSILON = 0.622;

const MIXED_KG_KG = 7000;
const MIXED_POWER = 0.8;
/** As far as the thinning was measured, s: a trail's end is not told beyond. */
export const MIXED_UNTIL_S = 1e4;

export const SPEED_M_S = 240;

type Ends = readonly [number, number];
export const COURSE_S: Ends = [0.03, 100];
const COURSE_POINTS = 71;

const TOUCH_K: Ends = [180, 320];
const BELOW_K = 80;
const HOT_K = 100;
const HALVINGS = 60;

export const HEIGHT_KM: Ends = [7, 14];
export const WARMER_K: Ends = [-15, 15];
export const HUMIDITY_PCT: Ends = [0, 100];
export const EFFICIENCY_PCT: Ends = [15, 50];
export const SECONDS: Ends = [0, 60];

/** The engine's `Setup`. */
export interface Setup {
  height_km: number;
  warmer_k: number;
  humidity_pct: number;
  a_pct: number;
  b_pct: number;
  seconds: number;
}

/** The engine's `Behind`: the mixture so many seconds behind the engine. */
export interface Behind {
  seconds: number;
  air_c: number;
  vapour_pa: number;
  humidity_pct: number;
  ice_at_pct: number;
}

/** The engine's `Plume`: what one aircraft does. */
export interface Plume {
  slope_pa_k: number;
  threshold_c: number;
  draws: boolean;
  peak_pct: number;
  begins_s: number | null;
  begins_m: number | null;
  gone_s: number | null;
  from_km: number | null;
  course: Behind[];
}

/** The engine's `ContrailFigures`. */
export interface ContrailFigures {
  air_c: number;
  pressure_hpa: number;
  over_ice_pct: number;
  stays: boolean;
  a: Plume;
  b: Plume;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, Ends][] = [
    ["the height, km,", s.height_km, HEIGHT_KM],
    ["the air's warmth, K,", s.warmer_k, WARMER_K],
    ["the humidity, %,", s.humidity_pct, HUMIDITY_PCT],
    ["the first efficiency, %,", s.a_pct, EFFICIENCY_PCT],
    ["the second efficiency, %,", s.b_pct, EFFICIENCY_PCT],
    ["the time, s,", s.seconds, SECONDS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** Saturation over liquid water, supercooled too (Sonntag 1994). */
function waterPa(k: number): number {
  return 100 * Math.exp(-6096.9385 / k + 16.635794 - 2.711193e-2 * k + 1.673952e-5 * k ** 2 + 2.433502 * Math.log(k));
}

/** Saturation over ice (Sonntag 1994). */
function icePa(k: number): number {
  return (
    100 * Math.exp(-6024.5282 / k + 24.721994 + 1.0613868e-2 * k - 1.3198825e-5 * k ** 2 - 0.49382577 * Math.log(k))
  );
}

function waterSteepness(k: number): number {
  return waterPa(k) * (6096.9385 / k ** 2 - 2.711193e-2 + 2 * 1.673952e-5 * k + 2.433502 / k);
}

/** Where a function that is negative at `low` and positive at `high` passes naught. */
function crossing(rising: (at: number) => number, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (rising(middle) < 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function airK(heightKm: number, warmerK: number): number {
  return SEA_K - LAPSE_K_KM * Math.min(heightKm, TROPOPAUSE_KM) + warmerK;
}

function airPa(heightKm: number): number {
  const below = Math.min(heightKm, TROPOPAUSE_KM);
  const coldest = SEA_K - LAPSE_K_KM * TROPOPAUSE_KM;
  const pressure = SEA_PA * (1 - (LAPSE_K_KM * below) / SEA_K) ** ((1000 * G_M_S2) / (AIR_J_KG_K * LAPSE_K_KM));
  return pressure * Math.exp((-1000 * G_M_S2 * (heightKm - below)) / (AIR_J_KG_K * coldest));
}

/** How much vapour pressure the exhaust brings with every kelvin. */
function slopePaK(pressurePa: number, efficiencyPct: number): number {
  return (WATER_KG_KG * pressurePa * CP_J_KG_K) / (EPSILON * HEAT_J_KG * (1 - efficiencyPct / 100));
}

/** The warmest air in which exhaust of this slope reaches saturation over water. */
function thresholdK(slope: number, humidityPct: number): number {
  const touch = crossing((k) => waterSteepness(k) - slope, ...TOUCH_K);
  if (humidityPct >= 100) return touch;
  const top = waterPa(touch);
  return crossing((k) => top - slope * (touch - k) - (humidityPct / 100) * waterPa(k), touch - BELOW_K, touch);
}

function warmerAfter(seconds: number, efficiencyPct: number): number {
  return (HEAT_J_KG * (1 - efficiencyPct / 100)) / (CP_J_KG_K * MIXED_KG_KG * seconds ** MIXED_POWER);
}

function secondsUntil(warmerK: number, efficiencyPct: number): number {
  return ((HEAT_J_KG * (1 - efficiencyPct / 100)) / (CP_J_KG_K * MIXED_KG_KG * warmerK)) ** (1 / MIXED_POWER);
}

/** The lowest height at which this aircraft draws a line in this weather. */
function fromKm(s: Setup, efficiencyPct: number): number | null {
  const colder = (heightKm: number) =>
    thresholdK(slopePaK(airPa(heightKm), efficiencyPct), s.humidity_pct) - airK(heightKm, s.warmer_k);
  return colder(TROPOPAUSE_KM) > 0 ? crossing(colder, 0, TROPOPAUSE_KM) : null;
}

function plume(s: Setup, efficiencyPct: number): Plume {
  const air = airK(s.height_km, s.warmer_k);
  const vapour = (s.humidity_pct / 100) * waterPa(air);
  const slope = slopePaK(airPa(s.height_km), efficiencyPct);
  const threshold = thresholdK(slope, s.humidity_pct);

  const after = (seconds: number): Behind => {
    const warmer = warmerAfter(seconds, efficiencyPct);
    const mixed = vapour + slope * warmer;
    const full = waterPa(air + warmer);
    return {
      seconds,
      air_c: air + warmer - KELVIN,
      vapour_pa: mixed,
      humidity_pct: (100 * mixed) / full,
      ice_at_pct: (100 * icePa(air + warmer)) / full,
    };
  };

  // The humidity climbs as long as vapour is gained faster, by its share, than saturation; where that turns it is at its most.
  const turning = (x: number) => (vapour + slope * x) * waterSteepness(air + x) - slope * waterPa(air + x);
  const best = crossing(turning, 0, HOT_K);
  const draws = air < threshold;
  let begins: number | null = null;
  let gone: number | null = null;
  if (draws) {
    begins = secondsUntil(
      crossing((x) => waterPa(air + x) - vapour - slope * x, best, HOT_K),
      efficiencyPct,
    );
    if (vapour < icePa(air)) {
      const last = crossing((x) => vapour + slope * x - icePa(air + x), 0, best);
      gone = Math.min(MIXED_UNTIL_S, secondsUntil(last, efficiencyPct));
    }
  }
  const [first, end] = COURSE_S;
  return {
    slope_pa_k: slope,
    threshold_c: threshold - KELVIN,
    draws,
    peak_pct: (100 * (vapour + slope * best)) / waterPa(air + best),
    begins_s: begins,
    begins_m: begins === null ? null : SPEED_M_S * begins,
    gone_s: gone,
    from_km: fromKm(s, efficiencyPct),
    course: Array.from({ length: COURSE_POINTS }, (_, i) => after(first * (end / first) ** (i / (COURSE_POINTS - 1)))),
  };
}

/** The page's numbers; the clock changes none of them, only what of the trails is in the picture. */
export function figures(s: Setup): ContrailFigures {
  checkSetup(s);
  const air = airK(s.height_km, s.warmer_k);
  const vapour = (s.humidity_pct / 100) * waterPa(air);
  return {
    air_c: air - KELVIN,
    pressure_hpa: airPa(s.height_km) / 100,
    over_ice_pct: (100 * vapour) / icePa(air),
    stays: vapour >= icePa(air),
    a: plume(s, s.a_pct),
    b: plume(s, s.b_pct),
  };
}

/**
 * The felt temperature, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/wind_chill.py` — the wind chill index
 * of 2001, how it is reported and its band of risk, the Beaufort force, and the
 * model of a face in the wind behind it — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the air's temperature and the wind, and the felt
 * temperature, the skin's heat loss and the chart answer at once. There is no
 * route; a change to the physics is made in Python first.
 */

/** The index of 2001, °C and km/h at 10 m. */
export const WCT_BASE = 13.12;
export const WCT_AIR = 0.6215;
export const WCT_WIND = 11.37;
export const WCT_BOTH = 0.3965;
export const WCT_POWER = 0.16;
/** Where the index is defined: at or below 10 °C, from 4.8 km/h. */
export const WARMEST_AIR_C = 10.0;
export const CALMEST_WIND_KMH = 4.8;
/** The page's range. */
export const COLDEST_AIR_C = -50.0;
export const STRONGEST_WIND_KMH = 100.0;

export type Risk = "none" | "low" | "moderate" | "high" | "very_high" | "severe" | "extreme";
/** Environment Canada's bands, each by its warmest reported value. */
export const RISKS: ReadonlyArray<readonly [Exclude<Risk, "none">, number]> = [
  ["low", 0],
  ["moderate", -10],
  ["high", -28],
  ["very_high", -40],
  ["severe", -48],
  ["extreme", -55],
];
/** The minutes in which exposed skin can freeze, by band. */
export const FREEZE_MINUTES: ReadonlyArray<readonly [Risk, number, number]> = [
  ["high", 10.0, 30.0],
  ["very_high", 5.0, 10.0],
  ["severe", 2.0, 5.0],
  ["extreme", 0.0, 2.0],
];
/** The Beaufort forces 1 to 12 by their lowest speed, km/h. */
export const BEAUFORT_KMH = [1.0, 6.0, 12.0, 20.0, 29.0, 39.0, 50.0, 62.0, 75.0, 89.0, 103.0, 118.0] as const;

/** The face: 18 cm, 38 °C inside, 0.091 m²·K/W, 1.34 m/s, two thirds of the wind. */
export const FACE_DIAMETER_M = 0.18;
export const CORE_C = 38.0;
export const TISSUE_M2K_W = 0.091;
export const WALK_M_S = 1.34;
export const FACE_SHARE = 2.0 / 3.0;
export const KMH_PER_M_S = 3.6;

/** Air at 0 °C and 1 bar. */
export const AIR_NU_M2_S = 13.49e-6;
export const AIR_K_W_MK = 0.02435;
export const AIR_MU_PA_S = 17.22e-6;
export const AIR_CP_J_KGK = 1006.0;
export const AIR_PR = (AIR_MU_PA_S * AIR_CP_J_KGK) / AIR_K_W_MK;

export const SKIN_EMISSIVITY = 0.98;
export const SIGMA = 5.670374419e-8;
export const ZERO_C = 273.15;
export const LEAST_RE_PR = 0.2;
export const STEPS = 40;

/** The engine's `Chill`: the air, °C, and the wind at 10 m, km/h. */
export interface Chill {
  air_c: number;
  wind_kmh: number;
}

export function inRange(airC: number, windKmh: number): boolean {
  return airC <= WARMEST_AIR_C && windKmh >= CALMEST_WIND_KMH;
}

/** The index, °C: `13.12 + 0.6215·T − 11.37·V^0.16 + 0.3965·T·V^0.16`. */
export function windChillC(airC: number, windKmh: number): number {
  if (!(Number.isFinite(airC) && Number.isFinite(windKmh)))
    throw new Error("a temperature and a wind speed, both finite");
  if (!inRange(airC, windKmh)) throw new Error("the index is defined at or below 10 °C and from 4.8 km/h of wind");
  const x = windKmh ** WCT_POWER;
  return WCT_BASE + WCT_AIR * airC - WCT_WIND * x + WCT_BOTH * airC * x;
}

/** To whole degrees, a half up. */
export const reported = (feltC: number): number => Math.floor(feltC + 0.5);

export function risk(feltC: number): Risk {
  const shown = reported(feltC);
  if (shown > 0) return "none";
  let band: Risk = RISKS[0][0];
  for (const [name, warmest] of RISKS) if (shown <= warmest) band = name;
  return band;
}

export function freezeMinutes(band: Risk): [number, number] | null {
  for (const [name, low, high] of FREEZE_MINUTES) if (name === band) return [low, high];
  return null;
}

export function beaufort(windKmh: number): number {
  if (!(windKmh >= 0)) throw new Error("a wind speed from naught");
  return BEAUFORT_KMH.filter((low) => windKmh >= low).length;
}

export function faceWindMS(windKmh: number): number {
  if (!(windKmh >= 0)) throw new Error("a wind speed from naught");
  return (FACE_SHARE * windKmh) / KMH_PER_M_S + WALK_M_S;
}

export const reynolds = (speedMS: number): number => (speedMS * FACE_DIAMETER_M) / AIR_NU_M2_S;

/** Churchill and Bernstein's surface-averaged Nusselt number. */
export function nusselt(re: number, pr: number = AIR_PR): number {
  if (!(re * pr >= LEAST_RE_PR)) throw new Error("the correlation holds for Re·Pr from 0.2");
  const laminar = (0.62 * re ** 0.5 * pr ** (1 / 3)) / (1 + (0.4 / pr) ** (2 / 3)) ** 0.25;
  return 0.3 + laminar * (1 + (re / 282_000) ** (5 / 8)) ** 0.8;
}

export const convectionWM2K = (speedMS: number): number => (nusselt(reynolds(speedMS)) * AIR_K_W_MK) / FACE_DIAMETER_M;

export function radiationWM2K(skinC: number, airC: number): number {
  const s = skinC + ZERO_C;
  const a = airC + ZERO_C;
  return SKIN_EMISSIVITY * SIGMA * (s + a) * (s * s + a * a);
}

export const mostLossWM2 = (airC: number): number => (CORE_C - airC) / TISSUE_M2K_W;

function checkAir(airC: number): void {
  if (!(COLDEST_AIR_C <= airC && airC <= WARMEST_AIR_C)) throw new Error("the face is modelled from −50 to 10 °C");
}

export function stillFeltC(skinC: number, lossWM2: number, airC: number): number {
  const still = convectionWM2K(WALK_M_S);
  let felt = airC;
  for (let i = 0; i < STEPS; i++) felt = skinC - lossWM2 / (still + radiationWM2K(skinC, felt));
  return felt;
}

/** The engine's `Face`. */
export interface Face {
  face_wind_m_s: number;
  convection_w_m2k: number;
  radiation_w_m2k: number;
  skin_c: number;
  loss_w_m2: number;
  felt_c: number;
}

export function face(airC: number, windKmh: number): Face {
  checkAir(airC);
  const speed = faceWindMS(windKmh);
  const convection = convectionWM2K(speed);
  let skin = (CORE_C + airC) / 2;
  let loss = 0.0;
  for (let i = 0; i < STEPS; i++) {
    loss = (CORE_C - airC) / (TISSUE_M2K_W + 1 / (convection + radiationWM2K(skin, airC)));
    skin = CORE_C - TISSUE_M2K_W * loss;
  }
  return {
    face_wind_m_s: speed,
    convection_w_m2k: convection,
    radiation_w_m2k: radiationWM2K(skin, airC),
    skin_c: skin,
    loss_w_m2: loss,
    felt_c: stillFeltC(skin, loss, airC),
  };
}

export function limitFeltC(airC: number): number {
  checkAir(airC);
  return stillFeltC(airC, mostLossWM2(airC), airC);
}

/** The engine's `ChillFigures`. */
export interface ChillFigures {
  felt_c: number;
  reported_c: number;
  risk: Risk;
  beaufort: number;
  face: Face;
  most_loss_w_m2: number;
  limit_felt_c: number;
}

export function figures(chill: Chill): ChillFigures {
  const felt = windChillC(chill.air_c, chill.wind_kmh);
  return {
    felt_c: felt,
    reported_c: reported(felt),
    risk: risk(felt),
    beaufort: beaufort(chill.wind_kmh),
    face: face(chill.air_c, chill.wind_kmh),
    most_loss_w_m2: mostLossWM2(chill.air_c),
    limit_felt_c: limitFeltC(chill.air_c),
  };
}

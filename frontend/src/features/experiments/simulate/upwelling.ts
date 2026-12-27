/**
 * The wind along the coast, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ekman_transport.py` — the wind's stress, the water that goes off at right
 * angles to it, the warm layer's profile and the front of the cold water after some days, where a bit of the water went,
 * Ekman's spiral and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the section is drawn anew with every frame as the days pass, and at every slider. Closed forms, no time
 * loop. Not ported: the page's coast, which comes with the defaults. A change to the model is made in Python first.
 */

const OMEGA_RAD_S = 7.2921e-5;
const AIR_KG_M3 = 1.3;
const WATER_KG_M3 = 1027;
const REDUCED_G = 0.02;
const REACH = 0.2;
const DAY_S = 86_400;
const KM_M = 1000;
const FARTHEST_KM = 1000;
const FLOATS_KM = [10, 40, 70, 100] as const;
const HALVINGS = 60;

type Range = readonly [number, number];

export const WIND_M_S: Range = [3, 12];
export const LATITUDE_DEG: Range = [10, 60];
export const LAYER_M: Range = [20, 100];
export const MOST_DAYS = 40;

/** The engine's `Coast`: the wind along it, positive to the north, the latitude, positive in the north, the warm layer. */
export interface Coast {
  wind_m_s: number;
  latitude_deg: number;
  layer_m: number;
}

/** The engine's `UpwellingFigures`. */
export interface UpwellingFigures {
  stress_pa: number;
  offshore: boolean;
  transport_m2_s: number;
  radius_km: number;
  rise_m_day: number;
  surface_days: number | null;
  coast_m: number;
  front_km: number;
  reach_m: number;
  drift_m_s: number;
  floats_km: number[];
}

const within = (value: number, [low, high]: Range) => value >= low && value <= high;

function checkCoast(coast: Coast): void {
  const refuse = (name: string, [low, high]: Range) => {
    throw new Error(`${name} is ${low} to ${high}`);
  };
  if (!within(Math.abs(coast.wind_m_s), WIND_M_S)) refuse("the wind, m/s,", WIND_M_S);
  if (!within(Math.abs(coast.latitude_deg), LATITUDE_DEG)) refuse("the latitude, degrees,", LATITUDE_DEG);
  if (!within(coast.layer_m, LAYER_M)) refuse("the warm layer, m,", LAYER_M);
}

function daysOk(days: number): void {
  if (!within(days, [0, MOST_DAYS])) throw new Error(`the wind blows 0 to ${MOST_DAYS} days`);
}

function awayOk(km: number): void {
  if (!within(km, [0, FARTHEST_KM])) throw new Error(`the place is 0 to ${FARTHEST_KM} km off the coast`);
}

function coriolisRadS(coast: Coast): number {
  return 2 * OMEGA_RAD_S * Math.sin((Math.abs(coast.latitude_deg) * Math.PI) / 180);
}

function stressPa(coast: Coast): number {
  const u = Math.abs(coast.wind_m_s);
  const drag = u < 6 ? 0.29 + 3.1 / u + 7.7 / u ** 2 : 0.6 + 0.071 * u;
  return ((AIR_KG_M3 * drag) / 1000) * u ** 2;
}

function offshore(coast: Coast): boolean {
  return coast.wind_m_s > 0 === coast.latitude_deg < 0;
}

const waveMs = (coast: Coast) => Math.sqrt(REDUCED_G * coast.layer_m);
const radiusM = (coast: Coast) => waveMs(coast) / coriolisRadS(coast);

function impulseMs(coast: Coast, days: number): number {
  const impulse = (stressPa(coast) * days * DAY_S) / (WATER_KG_M3 * coast.layer_m);
  return offshore(coast) ? impulse : -impulse;
}

const frontM = (coast: Coast, days: number) =>
  Math.max(0, impulseMs(coast, days) / coriolisRadS(coast) - radiusM(coast));

export function layerM(coast: Coast, days: number, awayKm: number): number {
  checkCoast(coast);
  daysOk(days);
  awayOk(awayKm);
  const front = frontM(coast, days);
  const x = awayKm * KM_M - front;
  if (x <= 0 && front > 0) return 0;
  const share = Math.min(1, impulseMs(coast, days) / waveMs(coast));
  return coast.layer_m * (1 - share * Math.exp(-x / radiusM(coast)));
}

function waterKm(coast: Coast, days: number, startKm: number): number {
  const radius = radiusM(coast);
  const share = Math.min(1, impulseMs(coast, days) / waveMs(coast));
  const start = startKm * KM_M;
  let low = 0;
  let high = start + Math.max(0, share) * radius;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (middle - share * radius * (1 - Math.exp(-middle / radius)) < start) low = middle;
    else high = middle;
  }
  return (frontM(coast, days) + (low + high) / 2) / KM_M;
}

/** Ekman's current at a share of the depth the wind reaches: along the wind and at right angles to it. */
export function spiral(depth: number): [number, number] {
  if (!within(depth, [0, 2])) throw new Error("the depth is 0 to 2 times as deep as the wind reaches");
  const turn = Math.PI / 4 - Math.PI * depth;
  const fade = Math.exp(-Math.PI * depth);
  return [fade * Math.sin(turn), fade * Math.cos(turn)];
}

export function figures(coast: Coast, days: number): UpwellingFigures {
  checkCoast(coast);
  daysOk(days);
  const f = coriolisRadS(coast);
  const stress = stressPa(coast);
  const transport = stress / (WATER_KG_M3 * f);
  const radius = radiusM(coast);
  const reach = (REACH * Math.sqrt(stress / WATER_KG_M3)) / f;
  const away = offshore(coast);
  return {
    stress_pa: stress,
    offshore: away,
    transport_m2_s: transport,
    radius_km: radius / KM_M,
    rise_m_day: (transport / radius) * DAY_S,
    surface_days: away ? (radius * coast.layer_m) / transport / DAY_S : null,
    coast_m: layerM(coast, days, 0),
    front_km: frontM(coast, days) / KM_M,
    reach_m: reach,
    drift_m_s: (Math.SQRT2 * Math.PI * transport) / reach,
    floats_km: FLOATS_KM.map((start) => waterKm(coast, days, start)),
  };
}

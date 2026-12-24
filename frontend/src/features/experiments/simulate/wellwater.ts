/**
 * The well that flows by itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/artesian_well.py` (the land and its
 * sand, the head without wells and with two, what the wells give and the
 * page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the well and opens its tap, and the cones follow
 * at once. Closed forms, no time loop. A change to the model is made in Python
 * first.
 */

export const HILL_HEAD_M = 60.0;
export const SLOPE = 0.002;
export const THICKNESS_M = 20.0;
export const POROSITY = 0.25;
export const RADIUS_M = 0.15;
export const NEIGHBOUR_KM = 6.75;
export const YEAR_S = 31_557_600.0;
export const NEAREST_KM = 0.5;
export const FURTHEST_KM = 9.5;
export const APART_KM = 0.04;
export const MOST_L_S = 60.0;
export const LEAST_K_M_S = 1e-5;
export const MOST_K_M_S = 1e-3;

/** The engine's `Setup`: the well's distance from the hill, what is taken from it, the sand's conductivity. */
export interface Setup {
  place_km: number;
  take_l_s: number;
  sand_m_s: number;
}

/** The engine's `_Wells`: the lowering a litre a second, own, the neighbour's own and mutual, and the head to spare. */
interface Wells {
  own: number;
  next: number;
  mutual: number;
  spare: number;
}

/** The engine's `WellFigures`. */
export interface WellFigures {
  ground_m: number;
  natural_m: number;
  level_m: number;
  given_l_s: number;
  free_l_s: number;
  limit_l_s: number;
  by_itself: boolean;
  neighbour_l_s: number;
  neighbour_alone_l_s: number;
  neighbour_level_m: number;
  stops_l_s: number;
  speed_m_year: number;
  years: number;
}

const between = (x: number, lowest: number, highest: number) => x >= lowest && x <= highest;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!between(s.place_km, NEAREST_KM, FURTHEST_KM)) throw new Error("the well stands 0.5 to 9.5 km from the hill");
  if (!(Math.abs(s.place_km - NEIGHBOUR_KM) >= APART_KM)) throw new Error("the wells stand at least 40 m apart");
  if (!between(s.take_l_s, 0, MOST_L_S)) throw new Error("the well is asked for 0 to 60 litres a second");
  if (!between(s.sand_m_s, LEAST_K_M_S, MOST_K_M_S)) {
    throw new Error("the sand lets water through at 0.00001 to 0.001 m/s");
  }
}

export function groundM(xKm: number): number {
  return 48 + 18 * Math.cos((2 * Math.PI * (xKm - 0.5)) / 9);
}

export function sandTopM(xKm: number): number {
  return HILL_HEAD_M - 120 * Math.sin((Math.PI * xKm) / 14);
}

export function naturalM(xKm: number): number {
  return HILL_HEAD_M - SLOPE * xKm * 1000;
}

function drawdownM(takeM3S: number, transmissivityM2S: number, farM: number, nearM: number): number {
  return (takeM3S / (2 * Math.PI * transmissivityM2S)) * Math.log(farM / nearM);
}

function perLitre(s: Setup, wellKm: number, atKm: number): number {
  const near = Math.max(Math.abs(atKm - wellKm) * 1000, RADIUS_M);
  return drawdownM(0.001, s.sand_m_s * THICKNESS_M, (atKm + wellKm) * 1000, near);
}

function wellsOf(s: Setup): Wells {
  return {
    own: perLitre(s, s.place_km, s.place_km),
    next: perLitre(s, NEIGHBOUR_KM, NEIGHBOUR_KM),
    mutual: perLitre(s, s.place_km, NEIGHBOUR_KM),
    spare: naturalM(NEIGHBOUR_KM) - groundM(NEIGHBOUR_KM),
  };
}

function flows(w: Wells, take: number): number {
  return Math.max(0, (w.spare - w.mutual * take) / w.next);
}

function takeTo(s: Setup, w: Wells, level: number): number {
  const room = naturalM(s.place_km) - level;
  const both = (room * w.next - w.mutual * w.spare) / (w.own * w.next - w.mutual * w.mutual);
  const take = w.spare >= w.mutual * both ? both : room / w.own;
  return Math.max(0, take);
}

function yearsOf(s: Setup): number {
  const speed = (s.sand_m_s * SLOPE) / POROSITY;
  return (s.place_km * 1000) / speed / YEAR_S;
}

export function figures(s: Setup): WellFigures {
  checkSetup(s);
  const w = wellsOf(s);
  const ground = groundM(s.place_km);
  const natural = naturalM(s.place_km);
  const free = takeTo(s, w, ground);
  const limit = takeTo(s, w, sandTopM(s.place_km));
  const given = Math.min(s.take_l_s, limit);
  const neighbour = flows(w, given);
  const years = yearsOf(s);
  return {
    ground_m: ground,
    natural_m: natural,
    level_m: natural - w.own * given - w.mutual * neighbour,
    given_l_s: given,
    free_l_s: free,
    limit_l_s: limit,
    by_itself: given > 0 && given <= free,
    neighbour_l_s: neighbour,
    neighbour_alone_l_s: flows(w, 0),
    neighbour_level_m: naturalM(NEIGHBOUR_KM) - w.mutual * given - w.next * neighbour,
    stops_l_s: w.spare / w.mutual,
    speed_m_year: (s.place_km * 1000) / years,
    years,
  };
}

export function headM(s: Setup, f: WellFigures, xKm: number): number {
  const own = perLitre(s, s.place_km, xKm) * f.given_l_s;
  return naturalM(xKm) - own - perLitre(s, NEIGHBOUR_KM, xKm) * f.neighbour_l_s;
}

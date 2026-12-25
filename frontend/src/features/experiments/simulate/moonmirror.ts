/**
 * A mirror on the Moon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lunar_laser_ranging.py`: a laser pulse's way to the Moon and back, how many of its
 * photons are left at each step, and how well those counted tell the distance, held to it by `simulate.test.ts`.
 *
 * Why here: the figures answer every slider, and the photons are counted while the clock runs. A change to the model is made
 * in Python first.
 */

export type Target = "apollo15" | "apollo11" | "ground";
export type Prisms = "dusty" | "clean";
export const TARGETS = ["apollo15", "apollo11", "ground"] as const;
export const PRISM_STATES = ["dusty", "clean"] as const;

export const DISTANCE_KM = [356_500.0, 406_700.0] as const;
export const BEAM_ARCSEC = [0.5, 3.0] as const;
export const TELESCOPE_M = [0.5, 4.0] as const;

const LIGHT_M_S = 299_792_458.0;
const PLANCK_J_S = 6.62607015e-34;
/** The station: a pulse's energy, J, its colour, m, and the pulses a second. */
const PULSE_J = 0.115;
const WAVE_M = 532e-9;
const PULSES_PER_S = 20;
/** The arrays: a prism's diameter, m, and how many there are. */
const PRISM_M = 0.038;
const PRISMS = { apollo15: 300, apollo11: 100 } as const;
/** The middle of a prism's returned beam against an even spot of the angle λ/D, and its effective width, arcseconds. */
const CENTRAL = 0.15;
const RETURN_ARCSEC = 7.5;
/** What old mirrors still send back; what optics, air and detector let through; the Moon's geometric albedo. */
const DUST = 0.1;
const PASSED = 0.005;
const ALBEDO = 0.169;
/** One photon's random error, mm one way: the station's, and each array's for its tilt. */
const STATION_MM = 14.0;
const ARRAY_MM = { apollo15: 30.0, apollo11: 17.0 } as const;

/** The engine's `Link`: what the light is sent to, the mirrors' state, the distance, km, the beam's angle, arcseconds, the
 *  telescope's diameter, m. */
export interface Link {
  target: Target;
  prisms: Prisms;
  distance_km: number;
  beam_arcsec: number;
  telescope_m: number;
}

/** The engine's `LinkFigures`: the photons are one pulse's, on average. */
export interface LinkFigures {
  trip_s: number;
  beam_km: number;
  return_km: number | null;
  fired: number;
  hit: number;
  caught: number;
  counted: number;
  one_in: number;
  per_second: number;
  single_mm: number | null;
  cm_photons: number | null;
  cm_seconds: number | null;
  mm_seconds: number | null;
}

/** The engine's `Tally`. */
export interface Tally {
  pulses: number;
  photons: number;
  error_mm: number | null;
}

/** The engine's `Link.__post_init__`. */
function check(link: Link): void {
  if (!TARGETS.includes(link.target)) throw new Error("the target is Apollo 15's array, Apollo 11's or the ground");
  if (!PRISM_STATES.includes(link.prisms)) throw new Error("the prisms are dusty or clean");
  const bounds: [number, readonly [number, number], string][] = [
    [link.distance_km, DISTANCE_KM, "the Moon is 356,500 to 406,700 km away"],
    [link.beam_arcsec, BEAM_ARCSEC, "the beam is 0.5 to 3 arcseconds wide"],
    [link.telescope_m, TELESCOPE_M, "the telescope is 0.5 to 4 m wide"],
  ];
  for (const [value, [low, high], says] of bounds) if (!(value >= low && value <= high)) throw new Error(says);
}

const spotM = (arcsec: number, distanceM: number) => (((arcsec / 3600) * Math.PI) / 180) * distanceM;

/** The engine's `figures`. */
export function figures(link: Link): LinkFigures {
  check(link);
  const d = link.distance_km * 1000;
  const beamM = spotM(link.beam_arcsec, d);
  const fired = (PULSE_J * WAVE_M) / (PLANCK_J_S * LIGHT_M_S);
  let hit = fired;
  let caught = fired * ALBEDO * (link.telescope_m / (2 * d)) ** 2;
  let single: number | null = null;
  if (link.target !== "ground") {
    hit = fired * PRISMS[link.target] * (PRISM_M / beamM) ** 2;
    const kept = link.prisms === "dusty" ? DUST : 1;
    caught = hit * kept * CENTRAL * ((link.telescope_m * PRISM_M) / (WAVE_M * d)) ** 2;
    single = Math.hypot(STATION_MM, ARRAY_MM[link.target]);
  }
  const counted = caught * PASSED;
  const perSecond = counted * PULSES_PER_S;
  return {
    trip_s: (2 * d) / LIGHT_M_S,
    beam_km: beamM / 1000,
    return_km: single === null ? null : spotM(RETURN_ARCSEC, d) / 1000,
    fired,
    hit,
    caught,
    counted,
    one_in: fired / counted,
    per_second: perSecond,
    single_mm: single,
    cm_photons: single === null ? null : (single / 10) ** 2,
    cm_seconds: single === null ? null : (single / 10) ** 2 / perSecond,
    mm_seconds: single === null ? null : single ** 2 / perSecond,
  };
}

/** The engine's `tally`: what has been counted so many seconds after the first pulse left. */
export function tally(f: LinkFigures, seconds: number): Tally {
  if (!(Number.isFinite(seconds) && seconds >= 0)) throw new Error("the time is a number, naught or more");
  const pulses = seconds < f.trip_s ? 0 : Math.floor((seconds - f.trip_s) * PULSES_PER_S + 1e-9) + 1;
  const photons = pulses * f.counted;
  return { pulses, photons, error_mm: f.single_mm === null || photons < 1 ? null : f.single_mm / Math.sqrt(photons) };
}

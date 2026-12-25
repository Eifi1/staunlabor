/**
 * The pendulum clock on a journey, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gravity_pendulum.py` — gravity by latitude, height and rock, and what a clock
 * set right elsewhere gains a day by it — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the clock's rate follows at once. A change to the model is made in Python
 * first.
 */

const DAY_S = 86400.0;
const EQUATOR_M_S2 = 9.7803253359;
const SOMIGLIANA = 0.00193185265241;
const ECCENTRICITY_SQ = 0.00669437999014;
const AXIS_M = 6378137.0;
const FLATTENING = 0.00335281066474;
const TURNING = 0.00344978650684;
const G_M3_KG_S2 = 6.6743e-11;
const ROCK_KG_M3 = 2670.0;
const STEEL_PER_C = 6.4e-6 * 1.8;
export const LATITUDE_DEG: [number, number] = [0.0, 90.0];
export const HEIGHT_M: [number, number] = [0.0, 9000.0];
export const ROCK_PCT: [number, number] = [0.0, 100.0];
export const WARMER_C: [number, number] = [-40.0, 40.0];
/** Absolute gravity by the Zugspitze, height, m, and m/s²: the valley, the Wank, the Zugspitze's summit. */
const STATIONS: [number, number][] = [
  [735.29, 9.805844271],
  [1738.03, 9.80373347],
  [2940.96, 9.800621216],
];

/** The engine's `Trip`: where the clock was set right, where it goes, the share of rock and the warmth. */
export interface Trip {
  home_deg: number;
  home_m: number;
  there_deg: number;
  there_m: number;
  rock_pct: number;
  warmer_c: number;
}

/** The engine's `Figures`: gravity at both places, the rate and its four parts, s a day, the screw's turn, a kilogram. */
export interface Figures {
  home_g: number;
  there_g: number;
  gain_s: number;
  latitude_s: number;
  height_s: number;
  rock_s: number;
  warmth_s: number;
  screw_mm: number;
  kilo_g: number;
}

/** The engine's `Trip.__post_init__`: the same bounds, the same refusals. */
function checkTrip(trip: Trip): void {
  const bounds: [number, [number, number], string][] = [
    [trip.home_deg, LATITUDE_DEG, "a latitude is 0 to 90 degrees"],
    [trip.there_deg, LATITUDE_DEG, "a latitude is 0 to 90 degrees"],
    [trip.home_m, HEIGHT_M, "a height is 0 to 9000 m"],
    [trip.there_m, HEIGHT_M, "a height is 0 to 9000 m"],
    [trip.rock_pct, ROCK_PCT, "the rock counts 0 to 100 %"],
    [trip.warmer_c, WARMER_C, "the new place is up to 40 °C warmer or colder"],
  ];
  for (const [value, [low, high], words] of bounds) if (!(low <= value && value <= high)) throw new Error(words);
}

/** Gravity, m/s², at a height, over a wide plate of rock `rock` metres thick. */
function gravity(latitude: number, height: number, rock: number): number {
  const square = Math.sin((latitude * Math.PI) / 180) ** 2;
  const ground = (EQUATOR_M_S2 * (1 + SOMIGLIANA * square)) / Math.sqrt(1 - ECCENTRICITY_SQ * square);
  const up = height / AXIS_M;
  const fall = 1 - 2 * (1 + FLATTENING + TURNING - 2 * FLATTENING * square) * up + 3 * up ** 2;
  return ground * fall + 2 * Math.PI * G_M3_KG_S2 * ROCK_KG_M3 * rock;
}

/** What a clock gains a day, s, where `g/l` is `ratio` times what it was set right with. */
const gain = (ratio: number) => DAY_S * (Math.sqrt(ratio) - 1);

/** What the page's readouts say of the clock. */
export function figures(trip: Trip): Figures {
  checkTrip(trip);
  const share = trip.rock_pct / 100;
  const under = share * trip.home_m;
  const home = gravity(trip.home_deg, trip.home_m, under);
  const moved = gravity(trip.there_deg, trip.home_m, under);
  const lifted = gravity(trip.there_deg, trip.there_m, under);
  const there = gravity(trip.there_deg, trip.there_m, share * trip.there_m);
  const longer = 1 + STEEL_PER_C * trip.warmer_c;
  const byLatitude = gain(moved / home);
  const byHeight = gain(lifted / home);
  const byRock = gain(there / home);
  const all = gain(there / home / longer);
  return {
    home_g: home,
    there_g: there,
    gain_s: all,
    latitude_s: byLatitude,
    height_s: byHeight - byLatitude,
    rock_s: byRock - byHeight,
    warmth_s: all - byRock,
    screw_mm: (1000 * (there - home * longer)) / Math.PI ** 2,
    kilo_g: (1000 * there) / home,
  };
}

/** The three stations: the height, m, and what a clock set right at the lowest gains a day, s, by the gravity measured. */
export function measured(): [number, number][] {
  const foot = STATIONS[0][1];
  return STATIONS.map(([height, g]) => [height, gain(g / foot)]);
}

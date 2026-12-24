/**
 * The pole star that will not stay, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/axial_precession.py` — the Sun's and the
 * Moon's share of the axis's turning, the pole's place on its circle, how far the
 * named stars stand from it, and when it passes them — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the years run sixty times a second. Closed forms, no time steps. A
 * change to the model is made in Python first.
 */

export const GM_SUN = 1.3271244e20;
export const GM_MOON = 4.902799e12;
export const SUN_M = 1.4959802e11;
export const MOON_M = 3.833978e8;
export const SUN_E = 0.016708634;
export const MOON_E = 0.05554553;
export const MOON_TILT_DEG = 5.15669;
export const TILT_DEG = 23.43928;
export const ELLIPTICITY = 0.003273763;
export const SPIN = 7.292115e-5;
export const YEAR_S = 3.15576e7;
export const TROPICAL_D = 365.24219;
export const CIRCLE_ARCSEC = 1_296_000;
export const BULGE_KM = 2 * (6378.137 - 6356.752);
export const START_YEAR = 2000;
export const FIRST_YEAR = -12_000;
export const LAST_YEAR = 28_000;
export const MOST_BULGE = 2;
export const PULLS = ["both", "sun", "moon"] as const;
export const MARKS_DEG = 2;
export const NEAR_DEG = 5;

/** The nine stars named on the map: right ascension and declination for 2000, degrees. */
export const STARS = {
  polaris: [37.953, 89.264],
  errai: [354.837, 77.632],
  alderamin: [319.645, 62.586],
  deneb: [310.358, 45.28],
  fawaris: [296.244, 45.131],
  vega: [279.235, 38.784],
  tau_herculis: [244.935, 46.313],
  thuban: [211.097, 64.376],
  kochab: [222.676, 74.156],
} as const;

export type StarName = keyof typeof STARS;
export type Pull = (typeof PULLS)[number];
export const STAR_NAMES = Object.keys(STARS) as StarName[];

/** The engine's `Setup`: the year, the bulge as a share of today's, and who pulls. */
export interface Setup {
  year: number;
  bulge: number;
  pull: Pull;
}

/** The engine's `Figures`. */
export interface PrecessionFigures {
  rate_arcsec: number;
  period_years: number | null;
  turned_deg: number;
  pole_deg: number;
  polaris_deg: number;
  nearest: StarName;
  nearest_deg: number;
  marks: boolean;
  shorter_min: number;
}

/** The engine's `Passage`. */
interface Passage {
  star: StarName;
  least_deg: number;
  years: number[];
  half_span: number | null;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;
const around = (deg: number) => ((deg % 360) + 360) % 360;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ year, bulge, pull }: Setup): void {
  if (!(year >= FIRST_YEAR && year <= LAST_YEAR)) {
    throw new Error(`the year runs from ${FIRST_YEAR} to ${LAST_YEAR}`);
  }
  if (!(bulge >= 0 && bulge <= MOST_BULGE)) throw new Error(`the bulge is 0 to ${MOST_BULGE} times today's`);
  if (!PULLS.includes(pull)) throw new Error(`the pull is one of ${PULLS.join(", ")}`);
}

/** The Sun's and the Moon's share of the axis's turning, arcseconds a year. */
export function rates(bulge = 1): [number, number] {
  const earth = (ELLIPTICITY * bulge * Math.cos(radians(TILT_DEG))) / SPIN;
  const toArcsec = (YEAR_S * CIRCLE_ARCSEC) / (2 * Math.PI);
  const sun = GM_SUN / (SUN_M ** 3 * (1 - SUN_E ** 2) ** 1.5);
  const lean = 1 - 1.5 * Math.sin(radians(MOON_TILT_DEG)) ** 2;
  const moon = (GM_MOON * lean) / (MOON_M ** 3 * (1 - MOON_E ** 2) ** 1.5);
  return [1.5 * sun * earth * toArcsec, 1.5 * moon * earth * toArcsec];
}

function rateArcsec(bulge: number, pull: Pull): number {
  const [sun, moon] = rates(bulge);
  return { both: sun + moon, sun, moon }[pull];
}

/** A star's ecliptic longitude, and its distance from the pole of the ecliptic, degrees. */
export function ecliptic([raDeg, decDeg]: readonly [number, number]): [number, number] {
  const [a, d, tilt] = [radians(raDeg), radians(decDeg), radians(TILT_DEG)];
  const x = Math.cos(d) * Math.cos(a);
  const y = Math.cos(tilt) * Math.cos(d) * Math.sin(a) + Math.sin(tilt) * Math.sin(d);
  const z = Math.cos(tilt) * Math.sin(d) - Math.sin(tilt) * Math.cos(d) * Math.sin(a);
  return [around(degrees(Math.atan2(y, x))), degrees(Math.acos(z))];
}

function fromPoleDeg(star: StarName, poleLon: number): number {
  const [lon, off] = ecliptic(STARS[star]);
  const [tilt, offRad] = [radians(TILT_DEG), radians(off)];
  const half =
    Math.sin((offRad - tilt) / 2) ** 2 + Math.sin(tilt) * Math.sin(offRad) * Math.sin(radians(lon - poleLon) / 2) ** 2;
  return degrees(2 * Math.asin(Math.sqrt(Math.min(1, half))));
}

/** When and how near the pole passes `star` in the years the page shows, at today's bulge and both pulls. */
export function passage(star: StarName): Passage {
  const [lon, off] = ecliptic(STARS[star]);
  const aYear = rateArcsec(1, "both") / 3600;
  const turn = 360 / aYear;
  const first = START_YEAR + around(90 - lon) / aYear;
  const years = [-2, -1, 0, 1].map((k) => first + k * turn).filter((y) => y >= FIRST_YEAR && y <= LAST_YEAR);
  const [tilt, offRad] = [radians(TILT_DEG), radians(off)];
  const cosine =
    (Math.cos(radians(NEAR_DEG)) - Math.cos(tilt) * Math.cos(offRad)) / (Math.sin(tilt) * Math.sin(offRad));
  const half = cosine > 1 ? null : degrees(Math.acos(cosine)) / aYear;
  return { star, least_deg: Math.abs(off - TILT_DEG), years, half_span: half };
}

/** The page's numbers at `s`. */
export function figures(s: Setup): PrecessionFigures {
  checkSetup(s);
  const rate = rateArcsec(s.bulge, s.pull);
  const turned = (rate * (s.year - START_YEAR)) / 3600;
  const pole = around(90 - turned);
  const away = STAR_NAMES.map((star) => ({ star, deg: fromPoleDeg(star, pole) }));
  const nearest = away.reduce((best, one) => (one.deg < best.deg ? one : best));
  return {
    rate_arcsec: rate,
    period_years: rate > 0 ? CIRCLE_ARCSEC / rate : null,
    turned_deg: turned,
    pole_deg: pole,
    polaris_deg: fromPoleDeg("polaris", pole),
    nearest: nearest.star,
    nearest_deg: nearest.deg,
    marks: nearest.deg < MARKS_DEG,
    shorter_min: (TROPICAL_D * 1440 * rate) / CIRCLE_ARCSEC,
  };
}

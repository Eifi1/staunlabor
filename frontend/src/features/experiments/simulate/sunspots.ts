/**
 * The sun that laps itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sun_rotation.py` — how fast a latitude turns against the
 * stars and for the moving earth, what the equator gains on it, where a spot stands on the ball, and
 * the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the days run on while the reader looks and drags. Closed forms, no time loop. Not
 * ported: the page's first day, which comes with the defaults. A change to the model is made in
 * Python first.
 */

export const EQUATOR_DEG = 14.522;
export const SLOWER_DEG = 2.84;
export const YEAR_DAYS = 365.256;
export const HIGHEST_DEG = 60.0;
export const LAST_DAY = 600.0;

/** From where the sun is seen: the moving earth, or a place that stands still among the stars. */
export type SeenFrom = "earth" | "stars";

/** The engine's `Watch`: the second spot's latitude, the day, and from where the sun is seen. */
export interface Watch {
  latitude_deg: number;
  day: number;
  seen_from: SeenFrom;
}

/** The engine's `SunspotsFigures`. */
export interface SunspotsFigures {
  equator_days: number;
  spot_days: number;
  spot_rate: number;
  lag_deg: number;
  laps: number;
  rest_deg: number;
  lap_days: number | null;
  next_day: number | null;
}

const radians = (deg: number) => (deg * Math.PI) / 180;

function checkLatitude(latitudeDeg: number): void {
  if (!(Number.isFinite(latitudeDeg) && latitudeDeg >= 0 && latitudeDeg <= HIGHEST_DEG)) {
    throw new Error(`a spot stands 0 to ${HIGHEST_DEG} degrees from the equator`);
  }
}

/** The engine's `Watch.__post_init__`: the same bounds, the same refusals. */
function checkWatch(w: Watch): void {
  checkLatitude(w.latitude_deg);
  if (!(Number.isFinite(w.day) && w.day >= 0 && w.day <= LAST_DAY)) {
    throw new Error(`the page counts 0 to ${LAST_DAY} days`);
  }
  if (w.seen_from !== "earth" && w.seen_from !== "stars") {
    throw new Error("the sun is seen from the earth or from the stars");
  }
}

export function gained(latitudeDeg: number): number {
  checkLatitude(latitudeDeg);
  return SLOWER_DEG * Math.sin(radians(latitudeDeg)) ** 2;
}

export function rate(latitudeDeg: number, seenFrom: SeenFrom): number {
  const star = EQUATOR_DEG - gained(latitudeDeg);
  return seenFrom === "earth" ? star - 360 / YEAR_DAYS : star;
}

/** Right, up and towards the one who looks, in the sun's radii; the last is negative behind it. */
export function place(latitudeDeg: number, turnedDeg: number): [number, number, number] {
  const up = radians(latitudeDeg);
  const round = radians(turnedDeg);
  return [Math.cos(up) * Math.sin(round), Math.sin(up), Math.cos(up) * Math.cos(round)];
}

export function figures(w: Watch): SunspotsFigures {
  checkWatch(w);
  const first = rate(0, w.seen_from);
  const other = rate(w.latitude_deg, w.seen_from);
  const apart = gained(w.latitude_deg);
  const lag = apart * w.day;
  const laps = Math.floor(lag / 360);
  const equatorDays = 360 / first;
  const upcoming = (Math.floor(w.day / equatorDays + 1e-9) + 1) * equatorDays;
  return {
    equator_days: equatorDays,
    spot_days: 360 / other,
    spot_rate: other,
    lag_deg: lag,
    laps,
    rest_deg: lag - 360 * laps,
    lap_days: apart > 0 ? 360 / apart : null,
    next_day: upcoming <= LAST_DAY ? upcoming : null,
  };
}

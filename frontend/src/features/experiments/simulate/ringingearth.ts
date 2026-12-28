/**
 * The ringing Earth, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/earth_free_oscillations.py` — the four tones,
 * their fading, their shapes and the way the slowest one's shape moves west — held to it by `simulate.test.ts`.
 *
 * Why here: the globe is drawn sixty times a second. Not ported: the page's listener, who comes with the defaults. A change to the model is made
 * in Python first.
 */

export type Tone = "football" | "pear" | "four" | "breathing";
type Quake = "sumatra" | "chile";
type Earth = "turns" | "still";
export const EARTHS: readonly Earth[] = ["turns", "still"];

/** Tone: the degree `l`, the frequency, µHz, and `1000/Q`. */
export const TONES: Readonly<Record<Tone, readonly [number, number, number]>> = {
  football: [2, 309.28, 1.962],
  pear: [3, 468.56, 2.395],
  four: [4, 647.07, 2.68],
  breathing: [0, 814.31, 0.188],
};
export const TONE_KEYS: readonly Tone[] = ["football", "pear", "four", "breathing"];
/** Quake: latitude and longitude of the epicentre, °. */
export const QUAKES: Readonly<Record<Quake, readonly [number, number]>> = {
  sumatra: [3.316, 95.854],
  chile: [-38.24, -73.05],
};
export const QUAKE_KEYS: readonly Quake[] = ["sumatra", "chile"];
/** From one of the slowest tone's five frequencies to the next, µHz. */
const SPACING_UHZ = (318.46686 - 299.97592) / 4;
/** As long as the page looks after the quake, days. */
export const MAX_DAYS = 60;
const DAY_S = 86400;

/** The engine's `Listener`. */
export interface Listener {
  tone: Tone;
  quake: Quake;
  lat_deg: number;
  lon_deg: number;
  earth: Earth;
}

/** The engine's `Figures`. */
interface Figures {
  period_min: number;
  half_days: number;
  distance_deg: number;
}

/** The engine's `Moment`. */
export interface Moment {
  left: number;
  here: number;
  swing: number;
  axis_lon_deg: number;
}

/** The engine's `Listener.__post_init__`: the same bounds, the same refusals. */
function checkListener({ tone, quake, lat_deg, lon_deg, earth }: Listener): void {
  if (!TONE_KEYS.includes(tone)) throw new Error(`tone must be one of ${TONE_KEYS.join(", ")}`);
  if (!QUAKE_KEYS.includes(quake)) throw new Error(`quake must be one of ${QUAKE_KEYS.join(", ")}`);
  if (!(lat_deg >= -90 && lat_deg <= 90)) throw new Error("lat_deg must be -90 to 90");
  if (!(lon_deg >= -180 && lon_deg <= 180)) throw new Error("lon_deg must be -180 to 180");
  if (!EARTHS.includes(earth)) throw new Error(`earth must be one of ${EARTHS.join(", ")}`);
}

const radians = (deg: number) => (deg * Math.PI) / 180;
/** An angle taken into −180 to 180, as Python's `%` does it. */
const wrapped = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/** `P_l(x)`, by Bonnet's recursion. */
export function legendre(degree: number, x: number): number {
  let [before, now] = [0, 1];
  for (let k = 0; k < degree; k++) [before, now] = [now, ((2 * k + 1) * x * now - k * before) / (k + 1)];
  return now;
}

/** The share of a tone's first swing left after so many days. */
export function left(tone: Tone, days: number): number {
  if (!TONE_KEYS.includes(tone)) throw new Error(`tone must be one of ${TONE_KEYS.join(", ")}`);
  if (!(days >= 0 && days <= MAX_DAYS)) throw new Error(`days must be 0 to ${MAX_DAYS}`);
  const [, microHz, perQ] = TONES[tone];
  return Math.exp((-Math.PI * microHz * 1e-6 * days * DAY_S * perQ) / 1000);
}

function cosApart(latA: number, latB: number, lonApart: number): number {
  const [a, b] = [radians(latA), radians(latB)];
  const cosine = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(radians(lonApart));
  return Math.max(-1, Math.min(1, cosine));
}

/** What the page's tiles say of the tone and the place. */
export function figures(listener: Listener): Figures {
  checkListener(listener);
  const [, microHz, perQ] = TONES[listener.tone];
  const [lat, lon] = QUAKES[listener.quake];
  return {
    period_min: 1e6 / microHz / 60,
    half_days: (Math.LN2 * 1000) / perQ / (Math.PI * microHz * 1e-6) / DAY_S,
    distance_deg: (Math.acos(cosApart(lat, listener.lat_deg, listener.lon_deg - lon)) * 180) / Math.PI,
  };
}

/** The tone so many days after the quake; `left` and `here` are what the swing reaches at its top. */
export function moment(listener: Listener, days: number): Moment {
  checkListener(listener);
  const share = left(listener.tone, days);
  const [lat, lon] = QUAKES[listener.quake];
  const [degree, microHz] = TONES[listener.tone];
  const drifts = listener.earth === "turns" && listener.tone === "football";
  const turns = drifts ? SPACING_UHZ * 1e-6 * days * DAY_S : 0;
  const axis = wrapped(lon - 360 * turns);
  return {
    left: share,
    here: share * legendre(degree, cosApart(lat, listener.lat_deg, listener.lon_deg - axis)),
    swing: Math.cos(2 * Math.PI * microHz * 1e-6 * days * DAY_S),
    axis_lon_deg: axis,
  };
}

/**
 * The bay that swings with the tide, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/tidal_bay.py` (the wave's speed, the
 * bay's own slosh, the tide in it from the mouth to the head and the page's
 * figures), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the length and the depth, and the water swings at
 * the frame's clock. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

export const G = 9.80665;
export const TIDES_H = { twice: 12.4206012, once: 23.93447213 } as const;
export const OUTSIDE_M = 1.0;
export const SHORTEST_KM = 50.0;
export const LONGEST_KM = 800.0;
export const SHALLOWEST_M = 20.0;
export const DEEPEST_M = 300.0;
export const SOONEST_H = 5.0;
export const LATEST_H = 60.0;

export type Tide = keyof typeof TIDES_H;

/** The engine's `Setup`: the bay's length and depth, the time to slosh down to 1/e, and which tide comes in. */
export interface Setup {
  length_km: number;
  depth_m: number;
  fade_h: number;
  tide: Tide;
}

/** The engine's `Place`: how many times the mouth's tide, and how much later, as an angle. */
interface Place {
  times: number;
  lag: number;
}

/** The engine's `TideFigures`. */
export interface TideFigures {
  speed_ms: number;
  quarter_km: number;
  quarters: number;
  own_h: number;
  lake_h: number;
  tide_h: number;
  quality: number;
  head_m: number;
  lag_h: number;
}

const between = (x: number, lowest: number, highest: number) => x >= lowest && x <= highest;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!between(s.length_km, SHORTEST_KM, LONGEST_KM)) throw new Error("the bay is 50 to 800 km long");
  if (!between(s.depth_m, SHALLOWEST_M, DEEPEST_M)) throw new Error("the water is 20 to 300 m deep");
  if (!between(s.fade_h, SOONEST_H, LATEST_H)) throw new Error("the bay sloshes down in 5 to 60 h");
  if (!Object.hasOwn(TIDES_H, s.tide)) throw new Error("the tide comes twice or once a day");
}

function speedMs(depthM: number): number {
  return Math.sqrt(G * depthM);
}

function ownH(s: Setup): number {
  return (4 * s.length_km * 1000) / speedMs(s.depth_m) / 3600;
}

function lakeH(s: Setup): number {
  return (2 * s.length_km * 1000) / speedMs(s.depth_m) / 3600;
}

export function quarterKm(s: Setup): number {
  return (speedMs(s.depth_m) * TIDES_H[s.tide] * 3600) / 4 / 1000;
}

function waveAngle(s: Setup, km: number): [number, number] {
  const turn = ((Math.PI / 2) * km) / quarterKm(s);
  const friction = TIDES_H[s.tide] / (Math.PI * s.fade_h);
  const root = Math.hypot(1, friction);
  return [turn * Math.sqrt((root + 1) / 2), turn * Math.sqrt((root - 1) / 2)];
}

function cosine([a, b]: [number, number]): [number, number] {
  return [Math.cos(a) * Math.cosh(b), Math.sin(a) * Math.sinh(b)];
}

export function profile(s: Setup, share: number): Place {
  checkSetup(s);
  if (!between(share, 0, 1)) throw new Error("a place lies between the mouth and the head");
  const [topRe, topIm] = cosine(waveAngle(s, s.length_km * (1 - share)));
  const [lowRe, lowIm] = cosine(waveAngle(s, s.length_km));
  const size = lowRe * lowRe + lowIm * lowIm;
  const re = (topRe * lowRe + topIm * lowIm) / size;
  const im = (topIm * lowRe - topRe * lowIm) / size;
  const lag = 0 - Math.atan2(im, re);
  return { times: Math.hypot(re, im), lag: lag >= 0 ? lag : lag + 2 * Math.PI };
}

export function levelM(s: Setup, place: Place, hours: number): number {
  return (OUTSIDE_M / 2) * place.times * Math.cos((2 * Math.PI * hours) / TIDES_H[s.tide] - place.lag);
}

export function figures(s: Setup): TideFigures {
  const head = profile(s, 1);
  const quarter = quarterKm(s);
  const own = ownH(s);
  const tide = TIDES_H[s.tide];
  return {
    speed_ms: speedMs(s.depth_m),
    quarter_km: quarter,
    quarters: s.length_km / quarter,
    own_h: own,
    lake_h: lakeH(s),
    tide_h: tide,
    quality: (Math.PI * s.fade_h) / own,
    head_m: OUTSIDE_M * head.times,
    lag_h: (head.lag / (2 * Math.PI)) * tide,
  };
}

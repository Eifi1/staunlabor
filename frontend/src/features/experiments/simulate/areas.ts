/**
 * Fast when near, slow when far, in the browser: the engine's path round the sun
 * (`kepler_areas.py`), ported function for function and held to it by `engine-cases.json`
 * (`simulate.test.ts`). The page asks this file, not a route. What the model is and what it leaves
 * out stands in the engine's docstring.
 */

/** The sun's pull, au³/d², and the units. */
const GM_AU3_D2 = 2.9591220828411951e-4;
const AU_KM = 149_597_870.7;
const DAY_S = 86_400;
export const YEAR_D = 365.25;
const TAU = 2 * Math.PI;

/** Half the long axis, au, and the eccentricity. */
export const BODIES = {
  halley: [17.94, 0.9673],
  mercury: [0.3871, 0.2056],
  earth: [1, 0.0167],
} as const;

/** The bounds: half the long axis, au; the eccentricity; the pieces a lap is cut into. */
export const A_AU = [0.3, 20] as const;
export const MOST_E = 0.98;
export const PARTS = [2, 24] as const;
const KEPLER_STEPS = 60;

export type Point = readonly [number, number];

export interface Orbit {
  /** Half the long axis of the ellipse, au. */
  a_au: number;
  /** How long drawn the ellipse is: 0 a circle. */
  e: number;
  /** Into how many pieces of equal time the lap is cut. */
  parts: number;
}

interface Moment {
  x_au: number;
  y_au: number;
  r_au: number;
  vx_km_s: number;
  vy_km_s: number;
  speed_km_s: number;
}

export interface OrbitFigures {
  period_d: number;
  near_au: number;
  far_au: number;
  near_km_s: number;
  far_km_s: number;
  ratio: number;
  near_half: number;
  piece_d: number;
  piece_au2: number;
  inside_d: number;
}

/** The engine's `Orbit.__post_init__`: the same bounds, the same refusals. */
function checkOrbit(o: Orbit): void {
  if (!(o.a_au >= A_AU[0] && o.a_au <= A_AU[1])) throw new Error("half the long axis is 0.3 to 20 au");
  if (!(o.e >= 0 && o.e <= MOST_E)) throw new Error("the eccentricity is 0 to 0.98");
  if (!(Number.isInteger(o.parts) && o.parts >= PARTS[0] && o.parts <= PARTS[1])) {
    throw new Error("a lap is cut into 2 to 24 pieces");
  }
}

const periodD = (o: Orbit): number => TAU * Math.sqrt(o.a_au ** 3 / GM_AU3_D2);
const halfWidthAu = (o: Orbit): number => o.a_au * Math.sqrt(1 - o.e ** 2);

/** Kepler's equation solved by Newton's method, from π, which it leaves towards one side only (`mars.ts` flies by it too). */
export function helperAngle(e: number, share: number): number {
  if (!(share >= 0 && share <= 1)) throw new Error("a moment lies within one lap");
  const mean = TAU * Math.min(share, 1 - share);
  if (mean === 0) return TAU * share;
  let angle = Math.PI;
  for (let i = 0; i < KEPLER_STEPS; i += 1) {
    const step = (angle - e * Math.sin(angle) - mean) / (1 - e * Math.cos(angle));
    angle -= step;
    if (Math.abs(step) < 1e-14) break;
  }
  return share <= 0.5 ? angle : TAU - angle;
}

/** The body after `share` of a lap, counted from the point nearest the sun. */
export function at(o: Orbit, share: number): Moment {
  checkOrbit(o);
  const angle = helperAngle(o.e, share);
  const b = halfWidthAu(o);
  const r = o.a_au * (1 - o.e * Math.cos(angle));
  const rate = (((TAU / periodD(o)) * o.a_au) / r) * (AU_KM / DAY_S);
  const vx = -o.a_au * Math.sin(angle) * rate;
  const vy = b * Math.cos(angle) * rate;
  return {
    x_au: o.a_au * (Math.cos(angle) - o.e),
    y_au: b * Math.sin(angle),
    r_au: r,
    vx_km_s: vx,
    vy_km_s: vy,
    speed_km_s: Math.hypot(vx, vy),
  };
}

/** `points` places from `start` to `end` of the lap: with the sun the outline of the area swept. */
export function sweep(o: Orbit, start: number, end: number, points: number): Point[] {
  checkOrbit(o);
  if (points < 2 || end < start) {
    throw new Error("a piece has a beginning, a later end and two places at least");
  }
  const first = helperAngle(o.e, start);
  const last = helperAngle(o.e, end);
  const b = halfWidthAu(o);
  return Array.from({ length: points }, (_, i) => {
    const angle = first + ((last - first) * i) / (points - 1);
    return [o.a_au * (Math.cos(angle) - o.e), b * Math.sin(angle)] as const;
  });
}

/** The days of a lap spent nearer the sun than `rAu`. */
function insideD(o: Orbit, rAu: number): number {
  if (rAu <= o.a_au * (1 - o.e)) return 0;
  if (rAu >= o.a_au * (1 + o.e)) return periodD(o);
  const angle = Math.acos((1 - rAu / o.a_au) / o.e);
  return (periodD(o) * (angle - o.e * Math.sin(angle))) / Math.PI;
}

export function figures(o: Orbit): OrbitFigures {
  const near = at(o, 0);
  const far = at(o, 0.5);
  const lap = periodD(o);
  return {
    period_d: lap,
    near_au: near.r_au,
    far_au: far.r_au,
    near_km_s: near.speed_km_s,
    far_km_s: far.speed_km_s,
    ratio: (1 + o.e) / (1 - o.e),
    near_half: 0.5 - o.e / Math.PI,
    piece_d: lap / o.parts,
    piece_au2: (Math.PI * o.a_au * halfWidthAu(o)) / o.parts,
    inside_d: insideD(o, 1),
  };
}

/** Newton's next tick, the sun at the origin: without a pull, and with one tug at `b` towards the sun. */
export function kicked(a: Point, b: Point, tug: number): readonly [Point, Point] {
  const c = [2 * b[0] - a[0], 2 * b[1] - a[1]] as const;
  return [c, [c[0] - tug * b[0], c[1] - tug * b[1]]];
}

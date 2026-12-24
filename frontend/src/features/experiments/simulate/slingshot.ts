/**
 * A boost from Jupiter in the browser: the engine's flight past (`gravity_assist.py`), ported
 * function for function and held to it by `engine-cases.json` (`simulate.test.ts`). The page asks
 * this file, not a route. What the model is and what it leaves out stands in the engine's docstring.
 */

/** Jupiter's GM, km³/s², its radius at the equator, km, and its speed round the Sun on 9 July 1979. */
const GM_KM3_S2 = 1.266865319003704e8;
export const RADIUS_KM = 71_492;
export const PLANET_KM_S = 12.749;
const G_SI = 6.6743e-11;
const PROBE_KG = 1000;
const MKM = 1e6;

/** The bounds: how far past the centre the probe aims, millions of km; its speed; its direction. */
export const MOST_AIM_MKM = 6;
export const SPEED_KM_S = [4, 12] as const;
export const ANGLE_DEG = [10, 170] as const;
export const REACH_MKM = 14;

export interface Flyby {
  /** Where the probe aims, millions of km beside Jupiter's centre; positive behind it, negative in front. */
  aim_mkm: number;
  /** How fast it comes, from far away, seen from Jupiter. */
  speed_km_s: number;
  /** How far its direction, seen from Jupiter, is off Jupiter's own. */
  angle_deg: number;
}

export interface Moment {
  x_mkm: number;
  y_mkm: number;
  planet_mkm: number;
  from_planet_km_s: number;
  from_sun_km_s: number;
}

export interface FlybyFigures {
  hits: boolean;
  before_km_s: number;
  after_km_s: number | null;
  turn_deg: number;
  nearest_km: number;
  nearest_km_s: number;
  behind_deg: number;
  along_km_s: number;
  change_km_s: number;
  energy_mj_kg: number;
  planet_loss_m_s: number;
}

const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;

/** Throws what the engine's `Flyby` refuses. */
function check(f: Flyby): void {
  if (!within(f.aim_mkm, -MOST_AIM_MKM, MOST_AIM_MKM))
    throw new RangeError("the probe aims at most 6 million km past Jupiter");
  if (!within(f.speed_km_s, ...SPEED_KM_S)) throw new RangeError("the probe comes at 4 to 12 km/s");
  if (!within(f.angle_deg, ...ANGLE_DEG)) throw new RangeError("the probe comes 10 to 170 degrees off Jupiter's");
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

const halfAxisKm = (f: Flyby) => GM_KM3_S2 / f.speed_km_s ** 2;
const eccentricity = (f: Flyby) => Math.hypot(1, (f.aim_mkm * MKM) / halfAxisKm(f));
/** Which way the path turns: behind Jupiter clockwise, towards Jupiter's own direction. */
const sideOf = (f: Flyby) => (f.aim_mkm >= 0 ? -1 : 1);
/** The direction from Jupiter to the closest point, from Jupiter's own direction. */
const nearestRad = (f: Flyby) => radians(f.angle_deg) - sideOf(f) * Math.acos(1 / eccentricity(f));
/** How far the probe's direction is turned, seen from Jupiter. */
const turnRad = (f: Flyby) => 2 * Math.asin(1 / eccentricity(f));

/** `H` with `e·sinh H − H = mean`, by Newton's method from `∛(6·mean)`, never short of the root. */
function hyperbolic(e: number, mean: number): number {
  if (mean === 0) return 0;
  const m = Math.abs(mean);
  let h = Math.cbrt(6 * m);
  for (let i = 0; i < 60; i++) {
    const step = (e * Math.sinh(h) - h - m) / (e * Math.cosh(h) - 1);
    h -= step;
    if (Math.abs(step) < 1e-14 * h) break;
  }
  return Math.sign(mean) * h;
}

/** Half the time shown, seconds: the flight runs from `−T` to `T`, closest at naught. */
export function halfSpanS(f: Flyby): number {
  check(f);
  return (REACH_MKM * MKM) / (PLANET_KM_S + f.speed_km_s);
}

/** When the probe reaches the clouds, seconds before it would be closest; null if it never does. */
export function hitS(f: Flyby): number | null {
  check(f);
  const a = halfAxisKm(f);
  const e = eccentricity(f);
  if (a * (e - 1) >= RADIUS_KM) return null;
  const h = Math.acosh((RADIUS_KM / a + 1) / e);
  return (-(e * Math.sinh(h) - h) * a) / f.speed_km_s;
}

/** The flight `tS` seconds after the closest moment; a probe that hits stays where it hit. */
export function at(f: Flyby, tS: number): Moment {
  if (!(Math.abs(tS) <= 1.0001 * halfSpanS(f))) throw new RangeError("the moment lies within the flight shown");
  const hit = hitS(f);
  const t = hit === null ? tS : Math.min(tS, hit);
  const a = halfAxisKm(f);
  const e = eccentricity(f);
  const side = sideOf(f);
  const h = hyperbolic(e, (f.speed_km_s * t) / a);
  const sinh = Math.sinh(h);
  const cosh = Math.cosh(h);
  const wide = (Math.abs(f.aim_mkm) * MKM) / a;
  const nearest = nearestRad(f);
  const [px, py] = [Math.cos(nearest), Math.sin(nearest)];
  const [qx, qy] = [-side * py, side * px];
  const along = a * (e - cosh);
  const across = a * wide * sinh;
  const pace = f.speed_km_s / (e * cosh - 1);
  const vx = pace * (-sinh * px + wide * cosh * qx);
  const vy = pace * (-sinh * py + wide * cosh * qy);
  return {
    x_mkm: (along * px + across * qx) / MKM,
    y_mkm: (along * py + across * qy) / MKM,
    planet_mkm: (PLANET_KM_S * t) / MKM,
    from_planet_km_s: Math.hypot(vx, vy),
    from_sun_km_s: Math.hypot(vx + PLANET_KM_S, vy),
  };
}

/** The page's numbers for one flight past. */
export function figures(f: Flyby): FlybyFigures {
  check(f);
  const a = halfAxisKm(f);
  const e = eccentricity(f);
  const v = f.speed_km_s;
  const angle = radians(f.angle_deg);
  const out = angle + sideOf(f) * turnRad(f);
  const along = v * (Math.cos(out) - Math.cos(angle));
  const nearest = a * (e - 1);
  const hits = nearest < RADIUS_KM;
  const planetKg = (GM_KM3_S2 * 1e9) / G_SI;
  return {
    hits,
    before_km_s: Math.hypot(PLANET_KM_S + v * Math.cos(angle), v * Math.sin(angle)),
    after_km_s: hits ? null : Math.hypot(PLANET_KM_S + v * Math.cos(out), v * Math.sin(out)),
    turn_deg: degrees(turnRad(f)),
    nearest_km: nearest,
    nearest_km_s: Math.sqrt(v ** 2 + (2 * GM_KM3_S2) / Math.max(nearest, RADIUS_KM)),
    behind_deg: degrees(Math.acos(Math.max(-1, Math.min(1, -Math.cos(nearestRad(f)))))),
    along_km_s: along,
    change_km_s: (2 * v) / e,
    energy_mj_kg: PLANET_KM_S * along,
    planet_loss_m_s: (PROBE_KG * along * 1000) / planetKg,
  };
}

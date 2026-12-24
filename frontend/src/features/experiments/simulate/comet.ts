/**
 * The comet's two tails in the browser: the engine's flights round the sun (`comet_tails.py`), ported
 * function for function and held to it by `engine-cases.json` (`simulate.test.ts`). The page asks this
 * file, not a route. What the model is and what it leaves out stands in the engine's docstring.
 */

/** The sun's pull, au³/d² and m³/s²; its light, W; light's speed; the units. */
export const GM_AU3_D2 = 2.9591220828411951e-4;
const GM_M3_S2 = 1.32712440018e20;
const SUN_W = 3.828e26;
const LIGHT_M_S = 299_792_458;
export const AU_KM = 149_597_870.7;
export const DAY_S = 86_400;

/** The nearest distance to the sun, au, and the eccentricity. */
export const COMETS = { halley: [0.5871, 0.9673], erasmus: [0.398, 0.998] } as const;
export type CometName = keyof typeof COMETS;

const GRAIN_KG_M3 = 1000;
/** The dust shown left the comet within so many days. */
export const DUST_D = 60;

/** The bounds: days from the nearest point; a grain's radius, µm; the solar wind, km/s. */
export const DAYS = [-80, 80] as const;
export const GRAIN_UM = [1, 100] as const;
export const WIND_KM_S = [80, 800] as const;

/** Newton's steps at the most, and where they have settled. */
const STEPS = 200;
const SETTLED = 1e-13;

export type Vector = readonly [number, number];

export interface Setup {
  comet: CometName;
  /** The day, counted from the comet's nearest point. */
  day: number;
  /** The dust grains' radius, µm. */
  grain_um: number;
  /** The speed of the solar wind, km/s. */
  wind_km_s: number;
}

export interface State {
  /** The place from the sun, au, the nearest point at (q, 0). */
  place: Vector;
  /** au/d. */
  velocity: Vector;
}

export interface CometFigures {
  r_au: number;
  speed_km_s: number;
  beta: number;
  ion_lag_deg: number;
  ion_flight_deg: number;
  dust_lag_deg: number;
  dust_flight_deg: number;
  dust_au: number;
}

const inside = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(COMETS, s.comet)) throw new Error(`the comet is one of ${Object.keys(COMETS).join(", ")}`);
  if (!inside(s.day, DAYS)) throw new Error("the day is at most 80 before or after the nearest point");
  if (!inside(s.grain_um, GRAIN_UM)) throw new Error("a grain's radius is 1 to 100 µm");
  if (!inside(s.wind_km_s, WIND_KM_S)) throw new Error("the solar wind blows at 80 to 800 km/s");
}

/** (1 − cos √z)/z and (√z − sin √z)/√z³, below naught with cosh and sinh, near it by their series. */
function stumpff(z: number): Vector {
  if (Math.abs(z) < 1e-2) {
    return [
      1 / 2 - z / 24 + z ** 2 / 720 - z ** 3 / 40_320 + z ** 4 / 3_628_800,
      1 / 6 - z / 120 + z ** 2 / 5_040 - z ** 3 / 362_880 + z ** 4 / 39_916_800,
    ];
  }
  const root = Math.sqrt(Math.abs(z));
  if (z > 0) return [(1 - Math.cos(root)) / z, (root - Math.sin(root)) / root ** 3];
  return [(Math.cosh(root) - 1) / -z, (Math.sinh(root) - root) / root ** 3];
}

/** The state after `days`, or before if negative, round a sun of `pull` au³/d²: ellipse or hyperbola alike. */
function fly(start: State, pull: number, days: number): State {
  const [x, y] = start.place;
  const [vx, vy] = start.velocity;
  const r0 = Math.hypot(x, y);
  const root = Math.sqrt(pull);
  const outward = (x * vx + y * vy) / root;
  const alpha = 2 / r0 - (vx ** 2 + vy ** 2) / pull;
  let s = (root * days) / r0;
  let [low, high] = days >= 0 ? [0, Infinity] : [-Infinity, 0];
  for (let i = 0; i < STEPS; i += 1) {
    const [c2, c3] = stumpff(alpha * s * s);
    const off = r0 * s + outward * s * s * c2 + (1 - alpha * r0) * s ** 3 * c3 - root * days;
    const r = r0 + outward * s * (1 - alpha * s * s * c3) + (1 - alpha * r0) * s * s * c2;
    if (off > 0) high = s;
    else low = s;
    let after = s - off / r;
    if (!(after >= low && after <= high)) after = Number.isFinite(low + high) ? (low + high) / 2 : 2 * s;
    const done = Math.abs(after - s) <= SETTLED * Math.max(1, Math.abs(after));
    s = after;
    if (done) break;
  }
  const [c2, c3] = stumpff(alpha * s * s);
  const f = 1 - (s * s * c2) / r0;
  const g = days - (s ** 3 * c3) / root;
  const px = f * x + g * vx;
  const py = f * y + g * vy;
  const r = Math.hypot(px, py);
  const df = (root / (r * r0)) * s * (alpha * s * s * c3 - 1);
  const dg = 1 - (s * s * c2) / r;
  return { place: [px, py], velocity: [df * x + dg * vx, df * y + dg * vy] };
}

/** The comet `day` days after its nearest point. */
export function cometAt(comet: CometName, day: number): State {
  const [q, e] = COMETS[comet];
  return fly({ place: [q, 0], velocity: [0, Math.sqrt((GM_AU3_D2 * (1 + e)) / q)] }, GM_AU3_D2, day);
}

/** β: the light's push on a black ball over the sun's pull on it, the same at every distance. */
function lightShare(grainUm: number): number {
  return (3 * SUN_W) / (16 * Math.PI * GM_M3_S2 * LIGHT_M_S * GRAIN_KG_M3 * grainUm * 1e-6);
}

/** Where a grain is on `day` that left the comet on the day `left`, at the comet's own velocity. */
export function grainAt(comet: CometName, grainUm: number, left: number, day: number): Vector {
  return fly(cometAt(comet, left), GM_AU3_D2 * (1 - lightShare(grainUm)), day - left).place;
}

/** w − V: the wind as it blows past the comet, km/s, and so the way of the ion tail. */
export function ionWay(state: State, windKmS: number): Vector {
  const [x, y] = state.place;
  const [vx, vy] = state.velocity;
  const r = Math.hypot(x, y);
  const unit = AU_KM / DAY_S;
  return [(windKmS * x) / r - vx * unit, (windKmS * y) / r - vy * unit];
}

/** From `a` round to `b`, against the comet's sense of going round: behind is above naught. */
function angleDeg(a: Vector, b: Vector): number {
  return (Math.atan2(b[0] * a[1] - b[1] * a[0], a[0] * b[0] + a[1] * b[1]) * 180) / Math.PI;
}

export function figures(setup: Setup): CometFigures {
  checkSetup(setup);
  const now = cometAt(setup.comet, setup.day);
  const oldest = grainAt(setup.comet, setup.grain_um, setup.day - DUST_D, setup.day);
  const dust: Vector = [oldest[0] - now.place[0], oldest[1] - now.place[1]];
  const ion = ionWay(now, setup.wind_km_s);
  return {
    r_au: Math.hypot(...now.place),
    speed_km_s: (Math.hypot(...now.velocity) * AU_KM) / DAY_S,
    beta: lightShare(setup.grain_um),
    ion_lag_deg: angleDeg(now.place, ion),
    ion_flight_deg: Math.abs(angleDeg(now.velocity, ion)),
    dust_lag_deg: angleDeg(now.place, dust),
    dust_flight_deg: Math.abs(angleDeg(now.velocity, dust)),
    dust_au: Math.hypot(...dust),
  };
}

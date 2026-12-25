/**
 * Falling through the Earth, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gravity_tunnel.py` — the pull inside an evenly dense Earth and inside the
 * reference model's shells, the fall through a straight tunnel stepped evenly in its phase, where the capsule is at a
 * moment, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the tunnel's end, and the drawing and the chart follow at once.
 * Not ported: the page's start, which the page takes from the defaults. A change to the model is made in Python first.
 */

export const RADIUS_KM = 6371;
const GM = 3.986004418e14;
const GROUND_MS2 = GM / (1000 * RADIUS_KM) ** 2;

export type Earth = "uniform" | "layered";
export const EARTHS: readonly Earth[] = ["uniform", "layered"];
export const DISTANCE_KM: readonly [number, number] = [100, 20015];

type Powers = readonly [number, number, number, number];

/** The reference model's shells: the outer radius, km, and the density, g/cm³, by powers of r/R. */
const SHELLS: readonly (readonly [number, Powers])[] = [
  [1221.5, [13.0885, 0, -8.8381, 0]],
  [3480, [12.5815, -1.2638, -3.6426, -5.5281]],
  [5701, [7.9565, -6.4761, 5.5283, -3.0807]],
  [5771, [5.3197, -1.4836, 0, 0]],
  [5971, [11.2494, -8.0298, 0, 0]],
  [6151, [7.1089, -3.8045, 0, 0]],
  [6346.6, [2.691, 0.6924, 0, 0]],
  [6356, [2.9, 0, 0, 0]],
  [6368, [2.6, 0, 0, 0]],
  [6371, [1.02, 0, 0, 0]],
];
const STEPS = 720;

/** The engine's `Setup`: how far apart the tunnel's ends are along the ground, km, and which Earth it is dug in. */
export interface Setup {
  distance_km: number;
  earth: Earth;
}

/** The engine's `Trip`: the seconds at which each step of the phase is reached, up to the middle, and the whole fall. */
interface Trip {
  half_s: number[];
  time_s: number;
}

/** The engine's `TunnelFigures`. */
export interface TunnelFigures {
  angle_deg: number;
  length_km: number;
  deepest_km: number;
  dip_deg: number;
  time_s: number;
  top_speed_m_s: number;
  centre_time_s: number;
  satellite_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const [low, high] = DISTANCE_KM;
  if (!(s.distance_km >= low && s.distance_km <= high)) throw new Error(`the distance, km, must be ${low} to ${high}`);
  if (!EARTHS.includes(s.earth)) throw new Error("the Earth is uniform or layered");
}

function powers(c: Powers, x: number): [number, number] {
  const mass = x * x * x * (c[0] / 3 + x * (c[1] / 4 + x * (c[2] / 5 + (x * c[3]) / 6)));
  const height = x * x * (c[0] / 6 + x * (c[1] / 12 + x * (c[2] / 20 + (x * c[3]) / 30)));
  return [mass, height];
}

interface Joined {
  outer: number;
  c: Powers;
  a: number;
  b: number;
}

function constants(): Joined[] {
  const out: Joined[] = [];
  let [inner, mass, height] = [0, 0, 0];
  for (const [outerKm, c] of SHELLS) {
    const outer = outerKm / RADIUS_KM;
    const [below, lost] = powers(c, inner);
    const a = mass - below;
    const b = height - lost + (inner > 0 ? a / inner : 0);
    out.push({ outer, c, a, b });
    const [top, gone] = powers(c, outer);
    mass = a + top;
    height = b + gone - a / outer;
    inner = outer;
  }
  return out;
}

const JOINED = constants();

function inside(x: number): [number, number] {
  const { c, a, b } = JOINED.find(({ outer }) => x <= outer) ?? JOINED[JOINED.length - 1];
  const [mass, height] = powers(c, x);
  return [a + mass, b + height - (a !== 0 ? a / x : 0)];
}

const [WHOLE_MASS, WHOLE_HEIGHT] = inside(1);

export function pullG(radiusKm: number, earth: Earth): number {
  const x = radiusKm / RADIUS_KM;
  if (earth === "uniform" || x === 0) return x;
  return inside(x)[0] / WHOLE_MASS / (x * x);
}

function heightLost(x: number, earth: Earth): number {
  if (earth === "uniform") return (1 - x * x) / 2;
  return (WHOLE_HEIGHT - inside(x)[1]) / WHOLE_MASS;
}

export function trip(s: Setup): Trip {
  checkSetup(s);
  const half = Math.sin(s.distance_km / RADIUS_KM / 2);
  const unit = Math.sqrt((1000 * RADIUS_KM) / GROUND_MS2);
  const step = Math.PI / 2 / STEPS;
  const seconds = [0];
  for (let i = 0; i < STEPS; i++) {
    const across = half * Math.sin((i + 0.5) * step);
    const lost = heightLost(Math.sqrt(1 - across * across), s.earth);
    seconds.push(seconds[i] + (step * unit * across) / Math.sqrt(2 * lost));
  }
  return { half_s: seconds, time_s: 2 * seconds[STEPS] };
}

/** The last step reached by `t`: Python's `bisect_right(times, t) - 1`. */
function stepAt(times: number[], t: number): number {
  let [low, high] = [0, times.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (t < times[middle]) high = middle;
    else low = middle + 1;
  }
  return low - 1;
}

/** Where the capsule is after `t` seconds: −1 at the mouth it was let go in, 0 in the middle, 1 at the other mouth. */
export function place(fall: Trip, t: number): number {
  const now = Math.min(Math.max(t, 0), fall.time_s);
  const back = now > fall.time_s / 2;
  const left = back ? fall.time_s - now : now;
  const i = Math.min(stepAt(fall.half_s, left), STEPS - 1);
  const share = (left - fall.half_s[i]) / (fall.half_s[i + 1] - fall.half_s[i]);
  const along = -Math.cos(((i + share) * Math.PI) / 2 / STEPS);
  return back ? -along : along;
}

export function figures(s: Setup): TunnelFigures {
  const time = trip(s).time_s;
  const angle = s.distance_km / RADIUS_KM;
  const nearest = Math.cos(angle / 2);
  return {
    angle_deg: (angle * 180) / Math.PI,
    length_km: 2 * RADIUS_KM * Math.sin(angle / 2),
    deepest_km: RADIUS_KM * (1 - nearest),
    dip_deg: ((angle / 2) * 180) / Math.PI,
    time_s: time,
    top_speed_m_s: Math.sqrt((2 * heightLost(nearest, s.earth) * GM) / (1000 * RADIUS_KM)),
    centre_time_s: trip({ distance_km: DISTANCE_KM[1], earth: s.earth }).time_s,
    satellite_s: Math.PI * Math.sqrt((1000 * RADIUS_KM) / GROUND_MS2),
  };
}

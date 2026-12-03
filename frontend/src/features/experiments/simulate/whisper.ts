/**
 * The whispering dishes, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/whisper.py` — the dishes and their
 * focus, the rays from the mouth over both dishes, their meeting point and the
 * beam between, each dish's gain, the aim's sum over the opening and the
 * levels at the far ear — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the mouth about the focus with a finger, and the
 * rays, the aim and the level meter follow every millimetre. Closed forms and
 * one sum, no time loop; there is no route, and a change to the physics is
 * made in Python first.
 */

export const SOUND_M_S = 343.0;
export const REFERENCE_M = 1.0;
export type SoundName = "whisper" | "speech" | "hum";
/** Each sound's pitch, Hz, and its level 1 m from the mouth, dB. */
export const SOUNDS: Record<SoundName, [number, number]> = {
  whisper: [4000.0, 30.0],
  speech: [500.0, 55.0],
  hum: [100.0, 55.0],
};
export const REACH = 0.5;
export const IMAGE_RAYS = 241;
export const MAX_REFLECTIONS = 6;
export const TOUCH = 1e-9;
export const AIM_RINGS = 32;
export const AIM_SPOKES = 32;
export const PARALLEL = 1e-12;
export const AIM_FLOOR = 1e-12;
export const EAR_OFF_M = 0.02;
export const AIR_C = 20.0;
export const AIR_HUMIDITY = 50.0;
export const AIR_KPA = 101.325;

/** The engine's `Dishes`. */
export interface Dishes {
  diameter_m: number;
  depth_m: number;
  efficiency: number;
  distance_m: number;
}

/** The engine's `Mouth`: against the near dish's focus, towards the far dish and aside. */
export interface Mouth {
  forward_m: number;
  aside_m: number;
}

export function focalM(d: Dishes): number {
  return d.diameter_m ** 2 / (16 * d.depth_m);
}

export function radiusM(d: Dishes): number {
  return d.diameter_m / 2;
}

export function nearX(d: Dishes, y: number): number {
  const f = focalM(d);
  return -f + (y * y) / (4 * f);
}

export function farX(d: Dishes, y: number): number {
  const f = focalM(d);
  return d.distance_m + f - (y * y) / (4 * f);
}

export function rimX(d: Dishes): number {
  return d.depth_m - focalM(d);
}

export function reachM(d: Dishes): number {
  return REACH * Math.min(focalM(d), radiusM(d));
}

function mouthOk(d: Dishes, mouth: Mouth): void {
  const reach = reachM(d);
  if (Math.abs(mouth.forward_m) > reach || Math.abs(mouth.aside_m) > reach) {
    throw new Error("the mouth stays near the focus: half a focal length and half the radius at most");
  }
}

export function wavelengthM(hz: number): number {
  if (!(hz >= 20 && hz <= 20000)) throw new Error("a sound is heard from 20 Hz to 20 kHz");
  return SOUND_M_S / hz;
}

export function gain(d: Dishes, hz: number): number {
  return d.efficiency * ((Math.PI * d.diameter_m) / wavelengthM(hz)) ** 2;
}

export function rayleighM(d: Dishes, hz: number): number {
  return (Math.PI * d.diameter_m ** 2) / 4 / wavelengthM(hz);
}

export function farFieldM(d: Dishes, hz: number): number {
  return (2 * d.diameter_m ** 2) / wavelengthM(hz);
}

export function aim(d: Dishes, hz: number, mouth: Mouth): number {
  mouthOk(d, mouth);
  const f = focalM(d);
  const r = radiusM(d);
  const k = (2 * Math.PI) / wavelengthM(hz);
  const mx = mouth.forward_m;
  const my = mouth.aside_m;
  let re = 0;
  let im = 0;
  let total = 0;
  for (let i = 0; i < AIM_RINGS; i++) {
    const rho = (r * (i + 0.5)) / AIM_RINGS;
    const xq = -f + (rho * rho) / (4 * f);
    for (let j = 0; j < AIM_SPOKES; j++) {
      const phi = (Math.PI * (j + 0.5)) / AIM_SPOKES;
      const yq = rho * Math.cos(phi);
      const zq = rho * Math.sin(phi);
      const path = Math.sqrt((xq - mx) ** 2 + (yq - my) ** 2 + zq * zq) - xq - 2 * f;
      re += rho * Math.cos(k * path);
      im += rho * Math.sin(k * path);
      total += rho;
    }
  }
  return (re * re + im * im) / (total * total);
}

export function beamCap(d: Dishes, hz: number): number {
  return ((d.efficiency * 4 * Math.PI * d.distance_m) / wavelengthM(hz)) ** 2;
}

function liftOf(d: Dishes, hz: number, eta: number): [number, boolean] {
  const g = gain(d, hz);
  const friis = Math.max(1.0, eta * g) * Math.max(1.0, g);
  const cap = beamCap(d, hz);
  return [Math.max(1.0, Math.min(friis, cap)), cap < friis];
}

export function lift(d: Dishes, hz: number, mouth: Mouth): number {
  return liftOf(d, hz, aim(d, hz, mouth))[0];
}

export function pointEfficiency(d: Dishes): number {
  const u = (d.diameter_m / (4 * focalM(d))) ** 2;
  return Math.log1p(u) ** 2 / u;
}

export function airDbPerM(
  hz: number,
  celsius: number = AIR_C,
  humidity: number = AIR_HUMIDITY,
  kpa: number = AIR_KPA,
): number {
  if (!(hz >= 20 && hz <= 20000)) throw new Error("a sound is heard from 20 Hz to 20 kHz");
  if (!(celsius >= -20 && celsius <= 50) || !(humidity >= 10 && humidity <= 100) || !(kpa >= 50 && kpa <= 110)) {
    throw new Error("ISO 9613-1 holds from −20 to 50 °C and 10 to 100 % humidity, near sea level");
  }
  const t = celsius + 273.15;
  const t0 = 293.15;
  const t01 = 273.16;
  const pr = 101.325;
  const psat = pr * 10 ** (-6.8346 * (t01 / t) ** 1.261 + 4.6151);
  const h = (humidity * (psat / pr)) / (kpa / pr);
  const frO = (kpa / pr) * (24 + (4.04e4 * h * (0.02 + h)) / (0.391 + h));
  const frN = (kpa / pr) * (t / t0) ** -0.5 * (9 + 280 * h * Math.exp(-4.17 * ((t / t0) ** (-1 / 3) - 1)));
  const f2 = hz * hz;
  return (
    8.686 *
    f2 *
    (1.84e-11 * (kpa / pr) ** -1 * (t / t0) ** 0.5 +
      (t / t0) ** -2.5 *
        ((0.01275 * Math.exp(-2239.1 / t)) / (frO + f2 / frO) + (0.1068 * Math.exp(-3352.0 / t)) / (frN + f2 / frN)))
  );
}

export function heardGain(d: Dishes, hz: number): number {
  return (
    pointEfficiency(d) *
    ((Math.PI * d.diameter_m) / wavelengthM(hz)) ** 2 *
    aim(d, hz, { forward_m: 0, aside_m: EAR_OFF_M })
  );
}

function realLiftOf(d: Dishes, hz: number, eta: number): [number, boolean] {
  const ep = pointEfficiency(d);
  const ear = aim(d, hz, { forward_m: 0, aside_m: EAR_OFF_M });
  const g0 = ((Math.PI * d.diameter_m) / wavelengthM(hz)) ** 2;
  const both = Math.max(1.0, eta * ep * g0) * Math.max(1.0, ear * ep * g0);
  const cap = ((ep * 4 * Math.PI * d.distance_m) / wavelengthM(hz)) ** 2 * ear;
  return [Math.max(1.0, Math.min(both, cap)), cap < both];
}

export function realLift(d: Dishes, hz: number, mouth: Mouth): number {
  return realLiftOf(d, hz, aim(d, hz, mouth))[0];
}

export function openDb(levelDb: number, distanceM: number): number {
  if (distanceM <= 0) throw new Error("the ear is some way from the mouth");
  return levelDb - 20 * Math.log10(distanceM / REFERENCE_M);
}

export function sound(name: string): [number, number] {
  if (!(name in SOUNDS)) throw new Error(`no sound '${name}'`);
  return SOUNDS[name as SoundName];
}

// ── the rays ────────────────────────────────────────────────────────────────

function roots(a: number, b: number, c: number): number[] {
  if (a === 0) return b === 0 ? [] : [-c / b];
  const disc = b * b - 4 * a * c;
  if (disc < 0) return [];
  const s = Math.sqrt(disc);
  const q = b >= 0 ? -0.5 * (b + s) : -0.5 * (b - s);
  if (q === 0) return [0];
  const r1 = q / a;
  const r2 = c / q;
  return r1 <= r2 ? [r1, r2] : [r2, r1];
}

function hit(d: Dishes, a: number, b: number, c: number, py: number, uy: number): number {
  const r = radiusM(d);
  for (const t of roots(a, b, c)) {
    if (t > TOUCH * focalM(d) && Math.abs(py + t * uy) <= r) return t;
  }
  return Infinity;
}

/** The engine's `Ray`. */
export interface Ray {
  angle_rad: number;
  xs: number[];
  ys: number[];
  reflections: number;
  end: "ear" | "past" | "trapped";
  out: [number, number];
}

export function trace(d: Dishes, x: number, y: number, angleRad: number): Ray {
  const r = radiusM(d);
  if (!(Math.abs(y) < r && nearX(d, y) < x && x < farX(d, y))) throw new Error("a ray starts between the dishes");
  const f = focalM(d);
  const c4 = 1 / (4 * f);
  const dist = d.distance_m;
  let px = x;
  let py = y;
  let ux = Math.cos(angleRad);
  let uy = Math.sin(angleRad);
  const xs = [px];
  const ys = [py];
  let k = 0;
  let end: Ray["end"] = "trapped";
  while (k < MAX_REFLECTIONS) {
    const a = c4 * uy * uy;
    const tNear = hit(d, a, 2 * c4 * py * uy - ux, c4 * py * py - f - px, py, uy);
    const tFar = hit(d, a, 2 * c4 * py * uy + ux, c4 * py * py + px - dist - f, py, uy);
    if (!Number.isFinite(tNear) && !Number.isFinite(tFar)) {
      const stop = ux > 0 ? dist + f : -f;
      const tX = ux !== 0 ? (stop - px) / ux : Infinity;
      const tY = uy !== 0 ? (Math.sign(uy) * 2 * r - py) / uy : Infinity;
      const tOut = Math.min(tX, tY);
      xs.push(px + tOut * ux);
      ys.push(py + tOut * uy);
      end = "past";
      break;
    }
    const far = tFar < tNear;
    const t = far ? tFar : tNear;
    const hx = px + t * ux;
    const hy = py + t * uy;
    xs.push(hx);
    ys.push(hy);
    let ny = far ? 2 * c4 * hy : -2 * c4 * hy;
    const norm = Math.sqrt(1 + ny * ny);
    const nx = 1 / norm;
    ny = ny / norm;
    const dot = ux * nx + uy * ny;
    ux = ux - 2 * dot * nx;
    uy = uy - 2 * dot * ny;
    px = hx;
    py = hy;
    k += 1;
    if (far) {
      end = "ear";
      break;
    }
  }
  return { angle_rad: angleRad, xs, ys, reflections: k, end, out: [ux, uy] };
}

export function fanAngles(d: Dishes, mouth: Mouth, n: number): number[] {
  if (n < 1) throw new Error("a fan has a ray at least");
  const r = radiusM(d);
  const rim = rimX(d);
  const up = Math.atan2(r - mouth.aside_m, rim - mouth.forward_m);
  const down = Math.atan2(-r - mouth.aside_m, rim - mouth.forward_m) + 2 * Math.PI;
  return Array.from({ length: n }, (_, j) => up + ((down - up) * (j + 0.5)) / n);
}

export function fan(d: Dishes, mouth: Mouth, n: number): Ray[] {
  mouthOk(d, mouth);
  return fanAngles(d, mouth, n).map((a) => trace(d, mouth.forward_m, mouth.aside_m, a));
}

/** The engine's `Image`. */
export interface Image {
  x: number;
  y: number;
  spread_m: number;
  rays: number;
}

export function image(rays: Ray[]): Image | null {
  const chosen = rays.filter((r) => r.end === "ear");
  if (chosen.length < 2) return null;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  let bx = 0;
  let by = 0;
  for (const r of chosen) {
    const px = r.xs[r.xs.length - 1];
    const py = r.ys[r.ys.length - 1];
    const [ux, uy] = r.out;
    const a = 1 - ux * ux;
    const b = -ux * uy;
    const c = 1 - uy * uy;
    sxx += a;
    sxy += b;
    syy += c;
    bx += a * px + b * py;
    by += b * px + c * py;
  }
  const det = sxx * syy - sxy * sxy;
  if (det <= PARALLEL * chosen.length * chosen.length) return null;
  const ix = (syy * bx - sxy * by) / det;
  const iy = (sxx * by - sxy * bx) / det;
  let squares = 0;
  for (const r of chosen) {
    const px = r.xs[r.xs.length - 1];
    const py = r.ys[r.ys.length - 1];
    const [ux, uy] = r.out;
    const off = (ix - px) * uy - (iy - py) * ux;
    squares += off * off;
  }
  return { x: ix, y: iy, spread_m: Math.sqrt(squares / chosen.length), rays: chosen.length };
}

/** The engine's `Beam`. */
export interface Beam {
  y_m: number;
  tilt_rad: number;
}

export function beam(rays: Ray[], d: Dishes): Beam | null {
  const rim = rimX(d);
  let ys = 0;
  let tilts = 0;
  let count = 0;
  for (const r of rays) {
    if (r.reflections < 1 || r.xs.length < 3) continue;
    const x1 = r.xs[1];
    const y1 = r.ys[1];
    const dx = r.xs[2] - x1;
    const dy = r.ys[2] - y1;
    if (dx <= 0) continue;
    ys += y1 + ((rim - x1) * dy) / dx;
    tilts += Math.atan2(dy, dx);
    count += 1;
  }
  if (count === 0) return null;
  return { y_m: ys / count, tilt_rad: tilts / count };
}

/** The engine's `WhisperFigures`. */
export interface WhisperFigures {
  focal_m: number;
  wavelength_m: number;
  gain: number;
  gain_db: number;
  rayleigh_m: number;
  far_field_m: number;
  aim: number;
  aim_db: number;
  open_db: number;
  with_db: number;
  lift_db: number;
  capped: boolean;
  point_efficiency: number;
  ear_db: number;
  air_db: number;
  real_open_db: number;
  real_with_db: number;
  real_lift_db: number;
  real_capped: boolean;
  caught: number;
  image_dx_m: number | null;
  image_dy_m: number | null;
  spread_m: number | null;
}

export function figures(d: Dishes, name: string, mouth: Mouth): WhisperFigures {
  const [hz, level] = sound(name);
  const g = gain(d, hz);
  const eta = aim(d, hz, mouth);
  const [up, capped] = liftOf(d, hz, eta);
  const [real, realCapped] = realLiftOf(d, hz, eta);
  const heard = openDb(level, d.distance_m);
  const air = airDbPerM(hz) * d.distance_m;
  const rays = fan(d, mouth, IMAGE_RAYS);
  const img = image(rays);
  return {
    focal_m: focalM(d),
    wavelength_m: wavelengthM(hz),
    gain: g,
    gain_db: 10 * Math.log10(g),
    rayleigh_m: rayleighM(d, hz),
    far_field_m: farFieldM(d, hz),
    aim: eta,
    aim_db: 10 * Math.log10(Math.max(eta, AIM_FLOOR)),
    open_db: heard,
    with_db: heard + 10 * Math.log10(up),
    lift_db: 10 * Math.log10(up),
    capped,
    point_efficiency: pointEfficiency(d),
    ear_db: 10 * Math.log10(Math.max(aim(d, hz, { forward_m: 0, aside_m: EAR_OFF_M }), AIM_FLOOR)),
    air_db: air,
    real_open_db: heard - air,
    real_with_db: heard - air + 10 * Math.log10(real),
    real_lift_db: 10 * Math.log10(real),
    real_capped: realCapped,
    caught: rays.filter((r) => r.end === "ear").length / IMAGE_RAYS,
    image_dx_m: img ? img.x - d.distance_m : null,
    image_dy_m: img ? img.y : null,
    spread_m: img ? img.spread_m : null,
  };
}

/**
 * The terrella's engine in the browser (`domain/experiments/terrella.py`):
 * electrons from a stream on the left flown through the field of the magnet in
 * the globe by Boris's rotation, step for step as the engine flies them, until
 * they strike the globe or fly off; Störmer's length and latitude, the figures.
 *
 * Held to the engine by `simulate.test.ts`, to the last bit where it can be: an
 * electron's path is chaotic, so the step uses only sums, products, quotients
 * and square roots in the engine's order (the tilt's cosine and sine by their
 * series, as V8's and glibc's `cos` differ in the last bit), and Mulberry32 on
 * 32-bit integers. The hot loop keeps its state in plain numbers and the field
 * written out, as the page flies a thousand electrons a second.
 *
 * Only what the page uses is ported: it sends its stream electron by electron
 * through `launch` and `fly` and keeps the lowest strike itself, so the
 * engine's `field`, `stormer_integral`, `electron`, `stream` and
 * `lowest_latitude_deg` have no port (the test rebuilds the stream from
 * `launch` and `fly`, which hold the field to the bit along every path).
 */

import { degrees } from "./python";

export const ELEMENTARY_CHARGE_C = 1.602176634e-19;
export const ELECTRON_MASS_KG = 9.1093837139e-31;
export const LIGHT_M_S = 299792458.0;
export const MU0_OVER_4PI = 1e-7;
export const REST_EV = (ELECTRON_MASS_KG * LIGHT_M_S * LIGHT_M_S) / ELEMENTARY_CHARGE_C;

export const GLOBE_RADIUS_M = 0.05;
export const MIN_FIELD_T = 0.005;
export const MAX_FIELD_T = 0.06;
export const MIN_ENERGY_EV = 250.0;
export const MAX_ENERGY_EV = 5000.0;
export const MOST_TILT_DEG = 60.0;

export const LAUNCH_X = 16.0;
export const WINDOW_EDGE = 1.5;
export const WINDOW_NEAR = 0.5;
export const WINDOW_FAR = 2.0;
export const WINDOW_HIGH = 1.0;
export const SPREAD = 0.1;
export const TURN = 0.1;
export const REACH = 0.02;
export const ESCAPE = 32.0;
export const MOST_STEPS = 6000;
export const SEED = 1;

const SERIES_TERMS = 24;

export type Kind = "hit" | "escaped" | "caught";
export type Vec = [number, number, number];

/** The engine's `Terrella`: the field at the globe's equator, T; the
 *  electrons' energy, eV; the magnet's tilt towards the stream, °. */
export interface Terrella {
  field_t: number;
  energy_ev: number;
  tilt_deg: number;
}

/** What a flight needs, in globe radii and the equator's field. */
export interface Frame {
  kappa: number;
  mx: number;
  mz: number;
  stormer: number;
}

export interface Flight {
  kind: Kind;
  steps: number;
  length: number;
  strike: Vec | null;
  direction: Vec;
  path: Vec[];
}

export interface TerrellaFigures {
  momentum: number;
  speed_m_s: number;
  gamma: number;
  gyroradius_m: number;
  pole_gyroradius_m: number;
  kappa: number;
  moment_a_m2: number;
  stormer_m: number;
  equator_boundary_m: number;
  stormer_latitude_deg: number;
}

/** The cosine and sine of `|angle| ≤ π/2` by their series, as the engine sums them. */
export function cosSin(angle: number): [number, number] {
  if (Math.abs(angle) > Math.PI / 2) throw new Error("the series is summed for angles up to a right angle");
  const x2 = angle * angle;
  let cTerm = 1.0;
  let sTerm = angle;
  let c = 1.0;
  let s = angle;
  for (let k = 1; k < SERIES_TERMS; k++) {
    cTerm = (-cTerm * x2) / ((2 * k - 1) * (2 * k));
    sTerm = (-sTerm * x2) / (2 * k * (2 * k + 1));
    c += cTerm;
    s += sTerm;
  }
  return [c, s];
}

export function momentum(energyEv: number): number {
  const total = energyEv * energyEv + 2 * energyEv * REST_EV;
  return (Math.sqrt(total) * ELEMENTARY_CHARGE_C) / LIGHT_M_S;
}

export const lorentz = (energyEv: number) => 1 + energyEv / REST_EV;

export const speedMS = (energyEv: number) => momentum(energyEv) / (lorentz(energyEv) * ELECTRON_MASS_KG);

export function gyroradiusM(energyEv: number, fieldT: number): number {
  if (fieldT <= 0) throw new Error("a gyroradius needs a field");
  return momentum(energyEv) / (ELEMENTARY_CHARGE_C * fieldT);
}

export const momentAM2 = (fieldT: number) => (fieldT * GLOBE_RADIUS_M * GLOBE_RADIUS_M * GLOBE_RADIUS_M) / MU0_OVER_4PI;

export const kappa = (t: Terrella) => GLOBE_RADIUS_M / gyroradiusM(t.energy_ev, t.field_t);

export const stormerLengthM = (t: Terrella) => GLOBE_RADIUS_M * Math.sqrt(kappa(t));

export function frame(t: Terrella): Frame {
  const k = kappa(t);
  const [c, s] = cosSin((t.tilt_deg * Math.PI) / 180);
  return { kappa: k, mx: -s, mz: c, stormer: Math.sqrt(k) };
}

const boundary = (c: number) => (c * c) / (1 + Math.sqrt(1 + c * c * c));

/** The cosine of the lowest latitude Störmer opens at `ratio` Störmer lengths out. */
export function stormerCosine(ratio: number): number {
  if (ratio <= 0) throw new Error("a distance from the centre is more than nothing");
  if (ratio >= boundary(1.0)) return 1.0;
  let lo = 0.0;
  let hi = 1.0;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    if (boundary(mid) < ratio) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export const stormerLatitudeDeg = (t: Terrella) => degrees(Math.acos(stormerCosine(1 / frame(t).stormer)));

/** Mulberry32 from `seed`, as the engine's `uniforms`. */
export function uniforms(seed: number): () => number {
  if (!(Number.isInteger(seed) && 0 <= seed && seed <= 0xffffffff))
    throw new Error("a seed is a whole number from 0 to 2³² − 1");
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function window(f: Frame): Vec {
  const c = f.stormer;
  return [-(WINDOW_EDGE + WINDOW_NEAR * c), WINDOW_EDGE + WINDOW_FAR * c, WINDOW_EDGE + WINDOW_HIGH * c];
}

/** Electron `n` of the stream `seed`: where it starts and its direction. */
export function launch(f: Frame, seed: number, n: number): [Vec, Vec] {
  if (n < 0) throw new Error("electrons are counted from naught");
  const draw = uniforms((seed + n) >>> 0);
  const [near, far, high] = window(f);
  const y = near + (far - near) * draw();
  const z = high * (2 * draw() - 1);
  let a = 0;
  let b = 0;
  for (;;) {
    a = 2 * draw() - 1;
    b = 2 * draw() - 1;
    if (a * a + b * b <= 1) break;
  }
  a *= SPREAD;
  b *= SPREAD;
  const norm = Math.sqrt(1 + a * a + b * b);
  return [
    [-LAUNCH_X, y, z],
    [1 / norm, a / norm, b / norm],
  ];
}

/**
 * One electron until it strikes, escapes or has flown `MOST_STEPS` steps: the
 * engine's `fly`, its `_turned` and `_entry` written out in plain numbers.
 * With `keep`, every `keep`-th position and the last.
 */
export function fly(f: Frame, start: Vec, direction: Vec, keep = 0): Flight {
  const { kappa: k, mx, mz } = f;
  let [x, y, z] = start;
  let [ux, uy, uz] = direction;
  let last = 0.0;
  let length = 0.0;
  const path: Vec[] = keep ? [[x, y, z]] : [];
  for (let step = 1; step <= MOST_STEPS; step++) {
    const r2 = x * x + y * y + z * z;
    const root = Math.sqrt(r2);
    const r3 = r2 * root;
    const md = (3 * (mx * x + mz * z)) / (r3 * r2);
    const bx = md * x - mx / r3;
    const by = md * y;
    const bz = md * z - mz / r3;
    const h = Math.min(TURN / (k * Math.sqrt(bx * bx + by * by + bz * bz)), REACH * root);
    const g = (-k * (last + h)) / 4;
    const tx = g * bx;
    const ty = g * by;
    const tz = g * bz;
    const px = ux + (uy * tz - uz * ty);
    const py = uy + (uz * tx - ux * tz);
    const pz = uz + (ux * ty - uy * tx);
    const kk = 2 / (1 + tx * tx + ty * ty + tz * tz);
    const sx = kk * tx;
    const sy = kk * ty;
    const sz = kk * tz;
    const nx = ux + (py * sz - pz * sy);
    const ny = uy + (pz * sx - px * sz);
    const nz = uz + (px * sy - py * sx);
    ux = nx;
    uy = ny;
    uz = nz;
    const qx = x + h * ux;
    const qy = y + h * uy;
    const qz = z + h * uz;
    last = h;
    if (qx * qx + qy * qy + qz * qz <= 1) {
      const xu = x * ux + y * uy + z * uz;
      const s = -xu - Math.sqrt(xu * xu - (x * x + y * y + z * z) + 1);
      const hit: Vec = [x + s * ux, y + s * uy, z + s * uz];
      const dx = hit[0] - x;
      const dy = hit[1] - y;
      const dz = hit[2] - z;
      length += Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (keep) path.push(hit);
      return { kind: "hit", steps: step, length, strike: hit, direction: [ux, uy, uz], path };
    }
    x = qx;
    y = qy;
    z = qz;
    length += h;
    if (keep && step % keep === 0) path.push([x, y, z]);
    if (x * x + y * y + z * z > ESCAPE * ESCAPE && x * ux + y * uy + z * uz > 0)
      return {
        kind: "escaped",
        steps: step,
        length,
        strike: null,
        direction: [ux, uy, uz],
        path: closed(path, [x, y, z], keep, step),
      };
  }
  return {
    kind: "caught",
    steps: MOST_STEPS,
    length,
    strike: null,
    direction: [ux, uy, uz],
    path: closed(path, [x, y, z], keep, MOST_STEPS),
  };
}

function closed(path: Vec[], p: Vec, keep: number, step: number): Vec[] {
  if (keep && step % keep !== 0) path.push(p);
  return path;
}

/** A strike's magnetic latitude, °, north of the magnet's equator positive. */
export function latitudeDeg(f: Frame, strike: Vec): number {
  return degrees(Math.asin(Math.max(-1.0, Math.min(1.0, f.mx * strike[0] + f.mz * strike[2]))));
}

export function figures(t: Terrella): TerrellaFigures {
  const rg = gyroradiusM(t.energy_ev, t.field_t);
  const cSt = stormerLengthM(t);
  return {
    momentum: momentum(t.energy_ev),
    speed_m_s: speedMS(t.energy_ev),
    gamma: lorentz(t.energy_ev),
    gyroradius_m: rg,
    pole_gyroradius_m: rg / 2,
    kappa: kappa(t),
    moment_a_m2: momentAM2(t.field_t),
    stormer_m: cSt,
    equator_boundary_m: cSt * boundary(1.0),
    stormer_latitude_deg: stormerLatitudeDeg(t),
  };
}

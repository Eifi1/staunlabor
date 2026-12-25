/**
 * The stone that skips over water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/stone_skipping.py` — the wet part of the disc, one touch by the fourth-order
 * Runge-Kutta loop, the whole throw, how many touches the spin holds the tilt for, the skips and the least speed over
 * the tilt, the speed that carries the weight and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the throw's sliders, and the flight and the chart follow at once. Not ported: the page's
 * throw, which the page takes from the defaults. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const WATER_KG_M3 = 1000.0;
export const DENSER = 2.7;
export const PRESSURE = 1.4;
export const SLOWEST_M_S = 1.0;
export const FLATTEST_DEG = 2.0;
export const STEEPEST_DEG = 80.0;
export const LEAST_TILT_DEG = 2.0;
export const MOST_TILT_DEG = 70.0;
export const SMALLEST_M = 0.03;
export const LARGEST_M = 0.12;
export const THINNEST_M = 0.002;
export const THICKEST_M = 0.015;
export const MOST_SPIN_HZ = 20.0;
export const STEPS_A_RADIUS = 20;
export const KEEP = 5;
export const GLIDE_S = 0.3;
export const HALVINGS = 24;
export const SEARCH_M_S = 40.0;
export const MEASURED: readonly (readonly [number, number])[] = [
  [4, 5],
  [5, 3.5],
  [10, 3],
  [20, 2.6],
  [24, 2.6],
  [36, 3],
  [42, 3.6],
  [52, 5],
];
export const MEASURED_DOWN_DEG = 20.0;

/** The engine's `Throw`: at the first touch the speed, the way down and the tilt; the disc's size and its spin. */
export interface Throw {
  speed_m_s: number;
  down_deg: number;
  tilt_deg: number;
  diameter_m: number;
  thickness_m: number;
  spin_hz: number;
}

/** A moment of a touch: seconds, metres on, metres above the water, the water's force over the weight. */
type Point = readonly [t: number, x: number, z: number, load: number];

/** The engine's `Touch`. */
export interface Touch {
  at_m: number;
  at_s: number;
  forward_m_s: number;
  down_m_s: number;
  out: boolean;
  lasts_s: number;
  covers_m: number;
  forward_out_m_s: number;
  up_m_s: number;
  load: number;
  points: Point[];
}

/** The engine's `Flight`: its touches and how the last one ends. */
export interface Flight {
  touches: Touch[];
  ending: "sinks" | "topples";
}

/** The engine's `StoneskipFigures`. */
export interface StoneskipFigures {
  skips: number;
  ending: Flight["ending"];
  way_m: number;
  first_hop_m: number | null;
  first_touch_s: number | null;
  load: number | null;
  lost_m_s: number | null;
  last_m_s: number;
  least_m_s: number | null;
  carry_m_s: number;
  held_touches: number;
  mass_kg: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(thrown: Throw): void {
  const bounds: [number, number, number, string, string][] = [
    [thrown.speed_m_s, SLOWEST_M_S, SEARCH_M_S, "flies at", "m/s"],
    [thrown.down_deg, FLATTEST_DEG, STEEPEST_DEG, "comes down at", "degrees"],
    [thrown.tilt_deg, LEAST_TILT_DEG, MOST_TILT_DEG, "is tilted by", "degrees"],
    [thrown.diameter_m, SMALLEST_M, LARGEST_M, "is", "m across"],
    [thrown.thickness_m, THINNEST_M, THICKEST_M, "is", "m thick"],
    [thrown.spin_hz, 0, MOST_SPIN_HZ, "turns", "times a second"],
  ];
  for (const [value, low, high, does, unit] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`the stone ${does} ${low} to ${high} ${unit}`);
  }
}

function massKg(thrown: Throw): number {
  return DENSER * WATER_KG_M3 * Math.PI * (thrown.diameter_m / 2) ** 2 * thrown.thickness_m;
}

function wetM2(thrown: Throw, depthM: number): number {
  const radius = thrown.diameter_m / 2;
  const way = depthM / Math.sin(radians(thrown.tilt_deg)) / radius;
  if (way <= 0) return 0;
  if (way >= 2) return Math.PI * radius ** 2;
  const rest = 1 - way;
  return radius ** 2 * (Math.acos(rest) - rest * Math.sqrt(1 - rest * rest));
}

function touchOf(
  thrown: Throw,
  forward: number,
  down: number,
  at: readonly [number, number],
  toTheEnd: boolean,
): Touch {
  const s = Math.sin(radians(thrown.tilt_deg));
  const c = Math.cos(radians(thrown.tilt_deg));
  const mass = massKg(thrown);
  const step = thrown.diameter_m / 2 / (STEPS_A_RADIUS * thrown.speed_m_s);
  // Along the face (forwards and up), and across it (up and back).
  const along = forward * c - down * s;
  const height = (t: number, way: number) => (along * t - (G * s * t * t) / 2) * s + way * c;
  const push = (z: number, w: number) => (w < 0 ? (PRESSURE * WATER_KG_M3 * wetM2(thrown, -z) * w * w) / 2 / mass : 0);
  const rate = (t: number, way: number, w: number) => push(height(t, way), w) - G * c;

  let n = 0;
  let t = 0;
  let way = 0;
  let w = -down * c - forward * s;
  let z = 0;
  let up = -down;
  let load = 0;
  const points: Point[] = [[0, 0, 0, 0]];
  let out = false;
  let turned = false;
  let done = false;
  while (!done) {
    const a1 = rate(t, way, w);
    const w2 = w + (step / 2) * a1;
    const a2 = rate(t + step / 2, way + (step / 2) * w, w2);
    const w3 = w + (step / 2) * a2;
    const a3 = rate(t + step / 2, way + (step / 2) * w2, w3);
    const w4 = w + step * a3;
    const a4 = rate(t + step, way + step * w3, w4);
    n += 1;
    let now = n * step;
    let wayNow = way + (step / 6) * (w + 2 * w2 + 2 * w3 + w4);
    let wNow = w + (step / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    let zNow = height(now, wayNow);
    let upNow = (along - G * s * now) * s + wNow * c;
    if (zNow >= 0) {
      // Out of the water within this step: when, straight between the two.
      const part = n > 1 ? z / (z - zNow) : 1;
      now = t + part * step;
      wayNow = way + part * (wayNow - way);
      wNow = w + part * (wNow - w);
      zNow = 0;
      upNow = (along - G * s * now) * s + wNow * c;
      out = true;
      done = true;
    } else if (-zNow >= thrown.diameter_m) {
      done = true;
    } else if (up > 0 && upNow <= 0) {
      turned = true;
    }
    done = done || (turned && (now >= GLIDE_S || !toTheEnd));
    t = now;
    way = wayNow;
    w = wNow;
    z = zNow;
    up = upNow;
    const force = push(z, w) / G;
    load = Math.max(load, force);
    if (done || n % KEEP === 0) points.push([t, (along * t - (G * s * t * t) / 2) * c - way * s, z, force]);
  }
  return {
    at_m: at[0],
    at_s: at[1],
    forward_m_s: forward,
    down_m_s: down,
    out,
    lasts_s: t,
    covers_m: points[points.length - 1][1],
    forward_out_m_s: (along - G * s * t) * c - w * s,
    up_m_s: up,
    load,
    points,
  };
}

function spinLimit(thrown: Throw): number {
  return ((thrown.diameter_m / 2) * (2 * Math.PI * thrown.spin_hz) ** 2) / G;
}

export function follow(thrown: Throw): Flight {
  checkThrow(thrown);
  let forward = thrown.speed_m_s * Math.cos(radians(thrown.down_deg));
  let down = thrown.speed_m_s * Math.sin(radians(thrown.down_deg));
  let at: readonly [number, number] = [0, 0];
  const touches: Touch[] = [];
  const held = Math.floor(spinLimit(thrown));
  while (touches.length < held) {
    const touch = touchOf(thrown, forward, down, at, true);
    touches.push(touch);
    if (!touch.out) return { touches, ending: "sinks" };
    forward = touch.forward_out_m_s;
    down = touch.up_m_s;
    const air = (2 * down) / G;
    at = [at[0] + touch.covers_m + forward * air, at[1] + touch.lasts_s + air];
  }
  touches.push({
    at_m: at[0],
    at_s: at[1],
    forward_m_s: forward,
    down_m_s: down,
    out: false,
    lasts_s: 0,
    covers_m: 0,
    forward_out_m_s: forward,
    up_m_s: -down,
    load: 0,
    points: [[0, 0, 0, 0]],
  });
  return { touches, ending: "topples" };
}

function skipsOf(thrown: Throw): number {
  checkThrow(thrown);
  let forward = thrown.speed_m_s * Math.cos(radians(thrown.down_deg));
  let down = thrown.speed_m_s * Math.sin(radians(thrown.down_deg));
  const held = Math.floor(spinLimit(thrown));
  for (let count = 0; count < held; count += 1) {
    const touch = touchOf(thrown, forward, down, [0, 0], false);
    if (!touch.out) return count;
    forward = touch.forward_out_m_s;
    down = touch.up_m_s;
  }
  return held;
}

export function skipsByTilt(thrown: Throw, tiltsDeg: readonly number[]): number[] {
  return tiltsDeg.map((tilt_deg) => skipsOf({ ...thrown, tilt_deg }));
}

function once(thrown: Throw, speed: number): boolean {
  const angle = radians(thrown.down_deg);
  const faster = { ...thrown, speed_m_s: speed };
  return touchOf(faster, speed * Math.cos(angle), speed * Math.sin(angle), [0, 0], false).out;
}

function leastSpeedMS(thrown: Throw): number | null {
  let low = SLOWEST_M_S;
  let high = SEARCH_M_S;
  if (!once(thrown, high)) return null;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (once(thrown, middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** The engine's `Valley`: the least speed at each tilt, beside the experiment's. */
interface Valley {
  least_m_s: (number | null)[];
  measured: readonly (readonly [number, number])[];
}

export function valley(thrown: Throw, tiltsDeg: readonly number[]): Valley {
  const asMeasured = { ...thrown, down_deg: MEASURED_DOWN_DEG };
  return { least_m_s: tiltsDeg.map((tilt_deg) => leastSpeedMS({ ...asMeasured, tilt_deg })), measured: MEASURED };
}

function carrySpeedMS(thrown: Throw): number {
  const s = Math.sin(radians(thrown.tilt_deg));
  const c = Math.cos(radians(thrown.tilt_deg));
  const face = Math.PI * (thrown.diameter_m / 2) ** 2;
  return Math.sqrt((2 * massKg(thrown) * G) / (PRESSURE * WATER_KG_M3 * face * s * s * c));
}

export function figures(thrown: Throw, flight: Flight): StoneskipFigures {
  const first = flight.touches[0];
  const last = flight.touches[flight.touches.length - 1];
  return {
    skips: flight.touches.length - 1,
    ending: flight.ending,
    way_m: last.at_m,
    first_hop_m: first.out ? (2 * first.forward_out_m_s * first.up_m_s) / G : null,
    first_touch_s: first.out ? first.lasts_s : null,
    load: first.lasts_s > 0 ? first.load : null,
    lost_m_s: first.out ? first.forward_m_s - first.forward_out_m_s : null,
    last_m_s: last.forward_m_s,
    least_m_s: leastSpeedMS(thrown),
    carry_m_s: carrySpeedMS(thrown),
    held_touches: spinLimit(thrown),
    mass_kg: massKg(thrown),
  };
}

/**
 * Hydrogen's whisper, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/hyperfine_21cm.py` — the
 * galaxy's arms and its gas, how fast the gas on a ring goes away from us, what a telescope receives in one direction, and the
 * places a speed can come from — held to it by `simulate.test.ts`.
 *
 * Why here: the telescope turns under the hand. The page's start comes with the defaults. A change to the model is made in Python
 * first.
 */

const LINE_MHZ = 1420.405751768;
const LIGHT_KMS = 299792.458;
export const SUN_KPC = 8.15;
export const MEASURED_KMS = 236;
export const INNER_KPC = 3;
const OUTER_KPC = 25;
const ATOMS_CM3 = 0.9;
const FALL_KPC = 3.15;
const LEVEL_KPC = 7;
const GAP_SHARE = 0.2;
const ARM_SHARE = 2.7;
export const WIDTH_KPC = 0.336;
export const WIDTH_GROWS = 0.036;
const JOSTLE_KMS = 9.2;
export const SPIN_K = 250;
const COLUMN = 1.823e18;
const KPC_CM = 3.0856775814913673e21;
const DUST_MAG = 1.8;
export const LONGITUDE_DEG: readonly [number, number] = [0, 360];
export const SPEED_KMS: readonly [number, number] = [-220, 220];
export const ROTATION_KMS: readonly [number, number] = [0, 300];
const STEP_KPC = 0.05;
export const STEP_KMS = 2;
const TOUCH_KPC = 0.1;
const ROUNDING = 1e-9;

export type ArmKey = "norma" | "scutum" | "sagittarius" | "local" | "perseus" | "outer";

/** The engine's `Arm`: where a spiral arm bends, its slopes, the stretch drawn and the stretch measured. */
export interface Arm {
  key: ArmKey;
  bend_deg: number;
  bend_kpc: number;
  slope_before: number;
  slope_after: number;
  drawn: readonly [number, number];
  measured: readonly [number, number];
  far_bend_deg: number | null;
  far_slope: number;
}

const arm = (
  key: ArmKey,
  [bend_deg, bend_kpc]: readonly [number, number],
  [slope_before, slope_after]: readonly [number, number],
  drawn: readonly [number, number],
  measured: readonly [number, number],
  [far_bend_deg, far_slope]: readonly [number | null, number] = [null, 0],
): Arm => ({ key, bend_deg, bend_kpc, slope_before, slope_after, drawn, measured, far_bend_deg, far_slope });

/** Reid and others 2019, table 2 and section 3.2; the stretches drawn are the page's. */
export const ARMS: readonly Arm[] = [
  arm("norma", [18, 4.46], [-1, 19.5], [-40, 54], [5, 54]),
  arm("scutum", [23, 4.91], [14.1, 12.1], [-270, 104], [0, 104]),
  arm("sagittarius", [24, 6.04], [17.1, 1], [-180, 97], [2, 97], [-33, 10]),
  arm("local", [9, 8.26], [11.4, 11.4], [-8, 34], [-8, 34]),
  arm("perseus", [40, 8.87], [10.3, 8.7], [-180, 270], [-23, 115]),
  arm("outer", [18, 12.24], [3, 9.4], [-60, 320], [-16, 71]),
];

/** The engine's `Setup`: the telescope's direction, the speed looked at and the galaxy's rotation. */
export interface Setup {
  longitude: number;
  speed: number;
  rotation: number;
}

/** The engine's `Crossing`: an arm on the line of sight. */
export interface Crossing {
  arm: ArmKey;
  distance: number;
  speed: number;
}

/** The engine's `Figures`. */
export interface HydrogenlineFigures {
  mhz: number;
  brightness_k: number;
  tells: boolean;
  ring_kpc: number | null;
  places_kpc: number[];
  crossings: Crossing[];
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The same refusals as the engine's `Setup`. */
function check({ longitude, speed, rotation }: Setup): void {
  const inside = (value: number, [lowest, highest]: readonly [number, number]) => value >= lowest && value <= highest;
  if (!inside(longitude, LONGITUDE_DEG)) throw new Error("the direction is 0 to 360 degrees");
  if (!inside(speed, SPEED_KMS)) throw new Error("the speed is -220 to 220 km/s");
  if (!inside(rotation, ROTATION_KMS)) throw new Error("the rotation is 0 to 300 km/s");
}

/** How far from the centre a place on the line of sight is, kpc. */
export function radiusAt(distance: number, longitude: number): number {
  const along = 2 * distance * SUN_KPC * Math.cos(radians(longitude));
  return Math.sqrt(Math.max(0, distance ** 2 + SUN_KPC ** 2 - along));
}

/** The angle round the centre of a place on the line of sight, degrees from the Sun's side. */
function angleAt(distance: number, longitude: number): number {
  const turn = radians(longitude);
  return (Math.atan2(distance * Math.sin(turn), SUN_KPC - distance * Math.cos(turn)) * 180) / Math.PI;
}

/** How fast gas on a ring goes away from us along the line of sight, km/s. */
export function speedAt(radius: number, longitude: number, rotation: number): number {
  return rotation * Math.sin(radians(longitude)) * (SUN_KPC / radius - 1);
}

/** How far from the centre an arm's middle is at an angle, kpc. */
export function armRadius(of: Arm, angle: number): number {
  let slope = angle > of.bend_deg ? of.slope_after : of.slope_before;
  let fromDeg = of.bend_deg;
  let fromKpc = of.bend_kpc;
  if (of.far_bend_deg !== null && angle < of.far_bend_deg) {
    fromKpc *= Math.exp(-radians(of.far_bend_deg - fromDeg) * Math.tan(radians(slope)));
    fromDeg = of.far_bend_deg;
    slope = of.far_slope;
  }
  return fromKpc * Math.exp(-radians(angle - fromDeg) * Math.tan(radians(slope)));
}

/** The turns of all arms that pass an angle: which, and how far from the centre, kpc. */
function turns(angle: number): { key: string; arm: ArmKey; middle: number }[] {
  return ARMS.flatMap((of) =>
    [-1, 0, 1].flatMap((turn) => {
      const there = angle + 360 * turn;
      if (there < of.drawn[0] || there > of.drawn[1]) return [];
      return [{ key: `${of.key} ${turn}`, arm: of.key, middle: armRadius(of, there) }];
    }),
  );
}

/** Hydrogen atoms in a cubic centimetre at a place in the galaxy's plane. */
function density(radius: number, angle: number): number {
  if (radius < INNER_KPC || radius > OUTER_KPC) return 0;
  const mean = ATOMS_CM3 * Math.exp(-(Math.max(radius, LEVEL_KPC) - SUN_KPC) / FALL_KPC);
  const width = WIDTH_KPC + WIDTH_GROWS * (radius - SUN_KPC);
  const nearest = turns(angle).reduce((least, { middle }) => Math.min(least, Math.abs(radius - middle)), Infinity);
  return mean * (GAP_SHARE + ARM_SHARE * Math.exp(-((nearest / width) ** 2) / 2));
}

/** The places along the line of sight, a step apart, to the disc's edge. */
function sight(longitude: number): { distance: number; radius: number; angle: number }[] {
  const count = Math.trunc((SUN_KPC + OUTER_KPC) / STEP_KPC);
  return Array.from({ length: count }, (_, k) => {
    const distance = (k + 0.5) * STEP_KPC;
    return { distance, radius: radiusAt(distance, longitude), angle: angleAt(distance, longitude) };
  }).filter(({ radius }) => radius <= OUTER_KPC);
}

/** The brightness, K, at every `STEP_KMS` from the lowest speed to the highest. */
export function spectrum(longitude: number, rotation: number): number[] {
  const [first, last] = SPEED_KMS;
  const depth = Array.from({ length: Math.round((last - first) / STEP_KMS) + 1 }, () => 0);
  const peak = (STEP_KPC * KPC_CM) / (COLUMN * SPIN_K * Math.sqrt(2 * Math.PI) * JOSTLE_KMS);
  for (const { radius, angle } of sight(longitude)) {
    const atoms = density(radius, angle);
    if (atoms === 0) continue;
    const middle = speedAt(radius, longitude, rotation);
    for (let k = 0; k < depth.length; k++) {
      const off = (first + k * STEP_KMS - middle) / JOSTLE_KMS;
      if (Math.abs(off) < 5) depth[k] += atoms * peak * Math.exp((-off * off) / 2);
    }
  }
  return depth.map((tau) => SPIN_K * (1 - Math.exp(-tau)));
}

/** Where the line of sight runs through the arms' middles, the nearest first. */
export function crossings(longitude: number, rotation: number): Crossing[] {
  const found: Crossing[] = [];
  let before = new Map<string, { distance: number; off: number }>();
  for (const { distance, radius, angle } of sight(longitude)) {
    const now = new Map<string, { distance: number; off: number }>();
    for (const { key, arm: of, middle } of turns(angle)) {
      const off = radius - middle;
      now.set(key, { distance, off });
      const was = before.get(key);
      if (!was || was.off * off > 0) continue;
      const at = was.distance + ((distance - was.distance) * was.off) / (was.off - off);
      found.push({ arm: of, distance: at, speed: speedAt(radiusAt(at, longitude), longitude, rotation) });
    }
    before = now;
  }
  return found.sort((a, b) => a.distance - b.distance);
}

/** The ring whose gas has the speed looked at, kpc, and where the line of sight cuts it, kpc from us. */
export function places({ longitude, speed, rotation }: Setup): [number | null, number[]] {
  const turn = radians(longitude);
  const along = rotation * Math.sin(turn);
  if (Math.abs(along) < JOSTLE_KMS || speed / along <= -1) return [null, []];
  const ring = (SUN_KPC * along) / (speed + along);
  const aside = ring ** 2 - (SUN_KPC * Math.sin(turn)) ** 2;
  if (ring < INNER_KPC || ring > OUTER_KPC || aside < -ROUNDING) return [null, []];
  const middle = SUN_KPC * Math.cos(turn);
  const half = Math.sqrt(Math.max(0, aside));
  const both = 2 * half < TOUCH_KPC ? [middle] : [middle - half, middle + half];
  const cuts = both.filter((distance) => distance > -ROUNDING).map((distance) => Math.max(0, distance));
  return cuts.length > 0 ? [ring, cuts] : [null, []];
}

/** The share of visible light that dust lets through over a distance, kpc. */
export function lightLeft(distance: number): number {
  return 10 ** (-0.4 * DUST_MAG * distance);
}

export function figures(setup: Setup): HydrogenlineFigures {
  check(setup);
  const { longitude, speed, rotation } = setup;
  const [ring, cuts] = places(setup);
  const received = spectrum(longitude, rotation);
  const at = (speed - SPEED_KMS[0]) / STEP_KMS;
  const low = Math.min(Math.trunc(at), received.length - 2);
  return {
    mhz: LINE_MHZ * (1 - speed / LIGHT_KMS),
    brightness_k: received[low] + (at - low) * (received[low + 1] - received[low]),
    tells: Math.abs(rotation * Math.sin(radians(longitude))) >= JOSTLE_KMS,
    ring_kpc: ring,
    places_kpc: cuts,
    crossings: crossings(longitude, rotation),
  };
}

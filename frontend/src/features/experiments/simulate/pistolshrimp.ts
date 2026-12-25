/**
 * The shrimp with the bang, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/cavitation_shrimp.py` — the pressure in the jet, the bubble's radius by the
 * Rayleigh–Plesset equation with the fourth-order Runge–Kutta loop, the sound it gives, the page's figures, the measured
 * bang beside a ship and the course of Rayleigh's collapse — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the jet's sliders, and the film and the charts follow at once. Not ported: the page's snap,
 * which the page takes from the defaults. A change to the model is made in Python first.
 */

export const RHO = 1000;
export const SOUND_M_S = 1480;
export const NU = 1e-6;
export const TENSION = 0.0728;
export const G0 = 9.80665;
export const SURFACE_PA = 1e5;
export const VAPOUR_PA = 2e3;
export const NUCLEUS_M = 1e-5;
export const KAPPA = 1.4;
export const NEAR_M = 0.04;
export const SNAP_PA = 80_000;
export const SHIP_DB = 188;
export const AIR_DB = 61.5;
export const RAYLEIGH = 0.9146813565;
export const SPEEDS_M_S: readonly [number, number] = [5, 30];
export const WIDTHS_US: readonly [number, number] = [100, 500];
export const DEPTHS_M: readonly [number, number] = [0, 50];
export const BEFORE = 1.5;
export const LEAST_SHARE = 0.05;
export const STEP_SHARE = 0.01;
export const SWING_SHARE = 0.06;
export const STEPS = 200;
export const KEPT = 110;
export const CHANGED = 0.05;
export const SMALL = 20;
export const SLICES = 400;

/** The engine's `Snap`: the jet's speed, the width of the pressure drop, the depth. */
export interface Snap {
  speed_m_s: number;
  width_us: number;
  depth_m: number;
}

/** The engine's `Moment`: from the drop's deepest point, the pressure in the jet, the bubble and the sound at 4 cm. */
export interface Moment {
  t_s: number;
  jet_pa: number;
  radius_m: number;
  wall_m_s: number;
  sound_pa: number;
}

/** The engine's `Figures`. */
export interface PistolshrimpFigures {
  drop_pa: number;
  around_pa: number;
  lowest_pa: number;
  deepest_m: number | null;
  ending: "none" | "gentle" | "bang";
  largest_m: number | null;
  lasts_s: number | null;
  fall_s: number | null;
  rayleigh_s: number | null;
  half_s: number | null;
  wall_m_s: number | null;
  energy_j: number | null;
  ship_s: number | null;
}

/** The engine's `Loudness`. */
export interface Loudness {
  near_db: number;
  metre_db: number;
  air_db: number;
  metre_pa: number;
  ship_pa: number;
  ship_w: number;
}

const within = (value: number, [lowest, highest]: readonly [number, number]) => value >= lowest && value <= highest;

/** The engine's `Snap.__post_init__`: the same bounds, the same refusals. */
function checkSnap(snap: Snap): void {
  if (!within(snap.speed_m_s, SPEEDS_M_S)) throw new Error("the jet has 5 to 30 m/s");
  if (!within(snap.width_us, WIDTHS_US)) throw new Error("the pressure drop lasts 100 to 500 µs");
  if (!within(snap.depth_m, DEPTHS_M)) throw new Error("the shrimp sits 0 to 50 m deep");
}

const aroundPa = (snap: Snap) => SURFACE_PA + RHO * G0 * snap.depth_m;

const dropPa = (snap: Snap) => (RHO * snap.speed_m_s ** 2) / 2;

function jetPa(snap: Snap, t: number): number {
  return aroundPa(snap) - dropPa(snap) * Math.exp(-4 * Math.log(2) * ((t * 1e6) / snap.width_us) ** 2);
}

/** When the pressure in the jet falls to the vapour pressure; null where it never does. */
export function onsetS(snap: Snap): number | null {
  const margin = aroundPa(snap) - VAPOUR_PA;
  const drop = dropPa(snap);
  if (drop <= margin) return null;
  return -snap.width_us * 1e-6 * Math.sqrt(Math.log(drop / margin) / (4 * Math.log(2)));
}

/** The jet without a bubble: the drop from beginning to end, the nucleus as it was. */
function still(snap: Snap): Moment[] {
  const half = Math.round(BEFORE * KEPT);
  return Array.from({ length: 2 * half + 1 }, (_, i) => {
    const t = ((i - half) * snap.width_us * 1e-6) / KEPT;
    return { t_s: t, jet_pa: jetPa(snap, t), radius_m: NUCLEUS_M, wall_m_s: 0, sound_pa: 0 };
  });
}

/** The bubble from its nucleus to its end, some moments of it. */
export function run(snap: Snap): Moment[] {
  checkSnap(snap);
  if (onsetS(snap) === null) return still(snap);
  const width = snap.width_us * 1e-6;
  const gas0 = aroundPa(snap) + (2 * TENSION) / NUCLEUS_M - VAPOUR_PA;
  const gas = (radius: number) => gas0 * (NUCLEUS_M / radius) ** (3 * KAPPA);
  const speeding = (t: number, radius: number, wall: number) => {
    const push = gas(radius) + VAPOUR_PA - jetPa(snap, t) - (2 * TENSION) / radius;
    return (push / RHO - (4 * NU * wall) / radius - 1.5 * wall * wall) / radius;
  };
  const moment = (t: number, radius: number, wall: number): Moment => ({
    t_s: t,
    jet_pa: jetPa(snap, t),
    radius_m: radius,
    wall_m_s: wall,
    sound_pa: (RHO * radius * (2 * wall * wall + radius * speeding(t, radius, wall))) / NEAR_M,
  });

  let t = -BEFORE * width;
  let radius = NUCLEUS_M;
  let wall = 0;
  let largest = radius;
  let falling = false;
  const kept = [moment(t, radius, wall)];
  for (;;) {
    const swing = radius * Math.sqrt(RHO / (3 * KAPPA * gas(radius) + Math.abs(jetPa(snap, t)) + 1e4));
    const h = Math.min(width / STEPS, (STEP_SHARE * radius) / Math.max(Math.abs(wall), 1e-9), SWING_SHARE * swing);
    const a = speeding(t, radius, wall);
    const v2 = wall + (h / 2) * a;
    const r2 = radius + (h / 2) * wall;
    const b = speeding(t + h / 2, r2, v2);
    const v3 = wall + (h / 2) * b;
    const r3 = radius + (h / 2) * v2;
    const c = speeding(t + h / 2, r3, v3);
    const v4 = wall + h * c;
    const r4 = radius + h * v3;
    const d = speeding(t + h, r4, v4);
    radius += (h / 6) * (wall + 2 * v2 + 2 * v3 + v4);
    wall += (h / 6) * (a + 2 * b + 2 * c + d);
    t += h;
    largest = Math.max(largest, radius);
    if (!falling && t > 0 && wall < 0) {
      // Its largest lies within this step: where the wall stood still.
      falling = true;
      const slowing = speeding(t, radius, wall);
      largest = radius - (wall * wall) / (2 * slowing);
      kept.push(moment(t - wall / slowing, largest, 0));
    }
    const over =
      falling && (radius <= LEAST_SHARE * largest || wall >= 0 || (t >= BEFORE * width && largest < SMALL * NUCLEUS_M));
    const last = kept[kept.length - 1];
    const changed = Math.abs(radius - last.radius_m) >= CHANGED * last.radius_m;
    if (over || t - last.t_s >= width / KEPT || changed) kept.push(moment(t, radius, wall));
    if (over) return kept;
  }
}

/** The measured snap at 4 cm and at a metre, and the ship beside it. */
export function loudness(): Loudness {
  const metre = SNAP_PA * NEAR_M;
  const ship = 1e-6 * 10 ** (SHIP_DB / 20);
  const level = 20 * Math.log10(metre / 1e-6);
  return {
    near_db: 20 * Math.log10(SNAP_PA / 1e-6),
    metre_db: level,
    air_db: level - AIR_DB,
    metre_pa: metre,
    ship_pa: ship,
    ship_w: (4 * Math.PI * ship ** 2) / (RHO * SOUND_M_S),
  };
}

/** The page's numbers for one snap and its run. */
export function figures(snap: Snap, moments: readonly Moment[]): PistolshrimpFigures {
  checkSnap(snap);
  const around = aroundPa(snap);
  const drop = dropPa(snap);
  const margin = around - VAPOUR_PA;
  const deepest = (drop - (SURFACE_PA - VAPOUR_PA)) / (RHO * G0);
  const begun = onsetS(snap);
  const top = moments.reduce((most, m) => (m.radius_m > most.radius_m ? m : most));
  const end = moments[moments.length - 1];
  const bang = begun !== null && end.radius_m <= LEAST_SHARE * top.radius_m * 1.001;
  const rayleigh = RAYLEIGH * top.radius_m * Math.sqrt(RHO / margin);
  const energy = (4 / 3) * Math.PI * top.radius_m ** 3 * margin;
  return {
    drop_pa: drop,
    around_pa: around,
    lowest_pa: around - drop,
    deepest_m: deepest >= 0 ? deepest : null,
    ending: bang ? "bang" : begun !== null ? "gentle" : "none",
    largest_m: begun !== null ? top.radius_m : null,
    lasts_s: begun !== null && bang ? end.t_s - begun : null,
    fall_s: bang ? end.t_s - top.t_s : null,
    rayleigh_s: bang ? rayleigh : null,
    half_s: bang ? rayleigh * timeShare(0.5) : null,
    wall_m_s: bang ? -end.wall_m_s : null,
    energy_j: bang ? energy : null,
    ship_s: bang ? energy / loudness().ship_w : null,
  };
}

/** How much of Rayleigh's collapse time is over when the bubble has shrunk to `radiusShare` of its largest radius. */
export function timeShare(radiusShare: number): number {
  if (!(radiusShare > 0 && radiusShare <= 1)) {
    throw new Error("the radius is a share of the largest, above naught to 1");
  }
  const angle = Math.acos(radiusShare ** 1.5);
  const h = angle / SLICES;
  let total = 0;
  for (let k = 0; k <= SLICES; k++) {
    const weight = k === 0 || k === SLICES ? 1 : k % 2 ? 4 : 2;
    total += weight * Math.cos(k * h) ** (2 / 3);
  }
  return (Math.sqrt(2 / 3) * total * h) / 3 / RAYLEIGH;
}

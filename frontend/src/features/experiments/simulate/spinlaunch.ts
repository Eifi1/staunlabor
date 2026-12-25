/**
 * A sling into space, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/spin_launch.py` —
 * the turning, the arm that holds the load and itself, the flight with and without the air, the page's figures — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader changes the arm and the throw, and the drawing and the chart follow at once. Not ported: the
 * page's sling, which the page takes from the defaults. The air and the earth are the heat shield's, as in the engine. A
 * change to the model is made in Python first.
 */

import { AIR_KG_M3, EARTH_M, EARTH_M3_S2, G0, SCALE_M } from "./heatshield";
import { rk4 } from "./numerics";

export type Material = "steel" | "composite" | "spectra" | "carbon";

/** Tensile strength, Pa, and density, kg/m³. */
export const MATERIALS: Readonly<Record<Material, readonly [strength: number, density: number]>> = {
  steel: [2.45e9, 8200.0],
  composite: [1.24e9, 1580.0],
  spectra: [3.25e9, 970.0],
  carbon: [7.0e9, 1790.0],
};
export const DRAG = 0.15;
export const SPACE_M = 100_000.0;
export const ORBIT_M_S = 7_800.0;
export const STEP_S = 1.0;
export const THICK_M = 150_000.0;
export const SHARE = 0.1;
export const PANELS = 400;

/** The engine's `Sling`: the tip's speed, the arm's length, material and safety factor, the load, the angle. */
export interface Sling {
  speed_m_s: number;
  arm_m: number;
  material: Material;
  safety: number;
  mass_kg: number;
  width_m: number;
  angle_deg: number;
}

export type Bounded = Exclude<keyof Sling, "material">;

export const BOUNDS: Readonly<Record<Bounded, readonly [low: number, high: number]>> = {
  speed_m_s: [300, 6000],
  arm_m: [5, 100],
  safety: [1, 4],
  mass_kg: [100, 20_000],
  width_m: [0.3, 1.5],
  angle_deg: [20, 90],
};

/** The engine's `Flight`: a point a step, and the highest point. */
export interface Flight {
  time_s: number[];
  along_m: number[];
  height_m: number[];
  top_m: number;
}

/** The engine's `SpinlaunchFigures`. */
export interface SpinlaunchFigures {
  turns_s: number;
  load_g: number;
  pull_n: number;
  limit_m_s: number;
  share: number;
  hub: number;
  arm_loads: number;
  arm_kg: number;
  even_loads: number | null;
  energy_j_kg: number;
  orbit_speed: number;
  orbit_energy: number;
  top_m: number;
  free_top_m: number;
  in_space: boolean;
  along_m: number;
  lasts_s: number;
}

/** The engine's `Sling.__post_init__`: the same bounds, the same refusals. */
function checkSling(s: Sling): void {
  for (const name of Object.keys(BOUNDS) as Bounded[]) {
    const [low, high] = BOUNDS[name];
    if (!(s[name] >= low && s[name] <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
  if (!Object.hasOwn(MATERIALS, s.material)) {
    throw new Error(`the arm is one of ${Object.keys(MATERIALS).join(", ")}`);
  }
}

const airKgM3 = (height: number) => AIR_KG_M3 * Math.exp(-height / SCALE_M);

/** The tip speed at which an arm as thick all along breaks under itself alone. */
export function limitMS(material: Material, safety: number): number {
  const [strength, density] = MATERIALS[material];
  return Math.sqrt((2 * strength) / (safety * density));
}

/** The arm's section at `share` of its length out, over its tip's. */
export function thickness(share: number, u: number): number {
  return Math.exp(u * u * (1 - share * share));
}

/** The mass of the arm that holds a load at `u` times its limit, in loads: Simpson's rule along the arm. */
export function armLoads(u: number): number {
  let total = thickness(0.0, u) + thickness(1.0, u);
  for (let k = 1; k < PANELS; k++) total += (k % 2 ? 4 : 2) * thickness(k / PANELS, u);
  return (2 * u * u * total) / (3 * PANELS);
}

/** The same for an arm as thick all along; `null` where none holds. */
export function evenLoads(u: number): number | null {
  return u < 1 ? (2 * u * u) / (1 - u * u) : null;
}

/** How fast the height grows, m/s. */
const rising = (y: readonly number[]) => (y[0] * y[2] + y[1] * y[3]) / Math.hypot(y[0], y[1]);

/** From the ground back to the ground, with the air or without. */
export function fly(s: Sling, air: boolean): Flight {
  checkSling(s);
  const load = s.mass_kg / ((DRAG * Math.PI * s.width_m ** 2) / 4);
  const rates = (_t: number, [x, up, vx, vy]: readonly number[]): number[] => {
    const r = Math.hypot(x, up);
    const pull = EARTH_M3_S2 / r ** 3;
    const braking = air ? (airKgM3(r - EARTH_M) * Math.hypot(vx, vy)) / (2 * load) : 0.0;
    return [vx, vy, -pull * x - braking * vx, -pull * up - braking * vy];
  };
  const angle = (s.angle_deg * Math.PI) / 180;
  let y = [0.0, EARTH_M, s.speed_m_s * Math.cos(angle), s.speed_m_s * Math.sin(angle)];
  let [t, height, ground] = [0.0, 0.0, 0.0];
  const out: Flight = { time_s: [0.0], along_m: [0.0], height_m: [0.0], top_m: 0.0 };
  for (;;) {
    const speed = Math.hypot(y[2], y[3]);
    let step = STEP_S;
    if (height < THICK_M) {
      step = Math.min(step, (SHARE * SCALE_M) / speed);
      if (air) step = Math.min(step, (SHARE * 2 * load) / (airKgM3(height) * speed));
    }
    const after = rk4(rates, t, y, step);
    const [rises, rose] = [rising(after), rising(y)];
    if (rose > 0 && rises <= 0) out.top_m = height + (rose * rose * step) / (2 * (rose - rises));
    const higher = Math.hypot(after[0], after[1]) - EARTH_M;
    const along = EARTH_M * Math.atan2(after[0], after[1]);
    if (higher <= 0) {
      const part = height / (height - higher);
      out.time_s.push(t + part * step);
      out.along_m.push(ground + part * (along - ground));
      out.height_m.push(0.0);
      return out;
    }
    y = after;
    t += step;
    height = higher;
    ground = along;
    out.time_s.push(t);
    out.along_m.push(along);
    out.height_m.push(higher);
  }
}

/** The page's numbers for `s` and its flights with and without the air. */
export function figures(s: Sling, flight: Flight, free: Flight): SpinlaunchFigures {
  checkSling(s);
  const v = s.speed_m_s;
  const limit = limitMS(s.material, s.safety);
  const u = v / limit;
  const loads = armLoads(u);
  return {
    turns_s: v / (2 * Math.PI * s.arm_m),
    load_g: (v * v) / s.arm_m / G0,
    pull_n: (s.mass_kg * v * v) / s.arm_m,
    limit_m_s: limit,
    share: u,
    hub: thickness(0.0, u),
    arm_loads: loads,
    arm_kg: loads * s.mass_kg,
    even_loads: evenLoads(u),
    energy_j_kg: (v * v) / 2,
    orbit_speed: v / ORBIT_M_S,
    orbit_energy: (v / ORBIT_M_S) ** 2,
    top_m: flight.top_m,
    free_top_m: free.top_m,
    in_space: flight.top_m >= SPACE_M,
    along_m: flight.along_m[flight.along_m.length - 1],
    lasts_s: flight.time_s[flight.time_s.length - 1],
  };
}

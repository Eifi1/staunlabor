/**
 * One jump and gone: the browser's port of the engine's `escape_velocity.py`, held to it by `simulate.test.ts`
 * (`simulate/cases/jumpoff.json`). What the model is and what it leaves out stands there.
 */

/** Standard gravity and the gravitational constant. */
const G0 = 9.80665;
const NEWTON = 6.6743e-11;
export const WORLD_NAMES = ["bennu", "deimos", "moon", "earth"] as const;
export type World = (typeof WORLD_NAMES)[number];
/** Mean diameter, m, and mean density, kg/m³. */
export const WORLDS: Record<World, readonly [number, number]> = {
  bennu: [490.06, 1190],
  deimos: [12540, 1395],
  moon: [3474302.6, 3344],
  earth: [12742000, 5513],
};
/** So many radii above the ground a jumper who is not coming back counts as gone. */
const FAR_RADII = 20;
/** This near the escape speed, in the share of the energy, the flight is reckoned as the parabola. */
const NEAR = 1e-6;
export const DIAMETER_M = [10, 2e7] as const;
export const DENSITY = [100, 10000] as const;
export const JUMP_M = [0.01, 2] as const;

/** The engine's `Leap`: the world's diameter and density, and how high the same jump goes on Earth. */
export interface Leap {
  diameter_m: number;
  density: number;
  jump_m: number;
}

/** The engine's `LeapFigures`. */
export interface LeapFigures {
  gravity: number;
  speed_m_s: number;
  escape_m_s: number;
  widest_m: number;
  top_m: number | null;
  air_s: number | null;
  left_m_s: number | null;
  far_s: number | null;
}

/** The engine's refusals. */
function checkLeap(leap: Leap): void {
  for (const [name, [least, most]] of [
    ["diameter_m", DIAMETER_M],
    ["density", DENSITY],
    ["jump_m", JUMP_M],
  ] as const) {
    if (!(leap[name] >= least && leap[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** `v_e/R`, 1/s. */
const perMetre = (density: number) => Math.sqrt((8 * Math.PI * NEWTON * density) / 3);

/** `(v/v_e)²`: from 1 on the jumper is gone. */
const energyOf = (leap: Leap) => (2 * G0 * leap.jump_m) / ((perMetre(leap.density) * leap.diameter_m) / 2) ** 2;

const swept = (psi: number) => psi + Math.sin(psi) * Math.cos(psi);
const spread = (chi: number) => Math.sinh(chi) * Math.cosh(chi) - chi;

/** When a jumper who is not coming back is `FAR_RADII` up. */
function farS(leap: Leap): number {
  const over = energyOf(leap) - 1;
  const rate = perMetre(leap.density);
  if (over < NEAR) return ((2 / 3) * ((1 + FAR_RADII) ** 1.5 - 1)) / rate;
  const at = (radii: number) => spread(Math.asinh(Math.sqrt(over * (1 + radii))));
  return (at(FAR_RADII) - at(0)) / over ** 1.5 / rate;
}

/** The page's numbers for `leap`. */
export function figures(leap: Leap): LeapFigures {
  checkLeap(leap);
  const radius = leap.diameter_m / 2;
  const rate = perMetre(leap.density);
  const escape = rate * radius;
  const speed = Math.sqrt(2 * G0 * leap.jump_m);
  const energy = energyOf(leap);
  const stays = energy < 1;
  const psi = stays ? Math.asin(Math.sqrt(energy)) : 0;
  return {
    gravity: (4 / 3) * Math.PI * NEWTON * leap.density * radius,
    speed_m_s: speed,
    escape_m_s: escape,
    widest_m: (2 * speed) / rate,
    top_m: stays ? (radius * energy) / (1 - energy) : null,
    air_s: stays ? (2 * swept(psi)) / (1 - energy) ** 1.5 / rate : null,
    left_m_s: stays ? null : escape * Math.sqrt(energy - 1),
    far_s: stays ? null : farS(leap),
  };
}

/** Where `rising` reaches `target` between 0 and `high`, by halving. */
function solve(rising: (x: number) => number, target: number, high: number): number {
  let [low, top] = [0, high];
  for (let i = 0; i < 60; i++) {
    const middle = (low + top) / 2;
    if (rising(middle) < target) low = middle;
    else top = middle;
  }
  return (low + top) / 2;
}

/** How high the jumper is `tS` after the feet left the ground; naught once the jump is over. */
export function heightM(leap: Leap, tS: number): number {
  checkLeap(leap);
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("the time is naught or more");
  const radius = leap.diameter_m / 2;
  const energy = energyOf(leap);
  const t = tS * perMetre(leap.density);
  if (Math.abs(energy - 1) < NEAR) return radius * ((1 + 1.5 * t) ** (2 / 3) - 1);
  if (energy < 1) {
    const psi = Math.asin(Math.sqrt(energy));
    const left = Math.abs(swept(psi) - t * (1 - energy) ** 1.5);
    if (left >= swept(psi)) return 0;
    return (radius * (energy - Math.sin(solve(swept, left, psi)) ** 2)) / (1 - energy);
  }
  const over = energy - 1;
  const start = Math.asinh(Math.sqrt(over));
  const target = spread(start) + t * over ** 1.5;
  let high = start + 1;
  while (spread(high) < target) high *= 2;
  return radius * (Math.sinh(solve(spread, target, high)) ** 2 / over - 1);
}

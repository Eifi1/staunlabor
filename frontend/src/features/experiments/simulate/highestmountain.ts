/**
 * The highest possible mountain, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/mountain_height_limit.py`: the
 * stress under a mountain, the height at which the rock gives way, and how large a bump a body may have; held to it by `simulate.test.ts`.
 *
 * Why here: the mountain, the stress and the chart follow the sliders and the run at once. A change to the model is made in Python first.
 */

const GRAVITATION = 6.6743e-11;
const ROCK_KG_M3 = 2700;
const JEFFREYS = 0.5;
const ROUND_SHARE = 0.1;

export const EARTH_M_S2 = 9.82;
export const HEIGHT: readonly [number, number] = [1, 60];
export const GRAVITY: readonly [number, number] = [1, 12];
export const STRENGTH: readonly [number, number] = [10, 300];

/** The engine's `Setup`. */
export interface Setup {
  height: number;
  gravity: number;
  strength: number;
}

/** The engine's `MountainFigures`. */
export interface MountainFigures {
  stress_mpa: number;
  limit_km: number;
  stands_km: number;
  times_earth: number;
  round_km: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the height, km,", s.height, HEIGHT],
    ["gravity, m/s²,", s.gravity, GRAVITY],
    ["the strength, MPa,", s.strength, STRENGTH],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

export function limitKm(strength: number, gravity: number): number {
  return (1000 * strength) / (JEFFREYS * ROCK_KG_M3 * gravity);
}

export function reliefShare(radiusKm: number, strength: number): number {
  if (!(radiusKm > 0)) throw new Error("the radius must be more than naught");
  const gravity = (4 / 3) * Math.PI * GRAVITATION * ROCK_KG_M3 * radiusKm * 1000;
  return limitKm(strength, gravity) / radiusKm;
}

export function figures(s: Setup): MountainFigures {
  checkSetup(s);
  const limit = limitKm(s.strength, s.gravity);
  return {
    stress_mpa: (JEFFREYS * ROCK_KG_M3 * s.gravity * s.height) / 1000,
    limit_km: limit,
    stands_km: Math.min(s.height, limit),
    times_earth: EARTH_M_S2 / s.gravity,
    round_km: Math.sqrt(reliefShare(1, s.strength) / ROUND_SHARE),
  };
}

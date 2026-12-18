/**
 * The Magdeburg hemispheres, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/magdeburg.py` — the standard
 * atmosphere's air outside, the ball's volume and the seal's circle, the pump's
 * pressure after a number of strokes and its end pressure, the force of the air,
 * the strokes to a share of the air, the team's pull and the horses it takes,
 * a sudden stroke's chill and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader pumps stroke by stroke and moves the sliders, and the
 * drawing, the gauge and the chart follow at once. Closed forms, no time loop.
 * Not ported: the exhibit's hemispheres and the page's start, which the page
 * takes from the defaults. A change to the model is made in Python first.
 */

export const SEA_PA = 101_325.0;
export const SEA_K = 288.15;
export const LAPSE_K_M = -0.0065;
export const G0 = 9.80665;
export const MOLAR_KG_KMOL = 28.9644;
export const GAS_J_KMOL_K = 8314.32;
export const TOP_M = 11_000.0;
export const LBF_N = 0.45359237 * G0;
export const HORSE_LBF = 180.0;
export const HORSE_N = HORSE_LBF * LBF_N;
export const GAMMA = 7 / 5;
export const ROOM_K = 293.15;
export const TENTH = 0.1;
export const MOST_STROKES = 100_000;
export const MOST_HORSES = 1_000;

/** The engine's `Hemispheres`: across the inside, the pump's stroke and dead space in litres, the height. */
export interface Hemispheres {
  diameter_m: number;
  stroke_l: number;
  dead_l: number;
  altitude_m: number;
}

/** The engine's `MagdeburgFigures`. */
export interface MagdeburgFigures {
  outside_pa: number;
  inside_pa: number;
  left: number;
  end_pa: number;
  force_n: number;
  most_force_n: number;
  limit_force_n: number;
  weight_kg: number;
  pull_n: number;
  holds: boolean;
  horses_needed: number;
  tenth_strokes: number | null;
  volume_l: number;
  area_m2: number;
  shell_m2: number;
  chill_k: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Hemispheres.__post_init__`: the same bounds, the same refusals. */
export function checkHemispheres(h: Hemispheres): void {
  if (!(finite(h.diameter_m) && h.diameter_m >= 0.05 && h.diameter_m <= 2)) {
    throw new Error("the hemispheres are 5 cm to 2 m across");
  }
  if (!(finite(h.stroke_l) && h.stroke_l >= 0.01 && h.stroke_l <= 100)) {
    throw new Error("the pump draws 0.01 to 100 litres a stroke");
  }
  if (!(finite(h.dead_l) && h.dead_l >= 0 && h.dead_l <= h.stroke_l)) {
    throw new Error("the dead space is naught to a whole stroke");
  }
  if (!(finite(h.altitude_m) && h.altitude_m >= 0 && h.altitude_m <= TOP_M)) {
    throw new Error(`the hemispheres stand from the sea to ${TOP_M} m up`);
  }
}

function strokesOk(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > MOST_STROKES) {
    throw new Error(`a pump makes naught to ${MOST_STROKES} whole strokes`);
  }
}

function horsesOk(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > MOST_HORSES) {
    throw new Error(`a team is naught to ${MOST_HORSES} whole horses`);
  }
}

export function exponent(): number {
  return (G0 * MOLAR_KG_KMOL) / (GAS_J_KMOL_K * LAPSE_K_M);
}

export function outsidePa(altitudeM: number): number {
  if (!(finite(altitudeM) && altitudeM >= 0 && altitudeM <= TOP_M)) {
    throw new Error(`the formula is used from the sea to ${TOP_M} m`);
  }
  return SEA_PA * (SEA_K / (SEA_K + LAPSE_K_M * altitudeM)) ** exponent();
}

export function volumeL(h: Hemispheres): number {
  return ((Math.PI * h.diameter_m ** 3) / 6) * 1000;
}

export function areaM2(h: Hemispheres): number {
  return (Math.PI * h.diameter_m ** 2) / 4;
}

export function shellM2(h: Hemispheres): number {
  return (Math.PI * h.diameter_m ** 2) / 2;
}

export function ratio(h: Hemispheres): number {
  const v = volumeL(h);
  return v / (v + h.stroke_l + h.dead_l);
}

export function endPa(h: Hemispheres): number {
  return (outsidePa(h.altitude_m) * h.dead_l) / (h.stroke_l + h.dead_l);
}

export function pressurePa(h: Hemispheres, strokes: number): number {
  strokesOk(strokes);
  const p0 = outsidePa(h.altitude_m);
  const low = endPa(h);
  return p0 - (p0 - low) * (1 - ratio(h) ** strokes);
}

export function forceN(h: Hemispheres, insidePa: number): number {
  const p0 = outsidePa(h.altitude_m);
  if (!(finite(insidePa) && insidePa >= 0 && insidePa <= p0)) {
    throw new Error("the air inside is between naught and the air outside");
  }
  return (p0 - insidePa) * areaM2(h);
}

export function strokesTo(h: Hemispheres, share: number): number | null {
  if (!(finite(share) && share >= 0)) throw new Error("a share of the air is naught or more");
  const target = share * outsidePa(h.altitude_m);
  if (pressurePa(h, 0) <= target) return 0;
  const p0 = outsidePa(h.altitude_m);
  const low = endPa(h);
  if (target <= low) return null;
  const guess = Math.ceil(Math.log((target - low) / (p0 - low)) / Math.log(ratio(h)));
  let n = Math.min(MOST_STROKES + 1, Math.max(0, guess));
  while (n > 0 && pressurePa(h, n - 1) <= target) n -= 1;
  while (n <= MOST_STROKES && pressurePa(h, n) > target) n += 1;
  return n <= MOST_STROKES ? n : null;
}

export function teamPullN(horses: number): number {
  horsesOk(horses);
  return horses * HORSE_N;
}

export function horsesNeeded(force: number): number {
  if (!(finite(force) && force >= 0)) throw new Error("a force is naught or more");
  return force === 0 ? 0 : Math.floor(force / HORSE_N) + 1;
}

export function chillK(h: Hemispheres): number {
  const v = volumeL(h) + h.dead_l;
  return ROOM_K * (1 - (v / (v + h.stroke_l)) ** (GAMMA - 1));
}

export function figures(h: Hemispheres, strokes: number, horses: number): MagdeburgFigures {
  checkHemispheres(h);
  const p0 = outsidePa(h.altitude_m);
  const p = pressurePa(h, strokes);
  const low = endPa(h);
  const force = forceN(h, p);
  const pull = teamPullN(horses);
  return {
    outside_pa: p0,
    inside_pa: p,
    left: p / p0,
    end_pa: low,
    force_n: force,
    most_force_n: forceN(h, 0),
    limit_force_n: forceN(h, low),
    weight_kg: force / G0,
    pull_n: pull,
    holds: pull <= force && force > 0,
    horses_needed: horsesNeeded(force),
    tenth_strokes: strokesTo(h, TENTH),
    volume_l: volumeL(h),
    area_m2: areaM2(h),
    shell_m2: shellM2(h),
    chill_k: chillK(h),
  };
}

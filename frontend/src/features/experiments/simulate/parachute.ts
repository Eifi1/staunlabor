/**
 * Falling twice, braking twice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/parachute_jump.py` — the standard atmosphere, the body's and the canopy's
 * drag, the jump step by step and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the jump and its charts follow at once. The page's start comes with the
 * defaults. A change to the model is made in Python first.
 */

/** The standard atmosphere's layers: the foot, m, the pressure, Pa, the temperature, K, and its slope, K/m. */
export const LAYERS: readonly (readonly [number, number, number, number])[] = [
  [0, 101_325, 288.15, -0.0065],
  [11_000, 22_632.1, 216.65, 0],
  [20_000, 5474.89, 216.65, 0.001],
  [32_000, 868.019, 228.65, 0.0028],
];
export const G_M_S2 = 9.80665;
export const GAS_J_KG_K = 8314.32 / 28.9644;
export const GAMMA = 1.4;
export const EARTH_M = 6_356_766;
export const BODY_CD = 0.6;
export const RISE = 0.55;
export const RISE_FROM = 0.6;
export const RISE_TO = 1.1;
export const FALLING = 0.32;
export const MEASURED_TO = 1.25;
export const CANOPY_CD = 0.75;
export const STEP_S = 0.05;
export const FINE_S = 0.01;
export const AFTER_S = 5;
export const KEEP_S = 0.1;
export const HEIGHT_M: readonly [number, number] = [1000, 40_000];
export const MASS_KG: readonly [number, number] = [40, 200];
export const AREA_M2: readonly [number, number] = [0.3, 1.5];
export const OPENING_M: readonly [number, number] = [300, 8000];
export const INFLATE_S: readonly [number, number] = [0, 6];
export const CANOPY_M: readonly [number, number] = [5, 12];

/** The engine's `Jump`. */
export interface Jump {
  height_m: number;
  mass_kg: number;
  area_m2: number;
  opening_m: number;
  inflate_s: number;
  canopy_m: number;
}

/** Baumgartner's jump of 2012, his area taken halfway between flat and head first. */
export const STRATOS: Jump = {
  height_m: 38_969.4,
  mass_kg: 121.2,
  area_m2: (1.19 + 0.525) / 2,
  opening_m: 2566.8,
  inflate_s: 3,
  canopy_m: 8.5,
};

/** The engine's `Moment`: how much of the canopy is open, 0 to 1, and the air's push over the weight. */
export interface Moment {
  t_s: number;
  height_m: number;
  speed_m_s: number;
  open: number;
  load: number;
}

/** The engine's `ParachuteFigures`. */
export interface ParachuteFigures {
  top_m_s: number;
  top_s: number;
  top_height_m: number;
  top_mach: number;
  free_s: number;
  opening_m_s: number;
  peak_load: number;
  landing_m_s: number;
  total_s: number;
}

export interface Fall {
  moments: Moment[];
  figures: ParachuteFigures;
}

/** The engine's `Jump.__post_init__`: the same bounds, the same refusals. */
function checkJump(jump: Jump): void {
  const bounds: [number, readonly [number, number], string][] = [
    [jump.height_m, HEIGHT_M, "the jump starts 1000 to 40000 m up"],
    [jump.mass_kg, MASS_KG, "the jumper weighs 40 to 200 kg"],
    [jump.area_m2, AREA_M2, "he turns 0.3 to 1.5 square metres to the wind"],
    [jump.opening_m, OPENING_M, "the canopy opens 300 to 8000 m up"],
    [jump.inflate_s, INFLATE_S, "the opening takes 0 to 6 seconds"],
    [jump.canopy_m, CANOPY_M, "the canopy is 5 to 12 m across"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(what);
  }
  if (jump.opening_m > jump.height_m) throw new Error("the canopy opens below the start");
}

/** The air's density, kg/m³, and the speed of sound in it, m/s, so high above the sea. */
export function air(heightM: number): [number, number] {
  const z = Math.max(heightM, 0);
  const h = (EARTH_M * z) / (EARTH_M + z);
  let layer = LAYERS[0];
  for (const next of LAYERS) if (next[0] <= h) layer = next;
  const [foot, below, t, slope] = layer;
  const warm = t + slope * (h - foot);
  const p =
    slope === 0
      ? below * Math.exp((-G_M_S2 * (h - foot)) / (GAS_J_KG_K * t))
      : below * (t / warm) ** (G_M_S2 / (GAS_J_KG_K * slope));
  return [p / (GAS_J_KG_K * warm), Math.sqrt(GAMMA * GAS_J_KG_K * warm)];
}

/** The falling body's drag coefficient. */
function bodyDrag(mach: number): number {
  if (mach <= RISE_FROM) return BODY_CD;
  if (mach <= RISE_TO) return BODY_CD + RISE * (mach - RISE_FROM) ** 2;
  const top = BODY_CD + RISE * (RISE_TO - RISE_FROM) ** 2;
  return top - FALLING * (Math.min(mach, MEASURED_TO) - RISE_TO);
}

const gravity = (heightM: number) => G_M_S2 * (EARTH_M / (EARTH_M + heightM)) ** 2;

/** The air's push over the weight, with so much of the canopy open. */
export function load(jump: Jump, heightM: number, speedMS: number, opened: number): number {
  const [density, sound] = air(heightM);
  const canopy = ((CANOPY_CD * Math.PI * jump.canopy_m ** 2) / 4) * opened;
  const drag = bodyDrag(speedMS / sound) * jump.area_m2 + canopy;
  return (density * drag * speedMS ** 2) / (2 * jump.mass_kg * gravity(heightM));
}

/** The speed at which the air pushes back with just the weight, by halving. */
export function steadyMS(jump: Jump, heightM: number, opened: number): number {
  let low = 0;
  let high = 5000;
  for (let i = 0; i < 60; i += 1) {
    const middle = (low + high) / 2;
    if (load(jump, heightM, middle, opened) < 1) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function openedAt(jump: Jump, since: number | null): number {
  if (since === null) return 0;
  if (since >= jump.inflate_s) return 1;
  return (since / jump.inflate_s) ** 2;
}

/** One Runge–Kutta step; `since` is the time since the canopy started to open. */
function step(jump: Jump, z: number, v: number, since: number | null, dt: number): [number, number] {
  const push = (height: number, speed: number, later: number) =>
    gravity(height) * (1 - load(jump, height, speed, openedAt(jump, since === null ? null : since + later)));
  const a1 = push(z, v, 0);
  const v2 = v + (a1 * dt) / 2;
  const a2 = push(z - (v * dt) / 2, v2, dt / 2);
  const v3 = v + (a2 * dt) / 2;
  const a3 = push(z - (v2 * dt) / 2, v3, dt / 2);
  const v4 = v + a3 * dt;
  const a4 = push(z - v3 * dt, v4, dt);
  return [z - (dt * (v + 2 * v2 + 2 * v3 + v4)) / 6, v + (dt * (a1 + 2 * a2 + 2 * a3 + a4)) / 6];
}

/** The whole jump, a moment every tenth of a second and at the opening and the landing, and its figures. */
export function fall(jump: Jump): Fall {
  checkJump(jump);
  let [t, z, v] = [0, jump.height_m, 0];
  let since: number | null = z <= jump.opening_m ? 0 : null;
  const moments: Moment[] = [{ t_s: 0, height_m: z, speed_m_s: 0, open: 0, load: 0 }];
  let [top, topS, topZ, freeS, opening, peak] = [0, 0, z, 0, 0, 0];
  while (z > 0) {
    let dt = since !== null && since < jump.inflate_s + AFTER_S ? FINE_S : STEP_S;
    const target = since === null ? jump.opening_m : 0;
    let [zNext, vNext] = step(jump, z, v, since, dt);
    const arrives = zNext <= target;
    if (arrives) {
      dt *= (z - target) / (z - zNext);
      [, vNext] = step(jump, z, v, since, dt);
      zNext = target;
    }
    [t, z, v] = [t + dt, zNext, vNext];
    since = since === null ? null : since + dt;
    let opened = openedAt(jump, since);
    let pull = load(jump, z, v, opened);
    if (v > top) [top, topS, topZ] = [v, t, z];
    if (arrives || t - moments[moments.length - 1].t_s >= KEEP_S - 1e-9) {
      moments.push({ t_s: t, height_m: z, speed_m_s: v, open: opened, load: pull });
    }
    if (arrives && since === null) {
      // The canopy starts here; one that opens at once is open in the same moment.
      since = 0;
      [freeS, opening] = [t, v];
      opened = openedAt(jump, since);
      pull = load(jump, z, v, opened);
      moments.push({ t_s: t, height_m: z, speed_m_s: v, open: opened, load: pull });
    }
    if (since !== null) peak = Math.max(peak, pull);
  }
  return {
    moments,
    figures: {
      top_m_s: top,
      top_s: topS,
      top_height_m: topZ,
      top_mach: top / air(topZ)[1],
      free_s: freeS,
      opening_m_s: opening,
      peak_load: peak,
      landing_m_s: v,
      total_s: t,
    },
  };
}

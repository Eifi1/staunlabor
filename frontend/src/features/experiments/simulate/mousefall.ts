/**
 * Falling from the tenth floor, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/terminal_fall.py` — the end speed of a body of the skydiver's shape at any mass, its
 * way there in closed form, and the page's figures for the mouse, the reader's own body, the horse and a fall without air — held
 * to it by `simulate.test.ts`.
 *
 * Why here: the drawing asks for every body's place 60 times a second, and the sliders are answered at once. The page's start
 * comes with the defaults. A change to the model is made in Python first.
 */

const G_M_S2 = 9.81;
const AIR_KG_M3 = 1.21;
const DIVER_KG = 75;
const DIVER_M_S = 200 / 3.6;
export const MOUSE_KG = 0.02;
export const HORSE_KG = 500;
export const NEAR = 0.95;

export const HEIGHT_M: readonly [number, number] = [3, 1000];
export const MASS_KG: readonly [number, number] = [0.002, 1000];
export const SPREAD: readonly [number, number] = [0.3, 3];

/** The engine's `Drop`: how deep it goes down, the reader's own body's mass, and the area it turns to the air. */
export interface Drop {
  height_m: number;
  mass_kg: number;
  spread: number;
}

/** The engine's `Faller`: one body's end speed and its landing. */
export interface Faller {
  mass_kg: number;
  end_m_s: number;
  near_m: number;
  landing_m_s: number;
  time_s: number;
  as_from_m: number;
  energy_j_kg: number;
}

export interface MousefallFigures {
  mouse: Faller;
  own: Faller;
  horse: Faller;
  bare_m_s: number;
  bare_s: number;
}

function check(drop: Drop): void {
  const bounds: [number, readonly [number, number], string][] = [
    [drop.height_m, HEIGHT_M, "the fall is 3 to 1000 m deep"],
    [drop.mass_kg, MASS_KG, "the body weighs 0.002 to 1000 kg"],
    [drop.spread, SPREAD, "it turns 0.3 to 3 times the usual area to the air"],
  ];
  for (const [value, [low, high], what] of bounds) if (!(value >= low && value <= high)) throw new Error(what);
}

/** `C·A`, m²: the skydiver's, shrunk or grown with the mass to the power 2/3. */
function dragArea(massKg: number, spread: number): number {
  const diver = (2 * DIVER_KG * G_M_S2) / (AIR_KG_M3 * DIVER_M_S ** 2);
  return spread * diver * (massKg / DIVER_KG) ** (2 / 3);
}

/** The speed at which the air pushes back with just the weight, m/s. */
export function endSpeed(massKg: number, spread: number): number {
  return Math.sqrt((2 * massKg * G_M_S2) / (AIR_KG_M3 * dragArea(massKg, spread)));
}

/** The height from which a fall without air ends as fast. */
export function asFrom(endMs: number, heightM: number): number {
  const most = endMs ** 2 / (2 * G_M_S2);
  return -most * Math.expm1(-heightM / most);
}

/** How fast it is after falling so deep, m/s. */
export function speedAfter(endMs: number, heightM: number): number {
  return Math.sqrt(2 * G_M_S2 * asFrom(endMs, heightM));
}

/** How long it takes to fall so deep, s. */
function timeFor(endMs: number, heightM: number): number {
  const x = (G_M_S2 * heightM) / endMs ** 2;
  return (endMs / G_M_S2) * (x + Math.log1p(Math.sqrt(-Math.expm1(-2 * x))));
}

/** How deep it has fallen after so long, m, and how fast it is then, m/s. */
export function motion(endMs: number, tS: number): [number, number] {
  const x = (G_M_S2 * tS) / endMs;
  return [(endMs ** 2 / G_M_S2) * (x + Math.log1p(Math.exp(-2 * x)) - Math.LN2), endMs * Math.tanh(x)];
}

/** The same without air. */
export function bareMotion(tS: number): [number, number] {
  return [(G_M_S2 * tS ** 2) / 2, G_M_S2 * tS];
}

function faller(massKg: number, spread: number, heightM: number): Faller {
  const end = endSpeed(massKg, spread);
  const same = asFrom(end, heightM);
  return {
    mass_kg: massKg,
    end_m_s: end,
    near_m: (-(end ** 2) / (2 * G_M_S2)) * Math.log1p(-(NEAR ** 2)),
    landing_m_s: speedAfter(end, heightM),
    time_s: timeFor(end, heightM),
    as_from_m: same,
    energy_j_kg: G_M_S2 * same,
  };
}

/** The page's numbers: the mouse, the reader's body, the horse, and a fall without air. */
export function figures(drop: Drop): MousefallFigures {
  check(drop);
  const bareS = Math.sqrt((2 * drop.height_m) / G_M_S2);
  return {
    mouse: faller(MOUSE_KG, 1, drop.height_m),
    own: faller(drop.mass_kg, drop.spread, drop.height_m),
    horse: faller(HORSE_KG, 1, drop.height_m),
    bare_m_s: bareMotion(bareS)[1],
    bare_s: bareS,
  };
}

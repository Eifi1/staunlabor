/**
 * Why salt melts ice, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/freezing_point.py` — where brine freezes,
 * the textbook's straight line beside it, the glass at rest from the balance of
 * its heat, and the ice a gram of salt melts on the road — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the heat comes in frame by frame, and the reader adds salt while it
 * does. A change to the model is made in Python first.
 */

type Rows = readonly (readonly [number, number])[];

export const ICE_G = 100.0;
export const FREEZING: Rows = [
  [0.0, 0.0],
  [0.5, -0.3],
  [1.0, -0.59],
  [2.0, -1.19],
  [3.0, -1.79],
  [4.0, -2.41],
  [5.0, -3.05],
  [6.0, -3.7],
  [7.0, -4.38],
  [8.0, -5.08],
  [9.0, -5.81],
  [10.0, -6.56],
  [12.0, -8.18],
  [14.0, -9.94],
  [16.0, -11.89],
  [18.0, -14.04],
  [20.0, -16.46],
  [22.0, -19.18],
  [23.3, -21.1],
];
export const SATURATED: Rows = [
  [23.3, -21.1],
  [23.7, -17.3],
  [24.9, -11.1],
  [26.1, -2.7],
  [26.28, 0.0],
];
export const EUTECTIC_PERCENT = 23.3;
export const EUTECTIC_C = -21.1;
export const SERVICE_CHART: Rows = [
  [30.0, 46.3],
  [25.0, 14.4],
  [20.0, 8.6],
  [15.0, 6.3],
  [10.0, 4.9],
  [5.0, 4.1],
  [0.0, 3.7],
  [-6.0, 3.2],
];
export const SERVICE_LEAST_F = 15.0;
export const ICE_C = [-25.0, 0.0] as const;
export const SALT_G = [0.0, 40.0] as const;

const HEAT_KJ = [0.0, 45.0] as const;
const IONS = 2;
const KF = 1.86;
const MOLAR_G = 58.44;
const MELTING_J_G = 333.55;
const ICE_J_G_K = 2.05;
const SALT_J_G_K = 0.853;
const WATER_J_G_K = 4.2195;
const WATER_LESS = 0.04147;
const DISSOLVING: Rows = [
  [0.0, 8140.1],
  [1.0, 8070.4],
  [2.0, 7743.4],
  [4.0, 7068.1],
  [6.0, 6418.0],
  [8.0, 5805.3],
  [10.0, 5232.7],
  [12.0, 4701.2],
  [14.0, 4211.1],
  [16.0, 3762.3],
  [18.0, 3354.6],
  [20.0, 2988.1],
  [22.0, 2662.8],
  [24.0, 2379.6],
];
const HALVINGS = 60;

/** `ice` without salt, `frozen` too cold for brine, `plateau` ice and salt left,
 *  `climbing` the salt all dissolved, `gone` no ice left. */
type Stage = "ice" | "frozen" | "plateau" | "climbing" | "gone";

/** The engine's `Mix`: how cold ice and salt go in, °C, the salt, g, the heat let in since, kJ. */
export interface Mix {
  ice_c: number;
  salt_g: number;
  heat_kj: number;
}

/** The engine's `SaltIceFigures`. */
export interface SaltIceFigures {
  stage: Stage;
  celsius: number;
  melted_g: number;
  dissolved_g: number;
  percent: number | null;
  melted_per_salt: number | null;
  melting_kj: number;
  dissolving_kj: number;
  heat_kj: number;
  heat_end_kj: number;
}

interface Rest {
  stage: Stage;
  celsius: number;
  melted: number;
  dissolved: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Mix.__post_init__`: the same bounds, the same refusals. */
function checkMix(mix: Mix): void {
  if (!within(mix.ice_c, ICE_C)) throw new Error("the ice is -25 to 0 °C cold");
  if (!within(mix.salt_g, SALT_G)) throw new Error("the salt is 0 to 40 g");
  if (!within(mix.heat_kj, HEAT_KJ)) throw new Error("the heat is 0 to 45 kJ");
}

/** The second number at `x` of the first, on straight lines between the rows. */
function between(rows: Rows, x: number): number {
  for (let k = 1; k < rows.length; k++) {
    const [x0, y0] = rows[k - 1];
    const [x1, y1] = rows[k];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return rows[rows.length - 1][1];
}

const COLD: Rows = FREEZING.map(([percent, celsius]) => [-celsius, percent] as const);

/** Where brine with `percent` of salt begins to freeze, °C. */
export function freezingC(percent: number): number {
  return between(FREEZING, percent);
}

/** How strong the brine is that ice is at rest in at `celsius`. */
function percentAt(celsius: number): number {
  return between(COLD, -celsius);
}

/** The textbook's straight line, `−i·K_f·b`, °C. */
export function lineC(percent: number): number {
  if (!(Number.isFinite(percent) && percent >= 0 && percent < 100)) {
    throw new Error("a share of salt is 0 to under 100 %");
  }
  return (-IONS * KF * 1000 * percent) / (100 - percent) / MOLAR_G;
}

/** How many grams of ice a gram of salt melts where the ground holds `celsius`: `(100 − p)/p`. */
export function icePerSalt(celsius: number): number {
  if (!(Number.isFinite(celsius) && celsius >= EUTECTIC_C && celsius < 0)) {
    throw new Error("ice and brine are at rest from -21.1 to under 0 °C");
  }
  const percent = percentAt(celsius);
  return (100 - percent) / percent;
}

/** The heat dissolving takes, J, at the brine's strength. */
function dissolvingJ(dissolved: number, percent: number): number {
  return (dissolved / MOLAR_G) * between(DISSOLVING, percent);
}

/** The glass's heat content, J, counted from ice, salt and water at 0 °C. */
function contentJ(celsius: number, melted: number, dissolved: number, salt: number): number {
  const solid = (ICE_G - melted) * ICE_J_G_K + (salt - dissolved) * SALT_J_G_K;
  if (melted === 0) return solid * celsius;
  const percent = (100 * dissolved) / (melted + dissolved);
  const brine = (melted + dissolved) * (WATER_J_G_K - WATER_LESS * percent);
  return (solid + brine) * celsius + melted * MELTING_J_G + dissolvingJ(dissolved, percent);
}

/** The moment the last of the ice is gone. */
function allMelted(salt: number): Rest {
  const dissolved = Math.min(salt, (ICE_G * EUTECTIC_PERCENT) / (100 - EUTECTIC_PERCENT));
  const percent = Math.min(EUTECTIC_PERCENT, (100 * dissolved) / (ICE_G + dissolved));
  return { stage: "gone", celsius: freezingC(percent), melted: ICE_G, dissolved };
}

/** Ice alone: it warms to 0 °C and melts there. */
function withoutSalt(content: number): Rest {
  if (content < 0) return { stage: "ice", celsius: content / (ICE_G * ICE_J_G_K), melted: 0, dissolved: 0 };
  return { stage: "ice", celsius: 0, melted: content / MELTING_J_G, dissolved: 0 };
}

/** All the salt in the brine, ice left: the temperature whose brine holds the heat, by halving. */
function climbing(content: number, salt: number, top: number): Rest {
  const meltedAt = (celsius: number) => {
    const percent = percentAt(celsius);
    return (salt * (100 - percent)) / percent;
  };
  let low = EUTECTIC_C;
  let high = top;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (contentJ(middle, meltedAt(middle), salt, salt) < content) low = middle;
    else high = middle;
  }
  return { stage: "climbing", celsius: low, melted: meltedAt(low), dissolved: salt };
}

/** Where the glass with this heat content comes to rest, ice still in it. */
function atRest(content: number, salt: number): Rest {
  if (salt === 0) return withoutSalt(content);
  const solid = ICE_G * ICE_J_G_K + salt * SALT_J_G_K;
  if (content <= solid * EUTECTIC_C) return { stage: "frozen", celsius: content / solid, melted: 0, dissolved: 0 };
  // At −21.1 °C the brine is always the same, so every gram melted takes the same heat.
  const share = EUTECTIC_PERCENT / (100 - EUTECTIC_PERCENT);
  const most = Math.min(ICE_G, salt / share);
  const dry = contentJ(EUTECTIC_C, 0, 0, salt);
  const wet = contentJ(EUTECTIC_C, most, most * share, salt);
  const melted = (most * (content - dry)) / (wet - dry);
  if (melted <= most) return { stage: "plateau", celsius: EUTECTIC_C, melted, dissolved: melted * share };
  return climbing(content, salt, allMelted(salt).celsius);
}

/** The glass at rest: the heat let in counts until the ice is gone. */
export function figures(mix: Mix): SaltIceFigures {
  checkMix(mix);
  const start = contentJ(mix.ice_c, 0, 0, mix.salt_g);
  const end = allMelted(mix.salt_g);
  const endKj = (contentJ(end.celsius, end.melted, end.dissolved, mix.salt_g) - start) / 1000;
  const over = mix.heat_kj >= endKj;
  const rest = over ? end : atRest(start + 1000 * mix.heat_kj, mix.salt_g);
  const { stage, celsius, melted, dissolved } = rest;
  const brine = melted + dissolved;
  const percent = brine > 0 ? (100 * dissolved) / brine : null;
  return {
    stage,
    celsius,
    melted_g: melted,
    dissolved_g: dissolved,
    percent,
    melted_per_salt: dissolved > 0 ? melted / dissolved : null,
    melting_kj: (melted * MELTING_J_G) / 1000,
    dissolving_kj: percent === null ? 0 : dissolvingJ(dissolved, percent) / 1000,
    heat_kj: over ? endKj : mix.heat_kj,
    heat_end_kj: endKj,
  };
}

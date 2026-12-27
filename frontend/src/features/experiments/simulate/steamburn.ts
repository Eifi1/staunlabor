/**
 * The heat hidden in steam, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/steam_heat.py`: a gram of steam
 * against a gram of boiling water, a jug of milk heated by either, and the moments of the drawn run; held to it by `simulate.test.ts`.
 *
 * Why here: the figures follow the sliders and the drawing follows the run at once. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

const LATENT_J_G = 2257;
const WATER_J_G_K = 4.184;
const MILK_J_G_K = 3.77;
const BOIL_C = 100;
const STEAM_PART = 0.6;

export type Scene = "gram" | "milk";
export const SCENES: readonly Scene[] = ["gram", "milk"];
export const END_C: readonly [number, number] = [0, 90];
export const MILK_G: readonly [number, number] = [100, 400];
export const START_C: readonly [number, number] = [2, 20];
export const GOAL_C: readonly [number, number] = [40, 75];
export const DRY: readonly [number, number] = [0.7, 1];

/** The engine's `Setup`. */
export interface Setup {
  scene: Scene;
  end_c: number;
  milk_g: number;
  start_c: number;
  goal_c: number;
  dry: number;
}

/** The engine's `GramFigures`. */
export interface GramFigures {
  latent_j: number;
  water_j: number;
  steam_j: number;
  latent_times: number;
  times: number;
}

/** The engine's `SteamFigures`. */
export interface SteamFigures {
  gram: GramFigures;
  heat_kj: number;
  steam_g: number;
  water_g: number;
  steam_share: number;
  water_share: number;
  cold_c: number;
}

export type Phase = "ready" | "both" | "condensing" | "cooling" | "pouring" | "done";

/** The engine's `Moment`. */
export interface Moment {
  phase: Phase;
  steam: number;
  water: number;
  steam_c: number;
  water_c: number;
  condensed: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!SCENES.includes(s.scene)) throw new Error(`the scene is one of ${SCENES.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the gram's end, °C,", s.end_c, END_C],
    ["the milk, g,", s.milk_g, MILK_G],
    ["the milk's start, °C,", s.start_c, START_C],
    ["the milk's goal, °C,", s.goal_c, GOAL_C],
    ["the share of vapour", s.dry, DRY],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is ${least} to ${most}`);
  }
}

/** A gram of steam and a gram of boiling water, both cooled to `endC`. */
export function gramFigures(endC: number): GramFigures {
  if (!(endC >= END_C[0] && endC <= END_C[1])) throw new Error(`the gram's end, °C, is ${END_C[0]} to ${END_C[1]}`);
  const water = WATER_J_G_K * (BOIL_C - endC);
  const steam = LATENT_J_G + water;
  return {
    latent_j: LATENT_J_G,
    water_j: water,
    steam_j: steam,
    latent_times: LATENT_J_G / water,
    times: steam / water,
  };
}

/** The milk's temperature, °C, with so many grams at 100 °C let in, each bringing so much latent heat. */
function mixedC(setup: Setup, grams: number, latentJG: number): number {
  const milk = setup.milk_g * MILK_J_G_K;
  const heat = milk * setup.start_c + grams * (latentJG + WATER_J_G_K * BOIL_C);
  return heat / (milk + grams * WATER_J_G_K);
}

/** Everything the page says of a setting. */
export function figures(setup: Setup): SteamFigures {
  checkSetup(setup);
  const heat = setup.milk_g * MILK_J_G_K * (setup.goal_c - setup.start_c);
  const cooling = WATER_J_G_K * (BOIL_C - setup.goal_c);
  const steam = heat / (setup.dry * LATENT_J_G + cooling);
  const water = heat / cooling;
  return {
    gram: gramFigures(setup.end_c),
    heat_kj: heat / 1000,
    steam_g: steam,
    water_g: water,
    steam_share: steam / setup.milk_g,
    water_share: water / setup.milk_g,
    cold_c: mixedC(setup, steam, 0),
  };
}

function gramMoment(setup: Setup, progress: number): Moment {
  const gram = gramFigures(setup.end_c);
  const given = gram.steam_j * progress;
  const water = Math.min(given, gram.water_j);
  let phase: Phase = "both";
  if (progress >= 1) phase = "done";
  else if (given >= LATENT_J_G) phase = "cooling";
  else if (given >= gram.water_j) phase = "condensing";
  return {
    phase,
    steam: given,
    water,
    steam_c: BOIL_C - Math.max(0, given - LATENT_J_G) / WATER_J_G_K,
    water_c: BOIL_C - water / WATER_J_G_K,
    condensed: Math.min(1, given / LATENT_J_G),
  };
}

function milkMoment(setup: Setup, progress: number): Moment {
  const shown = figures(setup);
  const steam = shown.steam_g * Math.min(1, progress / STEAM_PART);
  const rest = Math.max(0, progress - STEAM_PART) / (1 - STEAM_PART);
  const water = steam + (shown.water_g - shown.steam_g) * rest;
  let phase: Phase = "both";
  if (progress >= 1) phase = "done";
  else if (progress >= STEAM_PART) phase = "pouring";
  return {
    phase,
    steam,
    water,
    steam_c: mixedC(setup, steam, setup.dry * LATENT_J_G),
    water_c: mixedC(setup, water, 0),
    condensed: 1,
  };
}

/** The drawing at a share of the run, naught to one. */
export function moment(setup: Setup, progress: number): Moment {
  checkSetup(setup);
  if (!(progress >= 0 && progress <= 1)) throw new Error("the progress is 0 to 1");
  const at = setup.scene === "gram" ? gramMoment(setup, progress) : milkMoment(setup, progress);
  return progress === 0 ? { ...at, phase: "ready" } : at;
}

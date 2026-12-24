/**
 * The pipe that beats copper, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/heat_pipe.py`, held to it by `simulate.test.ts`: the water
 * at a temperature, the two numbers fitted to the first two measured limits, and all the page says of
 * a setup.
 *
 * Why here: the visitor raises and heats the pipe, and the drawings follow at once. Closed forms, no
 * time loop. A change to the model is made in Python first.
 */

export const G_M_S2 = 9.80665;
export const COPPER_W_MK = 390;
export const PIPE_W_MK = 80_000;

/** Water: °C, latent heat J/kg, density kg/m³, viscosity Pa·s, surface tension N/m. */
export const WATER = [
  [20, 2.448e6, 998, 1.0e-3, 0.0728],
  [40, 2.402e6, 992, 0.65e-3, 0.0696],
  [60, 2.359e6, 983, 0.47e-3, 0.0662],
  [80, 2.309e6, 972, 0.36e-3, 0.0626],
  [100, 2.258e6, 958, 0.28e-3, 0.0589],
] as const;

/** The engine's `Pipe`: its size, the lengths heated, between and cooled, the pores' room and the water in it. */
interface Pipe {
  outer_m: number;
  length_m: number;
  heated_m: number;
  middle_m: number;
  cooled_m: number;
  pores_m3: number;
  water_kg: number;
}

export type PipeName = "wide" | "thin";

export const INCH_M = 0.0254;
export const PIPES: Record<PipeName, Pipe> = {
  wide: {
    outer_m: 0.375 * INCH_M,
    length_m: 11.75 * INCH_M,
    heated_m: 2 * INCH_M,
    middle_m: 6.5 * INCH_M,
    cooled_m: 3.25 * INCH_M,
    pores_m3: 2.65e-6,
    water_kg: 2.67e-3,
  },
  thin: {
    outer_m: 0.25 * INCH_M,
    length_m: 11.2 * INCH_M,
    heated_m: 2 * INCH_M,
    middle_m: 6.2 * INCH_M,
    cooled_m: 3 * INCH_M,
    pores_m3: 1.12e-6,
    water_kg: 1.22e-3,
  },
};

/** The limits measured: the pipe, the tilt with the hot end up, the hot end's °C, the heat, W. The first two are fitted. */
export const MEASURED = [
  ["wide", 0, 78.8, 74.7],
  ["wide", 90, 69.1, 13.7],
  ["wide", -90, 88.2, 141.6],
  ["thin", 0, 28.1, 16.4],
  ["thin", 90, 26.4, 5.6],
  ["thin", -90, 38.3, 38.4],
] as const;

interface Water {
  latent: number;
  density: number;
  viscosity: number;
  tension: number;
}

/** The engine's `Pipe.way_m` and `Pipe.section_m2`. */
const wayM = (pipe: Pipe) => pipe.middle_m + (pipe.heated_m + pipe.cooled_m) / 2;
const sectionM2 = (pipe: Pipe) => (Math.PI * pipe.outer_m ** 2) / 4;

function water(tempC: number): Water {
  const k = Math.min(WATER.length - 2, Math.trunc((tempC - WATER[0][0]) / 20));
  const [low, high] = [WATER[k], WATER[k + 1]];
  const u = (tempC - low[0]) / (high[0] - low[0]);
  return {
    latent: low[1] + (high[1] - low[1]) * u,
    density: low[2] + (high[2] - low[2]) * u,
    viscosity: low[3] * (high[3] / low[3]) ** u,
    tension: low[4] + (high[4] - low[4]) * u,
  };
}

/** The heat carried for each pascal and each square metre of ease. */
function perPascal(pipe: Pipe, w: Water): number {
  const pores = pipe.pores_m3 / pipe.length_m;
  return (w.density * w.latent * pores) / (w.viscosity * wayM(pipe));
}

/** What the water in the wick weighs on its way up to the hot end; negative where that lies lower. */
const weightPa = (pipe: Pipe, w: Water, tiltDeg: number) =>
  w.density * G_M_S2 * pipe.length_m * Math.sin((tiltDeg * Math.PI) / 180);

function fitted(): { pore: number; ease: number } {
  const [[name, , levelC, levelW], [, upDeg, upC, upW]] = MEASURED;
  const pipe = PIPES[name];
  const [level, up] = [water(levelC), water(upC)];
  const x = levelW / (perPascal(pipe, level) * 2 * level.tension);
  const ease = (2 * up.tension * x - upW / perPascal(pipe, up)) / weightPa(pipe, up, upDeg);
  return { pore: ease / x, ease };
}

const FITTED = fitted();
export const PORE_M = FITTED.pore;
export const EASE_M2 = FITTED.ease;

/** The engine's `Setup`: the pipe, the heat, how far the hot end is raised, the pipe's temperature. */
export interface Setup {
  pipe: PipeName;
  heat_w: number;
  tilt_deg: number;
  temp_c: number;
}

/** The engine's `PipeFigures`. */
export interface PipeFigures {
  limit_w: number;
  wet: boolean;
  pull_pa: number;
  weight_pa: number;
  drag_pa: number;
  reach_m: number;
  flow_kg_s: number;
  round_s: number;
  pipe_k: number | null;
  rod_k: number;
  rod_w: number;
  dry_deg: number | null;
}

const within = (x: number, lo: number, hi: number) => x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(PIPES, s.pipe)) throw new Error("the pipe is wide or thin");
  if (!within(s.heat_w, 1, 160)) throw new Error("the heat is 1 to 160 W");
  if (!within(s.tilt_deg, -90, 90)) throw new Error("the tilt is -90 to 90 degrees");
  if (!within(s.temp_c, 20, 100)) throw new Error("the pipe is 20 to 100 °C");
}

/** All the page says of a setup. */
export function figures(s: Setup): PipeFigures {
  checkSetup(s);
  const pipe = PIPES[s.pipe];
  const w = water(s.temp_c);
  const carried = perPascal(pipe, w) * EASE_M2;
  const pull = (2 * w.tension) / PORE_M;
  const weight = weightPa(pipe, w, s.tilt_deg);
  const limit = carried * (pull - weight);
  const wet = s.heat_w <= limit;
  const heat = Math.min(s.heat_w, limit);
  const flow = heat / w.latent;
  const sine = (pull - s.heat_w / carried) / weightPa(pipe, w, 90);
  return {
    limit_w: limit,
    wet,
    pull_pa: pull,
    weight_pa: weight,
    drag_pa: heat / carried,
    reach_m: pull / (w.density * G_M_S2),
    flow_kg_s: flow,
    round_s: pipe.water_kg / flow,
    pipe_k: wet ? (s.heat_w * wayM(pipe)) / (PIPE_W_MK * sectionM2(pipe)) : null,
    rod_k: (s.heat_w * wayM(pipe)) / (COPPER_W_MK * sectionM2(pipe)),
    rod_w: (s.heat_w * COPPER_W_MK) / PIPE_W_MK,
    dry_deg: Math.abs(sine) <= 1 ? (Math.asin(sine) * 180) / Math.PI : null,
  };
}

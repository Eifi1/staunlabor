/**
 * Water that boils while it freezes, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/triple_point.py` —
 * the three curves of water, the pumped jar's balance of heat in midpoint steps, the page's figures and the three records with their
 * halt — held to it by `simulate.test.ts`.
 *
 * Why here: the run plays at 60 frames a second and answers the valve at once. Not ported: the page's start, which the page takes from
 * the defaults. A change to the model is made in Python first.
 */

export const TRIPLE_K = 273.16;
export const TRIPLE_PA = 611.657;
const CRITICAL_K = 647.096;
const CRITICAL_PA = 22_064_000.0;
const LIQUID = [
  [-7.85951783, 1.0],
  [1.84408259, 1.5],
  [-11.7866497, 3.0],
  [22.6807411, 3.5],
  [-15.9618719, 4.0],
  [1.80122502, 7.5],
] as const;
const ICE = [
  [-21.2144006, 0.00333333333],
  [27.3203819, 1.20666667],
  [-6.1059813, 1.70333333],
] as const;
const MELTING = [
  [1_195_393.37, 3.0],
  [80_818.3159, 25.75],
  [3_338.2686, 103.75],
] as const;

export const ZERO_K = 273.15;
export const MBAR_PA = 100.0;
const ATMOSPHERE_PA = 101_325.0;
const GAS_J_MOL_K = 8.314462618;
const MOLAR_KG = 0.01801528;

const EVAPORATES_J_G = 2500.8;
const MELTS_J_G = 333.55;
const LIQUID_J_G_K = 4.19;
const ICE_J_G_K = 2.05;
const VAPOUR_J_G_K = 1.87;

const ROOM_C = 20.0;
const PUMP_L_S = 1.0;
const JAR_L = 5.0;

export const WATERS_G = [5.0, 50.0] as const;
export const STARTS_C = [5.0, 60.0] as const;
export const LEAKS_W_K = [0.0, 1.0] as const;

export const STEP_S = 0.25;
const COLD_C = -30.0;
const GONE = 0.02;
const LEVEL_K = 0.05;
const HALVINGS = 50;
const READ_STEPS = 60;
const HALF = 0.5;
const THAWED_C = 8.0;

export type Stage = "air" | "liquid" | "three" | "ice";

/** The engine's `Setup`: the water, g, and its temperature at the start, °C; the heat let in, W/K; whether the valve is open. */
export interface Setup {
  water_g: number;
  celsius: number;
  leak_w_k: number;
  pump: boolean;
}

/** The engine's `Run`: the water's mass and its heat content, and the air's pressure, naught once only vapour is left. */
export interface Run {
  seconds: number;
  mass_g: number;
  heat_j: number;
  air_pa: number;
}

/** The engine's `Figures`. */
export interface TriplepointFigures {
  stage: Stage;
  pressure_mbar: number;
  celsius: number;
  liquid: number;
  ice: number;
  gone: number;
  boils_c: number | null;
  vapour_mg_s: number;
  pump_w: number;
  room_w: number;
  freezes: boolean;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals; not-a-number is refused too. */
function checkSetup(s: Setup): void {
  const asked = [
    [s.water_g, WATERS_G, "the water is", "g"],
    [s.celsius, STARTS_C, "the water starts at", "°C"],
    [s.leak_w_k, LEAKS_W_K, "the room lets in", "W/K"],
  ] as const;
  for (const [value, [low, high], what, unit] of asked) {
    if (!(value >= low && value <= high)) throw new Error(`${what} ${low} to ${high} ${unit}`);
  }
}

type Terms = readonly (readonly [number, number])[];
const sum = (terms: Terms, part: (a: number, n: number) => number) =>
  terms.reduce((total, [a, n]) => total + part(a, n), 0);

function overLiquidPa(kelvin: number): number {
  const rest = 1 - kelvin / CRITICAL_K;
  return CRITICAL_PA * Math.exp((CRITICAL_K / kelvin) * sum(LIQUID, (a, n) => a * rest ** n));
}

function overIcePa(kelvin: number): number {
  const theta = kelvin / TRIPLE_K;
  return TRIPLE_PA * Math.exp(sum(ICE, (a, b) => a * theta ** b) / theta);
}

export function meltingPa(kelvin: number): number {
  const theta = kelvin / TRIPLE_K;
  return TRIPLE_PA * (1 + sum(MELTING, (a, b) => a * (1 - theta ** b)));
}

export const ownPa = (kelvin: number) => (kelvin >= TRIPLE_K ? overLiquidPa(kelvin) : overIcePa(kelvin));

/** The temperature, and how much of the water left is ice. */
function place(run: Run): [number, number] {
  const each = run.heat_j / run.mass_g;
  if (each >= 0) return [TRIPLE_K + each / LIQUID_J_G_K, 0];
  if (each > -MELTS_J_G) return [TRIPLE_K, -each / MELTS_J_G];
  return [TRIPLE_K + (each + MELTS_J_G) / ICE_J_G_K, 1];
}

const vapourGS = (kelvin: number) => (PUMP_L_S * ownPa(kelvin) * MOLAR_KG) / (GAS_J_MOL_K * kelvin);
const roomW = (setup: Setup, kelvin: number) => setup.leak_w_k * (ROOM_C + ZERO_K - kelvin);

/** How fast the water's mass and its heat content change, g/s and W. */
function rates(run: Run, setup: Setup): [number, number] {
  const [kelvin] = place(run);
  const taken = setup.pump && run.air_pa === 0 ? vapourGS(kelvin) : 0;
  const each = EVAPORATES_J_G + VAPOUR_J_G_K * (kelvin - TRIPLE_K);
  return [-taken, roomW(setup, kelvin) - taken * each];
}

export function begin(setup: Setup): Run {
  checkSetup(setup);
  const warm = setup.celsius + ZERO_K - TRIPLE_K;
  return { seconds: 0, mass_g: setup.water_g, heat_j: setup.water_g * LIQUID_J_G_K * warm, air_pa: ATMOSPHERE_PA };
}

export function settled(run: Run, setup: Setup): boolean {
  const [kelvin] = place(run);
  if (run.mass_g <= GONE * setup.water_g) return true;
  if (setup.pump) return kelvin <= COLD_C + ZERO_K;
  return setup.leak_w_k === 0 || Math.abs(kelvin - ROOM_C - ZERO_K) < LEVEL_K;
}

export function advance(run: Run, setup: Setup, steps: number): Run {
  checkSetup(setup);
  if (!(steps >= 0)) throw new Error("steps are naught or more");
  let now = run;
  for (let i = 0; i < steps && !settled(now, setup); i++) {
    const [mass1, heat1] = rates(now, setup);
    const middle = {
      ...now,
      mass_g: now.mass_g + (mass1 * STEP_S) / 2,
      heat_j: now.heat_j + (heat1 * STEP_S) / 2,
    };
    const [mass2, heat2] = rates(middle, setup);
    const after: Run = {
      seconds: now.seconds + STEP_S,
      mass_g: now.mass_g + mass2 * STEP_S,
      heat_j: now.heat_j + heat2 * STEP_S,
      air_pa: setup.pump ? now.air_pa * Math.exp((-PUMP_L_S / JAR_L) * STEP_S) : now.air_pa,
    };
    // Down to the water's own pressure the air is gone: from here on the jar holds vapour alone.
    now = after.air_pa <= ownPa(place(after)[0]) ? { ...after, air_pa: 0 } : after;
  }
  return now;
}

/** Where the liquid's own pressure is `pascal`, by halving; none at or below the triple point's. */
function boilsC(pascal: number): number | null {
  if (pascal <= TRIPLE_PA * (1 + 1e-6)) return null;
  let [low, high] = [TRIPLE_K, 100 + ZERO_K];
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (overLiquidPa(middle) < pascal) low = middle;
    else high = middle;
  }
  return high - ZERO_K;
}

function stageOf(run: Run, ice: number): Stage {
  if (run.air_pa > 0) return "air";
  if (ice === 0) return "liquid";
  return ice === 1 ? "ice" : "three";
}

export function figures(run: Run, setup: Setup): TriplepointFigures {
  checkSetup(setup);
  const [kelvin, ice] = place(run);
  const left = run.mass_g / setup.water_g;
  const pascal = run.air_pa || ownPa(kelvin);
  const taken = setup.pump && run.air_pa === 0 ? vapourGS(kelvin) : 0;
  const latent =
    ice === 1
      ? EVAPORATES_J_G + MELTS_J_G + (VAPOUR_J_G_K - ICE_J_G_K) * (kelvin - TRIPLE_K)
      : EVAPORATES_J_G + (VAPOUR_J_G_K - LIQUID_J_G_K) * (kelvin - TRIPLE_K);
  return {
    stage: stageOf(run, ice),
    pressure_mbar: pascal / MBAR_PA,
    celsius: kelvin - ZERO_K,
    liquid: left * (1 - ice),
    ice: left * ice,
    gone: 1 - left,
    boils_c: boilsC(pascal),
    vapour_mg_s: 1000 * taken,
    pump_w: taken * latent,
    room_w: roomW(setup, kelvin),
    freezes: vapourGS(TRIPLE_K) * EVAPORATES_J_G > roomW(setup, TRIPLE_K),
  };
}

/** The engine's `halt`: seconds and °C of 10 g from 20 °C on with another heat let in, the valve closed at half ice. */
export function halt(leak: number): (readonly [number, number])[] {
  if (!(leak > 0 && leak <= HALF))
    throw new Error("the record is made for more than naught up to half a watt a degree");
  let setup: Setup = { water_g: 10, celsius: 20, leak_w_k: leak, pump: true };
  let run = begin(setup);
  const read: (readonly [number, number])[] = [[0, setup.celsius]];
  for (;;) {
    run = advance(run, setup, READ_STEPS);
    const shown = figures(run, setup);
    read.push([run.seconds, shown.celsius]);
    if (setup.pump && shown.ice >= HALF * (1 - shown.gone)) setup = { ...setup, pump: false };
    else if (!setup.pump && shown.celsius >= THAWED_C) return read;
  }
}

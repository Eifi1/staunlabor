/**
 * Particles going round, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/cyclotron.py` — how
 * often a slow and a fast particle go round, the circle of an energy and the energy of a circle, push after push until the
 * edge or out of step, where the particle is, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves a slider and the whole run follows at once. No route. A change to the model is made in Python
 * first.
 */

export type Particle = "proton" | "deuteron" | "alpha";
export type Field = "uniform" | "growing";
export type Outcome = "edge" | "slipped" | "still";

export const LIGHT_M_S = 299_792_458.0;
export const REST_MEV: Record<Particle, number> = { proton: 938.27208943, deuteron: 1875.612945, alpha: 3727.3794118 };
export const CHARGES: Record<Particle, number> = { proton: 1, deuteron: 1, alpha: 2 };
export const FIELD_T = [0.3, 2.0] as const;
export const RADIUS_M = [0.05, 5.0] as const;
export const GAP_KV = [1.0, 2000.0] as const;
export const TUNED_PERCENT = [-5.0, 5.0] as const;
export const MOST_PUSHES = 10_000;
export const ASIDE = 0.76021;

/** The engine's `Machine`: the particle, the field in the middle, the dees' radius, the voltage, its tuning, the field's kind. */
export interface Machine {
  particle: Particle;
  field_t: number;
  radius_m: number;
  gap_kv: number;
  tuned_percent: number;
  field: Field;
}

/** The engine's `Machine.__post_init__`: the same bounds, the same refusals. */
function checkMachine(m: Machine): void {
  if (!(m.particle in REST_MEV)) throw new Error("the particle is a proton, a deuteron or an alpha");
  if (m.field !== "uniform" && m.field !== "growing") throw new Error("the field is uniform or growing");
  const bounds: [number, readonly [number, number], string][] = [
    [m.field_t, FIELD_T, "the field is 0.3 to 2 T"],
    [m.radius_m, RADIUS_M, "the dees' radius is 5 cm to 5 m"],
    [m.gap_kv, GAP_KV, "the voltage is 1 kV to 2 MV"],
    [m.tuned_percent, TUNED_PERCENT, "the voltage is tuned off by at most 5 %"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(says);
  }
}

function beatMhz(m: Machine): number {
  return (CHARGES[m.particle] * LIGHT_M_S ** 2 * m.field_t) / (2 * Math.PI * REST_MEV[m.particle] * 1e6) / 1e6;
}

export function share(particle: Particle, energyMev: number): number {
  const gamma = 1 + energyMev / REST_MEV[particle];
  return Math.sqrt((gamma - 1) * (gamma + 1)) / gamma;
}

function turnMhz(m: Machine, energyMev: number): number {
  const slower = m.field === "uniform" ? 1 + energyMev / REST_MEV[m.particle] : 1;
  return beatMhz(m) / slower;
}

function radiusAtM(m: Machine, energyMev: number): number {
  return (share(m.particle, energyMev) * LIGHT_M_S) / (2 * Math.PI * turnMhz(m, energyMev) * 1e6);
}

export function energyAtMev(m: Machine, radiusM: number): number | null {
  const rest = REST_MEV[m.particle];
  const x = (radiusM * 2 * Math.PI * beatMhz(m) * 1e6) / LIGHT_M_S;
  if (m.field === "uniform") return (rest * x ** 2) / (Math.sqrt(1 + x ** 2) + 1);
  return x >= 1 ? null : rest * (1 / Math.sqrt(1 - x ** 2) - 1);
}

/** The engine's `Crossing`: when, how hard, and the energy, circle and place after it. */
export interface Crossing {
  swings: number;
  push: number;
  energy_mev: number;
  radius_m: number;
  along_m: number;
}

export interface Run {
  crossings: Crossing[];
  outcome: Outcome;
}

export function crossings(m: Machine): Run {
  checkMachine(m);
  const rest = REST_MEV[m.particle];
  const full = (CHARGES[m.particle] * m.gap_kv) / 1000;
  const drive = 1 + m.tuned_percent / 100;
  let [energy, late, along] = [0, 0, 0];
  const out: Crossing[] = [];
  for (let k = 0; k < MOST_PUSHES; k += 1) {
    const push = Math.cos(2 * Math.PI * late);
    if (energy + full * push <= 0) return { crossings: out, outcome: "slipped" };
    energy += full * push;
    const radius = radiusAtM(m, energy);
    if (k === 0) along = -ASIDE * Math.min(radius, m.radius_m);
    out.push({ swings: k / 2 + late, push, energy_mev: energy, radius_m: radius, along_m: along });
    if (radius >= m.radius_m) return { crossings: out, outcome: "edge" };
    along += k % 2 === 0 ? 2 * radius : -2 * radius;
    const gamma = m.field === "uniform" ? 1 + energy / rest : 1;
    late += (drive * gamma - 1) / 2;
  }
  return { crossings: out, outcome: "still" };
}

/** The engine's `Place`: the pushes so far, and where the particle is along the gap and across it. */
export interface Place {
  pushes: number;
  along_m: number;
  across_m: number;
}

export function place(run: Run, swings: number): Place {
  if (!Number.isFinite(swings)) throw new Error("the time is a number");
  // The last crossing not after `swings`, found by halving.
  let [low, high] = [0, run.crossings.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (run.crossings[middle].swings <= swings) low = middle + 1;
    else high = middle;
  }
  const k = Math.max(0, low - 1);
  const here = run.crossings[k];
  if (k === run.crossings.length - 1 || swings <= 0) return { pushes: k + 1, along_m: here.along_m, across_m: 0 };
  const turned = (Math.PI * (swings - here.swings)) / (run.crossings[k + 1].swings - here.swings);
  const side = k % 2 === 0 ? 1 : -1;
  return {
    pushes: k + 1,
    along_m: here.along_m + side * here.radius_m * (1 - Math.cos(turned)),
    across_m: side * here.radius_m * Math.sin(turned),
  };
}

/** The engine's `CyclotronFigures`. */
export interface CyclotronFigures {
  outcome: Outcome;
  beat_mhz: number;
  swing_ns: number;
  edge_mev: number | null;
  top_mev: number;
  top_radius_m: number;
  top_share: number;
  top_turn_mhz: number;
  top_pushes: number;
  top_us: number;
  ceiling_mev: number | null;
}

export function figures(m: Machine): CyclotronFigures {
  const run = crossings(m);
  let best = 0;
  run.crossings.forEach((crossing, k) => {
    if (crossing.energy_mev > run.crossings[best].energy_mev) best = k;
  });
  const top = run.crossings[best];
  const swing = 1000 / (beatMhz(m) * (1 + m.tuned_percent / 100));
  const full = (CHARGES[m.particle] * m.gap_kv) / 1000;
  return {
    outcome: run.outcome,
    beat_mhz: beatMhz(m),
    swing_ns: swing,
    edge_mev: energyAtMev(m, m.radius_m),
    top_mev: top.energy_mev,
    top_radius_m: top.radius_m,
    top_share: share(m.particle, top.energy_mev),
    top_turn_mhz: turnMhz(m, top.energy_mev),
    top_pushes: best + 1,
    top_us: (top.swings * swing) / 1000,
    ceiling_mev: m.field === "uniform" ? Math.sqrt((2 * full * REST_MEV[m.particle]) / Math.PI) : null,
  };
}

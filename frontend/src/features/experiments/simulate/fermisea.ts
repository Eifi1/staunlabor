/**
 * The Fermi sea in a metal, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/fermi_sea.py` — the edge, how
 * full a state is, the levels drawn, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader cools the metal, and the drawing and the figures follow at once. Closed forms and one running sum across the
 * softened edge, no time loop; what flies in the drawing only takes these speeds. Not ported: the exhibit's start, which the page takes
 * from the defaults. A change to the model is made in Python first.
 */

const HBAR_J_S = 1.054571817e-34;
const ELECTRON_KG = 9.1093837015e-31;
const BOLTZMANN_J_K = 1.380649e-23;
const EV_J = 1.602176634e-19;
/** Free electrons a cubic metre. */
export const DENSITY_M3 = { gold: 5.9e28, copper: 8.47e28, aluminium: 18.1e28, beryllium: 24.7e28 } as const;
const WARMEST_K = 1000;
const LEVELS = 30;
const REACH = 20;
const STEPS = 400;
const FASTEST = 6;

export type Metal = keyof typeof DENSITY_M3;
export type Rule = "exclusion" | "none";

/** The engine's `Setup`: the metal, its temperature, K, and whether Pauli's rule holds. */
export interface Setup {
  metal: Metal;
  temperature_k: number;
  rule: Rule;
}

/** The engine's `Figures`. */
export interface SeaFigures {
  edge_ev: number;
  edge_k: number;
  top_km_s: number;
  mean_km_s: number;
  above: number;
  heat_share: number;
}

/** A running sum: the place and what lies below it. */
type Row = readonly [number, number];

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!Object.hasOwn(DENSITY_M3, setup.metal)) throw new Error(`no such metal: ${setup.metal}`);
  if (setup.rule !== "exclusion" && setup.rule !== "none") throw new Error(`no such rule: ${String(setup.rule)}`);
  if (!(setup.temperature_k >= 0 && setup.temperature_k <= WARMEST_K)) {
    throw new Error(`temperature_k must be 0 to ${WARMEST_K}`);
  }
}

/** `E_F = (ħ²/2m)·(3π²n)^(2/3)` in eV. */
function edgeEv(metal: Metal): number {
  const wave = (3 * Math.PI ** 2 * DENSITY_M3[metal]) ** (1 / 3);
  return (HBAR_J_S * wave) ** 2 / (2 * ELECTRON_KG) / EV_J;
}

/** `v = √(2E/m)` in km/s. */
export function speedKmS(energyEv: number): number {
  return Math.sqrt((2 * energyEv * EV_J) / ELECTRON_KG) / 1000;
}

/** `t = T/T_F`. */
const coldOf = (setup: Setup) => (BOLTZMANN_J_K * setup.temperature_k) / (edgeEv(setup.metal) * EV_J);

/** `μ/E_F`, where a state is filled as often as not. */
const middleOf = (t: number) => 1 - (Math.PI * t) ** 2 / 12 - (Math.PI * t) ** 4 / 80;

/** `f(E)`: the chance that a state of this energy is filled, with the rule. */
export function filled(setup: Setup, energyEv: number): number {
  const edge = edgeEv(setup.metal);
  const t = coldOf(setup);
  if (t === 0) return energyEv <= edge ? 1 : 0;
  const x = (energyEv / edge - middleOf(t)) / t;
  return x > 700 ? 0 : 1 / (Math.exp(x) + 1);
}

/** `(x, ∫density)` at every step from `start`, each step by Simpson, `before` counted already. */
function summed(density: (x: number) => number, start: number, step: number, before: number): Row[] {
  const rows: Row[] = [[start, before]];
  let sum = before;
  for (let i = 0; i < STEPS; i++) {
    const a = start + i * step;
    const b = start + (i + 1) * step;
    sum += ((density(a) + 4 * density((a + b) / 2) + density(b)) * step) / 6;
    rows.push([b, sum]);
  }
  return rows;
}

/** Where the running sum reaches `share`, straight between two steps. */
function placeOf(rows: readonly Row[], share: number): number {
  const i = Math.max(
    1,
    rows.findIndex(([, sum]) => sum >= share),
  );
  const [a, low] = rows[i - 1];
  const [b, high] = rows[i];
  return a + ((b - a) * (share - low)) / (high - low);
}

/** The share of the electrons below `E`, across the softened edge; `E` in units of the Fermi energy. */
function edgeRows(t: number): Row[] {
  const middle = middleOf(t);
  const start = middle - REACH * t;
  const density = (e: number) => (1.5 * Math.sqrt(e)) / (Math.exp((e - middle) / t) + 1);
  return summed(density, start, (2 * REACH * t) / STEPS, start ** 1.5);
}

/** The energies of `LEVELS` levels, eV, lowest first: the middles of as many equal shares of all the electrons. */
export function levelsEv(setup: Setup): number[] {
  checkSetup(setup);
  const shares = Array.from({ length: LEVELS }, (_, i) => (i + 0.5) / LEVELS);
  const edge = edgeEv(setup.metal);
  const t = coldOf(setup);
  if (setup.rule === "none") {
    if (t === 0) return shares.map(() => 0);
    const rows = summed((s) => (4 / Math.sqrt(Math.PI)) * s * s * Math.exp(-s * s), 0, FASTEST / STEPS, 0);
    return shares.map((share) => t * edge * placeOf(rows, share) ** 2);
  }
  if (t === 0) return shares.map((share) => edge * share ** (2 / 3));
  const rows = edgeRows(t);
  return shares.map((share) => edge * (share <= rows[0][1] ? share ** (2 / 3) : placeOf(rows, share)));
}

/** The share of the electrons above the edge at 0 K. */
function aboveOf(t: number): number {
  const rows = edgeRows(t);
  const i = rows.findIndex(([e]) => e >= 1);
  const [a, low] = rows[i - 1];
  const [b, high] = rows[i];
  return 1 - (low + ((high - low) * (1 - a)) / (b - a));
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): SeaFigures {
  checkSetup(setup);
  const edge = edgeEv(setup.metal);
  const t = coldOf(setup);
  const top = speedKmS(edge);
  const sea = setup.rule === "exclusion";
  return {
    edge_ev: edge,
    edge_k: (edge * EV_J) / BOLTZMANN_J_K,
    top_km_s: top,
    mean_km_s: top * (sea ? 0.75 * middleOf(t) ** 2 + (Math.PI * t) ** 2 / 4 : 2 * Math.sqrt(t / Math.PI)),
    above: sea && t > 0 ? aboveOf(t) : 0,
    heat_share: sea ? (Math.PI ** 2 / 3) * t : 1,
  };
}

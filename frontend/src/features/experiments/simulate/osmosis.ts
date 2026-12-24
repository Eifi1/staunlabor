/**
 * The egg that grows in water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/osmotic_pressure.py` — van 't Hoff's
 * pressure, the three cells, the flow through their skins stepped by Runge and
 * Kutta's rule, the balance in closed form and the page's figures — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and lets the time run, and the glass,
 * the skin and the chart follow at once. A change to the model is made in
 * Python first.
 */

export const R_BAR = 0.0831446261815324;
export const ZERO_C = 273.15;

export type Solute = "salt" | "sugar" | "glucose";
/** Grams a mole, and the particles one molecule becomes in water. */
export const SOLUTES: Readonly<Record<Solute, readonly [number, number]>> = {
  salt: [58.44, 2],
  sugar: [342.3, 1],
  glucose: [180.16, 1],
};

export const RED_AREA_UM2 = 137.0;
export const RED_VOLUME_UM3 = 104.0;
export const RED_PF_CM_S = 0.02;
export const WATER_CM3_MOL = 18.07;
export const LEAF_HALF_S = 20.0;
export const EGG_FREEZES_C = 0.45;
export const KF = 1.86;
export const EGG_G = 75.5;
export const EGG_DAY_G = 110.0;
export const DAY_S = 86400.0;

export const GRAMS_L = [0.0, 120.0] as const;
export const CELSIUS = [0.0, 40.0] as const;
export const TIME_S = [0.0, 172800.0] as const;
export const KEPT = 0.05;
export const STEPS = 4000;
export const POINTS = 200;

/** The engine's `Cell`: particles inside, the part outside the osmosis, the wall, the
 *  volume at which it bursts, its pace, how long a run lasts. */
export interface Cell {
  inside_mol_l: number;
  dry: number;
  wall_bar: number;
  burst: number | null;
  pace: number;
  span_s: number;
}

export type CellKind = "egg" | "red" | "leaf";

/** The engine's `Bath`: the cell, what is dissolved round it, how much, how warm, how long. */
export interface Bath {
  cell: CellKind;
  solute: Solute;
  grams_l: number;
  celsius: number;
  time_s: number;
}

export type Outcome = "bursts" | "endless" | "keeps" | "swells" | "shrinks" | "crisp" | "limp";

/** The engine's `OsmosisFigures`. */
export interface OsmosisFigures {
  outside_mol_l: number;
  outside_bar: number;
  inside_bar: number;
  start: number;
  now: number;
  balance: number | null;
  turgor_bar: number;
  turgor_end_bar: number;
  half_s: number | null;
  same_g_l: number;
  burst_g_l: number | null;
  burst_s: number | null;
  outcome: Outcome;
}

/** A run: the volume at even moments of the cell's span, and when it burst. */
export interface Run {
  points: number[];
  burst_s: number | null;
}

const thermal = (celsius: number) => R_BAR * (ZERO_C + celsius);

function walled(inside: number, dry: number, wall: number, c: number, celsius: number): number {
  const e = wall / thermal(celsius);
  const n = inside * (1 - dry);
  const half = (c - e - e * dry) / 2;
  return (-half + Math.sqrt(half * half - e * (e * dry - c * dry - n))) / e;
}

function red(): Cell {
  const ball = RED_AREA_UM2 ** 1.5 / (6 * Math.sqrt(Math.PI));
  const pace = (RED_PF_CM_S * WATER_CM3_MOL * (RED_AREA_UM2 / RED_VOLUME_UM3) * 1e4) / 1000;
  return { inside_mol_l: 0.29, dry: 0.46, wall_bar: 0, burst: ball / RED_VOLUME_UM3, pace, span_s: 10 };
}

function leaf(): Cell {
  const inside = 0.2;
  const wall = 30.0;
  const full = walled(inside, 0, wall, 0, 20);
  const pace = Math.log(2) / LEAF_HALF_S / (inside / full ** 2 + wall / thermal(20));
  return { inside_mol_l: inside, dry: 0, wall_bar: wall, burst: null, pace, span_s: 180 };
}

function egg(): Cell {
  const inside = EGG_FREEZES_C / KF;
  const dry = 0.25;
  const after = EGG_DAY_G / EGG_G - dry;
  const pace = (after ** 2 - (1 - dry) ** 2) / (2 * inside * (1 - dry) * DAY_S);
  return { inside_mol_l: inside, dry, wall_bar: 0, burst: null, pace, span_s: 2 * DAY_S };
}

export const CELLS: Readonly<Record<CellKind, Cell>> = { egg: egg(), red: red(), leaf: leaf() };

/** The engine's `Bath.__post_init__`: the same bounds, the same refusals. */
function checkBath(bath: Bath): void {
  if (!(bath.cell in CELLS)) throw new Error(`the cell is one of ${Object.keys(CELLS).join(", ")}`);
  if (!(bath.solute in SOLUTES)) throw new Error(`the water holds one of ${Object.keys(SOLUTES).join(", ")}`);
  for (const [value, [low, high], what] of [
    [bath.grams_l, GRAMS_L, "grams in a litre"],
    [bath.celsius, CELSIUS, "°C"],
    [bath.time_s, TIME_S, "seconds"],
  ] as const) {
    if (!(value >= low && value <= high)) throw new Error(`the glass takes ${low} to ${high} ${what}`);
  }
}

export function particlesMolL(solute: Solute, gramsL: number): number {
  const [gramsMol, parts] = SOLUTES[solute];
  return (parts * gramsL) / gramsMol;
}

export function osmoticBar(molL: number, celsius: number): number {
  return molL * thermal(celsius);
}

export function turgorBar(cell: Cell, v: number): number {
  return cell.wall_bar * Math.max(0, v - 1);
}

/** Particles in a litre of the cell's water at the volume `v`. */
export function insideMolL(cell: Cell, v: number): number {
  return (cell.inside_mol_l * (1 - cell.dry)) / (v - cell.dry);
}

function speed(cell: Cell, c: number, celsius: number, v: number): number {
  return cell.pace * (insideMolL(cell, v) - c - turgorBar(cell, v) / thermal(celsius));
}

function balance(cell: Cell, c: number, celsius: number): number | null {
  if (c >= cell.inside_mol_l || (cell.wall_bar === 0 && c > 0)) {
    return cell.dry + (cell.inside_mol_l * (1 - cell.dry)) / c;
  }
  if (cell.wall_bar === 0) return null;
  return walled(cell.inside_mol_l, cell.dry, cell.wall_bar, c, celsius);
}

function startVolume(cell: Cell, celsius: number): number {
  return cell.wall_bar === 0 ? 1 : walled(cell.inside_mol_l, cell.dry, cell.wall_bar, 0, celsius);
}

export function run(bath: Bath): Run {
  checkBath(bath);
  const cell = CELLS[bath.cell];
  const c = particlesMolL(bath.solute, bath.grams_l);
  const h = cell.span_s / STEPS;
  let v = startVolume(cell, bath.celsius);
  let burst: number | null = null;
  const points = [v];
  for (let step = 1; step <= STEPS; step += 1) {
    if (burst === null) {
      const k1 = speed(cell, c, bath.celsius, v);
      const k2 = speed(cell, c, bath.celsius, v + (h / 2) * k1);
      const k3 = speed(cell, c, bath.celsius, v + (h / 2) * k2);
      const k4 = speed(cell, c, bath.celsius, v + h * k3);
      v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      if (cell.burst !== null && v >= cell.burst) {
        v = cell.burst;
        burst = step * h;
      }
    }
    if (step % (STEPS / POINTS) === 0) points.push(v);
  }
  return { points, burst_s: burst };
}

export function volumeAt(cell: Cell, points: number[], timeS: number): number {
  const at = Math.min(timeS / cell.span_s, 1) * POINTS;
  const k = Math.min(Math.floor(at), POINTS - 1);
  return points[k] + (at - k) * (points[k + 1] - points[k]);
}

function outcomeOf(cell: Cell, end: number | null): Outcome {
  if (cell.wall_bar > 0) return end !== null && end > 1 ? "crisp" : "limp";
  if (cell.burst !== null && (end === null || end >= cell.burst)) return "bursts";
  if (end === null) return "endless";
  if (Math.abs(end - 1) < KEPT) return "keeps";
  return end > 1 ? "swells" : "shrinks";
}

/** The page's figures; `course` spares a second run of the same bath. */
export function figures(bath: Bath, course: Run = run(bath)): OsmosisFigures {
  checkBath(bath);
  const cell = CELLS[bath.cell];
  const c = particlesMolL(bath.solute, bath.grams_l);
  const [gramsMol, parts] = SOLUTES[bath.solute];
  const { points, burst_s } = course;
  const now = volumeAt(cell, points, bath.time_s);
  const end = balance(cell, c, bath.celsius);
  const outcome = outcomeOf(cell, end);
  let half: number | null = null;
  if (end !== null && outcome !== "bursts") {
    const wall = end > 1 ? cell.wall_bar / thermal(bath.celsius) : 0;
    half = Math.log(2) / (cell.pace * (insideMolL(cell, end) / (end - cell.dry) + wall));
  }
  return {
    outside_mol_l: c,
    outside_bar: osmoticBar(c, bath.celsius),
    inside_bar: osmoticBar(insideMolL(cell, points[0]), bath.celsius),
    start: points[0],
    now,
    balance: outcome === "bursts" ? null : end,
    turgor_bar: turgorBar(cell, now),
    turgor_end_bar: end === null ? 0 : turgorBar(cell, end),
    half_s: half,
    same_g_l: (cell.inside_mol_l * gramsMol) / parts,
    burst_g_l: cell.burst === null ? null : (insideMolL(cell, cell.burst) * gramsMol) / parts,
    burst_s,
    outcome,
  };
}

/**
 * Feeling out atoms, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/scanning_tunnel.py` — the current across the gap, the
 * copper surface as the needle feels it, one line of the picture at a steady current or a steady
 * height, the control's corrections and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the picture of 72 lines is worked out anew at every step of a slider. A change to the
 * model is made in Python first.
 */

export const ELECTRON_KG = 9.1093837139e-31;
export const CHARGE_C = 1.602176634e-19;
export const PLANCK_J_S = 6.62607015e-34;
export const BIAS_V = 0.5;
export const CELL_NM = 0.3615;
export const SPACING_NM = CELL_NM / Math.sqrt(2);
export const LAYER_NM = CELL_NM / Math.sqrt(3);
export const SWELL_NM = 0.03;
export const EDGE_NM = 1.55;
export const ROUND_NM = 0.05;
export const HOLE: readonly [number, number] = [2, 4];
export const HOLE_NM = 0.1;
export const HOLE_WIDE_NM = 0.09;
export const LANDING_NM = 0.1;
export const COLUMNS = 96;
export const LINES = 72;
export const PER_NM = 30;
export const TENTH = 0.1;
export const WALL_EV: readonly [number, number] = [4, 6];
export const SET_NA: readonly [number, number] = [0.01, 5];
export const GAIN: readonly [number, number] = [0.05, 2.2];

export type Mode = "current" | "height";
export const MODES: readonly Mode[] = ["current", "height"];

/** The engine's `Setup`: what is kept steady, the set current, the wall, the share corrected, the needle's place. */
export interface Setup {
  mode: Mode;
  set_na: number;
  wall_ev: number;
  gain: number;
  line: number;
  column: number;
}

/** The engine's `Trace`: one line of the picture, point by point. */
export interface Trace {
  surface_nm: number[];
  needle_nm: number[];
  current_na: number[];
  touches: number;
}

/** The engine's `StmFigures`. */
export interface StmFigures {
  kappa_per_nm: number;
  tenfold: number;
  set_gap_nm: number;
  gap_nm: number;
  current_na: number;
  contact: boolean;
  atom_times: number;
  layer_times: number;
  settle: number | null;
  off_nm: number | null;
  touches: number;
}

const within = (x: number, [lo, hi]: readonly [number, number]) => Number.isFinite(x) && lo <= x && x <= hi;
const place = (n: number, many: number) => Number.isInteger(n) && n >= 0 && n < many;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!MODES.includes(setup.mode)) throw new Error("the needle keeps the current or its height steady");
  if (!within(setup.set_na, SET_NA)) throw new Error("the set current is 0.01 to 5 nA");
  if (!within(setup.wall_ev, WALL_EV)) throw new Error("the wall is 4 to 6 eV");
  if (!within(setup.gain, GAIN)) throw new Error("the control corrects 0.05 to 2.2 of the error");
  if (!place(setup.line, LINES) || !place(setup.column, COLUMNS)) throw new Error("the needle is on the picture");
}

function kappaPerNm(wallEv: number): number {
  return ((Math.sqrt(2 * ELECTRON_KG * wallEv * CHARGE_C) * 2 * Math.PI) / PLANCK_J_S) * 1e-9;
}

export function currentNa(gapNm: number, wallEv: number): number {
  const contactNa = ((2 * CHARGE_C ** 2) / PLANCK_J_S) * BIAS_V * 1e9;
  return contactNa * Math.exp(-2 * kappaPerNm(wallEv) * gapNm);
}

export function setGapNm(setup: Setup): number {
  return Math.log(currentNa(0, setup.wall_ev) / setup.set_na) / (2 * kappaPerNm(setup.wall_ev));
}

function swell(xNm: number, yNm: number): number {
  const a = (2 * Math.PI * xNm) / SPACING_NM;
  const b = (2 * Math.PI * yNm) / (SPACING_NM * Math.sqrt(3));
  return (SWELL_NM * (Math.cos(a - b) + Math.cos(2 * b) + Math.cos(a + b) + 1.5)) / 4.5;
}

export function heightNm(xNm: number, yNm: number): number {
  const [column, row] = HOLE;
  const awayX = xNm - (column + row / 2) * SPACING_NM;
  const awayY = yNm - (row * SPACING_NM * Math.sqrt(3)) / 2;
  const hole = HOLE_NM * Math.exp(-(awayX ** 2 + awayY ** 2) / (2 * HOLE_WIDE_NM ** 2));
  const lower = swell(xNm, yNm) - hole;
  const upper = LAYER_NM + swell(xNm - SPACING_NM / 2, yNm - SPACING_NM / (2 * Math.sqrt(3)));
  const across = ((xNm - EDGE_NM) * Math.sqrt(3)) / 2 - yNm / 2;
  const share = 1 / (1 + Math.exp(-across / ROUND_NM));
  return lower + (upper - lower) * share;
}

export function trace(setup: Setup, line: number): Trace {
  const gap = setGapNm(setup);
  const double = 2 * kappaPerNm(setup.wall_ev);
  const surface = Array.from({ length: COLUMNS }, (_, k) => heightNm(k / PER_NM, line / PER_NM));
  const steady = setup.mode === "height";
  let needle = gap + (steady ? SWELL_NM : surface[0] + LANDING_NM);
  const heights: number[] = [];
  const currents: number[] = [];
  let touches = 0;
  for (const ground of surface) {
    if (needle <= ground) {
      needle = ground;
      touches += 1;
    }
    const current = currentNa(needle - ground, setup.wall_ev);
    heights.push(needle);
    currents.push(current);
    if (!steady) needle += (setup.gain * Math.log(current / setup.set_na)) / double;
  }
  return { surface_nm: surface, needle_nm: heights, current_na: currents, touches };
}

export function settleSteps(gain: number): number | null {
  const left = Math.abs(1 - gain);
  if (left >= 1) return null;
  let steps = 1;
  let rest = left;
  while (rest > TENTH + 1e-12) {
    steps += 1;
    rest *= left;
  }
  return steps;
}

export function figures(setup: Setup): StmFigures {
  checkSetup(setup);
  const kappa = kappaPerNm(setup.wall_ev);
  const gap = setGapNm(setup);
  const along = trace(setup, setup.line);
  const gaps = along.needle_nm.map((z, k) => z - along.surface_nm[k]);
  const here = gaps[setup.column];
  return {
    kappa_per_nm: kappa,
    tenfold: Math.exp(2 * kappa * 0.1),
    set_gap_nm: gap,
    gap_nm: here,
    current_na: along.current_na[setup.column],
    contact: here <= 0,
    atom_times: Math.exp(2 * kappa * SWELL_NM),
    layer_times: Math.exp(2 * kappa * LAYER_NM),
    settle: settleSteps(setup.gain),
    off_nm: setup.mode === "current" ? gaps.reduce((sum, d) => sum + Math.abs(d - gap), 0) / COLUMNS : null,
    touches: along.touches,
  };
}

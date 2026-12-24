/**
 * The antibodies' keys, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/clonal_selection.py` — the germ's lock, every cell's key and gene pieces drawn by
 * chance, the first that fits, how many cells are enough, and the copies made of the one that fits — held to it by
 * `simulate.test.ts`.
 *
 * Why here: thousands of cells a second are drawn while the reader looks on. The draws are the site's Mulberry32
 * (`./stroop`), so a germ meets the same cells here as in the engine. The engine's `moment` is not ported: the page asks
 * for its parts one by one. There is no route; a change to the model is made in Python first.
 */

import { draw } from "./stroop";

export const HEAVY = [51, 25, 6];
export const KAPPA = [40, 5];
export const LAMBDA = [31, 4];
const LIGHT_CHAINS = KAPPA[0] * KAPPA[1] + LAMBDA[0] * LAMBDA[1];
export const COMBINATIONS = HEAVY[0] * HEAVY[1] * HEAVY[2] * LIGHT_CHAINS;
export const DEPTHS = 10;
export const BLOOD_CELLS = 2e9;
export const CUTS = [3, 6];
export const DIVISION_H = [4, 24];
export const NEEDED = [1e4, 1e9];
export const MEMORY = [1, 1000];
export const MOST_CELLS = 20_000_000;

/** The engine's `Setup`. */
export interface Setup {
  /** The cuts of a key. */
  cuts: number;
  /** T: the time from one division to the next, hours. */
  division_h: number;
  /** M: how many fitting cells are enough (assumed). */
  needed: number;
  /** k: how many times as many fitting cells wait at the second meeting (assumed). */
  memory: number;
}

/** A B cell: its key, and the pieces its gene is made of, counted from 1. */
export interface Cell {
  key: number[];
  /** How many of its cuts are the germ's. */
  same: number;
  fits: boolean;
  heavy: number[];
  light: "kappa" | "lambda";
  light_pieces: number[];
}

export interface AntibodyFigures {
  chance: number;
  keys: number;
  half_cells: number;
  sure_cells: number;
  blood_fits: number;
  doublings: number;
  first_days: number;
  second_days: number;
  saved_days: number;
}

const inside = (value: number, [least, most]: number[]) => value >= least && value <= most;

/** Throws where the engine raises `ValueError`. */
export function checkSetup({ cuts, division_h, needed, memory }: Setup): void {
  if (!Number.isInteger(cuts) || !inside(cuts, CUTS)) throw new Error("a key has 3 to 6 cuts");
  if (!inside(division_h, DIVISION_H)) throw new Error("a division takes 4 to 24 hours");
  if (!inside(needed, NEEDED)) throw new Error("ten thousand to a thousand million cells are enough");
  if (!inside(memory, MEMORY)) throw new Error("1 to 1000 times as many cells wait at the second meeting");
}

function checkGerm(germ: number): void {
  if (!Number.isInteger(germ) || germ < 0 || germ >= 2 ** 32) throw new Error("a germ is a whole number of 32 bits");
}

function checkCells(cells: number): void {
  if (!Number.isInteger(cells) || !inside(cells, [0, MOST_CELLS])) {
    throw new Error(`naught to ${MOST_CELLS} whole cells`);
  }
}

/** A key's number as the depths of its cuts, the first cut first. */
const cutOf = (number: number, cuts: number) =>
  Array.from({ length: cuts }, (_, i) => Math.floor(number / DEPTHS ** (cuts - 1 - i)) % DEPTHS);

/** The depths a key must have to fit the germ. */
export function lock(cuts: number, germ: number): number[] {
  checkGerm(germ);
  return cutOf(Math.floor(draw(germ, 0) * DEPTHS ** cuts), cuts);
}

/** `n` split by `by`: the whole parts and what is left. */
const split = (n: number, by: number) => [Math.floor(n / by), n % by];

/** Cell number `k`, from 1: its key and the pieces its gene is made of. */
export function cell(cuts: number, germ: number, k: number): Cell {
  checkCells(k);
  const wanted = lock(cuts, germ);
  const key = cutOf(Math.floor(draw(germ, 2 * k - 1) * DEPTHS ** cuts), cuts);
  const same = key.filter((depth, i) => depth === wanted[i]).length;
  const [chain, light] = split(Math.floor(draw(germ, 2 * k) * COMBINATIONS), LIGHT_CHAINS);
  const [vd, j] = split(chain, HEAVY[2]);
  const [v, d] = split(vd, HEAVY[1]);
  const kappas = KAPPA[0] * KAPPA[1];
  const isKappa = light < kappas;
  const [lv, lj] = isKappa ? split(light, KAPPA[1]) : split(light - kappas, LAMBDA[1]);
  return {
    key,
    same,
    fits: same === cuts,
    heavy: [v + 1, d + 1, j + 1],
    light: isKappa ? "kappa" : "lambda",
    light_pieces: [lv + 1, lj + 1],
  };
}

/** The number of the first cell whose key fits, `null` if there is none among `MOST_CELLS`. */
export function firstFit(cuts: number, germ: number): number | null {
  checkGerm(germ);
  const keys = DEPTHS ** cuts;
  const wanted = Math.floor(draw(germ, 0) * keys);
  for (let k = 1; k <= MOST_CELLS; k++) {
    if (Math.floor(draw(germ, 2 * k - 1) * keys) === wanted) return k;
  }
  return null;
}

/** How many of the first `cells` cells carry a key that fits. */
export function fitsAmong(cuts: number, germ: number, cells: number): number {
  checkGerm(germ);
  checkCells(cells);
  const keys = DEPTHS ** cuts;
  const wanted = Math.floor(draw(germ, 0) * keys);
  let fits = 0;
  for (let k = 1; k <= cells; k++) if (Math.floor(draw(germ, 2 * k - 1) * keys) === wanted) fits++;
  return fits;
}

/** `p = 1/10^c`: the chance that a key cut at random fits. */
const fitChance = (cuts: number) => 1 / DEPTHS ** cuts;

/** `(1 − p)ⁿ`: the chance that none of `cells` random keys fits. */
export function noneChance(cuts: number, cells: number): number {
  if (!Number.isFinite(cells) || cells < 0) throw new Error("naught or more cells");
  return Math.exp(cells * Math.log1p(-fitChance(cuts)));
}

/** The fewest cells of which at least one fits with `chance`. */
const cellsFor = (cuts: number, chance: number) => Math.ceil(Math.log1p(-chance) / Math.log1p(-fitChance(cuts)));

/** `T·log₂(M/N₀)` in days: until `start` fitting cells have become enough. */
const daysTo = (setup: Setup, start: number) => (setup.division_h / 24) * Math.log2(setup.needed / start);

/** `N₀·2^(t/T)`: the fitting cells after `days`. */
export function clone(setup: Setup, start: number, days: number): number {
  if (!Number.isFinite(days) || days < 0) throw new Error("naught or more days");
  return start * 2 ** ((24 * days) / setup.division_h);
}

/** The page's numbers for `setup`. */
export function figures(setup: Setup): AntibodyFigures {
  checkSetup(setup);
  const chance = fitChance(setup.cuts);
  const first = daysTo(setup, 1);
  const second = daysTo(setup, setup.memory);
  return {
    chance,
    keys: DEPTHS ** setup.cuts,
    half_cells: cellsFor(setup.cuts, 0.5),
    sure_cells: cellsFor(setup.cuts, 0.99),
    blood_fits: chance * BLOOD_CELLS,
    doublings: Math.log2(setup.needed),
    first_days: first,
    second_days: second,
    saved_days: first - second,
  };
}

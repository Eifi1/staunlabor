/**
 * The egg without a shell, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/eggshell_acid.py`: the least vinegar
 * a shell uses up, what becomes of its carbonate, and how the shell shrinks as the vinegar loses its acid, with fresh vinegar after a day if the
 * reader wants it; held to it by `simulate.test.ts`.
 *
 * Why here: the glass, the balloon and the chart follow the sliders and the run at once. A change to the model is made in Python first.
 */

const CHALK_G_MOL = 100.0869;
const ACID_G_MOL = 60.052;
const SALT_G_MOL = 158.166;
const CALCIUM_G_MOL = 40.078;
const GAS_G_MOL = 44.009;
const CHALK_SHARE = 0.95;
const GAS_L_MOL = (8.314462618 * 293.15) / 101.325;

const FIT_H = 70.5;
const FIT_ML = 200;
const FIT_STRENGTH = 5;
const FIT_SHELL_G = 6;

export const CHANGE_H = 24;
export type Change = "none" | "day";
export const CHANGES: readonly Change[] = ["none", "day"];

export const VINEGAR: readonly [number, number] = [100, 400];
export const STRENGTH: readonly [number, number] = [1, 10];
export const SHELL: readonly [number, number] = [4, 9];
export const HOURS: readonly [number, number] = [0, 120];

/** The engine's `Setup`. */
export interface Setup {
  vinegar_ml: number;
  strength: number;
  shell_g: number;
  change: Change;
  hours: number;
}

/** The engine's `Moment`. */
export interface Moment {
  chalk_g: number;
  left: number;
  gas_l: number;
  salt_g: number;
  calcium_g: number;
  strength: number;
}

/** The engine's `EggshellFigures`. */
export interface EggshellFigures {
  now: Moment;
  need_ml: number;
  takes_g: number;
  done_h: number | null;
  stays: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!CHANGES.includes(s.change)) throw new Error(`the change is one of ${CHANGES.join(", ")}`);
  const bounds: [string, number, readonly [number, number]][] = [
    ["the vinegar, mL,", s.vinegar_ml, VINEGAR],
    ["the acid, g in 100 mL,", s.strength, STRENGTH],
    ["the shell, g,", s.shell_g, SHELL],
    ["the time, hours,", s.hours, HOURS],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} is from ${least} to ${most}`);
  }
}

export function split(): [number, number, number] {
  const calcium = CALCIUM_G_MOL / CHALK_G_MOL;
  const gas = GAS_G_MOL / CHALK_G_MOL;
  return [calcium, gas, 1 - calcium - gas];
}

const chalkMol = (s: Setup) => (CHALK_SHARE * s.shell_g) / CHALK_G_MOL;
const acidMol = (vinegarMl: number, strength: number) => (strength * vinegarMl) / 100 / ACID_G_MOL;

function pace(): number {
  const used = (2 * CHALK_SHARE * FIT_SHELL_G) / CHALK_G_MOL / acidMol(FIT_ML, FIT_STRENGTH);
  return (-FIT_ML / 1000 / FIT_H) * Math.log(1 - used);
}

function dissolvedMol(s: Setup, hours: number): number {
  return (acidMol(s.vinegar_ml, s.strength) / 2) * -Math.expm1((-pace() * hours) / (s.vinegar_ml / 1000));
}

function hoursFor(s: Setup, chalk: number): number | null {
  const used = (2 * chalk) / acidMol(s.vinegar_ml, s.strength);
  return used >= 1 ? null : (-s.vinegar_ml / 1000 / pace()) * Math.log1p(-used);
}

export function moment(s: Setup, hours: number): Moment {
  if (!(Number.isFinite(hours) && hours >= 0)) throw new Error("the hours gone by are naught or more");
  const chalk = chalkMol(s);
  const acid = acidMol(s.vinegar_ml, s.strength);
  const first = Math.min(chalk, dissolvedMol(s, s.change === "day" ? Math.min(hours, CHANGE_H) : hours));
  const changed = s.change === "day" && hours >= CHANGE_H && first < chalk;
  const gone = changed ? Math.min(chalk, first + dissolvedMol(s, hours - CHANGE_H)) : first;
  return {
    chalk_g: (chalk - gone) * CHALK_G_MOL,
    left: 1 - gone / chalk,
    gas_l: gone * GAS_L_MOL,
    salt_g: gone * SALT_G_MOL,
    calcium_g: gone * CALCIUM_G_MOL,
    strength: s.strength * (1 - (2 * (changed ? gone - first : first)) / acid),
  };
}

function doneH(s: Setup): number | null {
  const chalk = chalkMol(s);
  const alone = hoursFor(s, chalk);
  if (s.change === "none" || (alone !== null && alone <= CHANGE_H)) return alone;
  const rest = hoursFor(s, chalk - dissolvedMol(s, CHANGE_H));
  return rest === null ? null : CHANGE_H + rest;
}

export function figures(s: Setup): EggshellFigures {
  checkSetup(s);
  const chalk = chalkMol(s);
  const acid = acidMol(s.vinegar_ml, s.strength);
  const done = doneH(s);
  const most = acid / 2 + (s.change === "day" ? dissolvedMol(s, CHANGE_H) : 0);
  return {
    now: moment(s, s.hours),
    need_ml: (s.vinegar_ml * 2 * chalk) / acid,
    takes_g: (acid / 2) * CHALK_G_MOL,
    done_h: done,
    stays: done !== null ? 0 : 1 - most / chalk,
  };
}

/** A share as whole percent to be read: never 0 while something is left. */
export const percentLeft = (share: number): number => (share < 0.01 ? Math.ceil(100 * share) : Math.round(100 * share));

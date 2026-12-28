/**
 * The egg under load, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/egg_shell_load.py` — the pull in the
 * shell pressed from outside or pushed from within, the force that breaks it, and how many eggs bear a person — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader changes the force, and the shell's colours follow at once. Closed forms by Kelvin's functions and a search for the
 * greatest pull, no time loop. A change to the model is made in Python first.
 */

export type Way = "stand" | "press" | "peck";

const G = 9.80665;
/** The shell's strength in tension, MPa. */
export const STRENGTH_MPA = 19.9;
const YOUNG_MPA = 30_000;
const POISSON = 0.3;
const WAYS: readonly string[] = ["stand", "press", "peck"];
/** How far the greatest pull is looked for and in what steps, in bending lengths; the terms of Kelvin's series. */
const REACH = 8;
const STEP = 0.05;
const TERMS = 45;
const EULER = 0.5772156649015329;

/** The engine's `Egg`: who presses, the shell's thickness and radius, the spot's width, one egg's force, the person, the eggs. */
export interface Egg {
  way: Way;
  thickness_mm: number;
  radius_mm: number;
  spot_mm: number;
  force_n: number;
  person_kg: number;
  eggs: number;
}

/** The engine's `EggFigures`. */
export interface EggFigures {
  force_n: number;
  outer_mpa: number;
  inner_mpa: number;
  ring_mm: number;
  dent_mm: number;
  crack_n: number;
  break_n: number;
  state: "whole" | "cracked" | "broken";
  fewest: number;
}

const BOUNDS = {
  thickness_mm: [0.25, 0.5],
  radius_mm: [14, 40],
  spot_mm: [0.5, 3],
  force_n: [0, 200],
  person_kg: [20, 120],
  eggs: [6, 60],
} as const;

/** The engine's refusals. */
function checkEgg(egg: Egg): void {
  for (const name of ["thickness_mm", "radius_mm", "spot_mm", "force_n", "person_kg", "eggs"] as const) {
    const [least, most] = BOUNDS[name];
    if (!(egg[name] >= least && egg[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!WAYS.includes(egg.way)) throw new Error("the egg is loaded one of these ways: stand, press, peck");
  if (!Number.isInteger(egg.eggs)) throw new Error("eggs come whole");
}

/** Kelvin's functions at a place, and their slopes, each divided by the place. */
interface Kelvin {
  ber: number;
  bei: number;
  ker: number;
  kei: number;
  ber1: number;
  bei1: number;
  ker1: number;
  kei1: number;
}

/** At the middle itself ber is 1 and bei naught, their slopes over x naught and a half; ker and kei are not asked there. */
const MIDDLE = { ber: 1, bei: 0, ber1: 0, bei1: 0.5 } as const;

function kelvin(x: number): Kelvin {
  let [ber, bei, kr, ki] = [0, 0, 0, 0];
  let [ber1, bei1, kr1, ki1] = [0, 0, 0, 0];
  const log = Math.log(x / 2);
  let term = 1;
  let psi = -EULER;
  for (let k = 0; k < TERMS; k++) {
    const signed = k % 4 > 1 ? -term : term;
    const slope = (signed * 2 * k) / x ** 2;
    if (k % 2 === 0) {
      ber += signed;
      ber1 += slope;
      kr += signed * psi;
      kr1 += slope * psi;
    } else {
      bei += signed;
      bei1 += slope;
      ki += signed * psi;
      ki1 += slope * psi;
    }
    psi += 1 / (k + 1);
    term *= x ** 2 / 4 / (k + 1) ** 2;
  }
  const quarter = Math.PI / 4;
  return {
    ber,
    bei,
    ker: kr - log * ber + quarter * bei,
    kei: ki - log * bei - quarter * ber,
    ber1,
    bei1,
    ker1: kr1 - ber / x ** 2 - log * ber1 + quarter * bei1,
    kei1: ki1 - bei / x ** 2 - log * bei1 - quarter * ber1,
  };
}

/** The even load on a circle of radius `m` at the distance `x`, in bending lengths: K₀(√i·x) averaged over the circle, its real and
 *  imaginary part, and their slopes over `x`. */
function field(x: number, m: number): [number, number, number, number] {
  const edge = kelvin(m);
  if (x >= m) {
    const [a, b] = [2 * edge.bei1, -2 * edge.ber1];
    const at = kelvin(x);
    return [a * at.ker - b * at.kei, a * at.kei + b * at.ker, a * at.ker1 - b * at.kei1, a * at.kei1 + b * at.ker1];
  }
  const [a, b] = [2 * edge.kei1, -2 * edge.ker1];
  const at = x > 0 ? kelvin(x) : MIDDLE;
  return [
    a * at.ber - b * at.bei,
    a * at.bei + b * at.ber - 2 / m ** 2,
    a * at.ber1 - b * at.bei1,
    a * at.bei1 + b * at.ber1,
  ];
}

/** The length over which the shell bends. */
function bendingMm(egg: Egg): number {
  return Math.sqrt(egg.radius_mm * egg.thickness_mm) / (12 * (1 - POISSON ** 2)) ** 0.25;
}

/** The greatest pull on the outer and on the inner face, `atMm` along the shell from the load; negative where the shell is pressed
 *  together in every direction. */
export function pullsMpa(egg: Egg, forceN: number, atMm: number): [number, number] {
  const long = bendingMm(egg);
  const [x, m] = [atMm / long, egg.spot_mm / 2 / long];
  const [re, im, re1, im1] = field(x, m);
  const along = re - im1 + POISSON * im1;
  const round = im1 + POISSON * (re - im1);
  const push = -(re1 + 1 / Math.max(x, m) ** 2);
  const skin = Math.sqrt(12 * (1 - POISSON ** 2));
  const scale = (forceN / (2 * Math.PI * egg.thickness_mm ** 2)) * (egg.way === "peck" ? -1 : 1);
  const face = (sign: number) =>
    Math.max(scale * (skin * push + sign * 6 * along), scale * (skin * (im - push) + sign * 6 * round));
  return [face(-1), face(1)];
}

/** The greatest pull on one face, 0 the outer, for a force of 1 N, and how far from the load it is. */
function greatest(egg: Egg, face: 0 | 1): [number, number] {
  const long = bendingMm(egg);
  const pull = (x: number) => pullsMpa(egg, 1, x * long)[face];
  let best = 0;
  let most = pull(0);
  for (let k = 1; k <= Math.round(REACH / STEP); k++) {
    const here = pull(k * STEP);
    if (here > most) [best, most] = [k, here];
  }
  if (best === 0) return [most, 0];
  let [low, high] = [(best - 1) * STEP, (best + 1) * STEP];
  for (let i = 0; i < 16; i++) {
    const third = (high - low) / 3;
    if (pull(low + third) < pull(high - third)) low += third;
    else high -= third;
  }
  const x = (low + high) / 2;
  return [pull(x), x * long];
}

/** The page's numbers for `egg`. */
export function figures(egg: Egg): EggFigures {
  checkEgg(egg);
  const weight = egg.person_kg * G;
  const force = egg.way === "stand" ? weight / egg.eggs : egg.force_n;
  const [outer, outerAt] = greatest(egg, 0);
  const [inner, innerAt] = greatest(egg, 1);
  const crack = STRENGTH_MPA / Math.max(outer, inner);
  const breaks = STRENGTH_MPA / outer;
  const long = bendingMm(egg);
  const stiff = (YOUNG_MPA * egg.thickness_mm ** 3) / (12 * (1 - POISSON ** 2));
  const sag = -field(0, egg.spot_mm / 2 / long)[1];
  return {
    force_n: force,
    outer_mpa: force * outer,
    inner_mpa: force * inner,
    ring_mm: Math.max(outerAt, innerAt),
    dent_mm: ((force * long ** 2) / (2 * Math.PI * stiff)) * sag,
    crack_n: crack,
    break_n: breaks,
    state: force >= breaks ? "broken" : force >= crack ? "cracked" : "whole",
    fewest: egg.way === "stand" ? Math.floor(weight / breaks) + 1 : 0,
  };
}

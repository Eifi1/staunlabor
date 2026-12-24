/**
 * How chance makes an eye (the page `eyesteps`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/eye_evolution.py` — a strip of light-sensitive cells
 * that bends into a cup, a lens in its opening, what such an eye can tell apart, and blind
 * changes of which one eye keeps the better and the other keeps all — held to it by
 * `simulate.test.ts`.
 *
 * Why here: some sixty tries a second play while the reader watches. Closed forms and one
 * halving, no time loop. Not ported: the page's start, which comes with the defaults, and the
 * whole run in one go. A change to the model is made in Python first.
 */

import { draw } from "./hamming";
import { TO_DEG, TO_RAD } from "./python";

export const STEP = 0.01;
export const LENS_STEPS = 100;
export const NARROWEST = 600;
export const CELL = 0.005;
export const MATTHIESSEN = 2.55;
/** The stripes the page holds up to the eyes: their periods, degrees. */
export const PERIODS = [90.0, 30.0, 10.0, 3.0, 1.0] as const;
export const HERITABILITY = 0.5;
export const VARIATION = 0.01;
export const PAPER_STEPS = 1829;
export const LIGHT_LOG10 = [4.0, 8.0] as const;
export const INTENSITY = [0.001, 0.1] as const;
export const MOST_TRIES = 4000;

/** The engine's `Setup`: the scene's light as a power of ten, whether a lens can come about, how strictly is chosen. */
export interface Setup {
  light_log10: number;
  lens: boolean;
  intensity: number;
}

/** The engine's `Eye`: steps of narrowing, and hundredths of a finished lens. */
export interface Eye {
  narrowed: number;
  lens: number;
}

/** The engine's `EyeFigures`. */
export interface EyeFigures {
  bend_deg: number;
  opening: number;
  depth: number;
  spot: number;
  angle_deg: number;
  photons: number;
  finest_deg: number | null;
  stripes: number[];
}

/** The engine's `Pair`: the eye that keeps the better, the eye that keeps everything. */
export interface Pair {
  better: Eye;
  any: Eye;
  tries: number;
  kept: number;
}

export const FLAT: Eye = { narrowed: 0, lens: 0 };
export const BEGUN: Pair = { better: FLAT, any: FLAT, tries: 0, kept: 0 };

function setupOk(s: Setup): void {
  if (!(s.light_log10 >= LIGHT_LOG10[0] && s.light_log10 <= LIGHT_LOG10[1])) {
    throw new Error(`the light is 10^${LIGHT_LOG10[0]} to 10^${LIGHT_LOG10[1]} photons`);
  }
  if (!(s.intensity >= INTENSITY[0] && s.intensity <= INTENSITY[1])) {
    throw new Error(`the intensity of selection is ${INTENSITY[0]} to ${INTENSITY[1]}`);
  }
}

function eyeOk({ narrowed, lens }: Eye): void {
  if (!(narrowed >= 0 && narrowed <= NARROWEST && lens >= 0 && lens <= LENS_STEPS)) {
    throw new Error(`an eye has 0 to ${NARROWEST} steps of narrowing and 0 to ${LENS_STEPS} of lens`);
  }
}

/** The solid angle of a cone `angleDeg` across. */
function coneSr(angleDeg: number): number {
  return 2 * Math.PI * (1 - Math.cos((angleDeg * TO_RAD) / 2));
}

/** What is left of the contrast of stripes `periodDeg` apart if a cell sees `angleDeg` at once. */
function contrast(angleDeg: number, periodDeg: number): number {
  return Math.exp(-(((Math.PI * angleDeg) / periodDeg) ** 2) / (4 * Math.log(2)));
}

/** `φ` with `sin φ/φ = opening`, by halving. */
function bendOf(opening: number): number {
  let [low, high]: [number, number] = [0, Math.PI];
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    if (Math.sin(middle) > opening * middle) low = middle;
    else high = middle;
  }
  return low;
}

/** What this eye makes of the scene. */
export function look(s: Setup, eye: Eye): EyeFigures {
  setupOk(s);
  eyeOk(eye);
  const opening = (1 + STEP) ** -eye.narrowed;
  const bend = eye.narrowed > 0 ? bendOf(opening) : 0;
  const depth = eye.narrowed > 0 ? (1 - Math.cos(bend)) / (2 * bend) : 0;
  const focused = ((eye.lens / LENS_STEPS) * depth) / ((MATTHIESSEN / 2) * opening);
  const spot = opening * Math.abs(1 - focused);
  const angle = 2 * Math.atan2(Math.hypot(spot, CELL), 2 * depth) * TO_DEG;
  const photons = ((10 ** s.light_log10 * Math.PI) / 4) * opening ** 2 * coneSr(angle);
  const finest = photons > 1 ? (angle * Math.PI) / (2 * Math.sqrt((Math.log(2) * Math.log(photons)) / 2)) : null;
  return {
    bend_deg: bend * TO_DEG,
    opening,
    depth,
    spot,
    angle_deg: angle,
    photons,
    finest_deg: finest,
    stripes: PERIODS.map((period) => contrast(angle, period)),
  };
}

function finer(s: Setup, fresh: Eye, old: Eye): boolean {
  const told = look(s, fresh).finest_deg;
  const before = look(s, old).finest_deg;
  return told !== null && (before === null || told < before);
}

const clamp = (v: number, most: number) => Math.min(Math.max(v, 0), most);

/** The eye with one part changed: opening narrower or wider, lens stronger or weaker; at an end it stays. */
function changed(eye: Eye, choice: number): Eye {
  return {
    narrowed: clamp(eye.narrowed + [1, -1, 0, 0][choice], NARROWEST),
    lens: clamp(eye.lens + [0, 0, 1, -1][choice], LENS_STEPS),
  };
}

const choices = (s: Setup): number => (s.lens ? 4 : 2);

/** One more blind change, the same for both eyes. */
export function tried(s: Setup, pair: Pair, seed: number): Pair {
  if (pair.tries >= MOST_TRIES) throw new Error(`a run has at most ${MOST_TRIES} tries`);
  const choice = Math.floor(draw(seed, pair.tries) * choices(s));
  const fresh = changed(pair.better, choice);
  const keeps = finer(s, fresh, pair.better);
  return {
    better: keeps ? fresh : pair.better,
    any: changed(pair.any, choice),
    tries: pair.tries + 1,
    kept: pair.kept + (keeps ? 1 : 0),
  };
}

const everyChange = (s: Setup, eye: Eye): Eye[] =>
  Array.from({ length: choices(s) }, (_, choice) => changed(eye, choice));

/** Whether no single step makes this eye any better. */
export function settled(s: Setup, eye: Eye): boolean {
  return !everyChange(s, eye).some((fresh) => finer(s, fresh, eye));
}

/** The shortest way up: at every step the best of the possible changes, until none is better. */
export function route(s: Setup): Eye[] {
  const way: Eye[] = [FLAT];
  const height = (eye: Eye) => look(s, eye).finest_deg ?? Infinity;
  for (;;) {
    const here = way[way.length - 1];
    if (settled(s, here)) return way;
    way.push(everyChange(s, here).reduce((best, eye) => (height(eye) < height(best) ? eye : best)));
  }
}

/** One chance in ten to this power: so many draws in a row that all bring the one change wanted. */
export function oddsLog10(s: Setup, steps: number): number {
  return steps * Math.log10(choices(s));
}

/** `h²·i·V`: by what share of itself a trait changes in one generation. */
export function response(intensity: number): number {
  return HERITABILITY * intensity * VARIATION;
}

/** How many generations so many steps of one per cent take, one after the other. */
export function generations(steps: number, intensity: number): number {
  return (steps * Math.log1p(STEP)) / Math.log1p(response(intensity));
}

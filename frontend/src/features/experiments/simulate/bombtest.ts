/**
 * Testing without touching, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quantum_bomb.py` — the photon's way from splitter to splitter, how many end
 * where, and the photons drawn from a seed (Mulberry32) — held to it by `simulate.test.ts`.
 *
 * Why here: a slider changes the whole chain at once, and photon after photon flies at sixty frames a second. The
 * generator works on 32-bit integers, so a seed gives the same photons here as in the engine. The page's start comes
 * with the defaults. A change to the model is made in Python first.
 */

export type Way = "sensor" | "empty";
export const WAYS: readonly Way[] = ["sensor", "empty"];
export const SPLITTERS: readonly [number, number] = [2, 50];
export const LOSS_PCT: readonly [number, number] = [0, 10];
export const PHOTONS = 2000;
const ROUNDING = 1e-12;

export type End = "dark" | "bright" | "swallowed" | "lost";

/** The engine's `Setup`. */
export interface Setup {
  way: Way;
  splitters: number;
  loss_pct: number;
}

/** The engine's `Passage`: between a splitter and the next, as shares of all photons sent. */
export interface Passage {
  upper: number;
  lower: number;
  swallowed: number;
  lost: number;
}

/** The engine's `Course`. */
export interface Course {
  passages: Passage[];
  dark: number;
  bright: number;
}

/** The engine's `Figures`. */
export interface BombtestFigures {
  dark: number;
  bright: number;
  swallowed: number;
  lost: number;
  crossing: number;
  efficiency: number | null;
}

/** The engine's `Fate`: how one photon ends, and behind which splitter. */
export interface Fate {
  end: End;
  splitter: number;
}

/** The same refusals as the engine's `Setup`. */
function check({ way, splitters, loss_pct }: Setup): void {
  if (!WAYS.includes(way)) throw new Error(`in the way is one of ${WAYS.join(", ")}`);
  if (!(Number.isInteger(splitters) && splitters >= SPLITTERS[0] && splitters <= SPLITTERS[1]))
    throw new Error(`the splitters are a whole number from ${SPLITTERS[0]} to ${SPLITTERS[1]}`);
  if (!(loss_pct >= LOSS_PCT[0] && loss_pct <= LOSS_PCT[1]))
    throw new Error(`the loss is ${LOSS_PCT[0]} to ${LOSS_PCT[1]} percent`);
}

/** The photon's way, splitter by splitter. */
export function course(setup: Setup): Course {
  check(setup);
  const turn = Math.PI / (2 * setup.splitters);
  const kept = 1 - setup.loss_pct / 100;
  const passages: Passage[] = [];
  let above = 1;
  let below = 0;
  let underWay = 1;
  for (let k = 1; ; k++) {
    [above, below] = [above * Math.cos(turn) - below * Math.sin(turn), above * Math.sin(turn) + below * Math.cos(turn)];
    const upper = underWay * above ** 2;
    const lower = underWay * below ** 2;
    if (k === setup.splitters) return { passages, dark: upper, bright: lower };
    let swallowed = 0;
    if (setup.way === "sensor") {
      swallowed = lower;
      underWay = upper;
      above = 1;
      below = 0;
    }
    passages.push({ upper, lower, swallowed, lost: underWay * (1 - kept) });
    underWay *= kept;
  }
}

/** How the photons end. */
export function figures(setup: Setup): BombtestFigures {
  const { passages, dark, bright } = course(setup);
  const swallowed = passages.reduce((sum, passage) => sum + passage.swallowed, 0);
  return {
    dark,
    bright,
    swallowed,
    lost: passages.reduce((sum, passage) => sum + passage.lost, 0),
    crossing: Math.sin(Math.PI / (2 * setup.splitters)) ** 2,
    efficiency: setup.way === "sensor" ? dark / (dark + swallowed) : null,
  };
}

/** Mulberry32 from `seed`: a draw in [0, 1) per call. */
function uniforms(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The end the number `draw` falls on, the ends laid side by side in the order of the way. */
function fate({ passages, dark }: Course, draw: number): Fate {
  let left = draw;
  for (const [k, passage] of passages.entries()) {
    left -= passage.swallowed;
    if (left < 0) return { end: "swallowed", splitter: k + 1 };
    left -= passage.lost;
    if (left < 0) return { end: "lost", splitter: k + 1 };
  }
  // With nothing in the way the dark detector's share is naught but for rounding, and no draw may fall on it.
  return { end: left < dark && dark > ROUNDING ? "dark" : "bright", splitter: passages.length + 1 };
}

/** How each of a draw's photons ends, in the order they are sent. */
export function fates(setup: Setup, seed: number): Fate[] {
  if (!(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32))
    throw new Error("the seed is a whole number of 32 bits");
  const way = course(setup);
  const draw = uniforms(seed);
  return Array.from({ length: PHOTONS }, () => fate(way, draw()));
}

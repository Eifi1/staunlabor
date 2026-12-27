/**
 * Which note was that, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/pitch_detection.py` — the snippet a
 * tuner hears, how well it fits itself after every shift, which peak is taken
 * and which note that is — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing follows the reader's shift. A change to the model is
 * made in Python first.
 */

export const RATE_HZ = 22050;
export const WINDOW = 551;
export const SOUNDS = {
  pure: [1],
  full: [1, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6],
  octave: [0.25, 1, 0.2, 0.5, 0.1, 0.3],
  missing: [0, 1, 0.8, 0.6, 0.4, 0.2],
} as const;
const A4_KEY = 49;
const A4_HZ = 440;
const KEYS = [20, 49] as const;
export const CENTS = [-45, 45] as const;
export const HISS_PCT = [0, 100] as const;
export const ENOUGH_PCT = [50, 100] as const;
export const SHIFT_MS = [0, 24.9] as const;
const EVEN = 1e-9;
const HALF_WAY = 50;
const PUSHED = 300;
export const SNIPPETS = 100;

export type Sound = keyof typeof SOUNDS;
type Verdict = "right" | "edge" | "pushed" | "high" | "low";

/** The engine's `Setup`. */
export interface Setup {
  key: number;
  cents: number;
  sound: Sound;
  hiss_pct: number;
  seed: number;
  enough_pct: number;
  shift_ms: number;
}

/** The engine's `Peak`. */
interface Peak {
  lag: number;
  match: number;
  sample: number;
}

/** The engine's `Figures`. */
export interface Figures {
  true_hz: number;
  found_ms: number;
  found_match: number;
  found_hz: number;
  key: number;
  cents: number;
  whole_cents: number;
  periods: number;
  verdict: Verdict;
  highest: number;
  hand_match: number;
  hand_hz: number;
}

const within = (v: number, [least, most]: readonly [number, number]) => v >= least && v <= most;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!Number.isInteger(setup.key) || !within(setup.key, KEYS)) {
    throw new Error("the string is a key from 20 (E2) to 49 (A4)");
  }
  if (!Object.hasOwn(SOUNDS, setup.sound)) throw new Error("the sound is pure, full, octave or missing");
  if (!Number.isInteger(setup.seed) || !within(setup.seed, [0, 2 ** 32 - 1])) {
    throw new Error("the hiss is a whole number from 0 on");
  }
  const bounds: [string, number, readonly [number, number]][] = [
    ["string is out of tune by", setup.cents, CENTS],
    ["hiss, %, is", setup.hiss_pct, HISS_PCT],
    ["share that is good enough, %, is", setup.enough_pct, ENOUGH_PCT],
    ["shift, ms, is", setup.shift_ms, SHIFT_MS],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!within(value, [low, high])) throw new Error(`the ${name} ${low} to ${high}`);
  }
}

function keyHz(key: number, cents = 0): number {
  return A4_HZ * 2 ** ((key - A4_KEY) / 12 + cents / 1200);
}

function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function snippet(setup: Setup): number[] {
  const strengths: readonly number[] = SOUNDS[setup.sound];
  const size = Math.sqrt(2 / strengths.reduce((sum, a) => sum + a * a, 0));
  const turn = (2 * Math.PI * keyHz(setup.key, setup.cents)) / RATE_HZ;
  const draw = mulberry(setup.seed);
  const loud = (Math.sqrt(3) * setup.hiss_pct) / 100;
  return Array.from({ length: 2 * WINDOW }, (_, j) => {
    const clean = strengths.reduce((sum, a, n) => sum + a * Math.sin((n + 1) * turn * j), 0);
    return size * clean + loud * (2 * draw() - 1);
  });
}

export function matchCurve(samples: readonly number[]): number[] {
  let own = 0;
  for (let j = 0; j < WINDOW; j++) own += samples[j] * samples[j];
  let energy = own;
  const out: number[] = [];
  for (let lag = 0; lag <= WINDOW; lag++) {
    let both = 0;
    for (let j = 0; j < WINDOW; j++) both += samples[j] * samples[j + lag];
    out.push((2 * both) / (own + energy));
    if (lag < WINDOW) energy += samples[lag + WINDOW] ** 2 - samples[lag] ** 2;
  }
  return out;
}

function between(curve: readonly number[], i: number): Peak {
  if (i + 1 >= curve.length) return { lag: i, match: curve[i], sample: i };
  const [left, here, right] = [curve[i - 1], curve[i], curve[i + 1]];
  const bend = left - 2 * here + right;
  if (bend >= 0) return { lag: i, match: here, sample: i };
  const off = (left - right) / (2 * bend);
  return { lag: i + off, match: here - ((left - right) * off) / 4, sample: i };
}

export function peaks(curve: readonly number[]): Peak[] {
  const found: Peak[] = [];
  let top: number | null = null;
  let ready = false;
  curve.forEach((fit, i) => {
    if (fit <= 0) {
      if (top !== null) found.push(between(curve, top));
      top = null;
      ready = true;
    } else if (ready && (top === null || fit > curve[top])) {
      top = i;
    }
  });
  if (top !== null) found.push(between(curve, top));
  return found;
}

const highestOf = (found: readonly Peak[]) => Math.max(...found.map((peak) => peak.match));

function choose(found: readonly Peak[], enoughPct: number): Peak {
  const least = (highestOf(found) * enoughPct) / 100 - EVEN;
  return found.find((peak) => peak.match >= least) ?? found[0];
}

function side(centsOff: number): "right" | "high" | "low" {
  if (Math.abs(centsOff) <= HALF_WAY) return "right";
  return centsOff > 0 ? "high" : "low";
}

function verdictOf(centsOff: number, sameKey: boolean): Verdict {
  if (Math.abs(centsOff) <= HALF_WAY) return sameKey ? "right" : "edge";
  return Math.abs(centsOff) < PUSHED ? "pushed" : side(centsOff);
}

const centsFrom = (hz: number, fromHz: number) => 1200 * Math.log2(hz / fromHz);

export function figures(setup: Setup): Figures {
  checkSetup(setup);
  const curve = matchCurve(snippet(setup));
  const found = peaks(curve);
  const best = choose(found, setup.enough_pct);
  const truth = keyHz(setup.key, setup.cents);
  const hz = RATE_HZ / best.lag;
  const key = Math.floor(A4_KEY + 12 * Math.log2(hz / A4_HZ) + 0.5);
  const hand = Math.floor((setup.shift_ms * RATE_HZ) / 1000 + 0.5);
  return {
    true_hz: truth,
    found_ms: (1000 * best.lag) / RATE_HZ,
    found_match: best.match,
    found_hz: hz,
    key,
    cents: centsFrom(hz, keyHz(key)),
    whole_cents: centsFrom(RATE_HZ / best.sample, keyHz(key)),
    periods: Math.floor(truth / hz + 0.5),
    verdict: verdictOf(centsFrom(hz, truth), key === setup.key),
    highest: highestOf(found),
    hand_match: curve[hand],
    hand_hz: hand ? RATE_HZ / hand : 0,
  };
}

export function tally(setup: Setup, enoughPcts: readonly number[], snippets = SNIPPETS): [number, number, number][] {
  checkSetup(setup);
  const truth = keyHz(setup.key, setup.cents);
  const counts = enoughPcts.map((): [number, number, number] => [0, 0, 0]);
  for (let seed = 0; seed < snippets; seed++) {
    const found = peaks(matchCurve(snippet({ ...setup, seed })));
    enoughPcts.forEach((enough, i) => {
      const where = side(centsFrom(RATE_HZ / choose(found, enough).lag, truth));
      counts[i][(["right", "high", "low"] as const).indexOf(where)] += 1;
    });
  }
  return counts;
}

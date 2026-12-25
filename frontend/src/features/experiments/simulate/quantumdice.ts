/**
 * The dice nobody can know, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quantum_random.py` — Park and Miller's generator, the photon's stand-in
 * (Mulberry32), the digits of π, the machine that strikes out seeds and bets, NIST's two tests and von Neumann's pairs —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the bits fall while the reader watches, and every slider is answered at once. Both generators work on whole
 * numbers below 2⁵³, so a seed gives the same bits here as in the engine. There is no route; a change is made in Python
 * first. The complementary error function, which JavaScript lacks, is worked out here to the engine's.
 */

export const SEED_BITS: readonly [number, number] = [4, 16];
export const MOST_BITS = 200;
export const THROUGH: readonly [number, number] = [0.1, 0.9];
/** Bets are counted from the bit after this one on. */
export const LEARNING = 33;
/** NIST's shortest row, and the P-value under which it calls a row not random. */
export const TEST_BITS = 100;
export const TEST_LEVEL = 0.01;
export const MIRROR_BITS = 2000;

const SOURCES = ["computer", "photon", "pi"] as const;
const MODULUS = 2_147_483_647;
const MULTIPLIER = 16_807;
const MIRROR_PAIRS = 16;
const SEEDS_A_SECOND = 1e9;
const LONGEST_SEED = 256;
const MASK = 0xffffffff;
/** The first 200 binary digits of π, four to a sign. */
const PI = "c90fdaa22168c234c4c6628b80dc1cd129024e088a67cc7402";

export type Source = (typeof SOURCES)[number];

/** Whose bits fall, the computer's seed and its length, the photons' draw, the bits so far, the uneven mirror's share. */
export interface Setup {
  source: Source;
  seed_bits: number;
  seed: number;
  photon_seed: number;
  bits: number;
  through: number;
}

/** One bit: the machine's bet, what fell, how many seeds still fit after it, and the only one (naught if there is none). */
export interface Turn {
  bet: number;
  bit: number;
  left: number;
  only: number;
}

export interface QuantumdiceFigures {
  left: number;
  only: number | null;
  counted: number;
  won: number;
  ones: number;
  frequency_p: number | null;
  runs_p: number | null;
  usual_bits: number;
  search_s: number;
}

/** The uneven mirror's bits, before and after von Neumann's trick. */
interface Mirror {
  raw: number[];
  raw_ones: number;
  raw_p: number;
  kept: number;
  kept_ones: number;
  kept_p: number;
}

function check(setup: Setup): void {
  if (!SOURCES.includes(setup.source)) throw new Error(`the source is one of ${SOURCES.join(", ")}`);
  const whole: [number, number, number, string][] = [
    [setup.seed_bits, SEED_BITS[0], SEED_BITS[1], "the seed's length, bits,"],
    [setup.seed, 1, 2 ** SEED_BITS[1], "the seed"],
    [setup.photon_seed, 0, MASK, "the photons' draw"],
    [setup.bits, 0, MOST_BITS, "the bits so far"],
  ];
  for (const [value, least, most, what] of whole)
    if (!Number.isInteger(value) || value < least || value > most)
      throw new Error(`${what} is a whole number from ${least} to ${most}`);
  if (setup.seed > 2 ** setup.seed_bits) throw new Error("the seed is no longer than its bits allow");
  if (!(setup.through >= THROUGH[0] && setup.through <= THROUGH[1]))
    throw new Error(`the share let through is ${THROUGH[0]} to ${THROUGH[1]}`);
}

const step = (state: number): number => (MULTIPLIER * state) % MODULUS;

/** The bit of a number: 1 in the upper half of the range. */
const upper = (state: number): number => (2 * state >= MODULUS ? 1 : 0);

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** `count` photons at a mirror that lets the share `through` pass: 1 behind it, 0 thrown back. */
function photons(seed: number, count: number, through: number): number[] {
  return Array.from({ length: count }, (_, i) => (draw(seed, i) < through ? 1 : 0));
}

/** The `MOST_BITS` bits of the setup's source. */
function fallen(setup: Setup): number[] {
  if (setup.source === "photon") return photons(setup.photon_seed, MOST_BITS, 0.5);
  if (setup.source === "pi")
    return Array.from({ length: MOST_BITS }, (_, i) => (parseInt(PI[i >> 2], 16) >> (3 - (i % 4))) & 1);
  let state = step(setup.seed);
  return Array.from({ length: MOST_BITS }, () => {
    state = step(state);
    return upper(state);
  });
}

/** The machine at work over all `MOST_BITS` bits of the source, whatever `setup.bits` says. */
export function watch(setup: Setup): Turn[] {
  check(setup);
  let seeds = Array.from({ length: 2 ** setup.seed_bits }, (_, i) => i + 1);
  let states = seeds.map((seed) => step(step(seed)));
  let last = 1;
  return fallen(setup).map((bit) => {
    let ones = 0;
    for (const state of states) ones += upper(state);
    const bet = states.length === 0 ? last : 2 * ones >= states.length ? 1 : 0;
    const keptSeeds: number[] = [];
    const keptStates: number[] = [];
    for (let i = 0; i < states.length; i++) {
      if (upper(states[i]) !== bit) continue;
      keptSeeds.push(seeds[i]);
      keptStates.push(step(states[i]));
    }
    seeds = keptSeeds;
    states = keptStates;
    last = bit;
    return { bet, bit, left: seeds.length, only: seeds.length === 1 ? seeds[0] : 0 };
  });
}

/** The complementary error function, `z ≥ 0`: its series up to 2.5, its continued fraction beyond. */
function erfc(z: number): number {
  if (z < 2.5) {
    let term = z;
    let total = z;
    for (let n = 1; Math.abs(term) > 1e-17 * total; n++) {
      term *= (2 * z * z) / (2 * n + 1);
      total += term;
    }
    return 1 - (2 / Math.sqrt(Math.PI)) * Math.exp(-z * z) * total;
  }
  let deep = z;
  for (let k = 100; k > 0; k--) deep = z + k / 2 / deep;
  return Math.exp(-z * z) / (Math.sqrt(Math.PI) * deep);
}

const sum = (bits: readonly number[]) => bits.reduce((a, b) => a + b, 0);

/** NIST's frequency (monobit) test: `erfc(|S|/√(2n))`, `S` the ones less the zeros. */
function frequencyP(bits: readonly number[]): number {
  return erfc(Math.abs(2 * sum(bits) - bits.length) / Math.sqrt(2 * bits.length));
}

/** NIST's runs test; naught where the ones' share is `2/√n` or more from a half. */
function runsP(bits: readonly number[]): number {
  const n = bits.length;
  const share = sum(bits) / n;
  if (Math.abs(share - 0.5) >= 2 / Math.sqrt(n)) return 0;
  const runs = 1 + bits.filter((bit, i) => i > 0 && bit !== bits[i - 1]).length;
  const even = share * (1 - share);
  return erfc(Math.abs(runs - 2 * n * even) / (2 * Math.sqrt(2 * n) * even));
}

/** The bits until none of the `2^k − 1` wrong seeds is left, on average. */
function usualBits(seedBits: number): number {
  const wrong = 2 ** seedBits - 1;
  let total = 1;
  for (let n = 1; n < seedBits + 60; n++) total -= Math.expm1(wrong * Math.log1p(-(2 ** -n)));
  return total;
}

/** Seconds to try every seed of `seedBits` bits once, at a billion a second. */
export function searchS(seedBits: number): number {
  if (!(seedBits >= 1 && seedBits <= LONGEST_SEED)) throw new Error(`a seed is 1 to ${LONGEST_SEED} bits long`);
  return 2 ** seedBits / SEEDS_A_SECOND;
}

/** The page's figures after `setup.bits` bits of `turns`, which `watch` gave. */
export function figures(setup: Setup, turns: readonly Turn[]): QuantumdiceFigures {
  check(setup);
  const fell = turns.slice(0, setup.bits);
  const counted = fell.slice(LEARNING);
  const bits = fell.map((turn) => turn.bit);
  const tested = bits.length >= TEST_BITS;
  const end = fell.at(-1);
  const left = end ? end.left : 2 ** setup.seed_bits;
  return {
    left,
    only: end && left === 1 ? end.only : null,
    counted: counted.length,
    won: counted.filter((turn) => turn.bet === turn.bit).length,
    ones: sum(bits),
    frequency_p: tested ? frequencyP(bits) : null,
    runs_p: tested ? runsP(bits) : null,
    usual_bits: usualBits(setup.seed_bits),
    search_s: searchS(setup.seed_bits),
  };
}

/** `MIRROR_BITS` photons at the uneven mirror, and what von Neumann's trick keeps of them. */
export function mirror(setup: Setup): Mirror {
  check(setup);
  const raw = photons(setup.photon_seed, MIRROR_BITS, setup.through);
  const kept = raw.filter((bit, i) => i % 2 === 0 && bit !== raw[i + 1]);
  return {
    raw: raw.slice(0, 2 * MIRROR_PAIRS),
    raw_ones: sum(raw),
    raw_p: frequencyP(raw),
    kept: kept.length,
    kept_ones: sum(kept),
    kept_p: kept.length ? frequencyP(kept) : 0,
  };
}

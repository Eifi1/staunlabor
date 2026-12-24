/**
 * The eavesdropper who gives herself away, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/quantum_key.py` — a photon at a filter, one flash from
 * the sender past the listener to the receiver, drawn from a seed (Mulberry32), what the two
 * have kept and compared, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader reads flash after flash and sees the answer at once. The page's start
 * comes with the defaults. A change to the model is made in Python first.
 */

export const SLANT_DEG = 45;
export const ERROR_LIMIT = 0.11002786443835955;
export const MOST_NOISE_PCT = 15;
export const LEAST_COMPARED = 5;
export const MOST_COMPARED = 80;
export const MOST_FLASHES = 100_000;
export const DRAWS = 8;

export type Filter = "coin" | "fixed";
export const FILTERS: readonly Filter[] = ["coin", "fixed"];
export type Choice = "auto" | "pass" | "upright" | "slanted";
export const CHOICES: readonly Choice[] = ["auto", "pass", "upright", "slanted"];

/** The engine's `Setup`. */
export interface Setup {
  read_pct: number;
  filter: Filter;
  filter_deg: number;
  noise_pct: number;
  compared: number;
}

/** The engine's `Flash`: directions in degrees, 0 lying, 90 upright. */
export interface Flash {
  bit: number;
  slanted: boolean;
  sent_deg: number;
  read_deg: number | null;
  read_bit: number | null;
  arrives_deg: number;
  asked_slanted: boolean;
  got_bit: number;
  kept: boolean;
  wrong: boolean;
}

/** The engine's `Tally`. */
export interface Tally {
  sent: number;
  kept: number;
  compared: number;
  wrong: number;
  secret: number;
}

/** The engine's `PhotonkeyFigures`. */
export interface PhotonkeyFigures {
  spoiled_upright: number;
  spoiled_slanted: number;
  error: number;
  unseen: number;
  learned_bits: number;
  guess_right: number;
  key_left: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.read_pct >= 0 && s.read_pct <= 100)) throw new Error("the listener reads 0 to 100 % of the flashes");
  if (!FILTERS.includes(s.filter)) throw new Error("the filter is chosen by a coin or fixed");
  if (!(s.filter_deg >= 0 && s.filter_deg <= SLANT_DEG)) {
    throw new Error(`the filter is turned by 0 to ${SLANT_DEG} degrees`);
  }
  if (!(s.noise_pct >= 0 && s.noise_pct <= MOST_NOISE_PCT)) {
    throw new Error(`the line spoils 0 to ${MOST_NOISE_PCT} % of the bits`);
  }
  if (!(Number.isInteger(s.compared) && s.compared >= LEAST_COMPARED && s.compared <= MOST_COMPARED)) {
    throw new Error(`the two compare ${LEAST_COMPARED} to ${MOST_COMPARED} bits`);
  }
}

const radians = (deg: number) => (deg * Math.PI) / 180;

const passShare = (photonDeg: number, filterDeg: number) => (1 + Math.cos(radians(2 * (photonDeg - filterDeg)))) / 2;

/** How likely a kept bit is wrong after her filter: sent with `+`, sent with `×`. */
export function spoiled(filterDeg: number): readonly [number, number] {
  const double = radians(2 * filterDeg);
  return [Math.sin(double) ** 2 / 2, Math.cos(double) ** 2 / 2];
}

function entropy(share: number): number {
  if (share === 0 || share === 1) return 0;
  return -share * Math.log2(share) - (1 - share) * Math.log2(1 - share);
}

/** `1 − 2h(e)`, not below naught: the share of the bits that a secret key keeps. */
export function keyLeft(error: number): number {
  return error < ERROR_LIMIT ? Math.max(0, 1 - 2 * entropy(error)) : 0;
}

/** Mulberry32's draw number `n` (from 1) after `seed`: its state only counts up. */
function drawAt(seed: number, n: number): number {
  const state = (seed + Math.imul(n, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const READ_AT = { pass: null, upright: 0, slanted: SLANT_DEG } as const;

function checkPhoton(seed: number, index: number, choice: Choice): void {
  if (!(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32)) throw new Error("a seed is a whole number of 32 bits");
  if (!(Number.isInteger(index) && index >= 0 && index < MOST_FLASHES)) {
    throw new Error(`a flash has a number from 0 to below ${MOST_FLASHES}`);
  }
  if (!CHOICES.includes(choice)) throw new Error("a flash is read upright, slanted, as set or not at all");
}

/** The angle at which the listener reads, `null` if she lets the photon pass: as `s` has her, by
 *  two draws, or as the visitor chose. */
function readAt(s: Setup, choice: Choice, reads: number, coin: number): number | null {
  if (choice !== "auto") return READ_AT[choice];
  if (reads >= s.read_pct / 100) return null;
  if (s.filter === "fixed") return s.filter_deg;
  return coin < 0.5 ? SLANT_DEG : 0;
}

/** What a photon at `photonDeg` answers a filter: 0 along it, 1 across. */
const answer = (photonDeg: number, filterDeg: number, draw: number) =>
  draw >= passShare(photonDeg, filterDeg) ? 1 : 0;

/** Flash number `index` (from 0), read as `s` has the listener, or as the visitor chose. */
export function flash(s: Setup, seed: number, index: number, choice: Choice = "auto"): Flash {
  checkSetup(s);
  checkPhoton(seed, index, choice);
  const draws = Array.from({ length: DRAWS }, (_, n) => drawAt(seed, index * DRAWS + n + 1));
  const bit = draws[0] < 0.5 ? 1 : 0;
  const slanted = draws[1] < 0.5;
  const sent = (slanted ? SLANT_DEG : 0) + 90 * bit;
  const read = readAt(s, choice, draws[2], draws[3]);
  const readBit = read === null ? null : answer(sent, read, draws[4]);
  const arrives = read === null || readBit === null ? sent : read + 90 * readBit;
  const asked = draws[5] < 0.5;
  const measured = answer(arrives, asked ? SLANT_DEG : 0, draws[6]);
  const got = draws[7] < s.noise_pct / 100 ? 1 - measured : measured;
  const kept = asked === slanted;
  return {
    bit,
    slanted,
    sent_deg: sent,
    read_deg: read,
    read_bit: readBit,
    arrives_deg: arrives,
    asked_slanted: asked,
    got_bit: got,
    kept,
    wrong: kept && got !== bit,
  };
}

/** The kept bits that are compared aloud: the first ones. */
export function aloud(s: Setup, flashes: readonly Flash[]): Flash[] {
  return flashes.filter((f) => f.kept).slice(0, s.compared);
}

/** What the two have after `flashes`. */
export function tally(s: Setup, flashes: readonly Flash[]): Tally {
  const kept = flashes.filter((f) => f.kept).length;
  const told = aloud(s, flashes);
  return {
    sent: flashes.length,
    kept,
    compared: told.length,
    wrong: told.filter((f) => f.wrong).length,
    secret: kept - told.length,
  };
}

/** The page's numbers for `s`. */
export function figures(s: Setup): PhotonkeyFigures {
  checkSetup(s);
  const read = s.read_pct / 100;
  const coin = s.filter === "coin";
  const turn = coin ? 0 : s.filter_deg;
  const [plus, cross] = spoiled(turn);
  const mean = (plus + cross) / 2;
  const [upright, slanted] = coin ? [mean, mean] : [plus, cross];
  const right = [passShare(0, turn), passShare(SLANT_DEG, turn)];
  const listener = (read * (upright + slanted)) / 2;
  const noise = s.noise_pct / 100;
  const error = listener * (1 - noise) + noise * (1 - listener);
  return {
    spoiled_upright: upright,
    spoiled_slanted: slanted,
    error,
    unseen: (1 - error) ** s.compared,
    learned_bits: read * (1 - (entropy(right[0]) + entropy(right[1])) / 2),
    guess_right: (read * (right[0] + right[1])) / 2 + (1 - read) / 2,
    key_left: keyLeft(error),
  };
}

/**
 * Which one is Bouba?, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/bouba_kiki.py` — how often guessing
 * gets that many right, from how many on it no longer explains them, the survey's 25 languages and the game's rounds — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the chart follows the sliders, and a game is dealt at a press. The generator works on 32-bit integers (`Math.imul`, `>>>`),
 * so a seed deals the same rounds here as in the engine. Nothing a visitor answers leaves the page. Not ported: the page's start, which
 * comes with the defaults. A change to the model is made in Python first.
 */

const LIMIT = 0.05;
export const CHANCES: readonly number[] = [0.5, 0.25];
export const PEOPLE: readonly [number, number] = [1, 100];
const WORDS: readonly (readonly [string, string])[] = [
  ["bouba", "kiki"],
  ["maluma", "takete"],
  ["lumobu", "ketiki"],
  ["moluba", "kiteti"],
  ["bulomo", "tetike"],
  ["lomu", "keti"],
  ["mulobu", "tikete"],
  ["momula", "kitake"],
];
export const ROUNDS = WORDS.length;
const SPIKES = 7;
const TIP: readonly [number, number] = [0.78, 1];
const NOTCH: readonly [number, number] = [0.36, 0.54];
const SWAY = 0.5;

export type Noise = "low" | "high";
/** Two noises: where the band lies, Hz, and how loud it stays in the gap in its middle, as a share. */
export const NOISES: Record<Noise, readonly [number, number]> = { low: [300, 1], high: [1200, 0] };
/** How long a noise lasts, and from when to when the gap is, ms. */
export const NOISE_MS = 500;
const GAP_MS: readonly [number, number] = [225, 275];

/** Language, its people, those who placed both words, and whether it is mainly written in Roman letters. */
const SURVEY: readonly (readonly [string, number, number, boolean])[] = [
  ["sv", 21, 21, true],
  ["ja", 55, 49, false],
  ["en", 41, 36, true],
  ["da", 18, 15, true],
  ["de", 87, 72, true],
  ["pl", 52, 43, true],
  ["et", 45, 37, true],
  ["ko", 22, 18, false],
  ["it", 54, 44, true],
  ["fr", 57, 46, true],
  ["zu", 20, 16, true],
  ["fi", 19, 15, true],
  ["hu", 35, 27, true],
  ["es", 35, 25, true],
  ["el", 40, 26, false],
  ["th", 20, 13, false],
  ["ka", 14, 9, false],
  ["ru", 49, 30, false],
  ["pt", 59, 36, true],
  ["fa", 22, 11, false],
  ["hy", 22, 11, false],
  ["sq", 10, 5, true],
  ["tr", 38, 17, true],
  ["zh", 49, 18, false],
  ["ro", 33, 12, true],
];

const MASK = 0xffffffff;

/** The engine's `Setup`: how many were asked, how many placed the words as expected, and the chance of guessing one person's answer. */
export interface Setup {
  people: number;
  matches: number;
  chance: number;
}

/** The engine's `Figures`; `needed` is one more than `people` where no result can be beyond guessing. */
export interface Figures {
  share_pct: number;
  expected: number;
  guessing_pct: number;
  needed: number;
}

/** The engine's `Language`. */
export interface Language {
  code: string;
  people: number;
  matches: number;
  share_pct: number;
  needed: number;
}

/** The engine's `Survey`. */
interface Survey {
  languages: Language[];
  people: number;
  share_pct: number;
  roman_pct: number;
  other_pct: number;
  beyond: number;
  by_accident: number;
}

/** The engine's `Round`. */
export interface Round {
  word: string;
  sounds_round: boolean;
  round_left: boolean;
  corners: [number, number][];
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Number.isInteger(s.people)) throw new Error("people must be a whole number");
  if (!Number.isInteger(s.matches)) throw new Error("matches must be a whole number");
  if (s.people < PEOPLE[0] || s.people > PEOPLE[1]) throw new Error("people must be 1 to 100");
  if (s.matches < 0 || s.matches > s.people) throw new Error("matches must be 0 to people");
  if (!CHANCES.includes(s.chance)) throw new Error("chance must be 0.5 or 0.25");
}

/** How often guessing gets exactly 0, 1, 2 … `people` right: each from the one before. */
export function spread(people: number, chance: number): number[] {
  const odds = chance / (1 - chance);
  const shares = [(1 - chance) ** people];
  for (let right = 0; right < people; right += 1) {
    shares.push(((shares[right] * (people - right)) / (right + 1)) * odds);
  }
  return shares;
}

/** How often guessing gets that many right or more, added from the small end. */
function orMore(shares: readonly number[]): number[] {
  const sums = shares.map(() => 0);
  let total = 0;
  for (let right = shares.length - 1; right >= 0; right -= 1) {
    total += shares[right];
    sums[right] = total;
  }
  return sums;
}

/** The fewest right that guessing reaches in 5 % of surveys at most; one more than all where not even all are enough. */
function neededOf(tails: readonly number[]): number {
  const right = tails.findIndex((tail) => tail <= LIMIT);
  return right < 0 ? tails.length : right;
}

/** The page's numbers for `s`. */
export function figures(s: Setup): Figures {
  checkSetup(s);
  const tails = orMore(spread(s.people, s.chance));
  return {
    share_pct: (100 * s.matches) / s.people,
    expected: s.people * s.chance,
    guessing_pct: 100 * tails[s.matches],
    needed: neededOf(tails),
  };
}

function sharePct(rows: typeof SURVEY): number {
  return (100 * rows.reduce((sum, row) => sum + row[2], 0)) / rows.reduce((sum, row) => sum + row[1], 0);
}

/** All 25 languages, each on its own against guessing with `chance`. */
export function survey(chance: number): Survey {
  let byAccident = 0;
  const languages = SURVEY.map(([code, people, matches]) => {
    const tails = orMore(spread(people, chance));
    const needed = neededOf(tails);
    byAccident += tails[needed];
    return { code, people, matches, share_pct: (100 * matches) / people, needed };
  });
  return {
    languages,
    people: SURVEY.reduce((sum, row) => sum + row[1], 0),
    share_pct: sharePct(SURVEY),
    roman_pct: sharePct(SURVEY.filter((row) => row[3])),
    other_pct: sharePct(SURVEY.filter((row) => !row[3])),
    beyond: languages.filter((language) => language.matches >= language.needed).length,
    by_accident: byAccident,
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1): its state is the seed plus `index + 1` steps. */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** How loud `noise` is `at` ms after its beginning, as a share of its loudest. */
export function loudness(noise: Noise, at: number): number {
  if (!(at >= 0 && at < NOISE_MS)) return 0;
  return at >= GAP_MS[0] && at < GAP_MS[1] ? NOISES[noise][1] : 1;
}

/** The draws one round takes: which word, which side, then a radius and an angle for every corner. */
const DRAWS = 2 + 4 * SPIKES;

function cornersOf(seed: number, first: number): [number, number][] {
  const step = Math.PI / SPIKES;
  return Array.from({ length: 2 * SPIKES }, (_, i) => {
    const [low, high] = i % 2 ? NOTCH : TIP;
    const radius = low + (high - low) * draw(seed, first + 2 * i);
    const angle = step * (i + SWAY * (draw(seed, first + 2 * i + 1) - 0.5));
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

/** The eight rounds drawn from `seed`. */
export function deal(seed: number): Round[] {
  if (!Number.isInteger(seed) || seed < 0 || seed > MASK) {
    throw new Error("seed must be a whole number from 0 to 4294967295");
  }
  return WORDS.map(([soft, sharp], number) => {
    const first = number * DRAWS;
    const soundsRound = draw(seed, first) < 0.5;
    return {
      word: soundsRound ? soft : sharp,
      sounds_round: soundsRound,
      round_left: draw(seed, first + 1) < 0.5,
      corners: cornersOf(seed, first + 2),
    };
  });
}

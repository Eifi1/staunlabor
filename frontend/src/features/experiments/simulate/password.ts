/**
 * How long it takes to guess a password, in the browser: the engine's `password_entropy.py`, ported and held to it by `simulate.test.ts`
 * (`cases/password.json`).
 *
 * Three recipes side by side: characters drawn from a set, words drawn from a list of 7776, and the habit of one word with a digit and a
 * sign behind it. The page asks this port, not a route.
 */

/** The characters each set holds. */
export const SETS = { digits: 10, lower: 26, lower_digits: 36, letters_digits: 62, all: 94 };
export type Kind = keyof typeof SETS;
/** Words on the list: five dice. */
export const WORDS = 7776;
/** The habit's parts besides its word: a capital or not, a digit, a sign. */
export const CASES = 2;
export const DIGITS = 10;
export const SIGNS = 32;

/** Guesses a second of one graphics card of 2022, by how the fingerprint was made. */
export const RATES = { bcrypt: 184_000, sha256: 21.9755e9, md5: 164.1e9 };

type Ends = readonly [number, number];
export const LENGTH: Ends = [4, 16];
export const COUNT: Ends = [1, 8];
export const TAIL: Ends = [0, 4];
export const RATE: Ends = [1e3, 1e14];

export const YEAR_S = 365.25 * 86_400;
/** The times marked on the drawing, s: a second, a day, a year, a million years, the universe's age. */
const MARKS_S = [1, 86_400, YEAR_S, 1e6 * YEAR_S, 13.8e9 * YEAR_S];

/** The characters' set and number, the number of words, the digits at the habit's end, and the thief's guesses a second. */
export interface Setup {
  kind: Kind;
  length: number;
  words: number;
  digits: number;
  rate: number;
}

/** How many passwords a recipe can give, the same in bits, and how long the thief takes on average, s. */
interface Strength {
  count: number;
  bits: number;
  mean_s: number;
}

/** The three recipes; how many times the characters' work the words make; the bits guessed half way through in each marked time. */
export interface PasswordFigures {
  characters: Strength;
  words: Strength;
  habit: Strength;
  ratio: number;
  marks: number[];
}

const within = (value: number, [low, high]: Ends) => value >= low && value <= high;

function check(setup: Setup): void {
  if (!Object.hasOwn(SETS, setup.kind)) throw new RangeError("unknown set of characters");
  const whole = [
    ["characters", setup.length, LENGTH],
    ["words", setup.words, COUNT],
    ["digits", setup.digits, TAIL],
  ] as const;
  for (const [name, value, ends] of whole) {
    if (!Number.isInteger(value) || !within(value, ends)) throw new RangeError(`${ends[0]} to ${ends[1]} ${name}`);
  }
  if (!within(setup.rate, RATE)) throw new RangeError("1000 to 1e14 guesses a second");
}

const strength = (count: number, rate: number): Strength => ({
  count,
  bits: Math.log2(count),
  mean_s: count / (2 * rate),
});

/** Everything the page shows of a setup. */
export function figures(setup: Setup): PasswordFigures {
  check(setup);
  const { kind, length, words: number, digits, rate } = setup;
  const characters = strength(SETS[kind] ** length, rate);
  const words = strength(WORDS ** number, rate);
  const habit = strength(WORDS * CASES * DIGITS ** digits * SIGNS, rate);
  const marks = MARKS_S.map((seconds) => Math.log2(2 * rate * seconds));
  return { characters, words, habit, ratio: words.count / characters.count, marks };
}

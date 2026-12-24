/**
 * The last digit keeps watch, in the browser: a port of
 * `backend/staunlabor/domain/experiments/check_digit.py` — the sum of a bar
 * code's digits and the last one that belongs to it, the bars, and which slips
 * of the finger five rules notice — held to it by `simulate.test.ts`.
 *
 * Why here: every digit changed is weighed and drawn at once. Whole numbers but
 * for the shares. A change to the model is made in Python first.
 */

export type Digits = readonly number[];
export const DIGITS = 13;

/** The page's numbers: a pen's and a book's, both Wikipedia's examples, and a made-up
 *  number of the Swiss old-age insurance, 756 for the country and then 1 to 9 in turn. */
export const NUMBERS = {
  pen: [4, 0, 0, 6, 3, 8, 1, 3, 3, 3, 9, 3, 1],
  book: [9, 7, 8, 0, 3, 0, 6, 4, 0, 6, 1, 5, 7],
  ahv: [7, 5, 6, 1, 2, 3, 4, 5, 6, 7, 8, 9, 7],
} as const;
export type NumberName = keyof typeof NUMBERS;

/** Set A, by digit; set C is its negative, set B the mirror image of set C. "1" is dark. */
export const LEFT = [
  ...["0001101", "0011001", "0010011", "0111101", "0100011"],
  ...["0110001", "0101111", "0111011", "0110111", "0001011"],
] as const;

/** Which sets the left half takes, by the first digit. */
export const FIRST = [
  ...["AAAAAA", "AABABB", "AABBAB", "AABBBA", "ABAABB"],
  ...["ABBAAB", "ABBBAA", "ABABAB", "ABABBA", "ABBABA"],
] as const;

/** The remainder as the engine has it, never negative. */
const mod = (value: number, modulus: number) => ((value % modulus) + modulus) % modulus;
const add = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
const range = (n: number) => Array.from({ length: n }, (_, k) => k);

// ── the bar code's number ────────────────────────────────────────────────────

function checked(digits: Digits, length = DIGITS): Digits {
  if (digits.length !== length || digits.some((digit) => !range(10).includes(digit)))
    throw new Error(`the number has ${length} digits`);
  return digits;
}

/** Each digit once or three times, in turn: the terms of the sum. */
export const products = (digits: Digits): number[] =>
  checked(digits).map((digit, place) => digit * (1 + 2 * (place % 2)));

export const sum = (digits: Digits): number => add(products(digits));

/** Whether the sum is a multiple of ten. */
export const passes = (digits: Digits): boolean => sum(digits) % 10 === 0;

/** The digit that belongs after these twelve. */
export const checkDigit = (first: Digits): number => mod(-sum([...checked(first, DIGITS - 1), 0]), 10);

/** For each place the one digit that would make the sum come out if only it were changed. */
export function mends(digits: Digits): number[] {
  const over = sum(digits);
  // Where a digit counts three times, 7 less takes 21 away, and that is 1 less at the end.
  return digits.map((digit, place) => mod(digit - over * (1 + 6 * (place % 2)), 10));
}

/** The digit at `place`, counted from 0, and its right neighbour changed over. */
export function swapped(digits: Digits, place: number): number[] {
  checked(digits);
  if (!range(DIGITS - 1).includes(place)) throw new Error("this digit has no right neighbour");
  return [...digits.slice(0, place), digits[place + 1], digits[place], ...digits.slice(place + 2)];
}

// ── the bars ─────────────────────────────────────────────────────────────────

function pattern(digit: number, kind: string): string {
  const dark = LEFT[digit];
  if (kind === "A") return dark;
  const right = [...dark].map((module) => (module === "1" ? "0" : "1"));
  return (kind === "B" ? right.reverse() : right).join("");
}

/** The 95 modules from left to right, "1" dark and "0" light. */
export function bars(digits: Digits): string {
  const [first, ...others] = checked(digits);
  const drawn = others.map((digit, k) => pattern(digit, (FIRST[first] + "CCCCCC")[k]));
  return `101${drawn.slice(0, 6).join("")}01010${drawn.slice(6).join("")}101`;
}

/** The first of a digit's seven modules. The first digit has none of its own. */
export function moduleOf(place: number): number {
  if (place < 1 || !range(DIGITS).includes(place)) throw new Error("bars have the digits 1 to 12, counted from 0");
  return 3 + 7 * (place - 1) + (place > 6 ? 5 : 0);
}

// ── five rules, and what slips through ───────────────────────────────────────

/** What the sum is divided by, and what each digit counts, place by place. */
interface Rule {
  modulus: number;
  weights: readonly number[];
}

/** 10 to this power, by 97. */
const power = (exponent: number) => range(exponent).reduce((rest) => (rest * 10) % 97, 1);

/** The IBAN's are the digits of a Swiss one as they are printed, two check digits and then seventeen;
 *  in the division the country's letters and the check digits go last. */
const RULES = {
  plain: { modulus: 10, weights: range(DIGITS).map(() => 1) },
  ean: { modulus: 10, weights: range(DIGITS).map((k) => 1 + 2 * (k % 2)) },
  luhn: { modulus: 10, weights: range(16).map((k) => 2 - (k % 2)) },
  isbn: { modulus: 11, weights: range(10).map((k) => 10 - k) },
  iban: { modulus: 97, weights: [10, 1, ...range(17).map((k) => power(22 - k))] },
} satisfies Record<string, Rule>;
// Exported apart: ts-prune reads `export const … satisfies` as exports of its words.
export { RULES };
export type RuleName = keyof typeof RULES;

/** Published numbers, one a rule: Wikipedia's for the pen, for Luhn's rule, the ISBN-10 and the IBAN. */
export const EXAMPLES = {
  ean: "4006381333931",
  luhn: "17893729974",
  isbn: "0306406152",
  iban: "GB82WEST12345698765432",
} as const;

/** What a digit adds; Luhn takes the digits of the double together, 14 as 1 + 4. */
const term = (rule: RuleName, weight: number, digit: number) =>
  weight * digit - (rule === "luhn" && weight * digit > 9 ? 9 : 0);

/** The sum of a whole number under a rule; "X" is ten. The IBAN has no sum but a remainder. */
export function weighed(rule: Exclude<RuleName, "iban">, number: string): number {
  const weights = RULES[rule].weights.slice(-number.length);
  if (!number || weights.length !== number.length) throw new Error("the number is too long or empty");
  return add(weights.map((weight, k) => term(rule, weight, number[k] === "X" ? 10 : Number(number[k]))));
}

/** What an IBAN leaves when divided by 97: its first four signs go last, A counts 10, B 11, … Z 35. */
export function ibanRemainder(number: string): number {
  const signs = number.replaceAll(" ", "");
  if (!/^[0-9A-Za-z]{5,34}$/.test(signs)) throw new Error("an IBAN has at most 34 letters and digits");
  const digits = [...signs.slice(4), ...signs.slice(0, 4)].map((sign) => parseInt(sign, 36)).join("");
  // Digit by digit, as by hand: the whole number is too long for a double.
  return [...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0);
}

/** By how much the sum moves if `next` stands for `old`, as the rule sees it: 0 is unnoticed. */
function change(rule: RuleName, place: number, old: number, next: number): number {
  const { modulus, weights } = RULES[rule];
  return mod(term(rule, weights[place], next) - term(rule, weights[place], old), modulus);
}

const unnoticed = (rule: RuleName, place: number, a: number, b: number) =>
  (change(rule, place, a, b) + change(rule, place + 1, b, a)) % RULES[rule].modulus === 0;

/** Whether the rule misses it, at any place, if `ab` is typed as `ba`. */
export const swapPasses = (rule: RuleName, a: number, b: number): boolean =>
  a !== b && range(RULES[rule].weights.length - 1).some((place) => unnoticed(rule, place, a, b));

/** How many of all slips a rule notices, from 0 to 1, and how many numbers drawn at random pass. */
export interface Shares {
  digit: number;
  swap: number;
  two: number;
  random: number;
}

const PAIRS = range(100)
  .map((k) => [Math.floor(k / 10), k % 10] as const)
  .filter(([a, b]) => a !== b);

/** Every slip at every place: one digit wrong, two neighbours changed over, two digits wrong. */
export function shares(rule: RuleName): Shares {
  const { modulus, weights } = RULES[rule];
  const places = range(weights.length);
  // For every place, how many of its 90 slips move the sum by nought, by one, …
  const moves = places.map((place) => {
    const counts = range(modulus).map(() => 0);
    for (const [a, b] of PAIRS) counts[change(rule, place, a, b)] += 1;
    return counts;
  });
  const digit = add(moves.map((counts) => counts[0]));
  const swaps = places.slice(0, -1).map((place) => PAIRS.filter(([a, b]) => unnoticed(rule, place, a, b)).length);
  const couples = places.flatMap((p) => places.slice(p + 1).map((q) => [moves[p], moves[q]] as const));
  const two = couples.map(([p, q]) => add(p.map((count, by) => count * q[mod(-by, modulus)])));
  return {
    digit: 1 - digit / (places.length * PAIRS.length),
    swap: 1 - add(swaps) / (swaps.length * PAIRS.length),
    two: 1 - add(two) / (couples.length * PAIRS.length ** 2),
    random: 1 / modulus,
  };
}

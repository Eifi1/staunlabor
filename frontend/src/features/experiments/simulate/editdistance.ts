/**
 * How far one word is from another, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/edit_distance.py` — the table, one of the cheapest ways back
 * through it, how many ways there are, and the nearest words of a short list — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the table follows every letter the reader types, and no word leaves the page. There is no
 * route; a change to the model is made in Python first.
 */

export const MOST_LETTERS = 15;
const NEAR_COST = 0.5;
const KEYBOARDS: Record<string, readonly [string, string, string]> = {
  qwertz: ["QWERTZUIOPÜ", "ASDFGHJKLÖÄ", "YXCVBNM"],
  qwerty: ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"],
  azerty: ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN"],
};
const ROW_SHIFT = [0.0, 0.25, 0.75];

export type Keys = "alike" | "qwertz" | "qwerty" | "azerty";
export const KEYS: readonly Keys[] = ["alike", "qwertz", "qwerty", "azerty"];
export const WORDS: readonly string[] = [
  "HOTEL",
  "MOTEL",
  "MODEL",
  "MOTOR",
  "MOTTO",
  "LOTTO",
  "RADIO",
  "TAXI",
  "SOFA",
  "PIZZA",
  "TANGO",
  "MANGO",
];

/** The engine's `Setup`. */
export interface Setup {
  a: string;
  b: string;
  keys: Keys;
  typed: string;
}

/** The engine's `Step`: what it does, the letters of both words used up after it, and its cost. */
export interface Step {
  kind: "keep" | "change" | "drop" | "add";
  i: number;
  j: number;
  cost: number;
}

/** The engine's `Figures`. */
export interface EditFigures {
  distance: number;
  boxes: number;
  ways: number;
  shortest: number;
  place_by_place: number;
  nearest: string[];
  nearest_cost: number;
}

/** A word's letters, each whole. */
export const lettersOf = (word: string): string[] => Array.from(word);

function checkWord(word: string): string[] {
  const letters = lettersOf(word);
  if (letters.length > MOST_LETTERS) throw new Error(`a word has at most ${MOST_LETTERS} letters`);
  if (letters.some((x) => !/^\p{L}$/u.test(x) || x !== x.toUpperCase())) {
    throw new Error("a word is made of capital letters");
  }
  return letters;
}

function checkKeys(keys: string): void {
  if (!KEYS.some((k) => k === keys)) throw new Error(`the keys are one of ${KEYS.join(", ")}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  for (const word of [s.a, s.b, s.typed]) checkWord(word);
  checkKeys(s.keys);
}

/** What a reader typed as the engine takes it: its letters in capitals, the first fifteen. */
export function cleanWord(typed: string): string {
  return lettersOf(typed.normalize("NFC").toUpperCase())
    .filter((x) => /^\p{L}$/u.test(x) && x === x.toUpperCase())
    .slice(0, MOST_LETTERS)
    .join("");
}

/** The row of a key and how far to the right it stands, or none if the keyboard has no such letter. */
function place(letter: string, keys: Keys): readonly [number, number] | null {
  const rows = KEYBOARDS[keys];
  const row = rows.findIndex((letters) => letters.includes(letter));
  return row < 0 ? null : [row, rows[row].indexOf(letter) + ROW_SHIFT[row]];
}

/** What it costs to write `y` for `x`: naught for the same letter, a half for keys that touch, else one. */
export function changeCost(x: string, y: string, keys: Keys): number {
  checkKeys(keys);
  if (x === y) return 0;
  if (keys === "alike") return 1;
  const here = place(x, keys);
  const there = place(y, keys);
  if (!here || !there) return 1;
  const rows = Math.abs(here[0] - there[0]);
  const across = Math.abs(here[1] - there[1]);
  const touch = rows === 0 ? across <= 1 : rows === 1 && across < 1;
  return touch ? NEAR_COST : 1;
}

/** `D(i, j)`, the first row and column included. */
export function table(a: string, b: string, keys: Keys): number[][] {
  const down = checkWord(a);
  const right = checkWord(b);
  const rows = [Array.from({ length: right.length + 1 }, (_, j) => j)];
  down.forEach((x, i) => {
    const above = rows[i];
    const row = [i + 1];
    right.forEach((y, j) => {
      row.push(Math.min(above[j] + changeCost(x, y, keys), above[j + 1] + 1, row[j] + 1));
    });
    rows.push(row);
  });
  return rows;
}

/** One of the cheapest ways from `a` to `b`, from the first letter on. */
export function path(a: string, b: string, keys: Keys): Step[] {
  const d = table(a, b, keys);
  const down = lettersOf(a);
  const right = lettersOf(b);
  let i = down.length;
  let j = right.length;
  const steps: Step[] = [];
  while (i > 0 || j > 0) {
    const change = i > 0 && j > 0 ? changeCost(down[i - 1], right[j - 1], keys) : 0;
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + change) {
      steps.push({ kind: change > 0 ? "change" : "keep", i: i--, j: j--, cost: change });
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      steps.push({ kind: "drop", i: i--, j, cost: 1 });
    } else {
      steps.push({ kind: "add", i, j: j--, cost: 1 });
    }
  }
  return steps.reverse();
}

/** The Delannoy number: ways to write `m` and `n` letters under one another. */
export function allWays(m: number, n: number): number {
  if (!(m >= 0 && m <= MOST_LETTERS && n >= 0 && n <= MOST_LETTERS)) {
    throw new Error(`a word has at most ${MOST_LETTERS} letters`);
  }
  let row = new Array<number>(n + 1).fill(1);
  for (let i = 0; i < m; i++) {
    const above = row;
    row = [1];
    for (let j = 1; j <= n; j++) row.push(above[j - 1] + above[j] + row[j - 1]);
  }
  return row[n];
}

/** How many of the ways cost least: each box adds up those of the neighbours its number came from. */
function shortestWays(a: string, b: string, keys: Keys): number {
  const d = table(a, b, keys);
  const down = lettersOf(a);
  const right = lettersOf(b);
  const ways = d.map((row) => row.map(() => 1));
  for (let i = 1; i <= down.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      const slanting = d[i - 1][j - 1] + changeCost(down[i - 1], right[j - 1], keys) === d[i][j];
      ways[i][j] =
        (slanting ? ways[i - 1][j - 1] : 0) +
        (d[i - 1][j] + 1 === d[i][j] ? ways[i - 1][j] : 0) +
        (d[i][j - 1] + 1 === d[i][j] ? ways[i][j - 1] : 0);
    }
  }
  return ways[down.length][right.length];
}

const distance = (a: string, b: string, keys: Keys): number =>
  table(a, b, keys)[lettersOf(a).length][lettersOf(b).length];

/** The words of the list with their distance from `typed`, the nearest first, equals in the list's order. */
export function guess(typed: string, keys: Keys): [string, number][] {
  return WORDS.map((word): [string, number] => [word, distance(typed, word, keys)]).sort((x, y) => x[1] - y[1]);
}

/** The page's numbers for one setup. */
export function figures(s: Setup): EditFigures {
  checkSetup(s);
  const down = lettersOf(s.a);
  const right = lettersOf(s.b);
  const ranked = guess(s.typed, s.keys);
  const least = ranked[0][1];
  const both = Math.min(down.length, right.length);
  return {
    distance: distance(s.a, s.b, s.keys),
    boxes: down.length * right.length,
    ways: allWays(down.length, right.length),
    shortest: shortestWays(s.a, s.b, s.keys),
    place_by_place: down.slice(0, both).filter((x, k) => x !== right[k]).length + Math.abs(down.length - right.length),
    nearest: ranked.filter(([, cost]) => cost === least).map(([word]) => word),
    nearest_cost: least,
  };
}

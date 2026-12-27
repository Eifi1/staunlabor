/**
 * King minus man plus woman, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/word_vectors.py` — an
 * invented text whose words become rows of counts, "a − b + c" with every word's likeness to the result, the flat sheet through the
 * three words, and how many of the 72 questions each rule answers — held to it by `simulate.test.ts`.
 *
 * Why here: another word or another line of text answers at once. There is no route; a change is made in Python first.
 */

/** How the answer is sought: without the question's own words, among all, or without any arithmetic. */
export const RULES = ["usual", "open", "alone"] as const;
export type Rule = (typeof RULES)[number];

/** The counted neighbours, a number each in a word's row. */
export const NEIGHBOURS = [
  "crown",
  "throne",
  "castle",
  "father",
  "brother",
  "mother",
  "sister",
  "house",
  "work",
  "bread",
  "school",
  "game",
  "chess",
  "board",
] as const;

/** The nine words that become points. */
export const WORDS = ["king", "queen", "prince", "princess", "man", "woman", "boy", "girl", "pawn"] as const;
export type Word = (typeof WORDS)[number];

/** Each word's four lines of three neighbours. */
export const TEXT: Record<Word, readonly string[]> = {
  king: ["crown throne castle", "crown father castle", "throne father brother", "crown throne school"],
  queen: ["crown throne castle", "crown mother castle", "throne mother house", "crown castle sister"],
  prince: ["castle father school", "crown brother game", "castle school game", "crown throne brother"],
  princess: ["castle mother school", "crown sister game", "castle sister game", "crown throne school"],
  man: ["father house work", "house work bread", "father brother work", "house bread father"],
  woman: ["mother house work", "house work bread", "mother sister bread", "house bread mother"],
  boy: ["school game brother", "house father school", "game bread school", "house brother game"],
  girl: ["school game sister", "house mother school", "game bread sister", "house school game"],
  pawn: ["chess board game", "chess board house", "chess game board", "board chess game"],
};
/** The line the king gets once more for every line of chess, and the most of them. */
export const CHESS_LINE = "chess board game";
export const MOST_CHESS = 12;

/** The words' kinship, from which the questions are made: royal or not, grown up or not, male or not. */
const KIN: readonly (readonly [Word, readonly [number, number, number]])[] = [
  ["king", [1, 1, 1]],
  ["queen", [1, 1, 0]],
  ["prince", [1, 0, 1]],
  ["princess", [1, 0, 0]],
  ["man", [0, 1, 1]],
  ["woman", [0, 1, 0]],
  ["boy", [0, 0, 1]],
  ["girl", [0, 0, 0]],
];

/** The page's start: the question a − b + c, the king's lines from chess, and the rule by which the answer is sought. */
export interface Setup {
  a: Word;
  b: Word;
  c: Word;
  chess: number;
  rule: Rule;
}

/** What is sought, every word's cosine with it, the answer among the words allowed and the first of all; each word's place on the
 *  sheet through a, b and c (right, up, and its distance from the sheet, in counts from b) and the place of what is sought. */
export interface Reckoning {
  target: number[];
  likeness: number[];
  answer: Word;
  first: Word;
  sheet: [number, number, number][];
  spot: [number, number];
}

type Rows = Record<Word, number[]>;

const dot = (u: readonly number[], v: readonly number[]) => u.reduce((total, x, i) => total + x * v[i], 0);

/** The cosine of the angle between two rows; 0 where one of them is all naught. Whole numbers up to the root. */
function cosine(u: readonly number[], v: readonly number[]): number {
  const sizes = dot(u, u) * dot(v, v);
  return sizes > 0 ? dot(u, v) / Math.sqrt(sizes) : 0;
}

/** Every word's row: how often each neighbour stands in its lines. */
export function points(chess: number): Rows {
  if (!Number.isInteger(chess) || chess < 0 || chess > MOST_CHESS)
    throw new Error(`0 to ${MOST_CHESS} whole lines of chess`);
  const row = (word: Word) => {
    const own = [...TEXT[word], ...Array<string>(word === "king" ? chess : 0).fill(CHESS_LINE)];
    const lines = own.map((line) => line.split(" "));
    return NEIGHBOURS.map((near) => lines.filter((line) => line.includes(near)).length);
  };
  return Object.fromEntries(WORDS.map((word) => [word, row(word)])) as Rows;
}

/** The word most alike that is not barred; the first in the order of the words where two are equally so. */
function most(likeness: readonly number[], barred: readonly Word[]): Word {
  let best = -Infinity;
  let found: Word = WORDS[0];
  WORDS.forEach((word, i) => {
    if (!barred.includes(word) && likeness[i] > best) {
      best = likeness[i];
      found = word;
    }
  });
  return found;
}

/** The row sought, every word's cosine with it, and the answer the rule allows. */
function sought(rows: Rows, a: Word, b: Word, c: Word, rule: Rule) {
  const target = rule === "alone" ? rows[a] : rows[a].map((x, i) => x - rows[b][i] + rows[c][i]);
  const likeness = WORDS.map((word) => cosine(rows[word], target));
  return { target, likeness, answer: most(likeness, rule === "open" ? [] : [a, b, c]) };
}

/** Two directions of length 1 at right angles on the sheet: from b to c, and what is left of the way from b to a. */
function axes(rows: Rows, a: Word, b: Word, c: Word): [number[], number[]] {
  const over = rows[c].map((z, i) => z - rows[b][i]);
  const wide = Math.sqrt(dot(over, over));
  const right = over.map((x) => x / wide);
  const way = rows[a].map((x, i) => x - rows[b][i]);
  const along = dot(way, right);
  const rest = way.map((x, i) => x - along * right[i]);
  const high = Math.sqrt(dot(rest, rest));
  return [right, rest.map((x) => x / high)];
}

/** "a − b + c", the likeness of every word with it, and the sheet through the three. */
export function reckon({ a, b, c, chess, rule }: Setup): Reckoning {
  if (![a, b, c].every((word) => WORDS.includes(word)) || new Set([a, b, c]).size < 3)
    throw new Error("three different words of the text");
  if (!RULES.includes(rule)) throw new Error("a rule: usual, open or alone");
  const rows = points(chess);
  const { target, likeness, answer } = sought(rows, a, b, c, rule);
  const [right, up] = axes(rows, a, b, c);
  const place = (row: readonly number[]): [number, number, number] => {
    const way = row.map((x, i) => x - rows[b][i]);
    const [x, y] = [dot(way, right), dot(way, up)];
    const rest = way.map((w, i) => w - x * right[i] - y * up[i]);
    return [x, y, Math.sqrt(dot(rest, rest))];
  };
  const [x, y] = place(target);
  return {
    target,
    likeness,
    answer,
    first: most(likeness, []),
    sheet: WORDS.map((word) => place(rows[word])),
    spot: [x, y],
  };
}

/** Every "a − b + c = d" the kinship gives: b and c differ in one trait alone, a and d in the same one and the same way. */
function questions(): [Word, Word, Word, Word][] {
  const found: [Word, Word, Word, Word][] = [];
  for (const trait of [0, 1, 2]) {
    /** The word that differs in this trait alone. */
    const turned = (kin: readonly number[]) =>
      KIN.find(([, own]) => own.every((k, n) => (n === trait ? k !== kin[n] : k === kin[n])));
    for (const [b, from] of KIN) {
      for (const [a, kin] of KIN) {
        const [c, d] = [turned(from), turned(kin)];
        if (a !== b && kin[trait] === from[trait] && c && d) found.push([a, b, c[0], d[0]]);
      }
    }
  }
  return found;
}

const ASKED = questions();
/** How many questions there are. */
export const QUESTIONS = ASKED.length;

/** How many of the questions each rule answers rightly, in the order of `RULES`. */
export function score(chess: number): number[] {
  const rows = points(chess);
  return RULES.map((rule) => ASKED.filter(([a, b, c, d]) => sought(rows, a, b, c, rule).answer === d).length);
}

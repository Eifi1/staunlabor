/**
 * How much is in a message, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/entropy.py` — Shannon's entropy of a
 * text's characters or of a table of chances, Huffman's steps and words (ties
 * broken as there), the text's bits in UTF-8, in words of one length, in
 * Huffman's and at the least, its row of bits written and read back, and the
 * bent coin's tosses in blocks — held to it by `simulate.test.ts`.
 *
 * Why here: the reader types a text, and its tree and its bits follow at every
 * letter; so nothing typed leaves the browser. Whole numbers and sums, no time
 * loop. The two rarest are found with two queues instead of a heap (the
 * characters sorted once, the nodes in the order they are made, whose weights
 * never fall), which takes the same pairs. Shannon's measured figures come with
 * the port, the page's start with the defaults. A change to the model is made
 * in Python first.
 */

export const MOST_CHARACTERS = 120;
export const SOURCES = ["text", "german", "english", "shannon", "huffman", "coin", "die"] as const;
export const LEAST_SHARE = 0.5;
export const MOST_SHARE = 0.99;
export const MOST_BLOCK = 8;
export const BROKEN = "�";

export type Source = (typeof SOURCES)[number];
/** Characters and their weights, the heaviest first. */
export type Table = readonly (readonly [string, number])[];

const letters = (order: string, weights: readonly number[]): Table => [...order].map((ch, i) => [ch, weights[i]]);

export const TABLES: Readonly<Record<Exclude<Source, "text">, Table>> = {
  german: letters(
    "enisratdhulcgmobwfkzpvjyxq",
    [
      1740, 978, 755, 727, 700, 651, 615, 508, 476, 435, 344, 306, 301, 253, 251, 189, 189, 166, 121, 113, 79, 67, 27,
      4, 3, 2,
    ],
  ),
  english: letters(
    " etoinasrluhdcmpfygbwkxvqzj",
    [
      1928, 913, 706, 689, 599, 596, 575, 567, 508, 335, 334, 313, 285, 263, 235, 192, 173, 164, 133, 128, 119, 84, 73,
      69, 8, 7, 6,
    ],
  ),
  shannon: letters("ABCD", [4, 2, 1, 1]),
  huffman: [20, 18, 10, 10, 10, 6, 6, 4, 4, 4, 4, 3, 1].map((w, i) => [String(i + 1), w]),
  coin: letters("○●", [1, 1]),
  die: letters("123456", [1, 1, 1, 1, 1, 1]),
};

export const CONTEXTS = [4.7, 4.14, 3.56, 3.3] as const;
export const GUESSED: readonly (readonly [number, number, number])[] = [
  [1, 4.03, 3.19],
  [2, 3.42, 2.5],
  [3, 3.0, 2.1],
  [4, 2.6, 1.7],
  [5, 2.7, 1.7],
  [6, 2.2, 1.3],
  [7, 2.8, 1.8],
  [8, 1.8, 1.0],
  [9, 1.9, 1.0],
  [10, 2.1, 1.0],
  [11, 2.2, 1.3],
  [12, 2.3, 1.3],
  [13, 2.1, 1.2],
  [14, 1.7, 0.9],
  [15, 2.1, 1.2],
  [100, 1.3, 0.6],
];

/** The engine's `Choice`: what stands on the page, the bent coin's heads, the tosses a word takes. */
export interface Choice {
  source: Source;
  share: number;
  block: number;
}

/** The engine's `Merge`, `Code`, `TextFigures` and `Blocks`. */
export interface Merge {
  left: number;
  right: number;
  weight: number;
}

export interface Code {
  symbols: string[];
  weights: number[];
  total: number;
  ideal: number[];
  words: string[];
  merges: Merge[];
  entropy: number;
  mean: number;
  even: number;
  kraft: number;
}

export interface TextFigures {
  characters: number;
  kinds: number;
  utf8: number;
  even: number;
  huffman: number;
  least: number;
  table: number;
}

export interface Blocks {
  entropy: number;
  block: number;
  per_toss: number[];
  words: number;
  shortest: number;
  longest: number;
}

/** The engine's `Choice.__post_init__`: the same bounds, the same refusals. */
export function checkChoice(choice: Choice): void {
  if (!SOURCES.includes(choice.source)) throw new Error(`the page takes one of ${SOURCES.join(", ")}`);
  if (!(Number.isFinite(choice.share) && choice.share >= LEAST_SHARE && choice.share <= MOST_SHARE)) {
    throw new Error(`the coin falls heads with a chance from ${LEAST_SHARE} to ${MOST_SHARE}`);
  }
  if (!Number.isInteger(choice.block) || choice.block < 1 || choice.block > MOST_BLOCK) {
    throw new Error(`a word takes 1 to ${MOST_BLOCK} tosses`);
  }
}

const sum = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);

// ── the code ─────────────────────────────────────────────────────────────────

/** Huffman's steps for `weights` (the heaviest first): the two lightest joined,
 *  `k − 1` times; of a pair the heavier takes the 0, of two alike the first. */
export function mergesOf(weights: readonly number[]): Merge[] {
  if (weights.length === 0 || weights.some((w) => !(Number.isFinite(w) && w > 0))) {
    throw new Error("a code needs at least one character, each of a weight above naught");
  }
  const leaves = weights.map((w, i): [number, number] => [w, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out: Merge[] = [];
  let leaf = 0;
  let node = 0;
  const take = (): [number, number] => {
    // A character before a node of the same weight, as the engine's numbers order them.
    if (node >= out.length || (leaf < leaves.length && leaves[leaf][0] <= out[node].weight)) return leaves[leaf++];
    return [out[node].weight, weights.length + node++];
  };
  while (out.length < weights.length - 1) {
    const first = take();
    const second = take();
    const [left, right] = second[0] > first[0] ? [second[1], first[1]] : [first[1], second[1]];
    out.push({ left, right, weight: first[0] + second[0] });
  }
  return out;
}

/** Each character's word: the way down from the last merge, 0 left, 1 right. */
function wordsOf(count: number, merges: readonly Merge[]): string[] {
  const words = Array.from({ length: count + merges.length }, () => "");
  for (let j = merges.length - 1; j >= 0; j--) {
    words[merges[j].left] = `${words[count + j]}0`;
    words[merges[j].right] = `${words[count + j]}1`;
  }
  return words.slice(0, count);
}

/** Shannon's `H = −Σ p·log₂ p` of the shares `weights` make. */
export function entropyOf(weights: readonly number[]): number {
  const total = sum(weights);
  return sum(weights.map((w) => (w / total) * Math.log2(total / w)));
}

/** The entropy and Huffman's code of characters and their weights, the heaviest first. */
export function codeOf(table: Table): Code {
  const weights = table.map(([, w]) => w);
  const merges = mergesOf(weights);
  const total = sum(weights);
  const words = wordsOf(weights.length, merges);
  return {
    symbols: table.map(([s]) => s),
    weights,
    total,
    ideal: weights.map((w) => Math.log2(total / w)),
    words,
    merges,
    entropy: entropyOf(weights),
    mean: sum(merges.map((m) => m.weight)) / total,
    // ⌈log₂ k⌉: the binary digits of k − 1.
    even: 32 - Math.clz32(weights.length - 1),
    kraft: sum(words.map((w) => 2 ** -w.length)),
  };
}

// ── a text ───────────────────────────────────────────────────────────────────

/** The text as it is counted: half a surrogate pair alone as "�", cut after `MOST_CHARACTERS` characters. */
export function cleanText(text: string): string {
  return [...text]
    .slice(0, MOST_CHARACTERS)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code >= 0xd800 && code <= 0xdfff ? BROKEN : ch;
    })
    .join("");
}

/** The cleaned text's characters and how often each comes, the commonest first,
 *  equally common ones in Unicode's order. */
export function tally(text: string): Table {
  const counts = new Map<string, number>();
  for (const ch of cleanText(text)) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0].codePointAt(0) ?? 0) - (b[0].codePointAt(0) ?? 0));
}

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** What `text` (cleaned) takes, `code` being its own. */
export function textFigures(text: string, code: Code): TextFigures {
  const kinds = code.symbols.length;
  return {
    characters: code.total,
    kinds,
    utf8: 8 * bytes(cleanText(text)),
    even: code.total * code.even,
    huffman: sum(code.weights.map((w, i) => w * code.words[i].length)),
    least: code.total * code.entropy,
    table: 2 * kinds - 1 + 8 * sum(code.symbols.map(bytes)),
  };
}

/** The cleaned text in `code`'s words, one after the other, no gaps. */
export function encode(text: string, code: Code): string {
  const word = new Map(code.symbols.map((s, i) => [s, code.words[i]]));
  return [...cleanText(text)]
    .map((ch) => {
      const w = word.get(ch);
      if (w === undefined) throw new Error("the code has no word for a character of the text");
      return w;
    })
    .join("");
}

/** The first `count` characters `bits` spell, read from the left: a word is
 *  over as soon as it is one, since none begins another. */
export function decode(bits: string, count: number, code: Code): string {
  const symbol = new Map(code.words.map((w, i) => [w, code.symbols[i]]));
  let out = "";
  let at = 0;
  for (let i = 0; i < count; i++) {
    let end = at;
    while (!symbol.has(bits.slice(at, end))) {
      end += 1;
      if (end > bits.length) throw new Error("the bits end within a word");
    }
    out += symbol.get(bits.slice(at, end));
    at = end;
  }
  return out;
}

// ── the bent coin in blocks ──────────────────────────────────────────────────

/** The chances of the `2ⁿ` rows of `block` tosses, the likeliest first. */
function outcomes(share: number, block: number): number[] {
  const chances: number[] = [];
  let rows = 1;
  for (let tails = 0; tails <= block; tails++) {
    let chance = 1;
    for (let i = 0; i < block; i++) chance *= i < block - tails ? share : 1 - share;
    for (let r = 0; r < rows; r++) chances.push(chance);
    rows = Math.round((rows * (block - tails)) / (tails + 1));
  }
  return chances;
}

/** The bent coin's tosses, a Huffman word for every `n` of them. */
export function blocks(share: number, block: number): Blocks {
  checkChoice({ source: "coin", share, block });
  const perToss: number[] = [];
  let lengths: number[] = [];
  for (let n = 1; n <= MOST_BLOCK; n++) {
    const chances = outcomes(share, n);
    const merges = mergesOf(chances);
    perToss.push(sum(merges.map((m) => m.weight)) / n);
    if (n === block) lengths = wordsOf(chances.length, merges).map((w) => w.length);
  }
  return {
    entropy: entropyOf([share, 1 - share]),
    block,
    per_toss: perToss,
    words: lengths.length,
    shortest: Math.min(...lengths),
    longest: Math.max(...lengths),
  };
}

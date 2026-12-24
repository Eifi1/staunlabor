/**
 * The two tricks of a zip file, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/deflate.py` — pointers to pieces that
 * stood there before, words fixed by their lengths alone, a table of the
 * text's own, the shortest of Deflate's blocks bit by bit, the way back, what
 * each trick saves, a file packed again and again, and how few files can be
 * shortened — held to it by `simulate.test.ts`.
 *
 * Why here: the reader types a text, and its file follows at every letter; so
 * nothing typed leaves the browser. Whole numbers only, but for `rarity`. The
 * page's start comes with the defaults. A change to the model is made in
 * Python first.
 */

export const MOST_CHARACTERS = 300;
export const MOST_BACK = 1000;
export const SHORTEST = 3;
export const LONGEST = 258;
export const WINDOW = 32768;
export const SOURCES = ["text", "blah", "run", "letters"] as const;
export const PASSES = 5;
export const BROKEN = "�";

export type Source = (typeof SOURCES)[number];

export const SAMPLES: Readonly<Record<Exclude<Source, "text">, string>> = {
  blah: "Blah blah blah blah blah!",
  run: "a".repeat(300),
  letters:
    "ohrospreiuxylzblhuzgjkqbowgayfjrukmzcpwqoangcottgzbqlqarzktxinjfgzfryqrvpmlohvuptfenswymkstaqawfjssvrjqwkevgmgefobadnnkp",
};

export const END = 256;
export const LENGTH_FROM = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258,
];
export const LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
export const BACK_FROM = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145,
  8193, 12289, 16385, 24577,
];
export const BACK_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];

const many = (length: number, value: number) => Array.from({ length }, () => value);

export const FIXED = [...many(144, 8), ...many(112, 9), ...many(24, 7), ...many(8, 8)];
export const FIXED_BACK = many(32, 5);
export const TABLE_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
export const MOST_BITS = 15;
export const MOST_TABLE_BITS = 7;

/** The engine's `Choice`: what stands on the page, and how far back a pointer may reach, in bytes. */
export interface Choice {
  source: Source;
  back: number;
}

/** The engine's `Token`: where it stands, the bytes it gives, how far back it copies from (0: the byte itself). */
export interface Token {
  at: number;
  length: number;
  back: number;
}

/** The engine's `File`: its kind, its tokens, its bits, those before the first token, and each token's. */
export interface Packed {
  kind: "fixed" | "own" | "stored";
  tokens: Token[];
  bits: string;
  head: number;
  spent: number[];
}

/** The engine's `Figures`. */
export interface Figures {
  raw: number;
  words: number;
  pointers: number;
  packed: number;
  bits: number;
  pointed: number;
  copied: number;
  plain: number;
  table: number;
}

function checkReach(back: number, most: number): void {
  if (!Number.isInteger(back) || back < 0 || back > most) {
    throw new Error(`a pointer reaches 0 to ${most} whole bytes back`);
  }
}

/** The engine's `Choice.__post_init__`: the same bounds, the same refusals. */
export function checkChoice(choice: Choice): void {
  if (!SOURCES.includes(choice.source)) throw new Error(`the page takes one of ${SOURCES.join(", ")}`);
  checkReach(choice.back, MOST_BACK);
}

/** The text as it is packed: half a surrogate pair alone as "�", cut after `MOST_CHARACTERS` characters. */
export function cleanText(text: string): string {
  return [...text]
    .slice(0, MOST_CHARACTERS)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code >= 0xd800 && code <= 0xdfff ? BROKEN : ch;
    })
    .join("");
}

/** A text's bytes in UTF-8. */
export const dataOf = (text: string): number[] => [...new TextEncoder().encode(text)];

const sum = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);

// ── pointers ─────────────────────────────────────────────────────────────────

/** How many bytes from `at` on stand `d` earlier too, `most` at the most. */
function runOf(data: readonly number[], at: number, d: number, most: number): number {
  let run = 0;
  while (run < most && data[at + run] === data[at + run - d]) run += 1;
  return run;
}

/** The data as bytes and pointers: at each place the longest piece that stands
 *  up to `back` bytes earlier, the nearest of the longest. */
export function tokensOf(data: readonly number[], back: number = WINDOW): Token[] {
  checkReach(back, WINDOW);
  const out: Token[] = [];
  let at = 0;
  while (at < data.length) {
    const most = Math.min(LONGEST, data.length - at);
    let length = 0;
    let best = 0;
    for (let d = 1; d <= Math.min(back, at) && length < most; d++) {
      const run = runOf(data, at, d, most);
      if (run > length) [length, best] = [run, d];
    }
    const token = length >= SHORTEST ? { at, length, back: best } : { at, length: 1, back: 0 };
    out.push(token);
    at += token.length;
  }
  return out;
}

// ── short words ──────────────────────────────────────────────────────────────

interface Item {
  weight: number;
  symbols: number[];
}

/** Each symbol's best word length under a cap of `most` bits, 0 for one that
 *  never comes: the package-merge method. One symbol alone gets one bit. */
export function codeLengths(counts: readonly number[], most: number): number[] {
  const byWeight = (a: Item, b: Item) => a.weight - b.weight;
  const leaves = counts
    .map((weight, s): Item => ({ weight, symbols: [s] }))
    .filter((leaf) => leaf.weight > 0)
    .sort(byWeight);
  if (leaves.length > 2 ** most) throw new Error(`words of ${most} bits are too few`);
  const lengths = counts.map(() => 0);
  if (leaves.length === 1) lengths[leaves[0].symbols[0]] = 1;
  if (leaves.length < 2) return lengths;
  let row = leaves;
  for (let level = 1; level < most; level++) {
    const pairs: Item[] = [];
    for (let i = 0; i + 1 < row.length; i += 2) {
      pairs.push({
        weight: row[i].weight + row[i + 1].weight,
        symbols: [...row[i].symbols, ...row[i + 1].symbols],
      });
    }
    row = [...leaves, ...pairs].sort(byWeight);
  }
  for (const item of row.slice(0, 2 * leaves.length - 2)) for (const s of item.symbols) lengths[s] += 1;
  return lengths;
}

/** The words the lengths alone fix: shorter ones first, of one length in the
 *  symbols' order, each the last one plus one. */
export function wordsOf(lengths: readonly number[]): string[] {
  const words = lengths.map(() => "");
  const longest = Math.max(0, ...lengths);
  let code = 0;
  for (let bits = 1; bits <= longest; bits++) {
    code *= 2;
    lengths.forEach((length, symbol) => {
      if (length !== bits) return;
      words[symbol] = code.toString(2).padStart(bits, "0");
      code += 1;
    });
  }
  return words;
}

/** A number in `bits` bits, the least first, as Deflate writes all but its words. */
const number = (value: number, bits: number) =>
  Array.from({ length: bits }, (_, i) => String((value >> i) & 1)).join("");

/** The last of `firsts` that `value` reaches. */
function slot(value: number, firsts: readonly number[]): number {
  let last = 0;
  firsts.forEach((first, i) => {
    if (first <= value) last = i;
  });
  return last;
}

/** How often each byte, end and length code comes, and each distance code. */
function symbolsOf(data: readonly number[], tokens: readonly Token[]): [number[], number[]] {
  const counts = many(286, 0);
  const backs = many(30, 0);
  counts[END] = 1;
  for (const token of tokens) {
    if (token.back) {
      counts[END + 1 + slot(token.length, LENGTH_FROM)] += 1;
      backs[slot(token.back, BACK_FROM)] += 1;
    } else {
      counts[data[token.at]] += 1;
    }
  }
  return [counts, backs];
}

/** The word lengths shortened: 16 repeats the last one 3 to 6 times, 17 and 18
 *  stand for 3 to 10 and 11 to 138 naughts. */
function runsOf(lengths: readonly number[]): [number, string][] {
  const out: [number, string][] = [];
  let at = 0;
  while (at < lengths.length) {
    let run = 1;
    while (at + run < lengths.length && lengths[at + run] === lengths[at]) run += 1;
    if (lengths[at] === 0 && run >= 3) {
      run = Math.min(run, 138);
      out.push(run <= 10 ? [17, number(run - 3, 3)] : [18, number(run - 11, 7)]);
    } else if (lengths[at] && run >= 4) {
      run = Math.min(run, 7);
      out.push([lengths[at], ""], [16, number(run - 4, 2)]);
    } else {
      run = 1;
      out.push([lengths[at], ""]);
    }
    at += run;
  }
  return out;
}

/** One more than the last symbol that has a word; `least` if none has. */
const usedOf = (lengths: readonly number[], least: number) =>
  lengths.reduce((last, bits, s) => (bits ? s + 1 : last), least);

/** A table of its own, as it stands in the file before the text. */
function tableOf(lengths: readonly number[], backs: readonly number[]): string {
  const used = usedOf(lengths, 1);
  const usedBacks = usedOf(backs, 1);
  const runs = runsOf([...lengths.slice(0, used), ...backs.slice(0, usedBacks)]);
  const counts = many(19, 0);
  for (const [symbol] of runs) counts[symbol] += 1;
  const own = codeLengths(counts, MOST_TABLE_BITS);
  const words = wordsOf(own);
  const kept = Math.max(
    4,
    usedOf(
      TABLE_ORDER.map((symbol) => own[symbol]),
      1,
    ),
  );
  return [
    number(used - 257, 5) + number(usedBacks - 1, 5) + number(kept - 4, 4),
    ...TABLE_ORDER.slice(0, kept).map((symbol) => number(own[symbol], 3)),
    ...runs.map(([symbol, extra]) => words[symbol] + extra),
  ].join("");
}

// ── the file ─────────────────────────────────────────────────────────────────

/** The tokens in one of the two tables. */
function written(data: readonly number[], tokens: Token[], own: boolean): Packed {
  const [counts, backs] = symbolsOf(data, tokens);
  const lengths = own ? codeLengths(counts, MOST_BITS) : FIXED;
  const backLengths = own ? codeLengths(backs, MOST_BITS) : FIXED_BACK;
  const words = wordsOf(lengths);
  const backWords = wordsOf(backLengths);
  const head = `1${number(own ? 2 : 1, 2)}${own ? tableOf(lengths, backLengths) : ""}`;
  const parts = tokens.map((token) => {
    if (!token.back) return words[data[token.at]];
    const n = slot(token.length, LENGTH_FROM);
    const d = slot(token.back, BACK_FROM);
    return (
      words[END + 1 + n] +
      number(token.length - LENGTH_FROM[n], LENGTH_EXTRA[n]) +
      backWords[d] +
      number(token.back - BACK_FROM[d], BACK_EXTRA[d])
    );
  });
  return {
    kind: own ? "own" : "fixed",
    tokens,
    bits: head + parts.join("") + words[END],
    head: head.length,
    spent: parts.map((part) => part.length),
  };
}

/** The bytes as they are, behind the kind, the room up to a whole byte, and their number twice. */
function stored(data: readonly number[]): Packed {
  const head = `1${"0".repeat(7)}${number(data.length, 16)}${number(data.length ^ 0xffff, 16)}`;
  return {
    kind: "stored",
    tokens: tokensOf(data, 0),
    bits: head + data.map((b) => number(b, 8)).join(""),
    head: head.length,
    spent: data.map(() => 8),
  };
}

/** The shortest of Deflate's ways to write the data in one block. */
export function pack(data: readonly number[], back: number = WINDOW): Packed {
  if (data.length > 0xffff) throw new Error("one block holds at most 65535 bytes");
  const pointed = tokensOf(data, back);
  const plain = tokensOf(data, 0);
  const ways = [
    written(data, pointed, false),
    written(data, pointed, true),
    written(data, plain, true),
    written(data, plain, false),
    stored(data),
  ];
  return ways.reduce((best, way) => (way.bits.length < best.bits.length ? way : best));
}

const wholeBytes = (bits: number) => Math.ceil(bits / 8);

/** The bits as bytes, each byte's least bit first, the last filled with naughts. */
export function bytesOf(bits: string): number[] {
  return Array.from({ length: wholeBytes(bits.length) }, (_, i) =>
    [...bits.slice(8 * i, 8 * i + 8)].reduce((byte, bit, k) => byte + (bit === "1" ? 2 ** k : 0), 0),
  );
}

// ── the way back ─────────────────────────────────────────────────────────────

/** Reads a file's bits from the front. */
class Reader {
  private readonly bits: string;
  private at = 0;

  constructor(data: readonly number[]) {
    this.bits = data.map((b) => number(b, 8)).join("");
  }

  take(count: number): string {
    if (this.at + count > this.bits.length) throw new Error("the file ends too early");
    this.at += count;
    return this.bits.slice(this.at - count, this.at);
  }

  number(count: number): number {
    return [...this.take(count)].reduce((value, bit, k) => value + (bit === "1" ? 2 ** k : 0), 0);
  }

  /** The next word's symbol: over as soon as it is one, since none begins another. */
  symbol(words: ReadonlyMap<string, number>): number {
    let word = "";
    for (;;) {
      word += this.take(1);
      const symbol = words.get(word);
      if (symbol !== undefined) return symbol;
      if (word.length > MOST_BITS) throw new Error("no such word in the table");
    }
  }
}

const lookup = (lengths: readonly number[]) =>
  new Map(
    wordsOf(lengths)
      .map((word, symbol): [string, number] => [word, symbol])
      .filter(([word]) => word !== ""),
  );

function readTable(reader: Reader): [number[], number[]] {
  const used = reader.number(5) + 257;
  const usedBacks = reader.number(5) + 1;
  const kept = reader.number(4) + 4;
  const own = many(19, 0);
  for (const symbol of TABLE_ORDER.slice(0, kept)) own[symbol] = reader.number(3);
  const words = lookup(own);
  const lengths: number[] = [];
  while (lengths.length < used + usedBacks) {
    const symbol = reader.symbol(words);
    if (symbol < 16) lengths.push(symbol);
    else if (symbol === 16) lengths.push(...many(reader.number(2) + 3, lengths[lengths.length - 1] ?? 0));
    else lengths.push(...many(symbol === 17 ? reader.number(3) + 3 : reader.number(7) + 11, 0));
  }
  return [lengths.slice(0, used), lengths.slice(used)];
}

/** The data a file of one block stands for. */
export function unpack(file: readonly number[]): number[] {
  const reader = new Reader(file);
  reader.take(1);
  const kind = reader.number(2);
  if (kind === 0) {
    reader.take(5);
    const count = reader.number(16);
    reader.take(16);
    return Array.from({ length: count }, () => reader.number(8));
  }
  if (kind === 3) throw new Error("no such kind of block");
  const [lengths, backs] = kind === 1 ? [FIXED, FIXED_BACK] : readTable(reader);
  const words = lookup(lengths);
  const backWords = lookup(backs);
  const out: number[] = [];
  for (;;) {
    const symbol = reader.symbol(words);
    if (symbol === END) return out;
    if (symbol < END) {
      out.push(symbol);
      continue;
    }
    const n = symbol - END - 1;
    const length = LENGTH_FROM[n] + reader.number(LENGTH_EXTRA[n]);
    const d = reader.symbol(backWords);
    const back = BACK_FROM[d] + reader.number(BACK_EXTRA[d]);
    if (back > out.length) throw new Error("a pointer reaches before the start");
    for (let i = 0; i < length; i++) out.push(out[out.length - back]);
  }
}

// ── what it saves ────────────────────────────────────────────────────────────

/** What each trick saves alone, and both; `file` is the data's own, packed with the same reach. */
export function figures(data: readonly number[], back: number, file: Packed): Figures {
  const pointers = file.tokens.filter((token) => token.back > 0);
  const copied = sum(pointers.map((token) => token.length));
  return {
    raw: data.length,
    words: wholeBytes(written(data, tokensOf(data, 0), true).bits.length),
    pointers: wholeBytes(written(data, tokensOf(data, back), false).bits.length),
    packed: wholeBytes(file.bits.length),
    bits: file.bits.length,
    pointed: pointers.length,
    copied,
    plain: data.length - copied,
    table: file.kind === "own" ? wholeBytes(file.head - 3) : 0,
  };
}

/** The bytes of the data, of its file, of that file's file and so on, `PASSES` times packed. */
export function passes(data: readonly number[], back: number = WINDOW): number[] {
  const sizes = [data.length];
  let now = data;
  for (let i = 0; i < PASSES; i++) {
    now = bytesOf(pack(now, back).bits);
    sizes.push(now.length);
  }
  return sizes;
}

/** The power of ten `x` for which fewer than one in `10ˣ` of all files of a
 *  length can be made `saved` bytes shorter: `255·256^(saved−1)`. */
export function rarity(saved: number): number {
  if (!(saved >= 1)) throw new Error("a file is made shorter by at least one byte");
  return Math.log10(255) + (saved - 1) * Math.log10(256);
}

/**
 * An error that gives itself away, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hamming_code.py` — Hamming's (7, 4)
 * code (the check bits at 1, 2 and 4, each making the positions with its bit
 * even), the circles and the checking number, the receiver (with the eighth
 * bit: two flips found, none mended), the page's word, every flip pattern
 * counted and the chances on a line flipping each bit with `p`, a text sent
 * bare and coded through Mulberry32's noise, the check digits of the cousins
 * and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader taps a bit, types a text or moves the noise, and the
 * circles, the words and the chart follow at once. Whole bits and sums, no
 * time loop; the generator's 32-bit steps (`Math.imul`, `>>>`) give the same
 * noise as the engine, bit for bit, and the text's bytes are read by the
 * browser's strict UTF-8 decoder as Python's. Not ported: the page's start,
 * which comes with the defaults. A change to the model is made in Python first.
 */

export const POSITIONS = 7;
export const MESSAGE_BITS = 4;
export const CHECKS = [1, 2, 4] as const;
export const DATA = [3, 5, 6, 7] as const;
export const EXTRA = 8;
export const SYMBOLS = 16;
export const MOST_BYTES = 48;
export const MOST_NOISE = 0.5;
export const MACKAY_NOISE = 0.1;
export const BROKEN = "�";
export const CONTROL = "·";
export const ISBN_EXAMPLE = "978030640615";
export const ISBN_SWAPPED = "978030640165";
export const IBAN_EXAMPLE = "GB82WEST12345698765432";
export const IBAN_SWAPPED = "GB82WEST12345698765423";

const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;

/** A word: its bits, position 1 first. */
export type Word = readonly number[];

/** The engine's `Line`: the message, the eighth bit, the line's noise and its seed. */
export interface Line {
  message: number;
  extra: boolean;
  noise: number;
  seed: number;
}

/** The engine's `Received`, `Played`, `Tally`, `Chances`, `Sent`, `Cousins` and `HammingFigures`. */
export interface Received {
  circles: number[];
  syndrome: number;
  overall: number | null;
  verdict: "clean" | "mended" | "refused";
  mend: number | null;
  corrected: number[];
  message: number | null;
}

export interface Played {
  sent: number[];
  flips: number[];
  received: number[];
  heard: Received;
  wrong_bits: number;
  outcome: "clean" | "mended" | "unseen" | "wrong" | "refused";
}

export interface Tally {
  weight: number;
  patterns: number;
  right: number;
  refused: number;
  wrong: number;
  unseen: number;
  wrong_bits: number;
}

export interface Chances {
  noise: number;
  bits: number;
  rate: number;
  bare: number;
  right: number;
  refused: number;
  wrong: number;
  bit_error: number;
}

export interface Sent {
  characters: string[];
  bytes: number;
  shown: string[];
  bare: string[];
  coded: string[];
  bare_bits: number;
  bare_flips: number;
  coded_bits: number;
  coded_flips: number;
  bare_wrong: number[];
  coded_wrong: number[];
  mended: number;
  wrong_blocks: number;
}

export interface Cousins {
  isbn_sum: number;
  isbn_digit: number;
  swapped_digit: number;
  iban: number;
  iban_swapped: number;
}

export interface HammingFigures {
  played: Played;
  chances: Chances;
  least_checks: number;
}

function whole(value: number, lowest: number, highest: number, what: string): void {
  if (!Number.isInteger(value) || value < lowest || value > highest) {
    throw new Error(`${what} is a whole number from ${lowest} to ${highest}`);
  }
}

function noiseOk(p: number): void {
  if (!(Number.isFinite(p) && p >= 0 && p <= MOST_NOISE)) {
    throw new Error(`the line flips a bit with a chance from naught to ${MOST_NOISE}`);
  }
}

/** The engine's `Line.__post_init__`: the same bounds, the same refusals. */
export function checkLine(line: Line): void {
  whole(line.message, 0, SYMBOLS - 1, "a message");
  if (typeof line.extra !== "boolean") throw new Error("the eighth bit goes along or not");
  noiseOk(line.noise);
  whole(line.seed, 0, MASK, "a seed");
}

/** `d₁ … d₄`: the message's four bits, `d₁` the eights. */
export function dataBits(message: number): number[] {
  whole(message, 0, SYMBOLS - 1, "a message");
  return Array.from({ length: MESSAGE_BITS }, (_, i) => (message >> (MESSAGE_BITS - 1 - i)) & 1);
}

function wordOk(word: Word): void {
  if (!(word.length === POSITIONS || word.length === EXTRA) || word.some((b) => b !== 0 && b !== 1)) {
    throw new Error("a word is seven or eight bits, each 0 or 1");
  }
}

/** The parity of the positions 1 to 7 the check `c` takes: those with `i & c`. */
function circleOf(word: Word, c: number): number {
  let sum = 0;
  for (let i = 1; i <= POSITIONS; i++) if (i & c) sum += word[i - 1];
  return sum % 2;
}

/** Each check's circle, 1 where its count of 1s is odd. */
export function circles(word: Word): number[] {
  wordOk(word);
  return CHECKS.map((c) => circleOf(word, c));
}

/** The checking number: the odd circles, from right to left, read in binary. */
export function syndrome(word: Word): number {
  const odd = circles(word);
  return CHECKS.reduce((s, c, i) => s + (odd[i] ? c : 0), 0);
}

/** The word sent: the message's bits at 3, 5, 6 and 7, each check bit making its circle even. */
export function encode(message: number, extra = false): number[] {
  const word = Array.from({ length: POSITIONS }, () => 0);
  dataBits(message).forEach((bit, i) => (word[DATA[i] - 1] = bit));
  for (const c of CHECKS) word[c - 1] = circleOf(word, c);
  return extra ? [...word, word.reduce((a, b) => a + b, 0) % 2] : word;
}

/** `word` with the bits at the positions `flips` (1 to its length) flipped. */
export function flipped(word: Word, flips: readonly number[]): number[] {
  wordOk(word);
  if (new Set(flips).size !== flips.length || flips.some((f) => !Number.isInteger(f) || f < 1 || f > word.length)) {
    throw new Error("a flip is a position of the word, each once");
  }
  return word.map((b, i) => (flips.includes(i + 1) ? b ^ 1 : b));
}

/** The symbol the bits at 3, 5, 6 and 7 spell. */
export function messageOf(word: Word): number {
  wordOk(word);
  return DATA.reduce((v, p, i) => v + (word[p - 1] << (MESSAGE_BITS - 1 - i)), 0);
}

/** What the receiver makes of `word`: the position the checking number names
 *  flipped back; with the eighth bit an even whole and a checking number not
 *  naught are two flips, mended not. */
export function receive(word: Word): Received {
  const found = circles(word);
  const s = syndrome(word);
  const overall = word.length === EXTRA ? word.reduce((a, b) => a + b, 0) % 2 : null;
  if (overall === 0 && s !== 0) {
    return {
      circles: found,
      syndrome: s,
      overall,
      verdict: "refused",
      mend: null,
      corrected: [...word],
      message: null,
    };
  }
  const mend = s || (overall === 1 ? EXTRA : null);
  const corrected = mend === null ? [...word] : flipped(word, [mend]);
  return {
    circles: found,
    syndrome: s,
    overall,
    verdict: mend === null ? "clean" : "mended",
    mend,
    corrected,
    message: messageOf(corrected),
  };
}

/** The page's word: the message sent, `flips` flipped on the way, received. */
export function play(line: Line, flips: readonly number[]): Played {
  const sorted = [...flips].sort((a, b) => a - b);
  const sent = encode(line.message, line.extra);
  const got = flipped(sent, sorted);
  const heard = receive(got);
  const wrong = heard.corrected.reduce((n, b, i) => n + (b !== sent[i] ? 1 : 0), 0);
  let outcome: Played["outcome"];
  if (heard.verdict === "refused") outcome = "refused";
  else if (sorted.length === 0) outcome = "clean";
  else if (wrong) outcome = heard.verdict === "clean" ? "unseen" : "wrong";
  else outcome = "mended";
  return { sent, flips: sorted, received: got, heard, wrong_bits: outcome === "refused" ? 0 : wrong, outcome };
}

const ones = (v: number) =>
  v
    .toString(2)
    .split("")
    .filter((d) => d === "1").length;
const tallies = new Map<boolean, Tally[]>();

/** Every flip pattern of the seven or eight bits, laid on the word of naughts
 *  and received, counted by its number of flips (kept: it never changes). */
export function tally(extra = false): Tally[] {
  const kept = tallies.get(extra);
  if (kept) return kept;
  const n = extra ? EXTRA : POSITIONS;
  const rows = Array.from({ length: n + 1 }, () => [0, 0, 0, 0, 0]);
  for (let pattern = 0; pattern < 2 ** n; pattern++) {
    const word = Array.from({ length: n }, (_, i) => (pattern >> i) & 1);
    const heard = receive(word);
    const row = rows[word.reduce((a, b) => a + b, 0)];
    if (heard.verdict === "refused") {
      row[1] += 1;
      continue;
    }
    const bits = ones(heard.message ?? 0);
    row[bits === 0 ? 0 : 2] += 1;
    row[3] += bits > 0 && heard.verdict === "clean" ? 1 : 0;
    row[4] += bits;
  }
  const out = rows.map(([right, refused, wrong, unseen, wrongBits], w) => ({
    weight: w,
    patterns: binomial(n, w),
    right,
    refused,
    wrong,
    unseen,
    wrong_bits: wrongBits,
  }));
  tallies.set(extra, out);
  return out;
}

function binomial(n: number, k: number): number {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return Math.round(c);
}

/** The chances at `noise`: every pattern of `w` flips with `pʷ·(1 − p)ⁿ⁻ʷ`. */
export function chances(noise: number, extra = false): Chances {
  noiseOk(noise);
  const rows = tally(extra);
  const n = rows.length - 1;
  const weight = rows.map((t) => noise ** t.weight * (1 - noise) ** (n - t.weight));
  const sum = (key: "right" | "refused" | "wrong" | "wrong_bits") =>
    rows.reduce((s, t, i) => s + t[key] * weight[i], 0);
  return {
    noise,
    bits: n,
    rate: MESSAGE_BITS / n,
    bare: (1 - noise) ** MESSAGE_BITS,
    right: sum("right"),
    refused: sum("refused"),
    wrong: sum("wrong"),
    bit_error: sum("wrong_bits") / MESSAGE_BITS,
  };
}

// ── a text over the line ─────────────────────────────────────────────────────

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
export function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const encoder = new TextEncoder();

/** The text as it is sent: half a surrogate pair alone as "�", cut after the
 *  last whole character within `MOST_BYTES` bytes. */
export function cleanText(text: string): string {
  let out = "";
  let size = 0;
  for (const raw of text) {
    const code = raw.codePointAt(0) ?? 0;
    const ch = code >= 0xd800 && code <= 0xdfff ? BROKEN : raw;
    size += encoder.encode(ch).length;
    if (size > MOST_BYTES) break;
    out += ch;
  }
  return out;
}

/** A character's received bytes as the page shows them. */
function shown(group: Uint8Array): string {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(group);
  } catch {
    return BROKEN;
  }
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    out += code < 32 || (code >= 127 && code < 160) ? CONTROL : ch;
  }
  return out;
}

/** `text` (cleaned) over the line at `noise` from `seed`, bare and coded. */
export function send(text: string, noise: number, seed: number): Sent {
  noiseOk(noise);
  whole(seed, 0, MASK, "a seed");
  const characters = [...cleanText(text)];
  const groups = characters.map((ch) => encoder.encode(ch));
  const blocks = groups.flatMap((g) => [...g].flatMap((byte) => [byte >> 4, byte & 15]));
  const bare: number[] = [];
  const coded: number[] = [];
  let mended = 0;
  let wrongBlocks = 0;
  const flips = [0, 0];
  blocks.forEach((block, i) => {
    // Block i's bits are bits 4i … 4i + 3 of the bare transmission, 7i … 7i + 6 of the coded one.
    const hit = [0, 1, 2, 3].filter((j) => draw(seed, MESSAGE_BITS * i + j) < noise);
    bare.push(block ^ hit.reduce((m, j) => m + (1 << (MESSAGE_BITS - 1 - j)), 0));
    const hit7 = [1, 2, 3, 4, 5, 6, 7].filter((j) => draw(seed, POSITIONS * i + j - 1) < noise);
    const heard = receive(flipped(encode(block), hit7));
    const got = heard.message ?? block;
    flips[0] += hit.length;
    flips[1] += hit7.length;
    coded.push(got);
    mended += heard.verdict === "mended" && got === block ? 1 : 0;
    wrongBlocks += got !== block ? 1 : 0;
  });
  return sentOf(characters, groups, [bare, coded], flips, [mended, wrongBlocks]);
}

/** The received blocks put back into each character's bytes and shown. */
function sentOf(
  characters: string[],
  groups: Uint8Array[],
  received: [number[], number[]],
  flips: number[],
  blocks: [number, number],
): Sent {
  const out: [string[], string[]] = [[], []];
  const wrong: [number[], number[]] = [[], []];
  let at = 0;
  groups.forEach((g, place) => {
    received.forEach((got, k) => {
      const back = Uint8Array.from(g, (_, b) => (got[at + 2 * b] << 4) | got[at + 2 * b + 1]);
      out[k].push(shown(back));
      if (back.some((byte, b) => byte !== g[b])) wrong[k].push(place);
    });
    at += 2 * g.length;
  });
  const size = groups.reduce((s, g) => s + g.length, 0);
  return {
    characters,
    bytes: size,
    shown: groups.map(shown),
    bare: out[0],
    coded: out[1],
    bare_bits: 8 * size,
    bare_flips: flips[0],
    coded_bits: 14 * size,
    coded_flips: flips[1],
    bare_wrong: wrong[0],
    coded_wrong: wrong[1],
    mended: blocks[0],
    wrong_blocks: blocks[1],
  };
}

// ── the cousins: check digits ────────────────────────────────────────────────

/** An ISBN-13's first twelve digits weighted 1, 3, 1, 3 … and summed, and the
 *  check digit that makes the whole a multiple of ten. */
export function isbnCheck(first12: string): [number, number] {
  if (!/^[0-9]{12}$/.test(first12)) throw new Error("an ISBN-13 has twelve digits before its check digit");
  const total = [...first12].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return [total, (10 - (total % 10)) % 10];
}

/** An IBAN's first four characters moved to the end, each letter as 10 to 35,
 *  the whole read as one number and divided by 97: what is left. */
export function ibanRemainder(iban: string): number {
  if (!/^[0-9A-Za-z]{5,34}$/.test(iban)) throw new Error("an IBAN is 5 to 34 letters and digits");
  const digits = [...(iban.slice(4) + iban.slice(0, 4))].map((ch) => String(parseInt(ch, 36))).join("");
  // Digit by digit: the number has more digits than a float keeps, its remainder never more than two.
  return [...digits].reduce((r, d) => (r * 10 + Number(d)) % 97, 0);
}

/** The check digits of the examples the page names. */
export function cousins(): Cousins {
  const [total, digit] = isbnCheck(ISBN_EXAMPLE);
  return {
    isbn_sum: total,
    isbn_digit: digit,
    swapped_digit: isbnCheck(ISBN_SWAPPED)[1],
    iban: ibanRemainder(IBAN_EXAMPLE),
    iban_swapped: ibanRemainder(IBAN_SWAPPED),
  };
}

/** Hamming's `2ᵏ ≥ m + k + 1`: the fewest checks naming every position and "none". */
export function leastChecks(messageBits: number): number {
  whole(messageBits, 1, 1000, "the message's bits");
  let k = 1;
  while (2 ** k < messageBits + k + 1) k += 1;
  return k;
}

/** The page's numbers: the word with `flips`, the chances on the line. */
export function figures(line: Line, flips: readonly number[]): HammingFigures {
  return {
    played: play(line, flips),
    chances: chances(line.noise, line.extra),
    least_checks: leastChecks(MESSAGE_BITS),
  };
}

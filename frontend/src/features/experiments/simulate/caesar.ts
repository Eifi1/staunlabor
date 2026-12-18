/**
 * Caesar's shift, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/caesar_cipher.py` — the fold to 26
 * letters, the wheel, the five languages' letter shares, Pearson's χ² over the
 * 26 shifts and its crack, the commonest letter's rule, the seeded generator
 * (Mulberry32, any draw at once) and the runs of random texts cracked letter by
 * letter — held to it by `simulate.test.ts`.
 *
 * Why here: the crack follows every key the reader types and every step of the
 * letters' slider, and a press cracks a thousand texts at once. The generator
 * works on 32-bit integers (`Math.imul`, `>>>`), so a seed draws the same
 * letters here as in the engine, and the sums run in the engine's order. There
 * is no route; a change is made in Python first. Not ported: the exhibit's
 * start (its language, shift and seed), which comes with the defaults.
 */

export type Language = "de" | "en" | "fr" | "es" | "it";

export const ALPHABET = "abcdefghijklmnopqrstuvwxyz";
export const LETTERS = 26;
export const LANGUAGES: readonly Language[] = ["de", "en", "fr", "es", "it"];

/** Each language's letter shares in thousandths of a per cent, as the sources give them. */
export const SHARES: Record<Language, Record<string, number>> = {
  de: {
    e: 17400, n: 9780, i: 7550, s: 7270, r: 7000, a: 6510, t: 6150, d: 5080, h: 4760,
    u: 4350, l: 3440, c: 3060, g: 3010, m: 2530, o: 2510, b: 1890, w: 1890, f: 1660,
    k: 1210, z: 1130, p: 790, v: 670, ß: 310, j: 270, y: 40, x: 30, q: 20,
  },
  en: {
    a: 8167, b: 1492, c: 2782, d: 4253, e: 12702, f: 2228, g: 2015, h: 6094, i: 6966,
    j: 153, k: 772, l: 4025, m: 2406, n: 6749, o: 7507, p: 1929, q: 95, r: 5987,
    s: 6327, t: 9056, u: 2758, v: 978, w: 2360, x: 150, y: 1974, z: 74,
  },
  fr: {
    a: 7636, b: 901, c: 3260, d: 3669, e: 14715, f: 1066, g: 866, h: 937, i: 7529,
    j: 813, k: 74, l: 5456, m: 2968, n: 7095, o: 5796, p: 2521, q: 1362, r: 6693,
    s: 7948, t: 7244, u: 6311, v: 1838, w: 49, x: 427, y: 708, z: 326,
    à: 486, â: 51, œ: 18, ç: 85, è: 271, é: 1504, ê: 218, ë: 8, î: 45, ï: 5,
    ô: 23, ù: 58, û: 60,
  },
  es: {
    a: 11525, b: 2215, c: 4019, d: 5010, e: 13702, f: 692, g: 1768, h: 1973, i: 6247,
    j: 493, k: 26, l: 4967, m: 3157, n: 6712, o: 8683, p: 2510, q: 877, r: 6871,
    s: 7977, t: 4632, u: 3927, v: 1138, w: 27, x: 515, y: 1433, z: 467,
    á: 502, é: 433, í: 725, ñ: 311, ó: 827, ú: 168, ü: 12,
  },
  it: {
    a: 11745, b: 927, c: 4501, d: 3736, e: 11792, f: 1153, g: 1644, h: 136, i: 10143,
    j: 11, k: 9, l: 6510, m: 2512, n: 6883, o: 9832, p: 3056, q: 505, r: 6367,
    s: 4981, t: 5623, u: 2813, v: 2097, w: 33, x: 8, y: 20, z: 1181,
    à: 635, è: 263, í: 30, ò: 2, ú: 166,
  },
}; // prettier-ignore

const SMALL_FOLDS: Record<string, string> = {
  ä: "ae", ö: "oe", ü: "ue", ß: "ss", æ: "ae", œ: "oe",
  à: "a", á: "a", â: "a", ã: "a", å: "a", ç: "c",
  è: "e", é: "e", ê: "e", ë: "e", ì: "i", í: "i", î: "i", ï: "i",
  ñ: "n", ò: "o", ó: "o", ô: "o", õ: "o", ø: "o", ő: "o",
  ù: "u", ú: "u", û: "u", ű: "u", ý: "y", ÿ: "y",
}; // prettier-ignore

/** Every fold, small and capital; the capital sharp s spelt out, since `"ß".toUpperCase()` is two letters. */
export const FOLDS: Record<string, string> = {
  ...SMALL_FOLDS,
  ...Object.fromEntries(
    Object.entries(SMALL_FOLDS)
      .filter(([k]) => [...k.toUpperCase()].length === 1)
      .map(([k, v]) => [k.toUpperCase(), v]),
  ),
  ẞ: "ss",
};

export const TEXTS_A_PRESS = 1000;
export const MOST_TEXTS = 10_000;
export const MOST_LETTERS = 60;
export const TRICK_LETTERS = 100;
export const TIE = 1e-12;
export const EVEN = 0.5;
export const NINE_IN_TEN = 0.9;
export const CAESAR_KEYS = LETTERS;
/** A general substitution's keys, 26!, as a double (the engine's whole number, which its cases write as a float). */
export const SUBSTITUTION_KEYS = Array.from({ length: LETTERS }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
export const REDUNDANCY_BITS = 3.2;

/** The texts the page starts with, a book's first lines a language (Project Gutenberg, public domain). */
export const SAMPLES: Record<Language, string> = {
  de:
    "Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte, fand er sich in seinem Bett zu einem " +
    "ungeheueren Ungeziefer verwandelt. Er lag auf seinem panzerartig harten Rücken und sah, wenn er den Kopf " +
    "ein wenig hob, seinen gewölbten, braunen, von bogenförmigen Versteifungen geteilten Bauch, auf dessen Höhe " +
    "sich die Bettdecke, zum gänzlichen Niedergleiten bereit, kaum noch erhalten konnte.",
  en:
    "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in " +
    "want of a wife. However little known the feelings or views of such a man may be on his first entering a " +
    "neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered " +
    "as the rightful property of some one or other of their daughters.",
  fr:
    "Longtemps, je me suis couché de bonne heure. Parfois, à peine ma bougie éteinte, mes yeux se fermaient " +
    "si vite que je n’avais pas le temps de me dire: «Je m’endors.» Et, une demi-heure après, la pensée qu’il " +
    "était temps de chercher le sommeil m’éveillait; je voulais poser le volume que je croyais avoir encore dans " +
    "les mains et souffler ma lumière.",
  es:
    "En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo " +
    "de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor. Una olla de algo más vaca que " +
    "carnero, salpicón las más noches, duelos y quebrantos los sábados, lantejas los viernes, algún palomino de " +
    "añadidura los domingos, consumían las tres partes de su hacienda.",
  it:
    "C'era una volta un pezzo di legno. Non era un legno di lusso, ma un semplice pezzo da catasta, di " +
    "quelli che d'inverno si mettono nelle stufe e nei caminetti per accendere il fuoco e per riscaldare le " +
    "stanze. Non so come andasse, ma il fatto gli è che un bel giorno questo pezzo di legno capitò nella " +
    "bottega di un vecchio falegname.",
};
export const SAMPLE_SOURCES: Record<Language, string> = {
  de: "Franz Kafka, «Die Verwandlung» (1915)",
  en: "Jane Austen, «Pride and Prejudice» (1813)",
  fr: "Marcel Proust, «Du côté de chez Swann» (1913)",
  es: "Miguel de Cervantes, «Don Quijote» (1605)",
  it: "Carlo Collodi, «Le avventure di Pinocchio» (1883)",
};

const MASK = 0xffffffff;
const STEP = 0x6d2b79f5;

/** The engine's `Crack`: the least χ²'s shift, those tied with it, χ² for every shift. */
export interface Crack {
  shift: number;
  tied: number[];
  chi: number[];
}

/** The engine's `Chances`: for `n` = 1, 2 … letters, the share cracked by the χ² and by the commonest letter. */
export interface Chances {
  chi: number[];
  top: number[];
}

function languageOk(language: string): void {
  if (!(LANGUAGES as readonly string[]).includes(language))
    throw new Error(`a language is one of ${LANGUAGES.join(", ")}`);
}

function shiftOk(shift: number): void {
  if (!Number.isInteger(shift) || shift < 0 || shift >= LETTERS)
    throw new Error(`a shift is a whole number from 0 to ${LETTERS - 1}`);
}

function whole(value: number, lowest: number, most: number, what: string): void {
  if (!Number.isInteger(value) || value < lowest || value > most)
    throw new Error(`${what}: a whole number from ${lowest} to ${most}`);
}

const isSmall = (ch: string) => ch >= "a" && ch <= "z";
const isCapital = (ch: string) => ch >= "A" && ch <= "Z";

/** The text with its letters folded to the 26 small ones; anything else as it was. */
export function fold(text: string): string {
  let out = "";
  for (const ch of text) {
    if (isSmall(ch)) out += ch;
    else if (isCapital(ch)) out += String.fromCharCode(ch.charCodeAt(0) + 32);
    else out += FOLDS[ch] ?? ch;
  }
  return out;
}

/** The text's letters, folded, as numbers from 0 (`a`) to 25 (`z`). */
export function letters(text: string): number[] {
  const out: number[] = [];
  for (const ch of fold(text)) if (isSmall(ch)) out.push(ch.charCodeAt(0) - 97);
  return out;
}

/** The text folded and every letter moved `shift` places on, in capitals; anything else as it was. */
export function encrypt(text: string, shift: number): string {
  shiftOk(shift);
  let out = "";
  for (const ch of fold(text))
    out += isSmall(ch) ? String.fromCharCode(65 + ((ch.charCodeAt(0) - 97 + shift) % LETTERS)) : ch;
  return out;
}

/** A cipher's capitals moved `shift` places back, in small letters; anything else as it was. */
export function decrypt(cipher: string, shift: number): string {
  shiftOk(shift);
  let out = "";
  for (const ch of cipher)
    out += isCapital(ch) ? String.fromCharCode(97 + ((ch.charCodeAt(0) - 65 - shift + LETTERS) % LETTERS)) : ch;
  return out;
}

const WEIGHTS = new Map<Language, number[]>();

/** The language's 26 weights, `a` first, the accented shares folded in. */
export function weights(language: Language): number[] {
  languageOk(language);
  const kept = WEIGHTS.get(language);
  if (kept) return kept;
  const out = new Array<number>(LETTERS).fill(0);
  for (const [entry, share] of Object.entries(SHARES[language])) for (const i of letters(entry)) out[i] += share;
  WEIGHTS.set(language, out);
  return out;
}

/** The language's commonest letter, as its number. */
export function commonest(language: Language): number {
  const w = weights(language);
  return w.indexOf(Math.max(...w));
}

/** How often each of the 26 letters comes among `found`. */
export function counts(found: readonly number[]): number[] {
  const out = new Array<number>(LETTERS).fill(0);
  for (const i of found) {
    if (!Number.isInteger(i) || i < 0 || i >= LETTERS)
      throw new Error(`a letter is a whole number from 0 to ${LETTERS - 1}`);
    out[i] += 1;
  }
  return out;
}

function counted(c: readonly number[]): number {
  if (c.length !== LETTERS || c.some((x) => !Number.isInteger(x) || x < 0))
    throw new Error(`counts are ${LETTERS} whole numbers from naught`);
  const n = c.reduce((a, b) => a + b, 0);
  if (n === 0) throw new Error("no letters to count");
  return n;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** Pearson's χ² of the cipher's counts shifted back by each `k` from 0 to 25 against the language. */
export function chiSquares(c: readonly number[], language: Language): number[] {
  const n = counted(c);
  const w = weights(language);
  const total = sum(w);
  const out: number[] = [];
  for (let k = 0; k < LETTERS; k++) {
    let chi = 0;
    for (let j = 0; j < LETTERS; j++) {
      const expected = (n * w[j]) / total;
      chi += (c[(j + k) % LETTERS] - expected) ** 2 / expected;
    }
    out.push(chi);
  }
  return out;
}

function tiedOf(values: readonly number[]): number[] {
  const least = Math.min(...values);
  const out: number[] = [];
  values.forEach((v, k) => {
    if (v <= least * (1 + TIE)) out.push(k);
  });
  return out;
}

/** The shift the counts point to: the least χ², the first of a tie. */
export function crack(c: readonly number[], language: Language): Crack {
  const chi = chiSquares(c, language);
  const tied = tiedOf(chi);
  return { shift: tied[0], tied, chi };
}

/** The shifts that put the cipher's commonest letter (or letters, tied) on the language's commonest. */
export function commonestShifts(c: readonly number[], language: Language): number[] {
  counted(c);
  const most = Math.max(...c);
  const top = commonest(language);
  const out: number[] = [];
  for (let i = 0; i < LETTERS; i++) if (c[i] === most) out.push((i - top + LETTERS) % LETTERS);
  return out.sort((a, b) => a - b);
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function runningOf(w: readonly number[]): number[] {
  const out: number[] = [];
  let total = 0;
  for (const x of w) {
    total += x;
    out.push(total);
  }
  return out;
}

/** The first index whose running sum passes `value` (Python's `bisect_right`). */
function bisectRight(running: readonly number[], value: number): number {
  let lo = 0;
  let hi = running.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (value < running[mid]) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** The first `count` letters of the random text from `seed`. */
export function randomLetters(language: Language, seed: number, count: number): number[] {
  whole(seed, 0, MASK, "a seed");
  whole(count, 0, TRICK_LETTERS, "letters");
  const running = runningOf(weights(language));
  const total = running[running.length - 1];
  return Array.from({ length: count }, (_, i) => bisectRight(running, Math.floor(draw(seed, i) * total)));
}

/** One random text, letter by letter, its shares added to `chi` and `first` (the engine's `_one_text`). */
function oneText(
  w: readonly number[],
  running: readonly number[],
  top: number,
  seed: number,
  sums: { chi: number[]; first: number[] },
): void {
  const total = running[running.length - 1];
  const s = new Array<number>(LETTERS).fill(0);
  const c = new Array<number>(LETTERS).fill(0);
  for (let index = 0; index < sums.chi.length; index++) {
    const i = bisectRight(running, Math.floor(draw(seed, index) * total));
    const add = 2 * c[i] + 1;
    c[i] += 1;
    for (let k = 0; k < LETTERS; k++) s[k] = s[k] + add / w[(i - k + LETTERS) % LETTERS];
    const tied = tiedOf(s);
    const most = Math.max(...c);
    let tops = 0;
    for (const x of c) if (x === most) tops += 1;
    sums.chi[index] += tied[0] === 0 ? 1 / tied.length : 0;
    sums.first[index] += c[top] === most ? 1 / tops : 0;
  }
}

/** `texts` random texts of `length` letters from the seeds `seed`, `seed + 1` …, cracked after every letter. */
export function chances(language: Language, seed: number, texts: number, length: number): Chances {
  languageOk(language);
  whole(seed, 0, MASK, "a seed");
  whole(texts, 1, MOST_TEXTS, "texts");
  whole(length, 1, TRICK_LETTERS, "letters");
  const w = weights(language);
  const running = runningOf(w);
  const top = commonest(language);
  const sums = { chi: new Array<number>(length).fill(0), first: new Array<number>(length).fill(0) };
  for (let t = 0; t < texts; t++) oneText(w, running, top, (seed + t) >>> 0, sums);
  return { chi: sums.chi.map((x) => x / texts), top: sums.first.map((x) => x / texts) };
}

/** The fewest letters from which every chance of `curve` to its end is `share` or more; null if not even its last is. */
export function fewest(curve: readonly number[], share: number): number | null {
  if (!(share > 0 && share <= 1)) throw new Error("a share is above naught, at most one");
  let found: number | null = null;
  for (let n = curve.length; n >= 1; n--) {
    if (curve[n - 1] < share) break;
    found = n;
  }
  return found;
}

/** Shannon's unicity distance `log₂(keys)/D`. */
export function unicityLetters(keys: number, redundancyBits = REDUNDANCY_BITS): number {
  if (!(keys >= 1) || !(redundancyBits > 0)) throw new Error("keys from one, a redundancy above naught");
  return Math.log2(keys) / redundancyBits;
}

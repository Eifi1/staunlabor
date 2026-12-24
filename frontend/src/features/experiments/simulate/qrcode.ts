/**
 * The code with a hole in it, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/error_correcting_qr.py` — a QR code of version 2 written
 * from a short text, a round blot on it, the reader that puts the wrong bytes right, and the same
 * with six points of a line — held to it by `simulate.test.ts`.
 *
 * Why here: the blot follows the finger. There is no route; a change to the model is made in Python
 * first.
 */

export const SIDE = 25;
export const CODEWORDS = 44;
export type Level = "L" | "M" | "Q" | "H";
/** Bytes for the text, and p, the checks held back. */
export const LEVELS: Record<Level, readonly [number, number]> = { L: [34, 2], M: [28, 0], Q: [22, 0], H: [16, 0] };
export const LEVEL_KEYS: readonly Level[] = ["L", "M", "Q", "H"];
export const GUARD_KNOWN = 3;
export const LEVEL_BITS: Record<Level, number> = { L: 1, M: 0, Q: 3, H: 2 };
export const MASK = 3;
export const FORMAT_GENERATOR = 0b10100110111;
export const FORMAT_XOR = 0b101010000010010;
export const FORMAT_MENDS = 3;
export const FIELD = 0b100011101;
export const PADS: readonly number[] = [0b11101100, 0b00010001];
export const TEXT_MOST = 14;
type Place = readonly [number, number];
export const FINDERS: readonly Place[] = [
  [0, 0],
  [0, SIDE - 7],
  [SIDE - 7, 0],
];
export const FINDER_RUN: readonly boolean[] = [true, false, true, true, true, false, true];
export const RADIUS_MOST = 13;
export const RADIUS_STEP = 0.1;
export const POINTS = 6;
export const OFF = 4;
export const NUMBER_MOST = 9;
export const LINE_START: readonly [number, number] = [3, 2];
export type Mark = "right" | "gone" | "wrong";
export const MARKS: readonly Mark[] = ["right", "gone", "wrong"];

/** `a^i` for `i` up to 509, and the logarithms. */
function powers(): { exp: number[]; log: number[] } {
  const exp = new Array<number>(510).fill(0);
  const log = new Array<number>(256).fill(0);
  let value = 1;
  for (let i = 0; i < 255; i += 1) {
    exp[i] = value;
    exp[i + 255] = value;
    log[value] = i;
    value <<= 1;
    if (value > 255) value ^= FIELD;
  }
  return { exp, log };
}

const { exp: EXP, log: LOG } = powers();

const times = (a: number, b: number): number => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** The value at `x`, the constant term first. */
const at = (polynomial: readonly number[], x: number): number =>
  polynomial.reduceRight((value, c) => times(value, x) ^ c, 0);

function product(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] ^= times(x, y))));
  return out;
}

/** `g(x) = (x - 1)(x - a)...`, the highest power first. */
function generator(checks: number): number[] {
  return range(checks).reduce((g, i) => product(g, [1, EXP[i]]), [1]);
}

/** The remainder of `m(x) x^d` divided by `g(x)`, by long division. */
function checkBytes(data: readonly number[], checks: number): number[] {
  const g = generator(checks);
  const rest = [...data, ...new Array<number>(checks).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const lead = rest[i];
    g.forEach((c, j) => (rest[i + j] ^= times(lead, c)));
  }
  return rest.slice(data.length);
}

/** The text's bytes as the standard packs them: mode, length, characters, the end, then the filling bytes. */
function dataBytes(text: string, room: number): number[] {
  const nibbles = [4, text.length >> 4, text.length & 15];
  for (const character of text) nibbles.push(character.charCodeAt(0) >> 4, character.charCodeAt(0) & 15);
  nibbles.push(0);
  const packed = range(nibbles.length / 2).map((i) => (nibbles[2 * i] << 4) | nibbles[2 * i + 1]);
  return [...packed, ...range(room - packed.length).map((i) => PADS[i % 2])];
}

/** The characters of a word whose mode and length are right. */
function textOf(data: readonly number[]): string {
  const size = Math.min(((data[0] & 15) << 4) | (data[1] >> 4), data.length - 2);
  return range(size)
    .map((i) => String.fromCharCode(((data[i + 1] & 15) << 4) | (data[i + 2] >> 4)))
    .join("");
}

/** The 44 bytes: the text's, then the checks. */
function codewords(text: string, level: Level): number[] {
  const room = LEVELS[level][0];
  const data = dataBytes(text, room);
  return [...data, ...checkBytes(data, CODEWORDS - room)];
}

const keyOf = (row: number, column: number): number => row * SIDE + column;
const inside = (i: number): boolean => i >= 0 && i < SIDE;

/** The modules that are the same in every code of this size, by `keyOf`. */
function functionModules(): Map<number, boolean> {
  const out = new Map<number, boolean>();
  for (const [row, column] of FINDERS) {
    for (let i = -1; i < 8; i += 1) {
      for (let j = -1; j < 8; j += 1) {
        const ring = Math.max(Math.abs(i - 3), Math.abs(j - 3));
        if (inside(row + i) && inside(column + j)) out.set(keyOf(row + i, column + j), ring !== 2 && ring !== 4);
      }
    }
  }
  for (let i = 8; i < SIDE - 8; i += 1) {
    out.set(keyOf(6, i), i % 2 === 0);
    out.set(keyOf(i, 6), i % 2 === 0);
  }
  for (let i = -2; i < 3; i += 1) {
    for (let j = -2; j < 3; j += 1) {
      out.set(keyOf(SIDE - 7 + i, SIDE - 7 + j), Math.max(Math.abs(i), Math.abs(j)) !== 1);
    }
  }
  out.set(keyOf(SIDE - 8, 8), true);
  return out;
}

/** Where the format's bits 14 to 0 stand, in its two copies. */
function formatPlaces(): readonly (readonly Place[])[] {
  const first: Place[] = [
    ...[0, 1, 2, 3, 4, 5, 7, 8].map((c): Place => [8, c]),
    ...[7, 5, 4, 3, 2, 1, 0].map((r): Place => [r, 8]),
  ];
  const second: Place[] = [
    ...range(7).map((i): Place => [SIDE - 1 - i, 8]),
    ...range(8).map((i): Place => [8, SIDE - 8 + i]),
  ];
  return [first, second];
}

const FUNCTION = functionModules();
const FORMAT = formatPlaces();

/** The message's modules in the order of its bits: columns two wide from the right, up and down by turns. */
function pathOf(): Place[] {
  const taken = new Set([...FUNCTION.keys(), ...FORMAT.flat().map(([r, c]) => keyOf(r, c))]);
  const rights = [...range(9).map((i) => SIDE - 1 - 2 * i), 5, 3, 1];
  return rights.flatMap((right, turn) =>
    range(SIDE)
      .map((i) => (turn % 2 ? i : SIDE - 1 - i))
      .flatMap((r): Place[] => [
        [r, right],
        [r, right - 1],
      ])
      .filter(([r, c]) => !taken.has(keyOf(r, c))),
  );
}

const PATH = pathOf();
export const DATA_MODULES = PATH.length;

const masked = (row: number, column: number): boolean => (row + column) % 3 === 0;

/** The 15 bits of the format information. */
function formatWord(level: Level, mask: number): number {
  const data = (LEVEL_BITS[level] << 3) | mask;
  let rest = data << 10;
  for (let bit = 14; bit > 9; bit -= 1) if ((rest >> bit) & 1) rest ^= FORMAT_GENERATOR << (bit - 10);
  return ((data << 10) | rest) ^ FORMAT_XOR;
}

/** The engine's `Setup`. */
export interface Setup {
  text: string;
  level: Level;
  x: number;
  y: number;
  radius: number;
  known: boolean;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (s.text.length > TEXT_MOST || [...s.text].some((c) => c < " " || c > "~")) {
    throw new Error(`the text is at most ${TEXT_MOST} plain characters`);
  }
  if (!Object.hasOwn(LEVELS, s.level)) throw new Error(`the level is one of ${LEVEL_KEYS.join(", ")}`);
  for (const [name, value] of [["across", s.x] as const, ["down", s.y] as const]) {
    if (!(Number.isFinite(value) && value >= 0 && value <= SIDE)) {
      throw new Error(`the blot's middle, ${name}, is 0 to ${SIDE}`);
    }
  }
  if (!(Number.isFinite(s.radius) && s.radius >= 0 && s.radius <= RADIUS_MOST)) {
    throw new Error(`the blot's radius is 0 to ${RADIUS_MOST} modules`);
  }
}

/** The code as printed, row by row, true where a module is dark. */
export function grid(text: string, level: Level): boolean[][] {
  const out = range(SIDE).map(() => new Array<boolean>(SIDE).fill(false));
  for (const [key, dark] of FUNCTION) out[Math.floor(key / SIDE)][key % SIDE] = dark;
  const word = formatWord(level, MASK);
  for (const copy of FORMAT) copy.forEach(([r, c], i) => (out[r][c] = ((word >> (14 - i)) & 1) === 1));
  const bits = codewords(text, level).flatMap((byte) => range(8).map((i) => ((byte >> (7 - i)) & 1) === 1));
  PATH.forEach(([r, c], i) => (out[r][c] = (bits[i] ?? false) !== masked(r, c)));
  return out;
}

/** True where a module's middle lies under the blot. */
function covered(s: Setup): boolean[][] {
  const reach = s.radius * s.radius;
  return range(SIDE).map((r) => range(SIDE).map((c) => (c + 0.5 - s.x) ** 2 + (r + 0.5 - s.y) ** 2 < reach));
}

const isRun = (run: readonly boolean[]): boolean => FINDER_RUN.every((dark, i) => run[i] === dark);

/** Whether 1:1:3:1:1 still stands in one row and in one column through the square's middle. */
function finderFound(seen: readonly boolean[][], [row, column]: Place): boolean {
  const across = [2, 3, 4].some((i) => isRun(seen[row + i].slice(column, column + 7)));
  const down = [2, 3, 4].some((i) => isRun(range(7).map((j) => seen[row + j][column + i])));
  return across && down;
}

const ones = (n: number): number => range(15).reduce((sum, i) => sum + ((n >> i) & 1), 0);

/** Whether the word nearest to either copy is the one printed, at most three bits off. Of two as near, the one
 *  first by level and mask counts, as in the engine. */
function formatRead(seen: readonly boolean[][], printed: Level): boolean {
  const copies = FORMAT.map((places) => places.reduce((word, [r, c], i) => word | (seen[r][c] ? 1 << (14 - i) : 0), 0));
  let best: { off: number; level: Level; mask: number } = { off: 16, level: "L", mask: 0 };
  for (const level of ["H", "L", "M", "Q"] as const) {
    for (const mask of range(8)) {
      const off = Math.min(...copies.map((copy) => ones(copy ^ formatWord(level, mask))));
      if (off < best.off) best = { off, level, mask };
    }
  }
  return best.off <= FORMAT_MENDS && best.level === printed && best.mask === MASK;
}

/** Berlekamp and Massey's shortest polynomial that explains the values, begun with the places known to be lost. */
function locatorOf(values: readonly number[], lost: readonly number[]): { locator: number[]; size: number } {
  const known = lost.length;
  let current = lost.reduce((p, power) => product(p, [1, EXP[power]]), [1]);
  let before = current;
  let size = known;
  for (let r = known; r < values.length; r += 1) {
    const gap = current.slice(0, r + 1).reduce((sum, c, j) => sum ^ times(c, values[r - j]), 0);
    before = [0, ...before];
    if (gap === 0) continue;
    const following = range(Math.max(current.length, before.length)).map(
      (i) => (current[i] ?? 0) ^ times(gap, before[i] ?? 0),
    );
    if (2 * size <= r + known) {
      size = r + 1 + known - size;
      const inverse = EXP[255 - LOG[gap]];
      before = current.map((c) => times(inverse, c));
    }
    current = following;
  }
  while (current[current.length - 1] === 0) current = current.slice(0, -1);
  return { locator: current, size };
}

/** The word's polynomial at `1, a, a^2 ...`: all naught for a word nothing happened to. */
function valuesOf(word: readonly number[], checks: number): number[] {
  const lowFirst = [...word].reverse();
  return range(checks).map((i) => at(lowFirst, EXP[i]));
}

/** `d - p`: the check bytes that may be spent when `lost` bytes are known to be gone. */
function spare(level: Level, lost: number): number {
  const [room, guard] = LEVELS[level];
  const checks = CODEWORDS - room;
  return checks - (2 * lost > checks ? GUARD_KNOWN : guard);
}

/** The word with its wrong bytes put right, null where the reader gives up; `lost` are places in the word. */
function mend(word: readonly number[], level: Level, lost: readonly number[] = []): number[] | null {
  const checks = CODEWORDS - LEVELS[level][0];
  const room = spare(level, lost.length);
  if (lost.length > room) return null;
  const values = valuesOf(word, checks);
  if (values.every((v) => v === 0)) return [...word];
  const { locator, size } = locatorOf(
    values,
    lost.map((place) => CODEWORDS - 1 - place),
  );
  const found = range(CODEWORDS).filter((i) => at(locator, EXP[(255 - i) % 255]) === 0);
  if (found.length !== locator.length - 1 || found.length !== size || 2 * size - lost.length > room) return null;
  const amounts = product(values, locator).slice(0, checks);
  const slope = locator.slice(1).map((c, i) => (i % 2 === 0 ? c : 0));
  const out = [...word];
  for (const power of found) {
    const inverse = EXP[(255 - power) % 255];
    const amount = times(at(amounts, inverse), EXP[255 - LOG[at(slope, inverse)]]);
    out[CODEWORDS - 1 - power] ^= times(EXP[power], amount);
  }
  return valuesOf(out, checks).every((v) => v === 0) ? out : null;
}

export type Outcome = "read" | "corner" | "format" | "refused" | "misread";
export type ByteState = "clear" | "luck" | "wrong";

/** The engine's `QrFigures`. */
export interface QrFigures {
  covered: number;
  share: number;
  hit: number;
  wrong: number;
  text_bytes: number;
  check_bytes: number;
  against: number;
  limit: number;
  corners: boolean[];
  format_read: boolean;
  outcome: Outcome;
  text: string;
}

/** Each byte of the 44: untouched, touched and still right, or wrong. */
export function bytesState(s: Setup): ByteState[] {
  const printed = grid(s.text, s.level);
  const blot = covered(s);
  return range(CODEWORDS).map((byte) => {
    const under = PATH.slice(8 * byte, 8 * byte + 8).filter(([r, c]) => blot[r][c]);
    if (under.some(([r, c]) => !printed[r][c])) return "wrong";
    return under.length > 0 ? "luck" : "clear";
  });
}

function outcomeOf(corners: readonly boolean[], format: boolean, mended: number[] | null, sent: number[]): Outcome {
  if (!corners.every(Boolean)) return "corner";
  if (!format) return "format";
  if (mended === null) return "refused";
  return mended.every((byte, i) => byte === sent[i]) ? "read" : "misread";
}

/** What the blot covers, what it does to the bytes, and what the reader makes of the rest. */
export function figures(s: Setup): QrFigures {
  checkSetup(s);
  const blot = covered(s);
  const states = bytesState(s);
  const seen = grid(s.text, s.level).map((row, r) => row.map((dark, c) => dark || blot[r][c]));
  const room = LEVELS[s.level][0];
  const bits = PATH.map(([r, c]) => seen[r][c] !== masked(r, c));
  const word = range(CODEWORDS).map((i) =>
    range(8).reduce((byte, j) => byte | (bits[8 * i + j] ? 1 << (7 - j) : 0), 0),
  );
  const lost = range(CODEWORDS).filter((i) => states[i] !== "clear");
  const corners = FINDERS.map((corner) => finderFound(seen, corner));
  const format_read = formatRead(seen, s.level);
  const mended = mend(word, s.level, s.known ? lost : []);
  const wrong = states.filter((state) => state === "wrong").length;
  const outcome = outcomeOf(corners, format_read, mended, codewords(s.text, s.level));
  const modules = blot.flat().filter(Boolean).length;
  return {
    covered: modules,
    share: modules / SIDE ** 2,
    hit: lost.length,
    wrong,
    text_bytes: room,
    check_bytes: CODEWORDS - room,
    against: s.known ? lost.length : wrong,
    limit: limit(s.level, s.known),
    corners,
    format_read,
    outcome,
    text: mended && (outcome === "read" || outcome === "misread") ? textOf(mended.slice(0, room)) : "",
  };
}

/** The most bytes that may be wrong, or, where their places are known, lost. */
export function limit(level: Level, known: boolean): number {
  if (!known) return Math.floor(spare(level, 0) / 2);
  return CODEWORDS - LEVELS[level][0] - GUARD_KNOWN;
}

/** The largest blot at this place the text survives, every smaller one read too. */
export function largestRadius(s: Setup): number {
  const steps = Math.round(RADIUS_MOST / RADIUS_STEP);
  let best = 0;
  for (let step = 1; step <= steps; step += 1) {
    if (figures({ ...s, radius: step / 10 }).outcome !== "read") break;
    best = step;
  }
  return best / 10;
}

/** The engine's `LineFigures`. */
export interface LineFigures {
  sent: number[];
  heard: (number | null)[];
  gone: number;
  off: number;
  used: number;
  spare: number;
  found: [number, number] | null;
  outcome: "read" | "refused" | "misread";
}

/** Of all lines through two of the points, with whole numbers, the one through the most: a, b, how many. */
function bestLine(points: readonly Place[]): readonly [number, number, number] | null {
  let best: readonly [number, number, number] | null = null;
  points.forEach(([x1, y1], i) => {
    for (const [x2, y2] of points.slice(i + 1)) {
      if ((y2 - y1) % (x2 - x1) !== 0) continue;
      const b = (y2 - y1) / (x2 - x1);
      const a = y1 - b * x1;
      const votes = points.filter(([x, y]) => a + b * x === y).length;
      if (best === null || votes > best[2]) best = [a, b, votes];
    }
  });
  return best;
}

/** Two numbers as six points of a line, some gone, some off by the same amount, and the numbers read back. */
export function lineFigures(a: number, b: number, marks: readonly Mark[]): LineFigures {
  if (![a, b].every((n) => Number.isInteger(n) && n >= 0 && n <= NUMBER_MOST)) {
    throw new Error(`the two numbers are whole, 0 to ${NUMBER_MOST}`);
  }
  if (marks.length !== POINTS || marks.some((m) => !MARKS.includes(m))) {
    throw new Error(`each of the ${POINTS} points is one of ${MARKS.join(", ")}`);
  }
  const sent = range(POINTS).map((i) => a + b * (i + 1));
  const heard = sent.map((y, i) => (marks[i] === "gone" ? null : y + (marks[i] === "wrong" ? OFF : 0)));
  const gone = marks.filter((m) => m === "gone").length;
  const off = marks.filter((m) => m === "wrong").length;
  const room = POINTS - 2;
  const points = heard.flatMap((y, i): Place[] => (y === null ? [] : [[i + 1, y]]));
  const best = bestLine(points);
  const found: [number, number] | null =
    best && gone + 2 * (points.length - best[2]) <= room ? [best[0], best[1]] : null;
  const right = found !== null && found[0] === a && found[1] === b;
  return {
    sent,
    heard,
    gone,
    off,
    used: gone + 2 * off,
    spare: room,
    found,
    outcome: found === null ? "refused" : right ? "read" : "misread",
  };
}

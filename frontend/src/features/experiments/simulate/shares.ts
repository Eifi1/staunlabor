/**
 * The picture from two patterns, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/visual_shares.py` — the site's four
 * pictures, Naor and Shamir's six patterns, the two sheets of a seed (this
 * module's Mulberry32, forest's written again), the sheets stacked with sheet 2
 * shifted, what they show and what they show on average, one sheet's patterns
 * counted and tested by Pearson's χ², a run of many sheets, the distance from
 * which the eye merges the dots, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader slides sheet 2 dot by dot and draws new sheets, and the
 * drawing and the figures follow at once. Sums and counts, no time loop.
 * Not ported: the page's start, which the page takes from the defaults, and a
 * first sheet used twice, which the page states but does not draw. A change
 * to the model is made in Python first.
 */

export const SIZE = 20;
export const SUB = 2;
/** A pixel's four subpixels, top left, top right, bottom left, bottom right; 1 black. */
export const PATTERNS: readonly (readonly number[])[] = [
  [1, 1, 0, 0],
  [0, 0, 1, 1],
  [1, 0, 1, 0],
  [0, 1, 0, 1],
  [1, 0, 0, 1],
  [0, 1, 1, 0],
];

export type Scheme = "six" | "two" | "one";
export const SCHEMES: Record<Scheme, readonly number[]> = { six: [0, 1, 2, 3, 4, 5], two: [0, 1], one: [0] };

const mirror = (halves: readonly string[]) => halves.map((h) => h + [...h].reverse().join(""));

export type Picture = "heart" | "key" | "star" | "eye";
/** The site's own pictures, twenty rows of twenty, `#` black. */
export const PICTURES: Record<Picture, readonly string[]> = {
  heart: mirror([
    "..........",
    "..........",
    "..........",
    "...####...",
    "..######..",
    ".########.",
    ".#########",
    ".#########",
    ".#########",
    "..########",
    "..########",
    "...#######",
    "....######",
    ".....#####",
    "......####",
    ".......###",
    "........##",
    ".........#",
    "..........",
    "..........",
  ]),
  key: [
    "....................",
    "....................",
    "....................",
    "....................",
    "....................",
    "..####..............",
    ".######.............",
    "###..###............",
    "##....##............",
    "##....##############",
    "##....##############",
    "##....##.....##.###.",
    "###..###.....##.###.",
    ".######......##.....",
    "..####..............",
    "....................",
    "....................",
    "....................",
    "....................",
    "....................",
  ],
  star: mirror([
    "..........",
    "..........",
    ".........#",
    ".........#",
    "........##",
    "........##",
    ".......###",
    "##########",
    ".#########",
    "...#######",
    "....######",
    ".....#####",
    ".....#####",
    "....######",
    "....####..",
    "...###....",
    "...##.....",
    "..##......",
    "..........",
    "..........",
  ]),
  eye: mirror([
    "..........",
    "..........",
    "..........",
    "..........",
    ".......###",
    ".....####.",
    "...###..##",
    "..##...###",
    ".##...####",
    "##....###.",
    "##....###.",
    ".##...####",
    "..##...###",
    "...###..##",
    ".....####.",
    ".......###",
    "..........",
    "..........",
    "..........",
    "..........",
  ]),
};

export const MOST_SHIFT = 2 * SIZE * SUB;
export const RUN_SHEETS = 1000;
export const MOST_SHEETS = 10_000;
export const LEVEL = 0.05;
export const ACUITY_RAD = Math.PI / (180 * 60);

const MASK = 0xffffffff;
const REACH = 6.0;
const SERIES_STOP = 1e-17;
const SQRT_PI = Math.sqrt(Math.PI);

/** The engine's `Shares`: each pixel's pattern, row by row. */
export interface Shares {
  first: number[];
  second: number[];
}

/** The engine's `SheetTest`. */
export interface SheetTest {
  light: number[];
  dark: number[];
  chi: number;
  dof: number;
  p: number;
}

/** The engine's `Run`. */
export interface Run {
  sheets: number;
  flagged_first: number;
  flagged_second: number;
  mean_first: number;
  mean_second: number;
  dof_first: number;
  dof_second: number;
}

/** The engine's `SharesFigures`. */
export interface SharesFigures {
  covered: number;
  black_pixels: number;
  light: number | null;
  dark: number | null;
  expected_light: number | null;
  expected_dark: number | null;
  merge_m: number;
  merged: boolean;
  sheets_log10: number;
  first: SheetTest;
  second: SheetTest;
}

const whole = (x: number) => Number.isInteger(x);

function checkPicture(name: string): asserts name is Picture {
  if (!(name in PICTURES)) throw new RangeError(`the pictures are ${Object.keys(PICTURES).join(", ")}`);
}

function checkScheme(scheme: string): asserts scheme is Scheme {
  if (!(scheme in SCHEMES)) throw new RangeError(`the schemes are ${Object.keys(SCHEMES).join(", ")}`);
}

function checkSeed(seed: number) {
  if (!whole(seed) || seed < 0 || seed > MASK) throw new RangeError("a seed is a whole number from 0 to 2³² − 1");
}

function checkShift(dx: number, dy: number) {
  for (const d of [dx, dy]) {
    if (!whole(d) || Math.abs(d) > MOST_SHIFT)
      throw new RangeError(`sheet 2 lies whole subpixels from sheet 1, at most ${MOST_SHIFT} each way`);
  }
}

function checkSheet(sheet: readonly number[]) {
  if (sheet.length !== SIZE * SIZE || sheet.some((k) => !whole(k) || k < 0 || k >= PATTERNS.length))
    throw new RangeError(`a sheet is ${SIZE * SIZE} patterns, each 0 to ${PATTERNS.length - 1}`);
}

/** `count` draws in [0, 1) from Mulberry32 started at `seed`. */
function uniforms(seed: number, count: number): number[] {
  checkSeed(seed);
  if (count < 0 || count > SIZE * SIZE) throw new RangeError("too many draws for one sheet");
  let state = seed >>> 0;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    out.push(((t ^ (t >>> 14)) >>> 0) / 4294967296);
  }
  return out;
}

/** The picture's pixels, row by row, true black. */
export function picture(name: Picture): boolean[] {
  checkPicture(name);
  return PICTURES[name].flatMap((row) => [...row].map((ch) => ch === "#"));
}

/** The two sheets: sheet 1's pattern drawn whatever the picture, sheet 2's the same on white, the complement on black. */
export function shares(name: Picture, seed: number, scheme: Scheme): Shares {
  checkScheme(scheme);
  const dark = picture(name);
  const choices = SCHEMES[scheme];
  const first = uniforms(seed, SIZE * SIZE).map((u) => choices[Math.floor(u * choices.length)]);
  return { first, second: first.map((k, i) => (dark[i] ? k ^ 1 : k)) };
}

/** The sheet's 2·SIZE rows of 2·SIZE subpixels, row by row, 1 black. */
export function subpixels(sheet: readonly number[]): number[] {
  checkSheet(sheet);
  const side = SIZE * SUB;
  const out = new Array<number>(side * side).fill(0);
  sheet.forEach((k, i) => {
    const [r, c] = [Math.floor(i / SIZE), i % SIZE];
    const [tl, tr, bl, br] = PATTERNS[k];
    const [top, left] = [SUB * r * side, SUB * c];
    out[top + left] = tl;
    out[top + left + 1] = tr;
    out[top + side + left] = bl;
    out[top + side + left + 1] = br;
  });
  return out;
}

/** Over sheet 1's subpixels, sheet 2 `dx` to the right and `dy` down: 1 where either is black. */
function stacked(first: readonly number[], second: readonly number[], dx: number, dy: number): number[] {
  checkShift(dx, dy);
  const [a, b] = [subpixels(first), subpixels(second)];
  const side = SIZE * SUB;
  const out = [...a];
  for (let r = Math.max(0, dy); r < Math.min(side, side + dy); r++) {
    for (let c = Math.max(0, dx); c < Math.min(side, side + dx); c++) out[r * side + c] |= b[(r - dy) * side + c - dx];
  }
  return out;
}

/** Which of sheet 1's pixels sheet 2 covers whole, row by row. */
function covered(dx: number, dy: number): boolean[] {
  checkShift(dx, dy);
  const side = SIZE * SUB;
  const within = (v: number, d: number) => v >= Math.max(0, d) && v < Math.min(side, side + d);
  return Array.from({ length: SIZE * SIZE }, (_, i) => {
    const [r, c] = [Math.floor(i / SIZE), i % SIZE];
    return within(SUB * r, dy) && within(SUB * r + 1, dy) && within(SUB * c, dx) && within(SUB * c + 1, dx);
  });
}

/** The mean over the kept white pixels and over the kept black ones; null where none. */
function means(
  values: readonly number[],
  dark: readonly boolean[],
  keep: readonly boolean[],
): [number | null, number | null] {
  let [light, black, nLight, nBlack] = [0, 0, 0, 0];
  values.forEach((v, i) => {
    if (!keep[i]) return;
    if (dark[i]) [black, nBlack] = [black + v, nBlack + 1];
    else [light, nLight] = [light + v, nLight + 1];
  });
  return [nLight ? light / nLight : null, nBlack ? black / nBlack : null];
}

/** Each pixel's share of black subpixels in a grid of subpixels. */
function perPixel(grid: readonly number[]): number[] {
  const side = SIZE * SUB;
  return Array.from({ length: SIZE * SIZE }, (_, i) => {
    const [top, left] = [SUB * Math.floor(i / SIZE) * side, SUB * (i % SIZE)];
    return (
      (grid[top + left] + grid[top + left + 1] + grid[top + side + left] + grid[top + side + left + 1]) / (SUB * SUB)
    );
  });
}

/** What the two sheets show over the pixels sheet 2 covers whole: white pixels' and black pixels' share black. */
function darkness(name: Picture, s: Shares, dx: number, dy: number): [number | null, number | null] {
  return means(perPixel(stacked(s.first, s.second, dx, dy)), picture(name), covered(dx, dy));
}

/** The chance that subpixel `at` of a pattern is black: on sheet 1 (`black` null) or on sheet 2 over a pixel of that colour. */
function chanceBlack(scheme: Scheme, black: boolean | null, at: number): number {
  const choices = SCHEMES[scheme];
  return choices.reduce((sum, k) => sum + PATTERNS[black ? k ^ 1 : k][at], 0) / choices.length;
}

/** What the sheets show on average over sheet 1's choices, summed exactly, pixel by pixel. */
function expectedDarkness(name: Picture, scheme: Scheme, dx: number, dy: number): [number | null, number | null] {
  checkScheme(scheme);
  checkShift(dx, dy);
  const dark = picture(name);
  const choices = SCHEMES[scheme];
  const keep = covered(dx, dy);
  const values = dark.map((_, i) => {
    if (!keep[i]) return 0;
    const [r, c] = [Math.floor(i / SIZE), i % SIZE];
    let total = 0;
    for (let at = 0; at < SUB * SUB; at++) {
      const [row, col] = [SUB * r + Math.floor(at / SUB) - dy, SUB * c + (at % SUB) - dx];
      const j = Math.floor(row / SUB) * SIZE + Math.floor(col / SUB);
      const under = (row % SUB) * SUB + (col % SUB);
      if (j === i) {
        total +=
          choices.reduce((sum, k) => sum + (PATTERNS[k][at] | PATTERNS[dark[i] ? k ^ 1 : k][under]), 0) /
          choices.length;
      } else {
        const [p, q] = [chanceBlack(scheme, null, at), chanceBlack(scheme, dark[j], under)];
        total += 1 - (1 - p) * (1 - q);
      }
    }
    return total / (SUB * SUB);
  });
  return means(values, dark, keep);
}

/** How often each pattern lies on the picture's white pixels, and on its black ones. */
function counts(name: Picture, sheet: readonly number[]): [number[], number[]] {
  checkSheet(sheet);
  const dark = picture(name);
  const light = new Array<number>(PATTERNS.length).fill(0);
  const black = new Array<number>(PATTERNS.length).fill(0);
  sheet.forEach((k, i) => {
    (dark[i] ? black : light)[k] += 1;
  });
  return [light, black];
}

/** Pearson's χ² of a table of counts and its (r − 1)(c − 1) degrees; empty rows and columns left out. */
function chiSquare(table: readonly (readonly number[])[]): [number, number] {
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  const rows = table.filter((row) => sum(row) > 0);
  if (rows.length === 0) return [0, 0];
  const width = rows[0].length;
  if (rows.some((row) => row.length !== width || Math.min(...row) < 0))
    throw new RangeError("a table of counts has rows of one length, none below naught");
  const cols = Array.from({ length: width }, (_, j) => j).filter((j) => sum(rows.map((row) => row[j])) > 0);
  const total = sum(rows.map(sum));
  let chi = 0;
  for (const row of rows) {
    for (const j of cols) {
      const expected = (sum(row) * sum(rows.map((r) => r[j]))) / total;
      chi += (row[j] - expected) ** 2 / expected;
    }
  }
  return [chi, (rows.length - 1) * (cols.length - 1)];
}

/** The engine's `erf`: `(2/√π)·e^{−x²}·Σ 2ⁿx^{2n+1}/(1·3·…·(2n+1))`, ±1 from 6 on. */
function erf(x: number): number {
  if (x >= REACH) return 1.0;
  if (x <= -REACH) return -1.0;
  let term = x;
  let total = x;
  let n = 0;
  while (Math.abs(term) > SERIES_STOP * Math.abs(total)) {
    n += 1;
    term *= (2 * x * x) / (2 * n + 1);
    total += term;
  }
  return (2 / SQRT_PI) * Math.exp(-x * x) * total;
}

/** The chance of a χ² at least this large from pure chance, `dof` degrees: Q(k/2, χ²/2). */
function pValue(chi: number, dof: number): number {
  if (!whole(dof) || dof < 0 || dof > 100) throw new RangeError("a test has 0 to 100 whole degrees of freedom");
  if (!Number.isFinite(chi) || chi < 0) throw new RangeError("χ² is naught or more");
  if (dof === 0) return 1.0;
  const y = chi / 2;
  // The loops' ends apart: Vite's import scanner read `j < dof / 2; … y / j` as a regular expression.
  const half = Math.floor(dof / 2);
  if (dof % 2 === 0) {
    let [term, total] = [1.0, 1.0];
    for (let j = 1; j < half; j++) {
      term *= y / j;
      total += term;
    }
    return Math.min(1.0, Math.exp(-y) * total);
  }
  let [term, total] = [(2 * Math.sqrt(y)) / SQRT_PI, 0.0];
  for (let j = 1; j <= half; j++) {
    total += term;
    term *= y / (j + 0.5);
  }
  return Math.min(1.0, 1 - erf(Math.sqrt(y)) + Math.exp(-y) * total);
}

/** `D = S/(2·tan(V/2))`: from how far a subpixel `S` across is under a minute of arc. */
function mergeM(subpixelMm: number): number {
  if (!Number.isFinite(subpixelMm) || subpixelMm < 0.1 || subpixelMm > 10)
    throw new RangeError("a subpixel is 0.1 to 10 mm across");
  return subpixelMm / 1000 / (2 * Math.tan(ACUITY_RAD / 2));
}

/** Pearson's test of one sheet: do its patterns depend on the picture? */
function sheetTest(name: Picture, sheet: readonly number[]): SheetTest {
  const [light, dark] = counts(name, sheet);
  const [chi, dof] = chiSquare([light, dark]);
  return { light, dark, chi, dof, p: pValue(chi, dof) };
}

/** `sheets` pairs of sheets from `seed`, `seed + 1`, … (past 2³² round to naught), each sheet tested alone. */
export function run(name: Picture, seed: number, scheme: Scheme, sheets: number): Run {
  checkSeed(seed);
  if (!whole(sheets) || sheets < 1 || sheets > MOST_SHEETS)
    throw new RangeError(`a run is 1 to ${MOST_SHEETS} pairs of sheets`);
  const flagged = [0, 0];
  const sums = [0, 0];
  const dofs = [0, 0];
  for (let n = 0; n < sheets; n++) {
    const s = shares(name, (seed + n) >>> 0, scheme);
    [s.first, s.second].forEach((sheet, side) => {
      const t = sheetTest(name, sheet);
      if (t.p <= LEVEL) flagged[side] += 1;
      sums[side] += t.chi;
      if (n === 0) dofs[side] = t.dof;
    });
  }
  return {
    sheets,
    flagged_first: flagged[0] / sheets,
    flagged_second: flagged[1] / sheets,
    mean_first: sums[0] / sheets,
    mean_second: sums[1] / sheets,
    dof_first: dofs[0],
    dof_second: dofs[1],
  };
}

/** The page's numbers: the picture, the sheets of `seed`, sheet 2 shifted, a subpixel seen from `distanceM`. */
export function figures(
  name: Picture,
  seed: number,
  scheme: Scheme,
  dx: number,
  dy: number,
  subpixelMm: number,
  distanceM: number,
): SharesFigures {
  if (!Number.isFinite(distanceM) || distanceM < 0.1 || distanceM > 100)
    throw new RangeError("the reader stands 0.1 to 100 m away");
  const s = shares(name, seed, scheme);
  const [light, dark] = darkness(name, s, dx, dy);
  const [expectedLight, expectedDark] = expectedDarkness(name, scheme, dx, dy);
  const merge = mergeM(subpixelMm);
  return {
    covered: covered(dx, dy).filter(Boolean).length,
    black_pixels: picture(name).filter(Boolean).length,
    light,
    dark,
    expected_light: expectedLight,
    expected_dark: expectedDark,
    merge_m: merge,
    merged: distanceM >= merge,
    sheets_log10: SIZE * SIZE * Math.log10(SCHEMES[scheme].length),
    first: sheetTest(name, s.first),
    second: sheetTest(name, s.second),
  };
}

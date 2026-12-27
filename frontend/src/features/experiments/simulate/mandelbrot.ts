/**
 * The Mandelbrot set, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/mandelbrot_set.py`, the one
 * place's way, the page's figures and the two pictures, held to it by `simulate.test.ts`.
 *
 * Why here: the pictures are worked out anew while the reader moves the place or magnifies. A change to the model is made in Python
 * first. Lengths are plain numbers.
 */

type Range = readonly [number, number];
/** A point of the plane: sideways and upwards. */
export type Point = readonly [number, number];

/** Where `c` may lie: the picture of the whole set, sideways and upwards. */
export const RE: Range = [-2, 1];
export const IM: Range = [-1.2, 1.2];
/** The map's magnification, in noughts, the rounds after which a place of the map is drawn black, and those drawn of the one place. */
export const ZEROS: Range = [0, 15];
export const LIMIT: Range = [10, 1000];
export const SHOWN: Range = [0, 200];
/** Further from naught than this, `z` never comes back. */
export const FAR = 2;
/** The rounds after which the one place is given up, so many places a round trip may have, and how well it must close. */
export const LONG = 100_000;
const TRIP = 64;
const CLOSED = 1e-9;
/** The map's picture points across, its width unmagnified, and its height in widths. */
export const COLUMNS = 400;
const WIDTH = 3;
export const TALL = 0.8;
/** The other plane's width, and the rounds after which a start is drawn black. */
export const JULIA_WIDTH = 5.25;
const JULIA_LIMIT = 150;

/** The engine's `Setup`: the place `c`, the middle of the map, its magnification in noughts, the rounds a place of the map is given,
 *  and how many rounds of the one place are drawn. */
export interface Setup {
  re: number;
  im: number;
  at_re: number;
  at_im: number;
  zeros: number;
  limit: number;
  shown: number;
}

/** The engine's `Figures`: the round in which `z` flies off, whether staying is proved, between how many places it goes round, how far
 *  it is from naught after the rounds drawn, the map's width, and how many of the computer's numbers there are to a picture point. */
export interface MandelbrotFigures {
  flown: number | null;
  sure: boolean;
  places: number | null;
  distance: number;
  width: number;
  grain: number;
}

const within = (value: number, [low, high]: Range) => value >= low && value <= high;
const whole = (value: number, range: Range) => Number.isInteger(value) && within(value, range);

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  if (!within(s.re, RE) || !within(s.at_re, RE)) throw new Error("a place lies between -2 and 1 sideways");
  if (!within(s.im, IM) || !within(s.at_im, IM)) throw new Error("a place lies between -1.2 and 1.2 upwards");
  if (!within(s.zeros, ZEROS)) throw new Error("the magnification has 0 to 15 noughts");
  if (!whole(s.limit, LIMIT)) throw new Error("a place is given 10 to 1000 rounds");
  if (!whole(s.shown, SHOWN)) throw new Error("0 to 200 rounds are drawn");
}

/** The first round after which the point is further than `FAR` from naught; null if there is none up to `limit`. */
function roundsOf(re: number, im: number, limit: number, fromX = 0, fromY = 0): number | null {
  let x = fromX;
  let y = fromY;
  for (let n = 0; n <= limit; n += 1) {
    const xx = x * x;
    const yy = y * y;
    if (xx + yy > FAR * FAR) return n;
    y = 2 * x * y + im;
    x = xx - yy + re;
  }
  return null;
}

/** Below naught inside the largest heart, naught on its edge. */
function heart(re: number, im: number): number {
  const q = (re - 0.25) ** 2 + im * im;
  return q * (q + (re - 0.25)) - 0.25 * im * im;
}

/** Below naught inside the disc beside the heart, naught on its edge. */
const disc = (re: number, im: number): number => (re + 1) ** 2 + im * im - 1 / 16;

const isSure = (re: number, im: number): boolean => heart(re, im) <= 0 || disc(re, im) <= 0;

/** Where staying is proved: one place inside the heart, two inside the disc; on the edge itself the formulas do not say. */
function provedPlaces(re: number, im: number): number | null {
  if (heart(re, im) < 0) return 1;
  return disc(re, im) < 0 ? 2 : null;
}

/** After `LONG` rounds: how many more until `z` is back where it was. */
function placesOf(re: number, im: number): number | null {
  // Two plain numbers, not a point a round: a hundred thousand points at every move of the hand are felt.
  let [x, y, fromX, fromY] = [0, 0, 0, 0];
  for (let n = 1; n <= LONG + TRIP; n += 1) {
    const xx = x * x - y * y + re;
    y = 2 * x * y + im;
    x = xx;
    if (n === LONG) [fromX, fromY] = [x, y];
    else if (n > LONG && Math.hypot(x - fromX, y - fromY) < CLOSED) return n - LONG;
  }
  return null;
}

/** From one double of this size to the next. */
function spacing(size: number): number {
  let power = 1;
  while (power > size) power /= 2;
  while (2 * power <= size) power *= 2;
  return power * 2 ** -52;
}

/** `z` from naught on, round by round, as many as are drawn; the round in which it is too far is the last. */
export function orbit(s: Setup): Point[] {
  check(s);
  let [x, y] = [0, 0];
  const way: Point[] = [[x, y]];
  while (way.length <= s.shown && x * x + y * y <= FAR * FAR) {
    [x, y] = [x * x - y * y + s.re, 2 * x * y + s.im];
    way.push([x, y]);
  }
  return way;
}

/** The map's width. */
export const widthOf = (zeros: number): number => WIDTH * 10 ** -zeros;

/** The page's numbers. */
export function figures(s: Setup): MandelbrotFigures {
  const way = orbit(s);
  const flown = roundsOf(s.re, s.im, LONG);
  const sure = isSure(s.re, s.im);
  const places = sure ? provedPlaces : placesOf;
  const width = widthOf(s.zeros);
  const size = Math.max(Math.abs(s.at_re) + width / 2, Math.abs(s.at_im) + (TALL * width) / 2);
  return {
    flown,
    sure,
    places: flown === null ? places(s.re, s.im) : null,
    distance: Math.hypot(...way[way.length - 1]),
    width,
    grain: width / COLUMNS / spacing(size),
  };
}

/** The map, line by line from the top left: the round in which each place flies off, null for black. */
export function picture(s: Setup, columns: number, rows: number): (number | null)[] {
  check(s);
  const width = widthOf(s.zeros);
  return Array.from({ length: columns * rows }, (_, k) =>
    roundsOf(
      s.at_re + (((k % columns) + 0.5) / columns - 0.5) * width,
      s.at_im - ((Math.floor(k / columns) + 0.5) / rows - 0.5) * TALL * width,
      s.limit,
    ),
  );
}

/** The other plane, in the same order: `c` is the place, and each picture point is a start. */
export function julia(s: Setup, columns: number, rows: number): (number | null)[] {
  check(s);
  return Array.from({ length: columns * rows }, (_, k) =>
    roundsOf(
      s.re,
      s.im,
      JULIA_LIMIT,
      (((k % columns) + 0.5) / columns - 0.5) * JULIA_WIDTH,
      -((Math.floor(k / columns) + 0.5) / rows - 0.5) * TALL * JULIA_WIDTH,
    ),
  );
}

/**
 * Who likes what you like, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/nearest_taste.py` —
 * how like every other viewer judges, the guess for the sixth film, and the town in which three ways of guessing are tried —
 * held to it by `simulate.test.ts`.
 *
 * Why here: a star more or less answers at once. The generator (Mulberry32) works on 32-bit integers, and a rating is a whole
 * number, so a seed gives the same town here as in the engine. There is no route; a change is made in Python first.
 */

export type Table = "eight" | "paper";

/** The films in the table: five to rate and the sixth to guess. */
export const RATED = 5;
/** The most stars; 0 stands for "not seen". */
export const STARS = 5;

type Row = readonly number[];

/** Eight invented viewers, their names' initials A to H: five films and the sixth. */
export const EIGHT: readonly Row[] = [
  [5, 1, 4, 3, 2, 5],
  [4, 2, 5, 5, 1, 4],
  [1, 5, 2, 1, 4, 2],
  [2, 4, 1, 2, 5, 1],
  [3, 3, 5, 1, 4, 2],
  [5, 4, 4, 5, 3, 5],
  [2, 1, 3, 4, 1, 1],
  [3, 5, 1, 4, 3, 3],
];
/** Lee, Meg and Nan of the paper's figure 5, their stars for its messages 1 to 6; Nan has not rated the sixth. */
export const PAPER: readonly Row[] = [
  [4, 2, 0, 5, 1, 2],
  [2, 4, 3, 0, 0, 5],
  [2, 4, 0, 5, 1, 0],
];

/** The town: viewers who have seen all, newcomers, the films a newcomer may rate at most, and the films guessed. */
const CROWD = 200;
const NEWCOMERS = 100;
export const MOST_RATED = 40;
const GUESSED = 10;
/** The mean rating, and the typical size (standard deviation) of a film's and of a viewer's own share, all in stars. */
const MIDDLE = 3.3;
const FILM_SHARE = 0.5;
const VIEWER_SHARE = 0.5;
/** The most either slider of the town adds, in stars. */
export const MOST_TASTE = 1;
export const MOST_CHANCE = 1;

/** One viewer's say: the films in common, the likeness, how far the sixth film lies from their mean, and the push in stars. */
export interface Voice {
  common: number;
  likeness: number;
  above: number;
  push: number;
}

/** The guess for the sixth film: `value` as the sum gives it, `stars` kept on the scale; both null where nobody compares. */
export interface Guess {
  mean: number;
  voices: Voice[];
  value: number | null;
  stars: number | null;
  everyone: number;
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Pearson's correlation from the sums over `n` films; 0 where one of the two gave every film the same. */
function correlation(n: number, a: number, aa: number, b: number, bb: number, ab: number): number {
  const spread = (n * aa - a * a) * (n * bb - b * b);
  return spread > 0 ? (n * ab - a * b) / Math.sqrt(spread) : 0;
}

/** The films both rated, the correlation over them, and the other viewer's mean over them. */
function likeness(mine: Row, theirs: Row): [number, number, number] {
  let [n, a, b, aa, bb, ab] = [0, 0, 0, 0, 0, 0];
  mine.forEach((star, film) => {
    const other = theirs[film];
    if (star === 0 || other === 0) return;
    n += 1;
    a += star;
    b += other;
    aa += star * star;
    bb += other * other;
    ab += star * other;
  });
  return n === 0 ? [0, 0, 0] : [n, correlation(n, a, aa, b, bb, ab), b / n];
}

const onScale = (value: number) => Math.min(STARS, Math.max(1, value));

/** What the table says about the sixth film to one who gave the first five `stars`. */
export function guess(stars: readonly number[], table: Table): Guess {
  const rows = table === "eight" ? EIGHT : PAPER;
  if (stars.length !== RATED || stars.some((star) => !Number.isInteger(star) || star < 0 || star > STARS))
    throw new RangeError(`${RATED} films with 0 to ${STARS} stars`);
  const given = stars.filter((star) => star > 0);
  if (given.length === 0) throw new RangeError("at least one film rated");
  const mean = sum(given) / given.length;
  const found = rows.map((row) => {
    const [common, alike, theirs] = likeness(stars, row);
    const seen = row[RATED] > 0;
    return { common, likeness: seen ? alike : 0, above: seen && common > 0 ? row[RATED] - theirs : 0 };
  });
  const weight = sum(found.map((voice) => Math.abs(voice.likeness)));
  const voices = found.map((voice) => ({
    ...voice,
    push: weight > 0 ? (voice.likeness * voice.above) / weight : 0,
  }));
  const sixth = rows.map((row) => row[RATED]).filter((star) => star > 0);
  const value = weight > 0 ? mean + sum(voices.map((voice) => voice.push)) : null;
  return {
    mean,
    voices,
    value,
    stars: value === null ? null : onScale(value),
    everyone: sum(sixth) / sixth.length,
  };
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The town's table: the crowd's rows, then the newcomers'; the films to rate, then those to guess. */
function ratings(seed: number, taste: number, chance: number): number[][] {
  const films = MOST_RATED + GUESSED;
  const viewers = CROWD + NEWCOMERS;
  const side = Array.from({ length: 3 * (films + viewers) }, (_, i) => 2 * draw(seed, i) - 1);
  // An even draw from -1 to 1 has the standard deviation 1/√3, two such products added √2/3, two draws added (less 1) 1/√6.
  const film = FILM_SHARE * Math.sqrt(3);
  const viewer = VIEWER_SHARE * Math.sqrt(3);
  const tastes = (taste * 3) / Math.sqrt(2);
  const luck = chance * Math.sqrt(6);
  let at = side.length;
  return Array.from({ length: viewers }, (_, v) => {
    const [own, first, second] = side.slice(3 * (films + v), 3 * (films + v) + 3);
    return Array.from({ length: films }, (__, f) => {
      const share = side[3 * f];
      let value = MIDDLE + film * share + viewer * own + tastes * (first * side[3 * f + 1] + second * side[3 * f + 2]);
      value += luck * (draw(seed, at) + draw(seed, at + 1) - 1);
      at += 2;
      return Math.min(STARS, Math.max(1, Math.floor(value + 0.5)));
    });
  });
}

/**
 * One newcomer: for each number of films rated from 2 on, the three rules' squares over the films guessed, added to `sums`.
 * The crowd's stars film by film (`columns`), unlike the engine's rows: its innermost line runs some eight million times a town.
 */
function addMisses(sums: number[][], columns: Row[], films: Row, mine: Row): void {
  let a = 0;
  let aa = 0;
  const [b, bb, ab, weights] = [0, 0, 0, 0].map(() => new Float64Array(CROWD));
  for (let n = 1; n <= MOST_RATED; n++) {
    const star = mine[n - 1];
    const column = columns[n - 1];
    a += star;
    aa += star * star;
    let [total, own, all] = [0, 0, 0];
    for (let v = 0; v < CROWD; v++) {
      const other = column[v];
      b[v] += other;
      bb[v] += other * other;
      ab[v] += star * other;
      weights[v] = correlation(n, a, aa, b[v], bb[v], ab[v]);
      total += Math.abs(weights[v]);
      own += (weights[v] * b[v]) / n;
      all += b[v];
    }
    if (n < 2) continue;
    const strictness = a / n - all / (n * CROWD);
    films.forEach((film, i) => {
      const guessed = columns[MOST_RATED + i];
      let said = -own;
      for (let v = 0; v < CROWD; v++) said += weights[v] * guessed[v];
      const like = total > 0 ? a / n + said / total : film + strictness;
      const right = mine[MOST_RATED + i];
      const squares = sums[n - 2];
      squares[0] += (onScale(film) - right) ** 2;
      squares[1] += (onScale(film + strictness) - right) ** 2;
      squares[2] += (onScale(like) - right) ** 2;
    });
  }
}

/** The typical miss (root mean square, in stars) of the three rules for 2, 3, … `MOST_RATED` films rated. */
export function town(seed: number, taste: number, chance: number): number[][] {
  if (!(taste >= 0 && taste <= MOST_TASTE && chance >= 0 && chance <= MOST_CHANCE))
    throw new RangeError("tastes and chance from 0 to 1 star");
  const rows = ratings(seed, taste, chance);
  const crowd = rows.slice(0, CROWD);
  const columns = Array.from({ length: MOST_RATED + GUESSED }, (_, film) => crowd.map((row) => row[film]));
  const films = columns.slice(MOST_RATED).map((column) => sum(column) / CROWD);
  const sums = Array.from({ length: MOST_RATED - 1 }, () => [0, 0, 0]);
  for (const mine of rows.slice(CROWD)) addMisses(sums, columns, films, mine);
  return sums.map((squares) => squares.map((square) => Math.sqrt(square / (NEWCOMERS * GUESSED))));
}

/**
 * The moth that turned black, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/peppered_moth.py` — the share of the dark
 * gene year by year from 1848 to 2048, what is said of a year, how far off the counts
 * at Caldy Common it lies, and the race of a dominant gene against a recessive one —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the moths on the bark follow the years at sixty frames a second, and the
 * sliders change the whole course under them. A change to the model is made in
 * Python first.
 */

export const FIRST_YEAR = 1848;
export const LAST_YEAR = 2048;
export const LEAST_START = 0.0001;
export const MOST_START = 0.5;
export const MOST_SOOTY = 3.0;
export const LEAST_CLEAN = 0.5;
export const MOST_NEWCOMERS = 0.1;

/** Caldy Common, from `CALDY_FIRST_YEAR` on, year by year: dark moths, all others. */
export const CALDY_FIRST_YEAR = 1959;
// prettier-ignore
export const CALDY: readonly (readonly [number, number])[] = [
  [264, 19], [212, 13], [401, 30], [747, 55], [910, 85], [573, 62], [431, 47], [273, 26], [366, 31], [425, 52],
  [565, 45], [770, 78], [188, 19], [247, 29], [283, 35], [277, 36], [233, 36], [371, 75], [428, 62], [296, 59],
  [498, 134], [482, 155], [296, 111], [88, 34], [445, 244], [215, 137], [460, 400], [382, 423], [182, 262], [73, 106],
  [65, 154], [51, 103], [241, 692], [259, 861], [63, 211], [65, 283], [46, 215], [17, 184], [17, 221], [26, 200],
];

const RACE_GENE = 0.001;
const RACE_ADVANTAGE = 1.5;
export const RACE_YEARS = 3000;

/** The engine's `Place`: the share of dark moths in 1848, their young for a pale one's
 *  one in sooty and in clean air, the pale newcomers a year, the first year of clean air. */
export interface Place {
  start: number;
  sooty: number;
  clean: number;
  newcomers: number;
  clears: number;
}

/** The engine's `MothFigures`. */
export interface MothFigures {
  dark: number;
  pale_genes: number;
  hidden: number;
  trend: number;
  peak: number;
  half_year: number | null;
  back_year: number | null;
  misfit: number;
}

/** The engine's `Place.__post_init__`: the same bounds, the same refusals. */
function checkPlace(place: Place): void {
  const within = (value: number, low: number, high: number, words: string) => {
    if (!(value >= low && value <= high)) throw new Error(words);
  };
  within(place.start, LEAST_START, MOST_START, "at the start 0.0001 to 0.5 of the moths are dark");
  within(place.sooty, 1, MOST_SOOTY, "in sooty air a dark moth raises 1 to 3 times a pale one's young");
  within(place.clean, LEAST_CLEAN, 1, "in clean air a dark moth raises 0.5 to 1 times a pale one's young");
  within(place.newcomers, 0, MOST_NEWCOMERS, "0 to 0.1 of the moths are newcomers");
  within(place.clears, FIRST_YEAR, LAST_YEAR, `the air clears between ${FIRST_YEAR} and ${LAST_YEAR}`);
  if (!Number.isInteger(place.clears)) throw new Error("the air clears with a whole year");
}

/** The share of dark moths: all but those with two pale copies. */
export function seen(darkGenes: number): number {
  const pale = 1 - darkGenes;
  return 1 - pale * pale;
}

/** Of the dark moths, the share that carries a pale copy: `2pq/(1 - p²)`. */
export function hidden(darkGenes: number): number {
  const pale = 1 - darkGenes;
  return (2 * pale) / (1 + pale);
}

/** The dark version's share among the young, if a dark moth raises `advantage` times a pale one's. */
function selected(darkGenes: number, advantage: number): number {
  const pale = 1 - darkGenes;
  return (advantage * darkGenes) / (advantage + (1 - advantage) * pale * pale);
}

/** The dark version's share a year on: selection, then the pale newcomers. */
function nextYear(darkGenes: number, advantage: number, newcomers: number): number {
  return (1 - newcomers) * selected(darkGenes, advantage);
}

const advantageIn = (place: Place, year: number) => (year >= place.clears ? place.clean : place.sooty);

/** The dark version's share in every year from 1848 to 2048. */
export function run(place: Place): number[] {
  checkPlace(place);
  const genes = [1 - Math.sqrt(1 - place.start)];
  for (let year = FIRST_YEAR; year < LAST_YEAR; year++) {
    genes.push(nextYear(genes[genes.length - 1], advantageIn(place, year), place.newcomers));
  }
  return genes;
}

/** The root of the mean square distance between a course's shares and those counted at Caldy Common. */
function misfitOf(genes: readonly number[]): number {
  const first = CALDY_FIRST_YEAR - FIRST_YEAR;
  const squares = CALDY.map(([dark, pale], i) => (seen(genes[first + i]) - dark / (dark + pale)) ** 2);
  return Math.sqrt(squares.reduce((sum, s) => sum + s, 0) / squares.length);
}

/** The place in `year`, and what is said of all its years. */
export function figures(place: Place, year: number): MothFigures {
  if (!Number.isInteger(year) || year < FIRST_YEAR || year > LAST_YEAR) {
    throw new Error(`the years are ${FIRST_YEAR} to ${LAST_YEAR}, whole`);
  }
  const genes = run(place);
  const now = genes[year - FIRST_YEAR];
  const shares = genes.map(seen);
  const half = shares.findIndex((share) => share >= 0.5);
  const back = half < 0 ? -1 : shares.findIndex((share, i) => i > half && share < 0.5);
  return {
    dark: seen(now),
    pale_genes: 1 - now,
    hidden: hidden(now),
    trend: seen(nextYear(now, advantageIn(place, year), place.newcomers)) - seen(now),
    peak: Math.max(...shares),
    half_year: half < 0 ? null : FIRST_YEAR + half,
    back_year: back < 0 ? null : FIRST_YEAR + back,
    misfit: misfitOf(genes),
  };
}

/** The share of dark moths year by year from one dark copy in a thousand, in sooty air and with
 *  no newcomers: `recessive` if it took two dark copies to make a dark moth. */
export function race(recessive: boolean): number[] {
  const shares: number[] = [];
  let genes = RACE_GENE;
  for (let year = 0; year <= RACE_YEARS; year++) {
    shares.push(recessive ? genes * genes : seen(genes));
    genes = recessive ? 1 - selected(1 - genes, 1 / RACE_ADVANTAGE) : selected(genes, RACE_ADVANTAGE);
  }
  return shares;
}

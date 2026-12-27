/**
 * The elements counted by their X-rays, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/moseley_law.py` — each line in Moseley's steps, the reader's row with its empty
 * places, what the lines say of the count, and the wave expected of an empty place — held to it by `simulate.test.ts`.
 *
 * Why here: the row changes with every tap. A change to the model is made in Python first.
 */

const RYDBERG_PER_M = 10_973_731.568;

type Series = "K" | "L";
export type Spot = "cobalt" | "43" | "61" | "72" | "75";
type Order = "weight" | "xray";
type Gap = 43 | 61 | 72 | 75;

const SHARES: Record<Series, number> = { K: 1 / 1 - 1 / 4, L: 1 / 4 - 1 / 9 };
/** Moseley's wavelengths of the strongest line, pm, by the element's number, rising. */
const LINES_PM: Record<Series, Readonly<Record<number, number>>> = {
  K: {
    ...{ 13: 836.4, 14: 714.2, 17: 475.0, 19: 375.9, 20: 336.8, 22: 275.8, 23: 251.9, 24: 230.1, 25: 211.1, 26: 194.6 },
    ...{ 27: 179.8, 28: 166.2, 29: 154.9, 30: 144.5, 39: 83.8, 40: 79.4, 41: 75.0, 42: 72.1, 44: 63.8, 46: 58.4 },
    ...{ 47: 56.0 },
  },
  L: {
    ...{ 40: 609.1, 41: 574.9, 42: 542.3, 44: 486.1, 45: 462.2, 46: 438.5, 47: 417.0, 50: 361.9, 51: 345.8, 57: 267.6 },
    ...{ 58: 256.7, 59: 247.1, 60: 238.2, 62: 220.8, 63: 213.0, 64: 205.7, 66: 191.4, 68: 179.0, 73: 152.5 },
    ...{ 74: 148.6, 76: 139.7, 77: 135.4, 78: 131.6, 79: 128.7 },
  },
};
/** The strongest L line of the four elements found later, pm; technetium's computed. */
const FOUND_PM: Record<Gap, number> = { 43: 511.39, 61: 228.223, 72: 156.9604, 75: 143.2922 };
/** Today's atomic weights of vanadium to zinc. */
const WEIGHTS: Readonly<Record<number, number>> = {
  ...{ 23: 50.942, 24: 51.996, 25: 54.938, 26: 55.845, 27: 58.933, 28: 58.693, 29: 63.546, 30: 65.38 },
};
/** Of each spot the series, and the first and the last element shown. */
const SPOTS: Record<Spot, readonly [Series, number, number]> = {
  cobalt: ["K", 24, 30],
  "43": ["L", 40, 46],
  "61": ["L", 58, 64],
  "72": ["L", 68, 74],
  "75": ["L", 73, 79],
};
export const SPOT_KEYS: readonly Spot[] = ["cobalt", "43", "61", "72", "75"];
const GAPS: readonly Gap[] = [43, 61, 72, 75];
const COBALT = 27;
const NICKEL = 28;
export const MOST_EMPTY = 2;

/** The engine's `Ladder`. */
export interface Ladder {
  spot: Spot;
  order: Order;
  empty_43: number;
  empty_61: number;
  empty_72: number;
  empty_75: number;
}

/** The engine's `Rung`. */
export interface Rung {
  place: number;
  number: number | null;
  steps: number | null;
  wave_pm: number | null;
}

/** The engine's `MoseleyFigures`. */
export interface MoseleyFigures {
  rungs: Rung[];
  jump: number;
  counted: number;
  needed: number;
  furthest: number;
  gold: number;
  right: number;
  expected_pm: number | null;
  found_pm: number | null;
}

/** The engine's `Ladder.__post_init__`: the same bounds, the same refusals. */
function checkLadder(ladder: Ladder): void {
  if (!Object.hasOwn(SPOTS, ladder.spot)) throw new Error(`the spot is one of ${SPOT_KEYS.join(", ")}`);
  if (ladder.order !== "weight" && ladder.order !== "xray") throw new Error("the order is by weight or by xray");
  if (GAPS.some((gap) => ![0, 1, MOST_EMPTY].includes(emptyAt(ladder, gap))))
    throw new Error(`0 to ${MOST_EMPTY} places stay empty at a spot`);
}

const emptyAt = (ladder: Ladder, gap: Gap): number => ladder[`empty_${gap}`];
const measured = (series: Series): number[] => Object.keys(LINES_PM[series]).map(Number);

/** `Q = √(ν/A)`: a line's frequency in Moseley's steps. */
const stepsOf = (series: Series, wavePm: number): number =>
  Math.sqrt(1 / (wavePm * 1e-12 * RYDBERG_PER_M * SHARES[series]));

const waveOf = (series: Series, q: number): number => 1e12 / (RYDBERG_PER_M * SHARES[series] * q * q);

/** Where a known element stands in the reader's row. */
function placeOf(ladder: Ladder, number: number): number {
  if (ladder.order === "weight" && (number === COBALT || number === NICKEL)) return COBALT + NICKEL - number;
  return GAPS.reduce((place, gap) => (gap < number ? place + emptyAt(ladder, gap) - 1 : place), number);
}

/** The steps from the last measured element before a spot to the first after it, and the places counted for them. */
function across(ladder: Ladder, spot: Spot): readonly [number, number] {
  const [series] = SPOTS[spot];
  const lines = LINES_PM[series];
  let before = ladder.order === "weight" ? NICKEL : COBALT;
  let after = COBALT + NICKEL - before;
  if (spot !== "cobalt") {
    const gap = Number(spot);
    before = Math.max(...measured(series).filter((n) => n < gap));
    after = Math.min(...measured(series).filter((n) => n > gap));
  }
  const jump = stepsOf(series, lines[after]) - stepsOf(series, lines[before]);
  return [jump, placeOf(ladder, after) - placeOf(ladder, before)];
}

/** The empty places at a spot, each with the wave the straight line between the measured neighbours gives it. */
function emptyRungs(ladder: Ladder, gap: Gap): Rung[] {
  const [series] = SPOTS[ladder.spot];
  const [jump, counted] = across(ladder, ladder.spot);
  const after = Math.min(...measured(series).filter((n) => n > gap));
  return Array.from({ length: emptyAt(ladder, gap) }, (_, k) => {
    const place = placeOf(ladder, gap - 1) + 1 + k;
    const steps = stepsOf(series, LINES_PM[series][after]) - (jump * (placeOf(ladder, after) - place)) / counted;
    return { place, number: null, steps, wave_pm: waveOf(series, steps) };
  });
}

function rungsOf(ladder: Ladder): Rung[] {
  const [series, low, high] = SPOTS[ladder.spot];
  const rungs: Rung[] = [];
  for (let number = low; number <= high; number++) {
    const gap = GAPS.find((g) => g === number);
    if (gap !== undefined && ladder.spot === String(gap)) {
      rungs.push(...emptyRungs(ladder, gap));
      continue;
    }
    const wave = LINES_PM[series][number] ?? null;
    const steps = wave === null ? null : stepsOf(series, wave);
    rungs.push({ place: placeOf(ladder, number), number, steps, wave_pm: wave });
  }
  return rungs.sort((a, b) => a.place - b.place);
}

export function figures(ladder: Ladder): MoseleyFigures {
  checkLadder(ladder);
  const rungs = rungsOf(ladder);
  const [jump, counted] = across(ladder, ladder.spot);
  const [first] = rungs;
  const off = (r: Rung) =>
    r.number === null || r.steps === null || first.steps === null
      ? 0
      : Math.abs(r.steps - first.steps - (r.place - first.place));
  const empties = rungs.filter((r) => r.number === null);
  const one = empties.length === 1 ? empties[0] : null;
  const gap = GAPS.find((g) => String(g) === ladder.spot);
  return {
    rungs,
    jump,
    counted,
    needed: Math.round(jump) - counted,
    furthest: Math.max(...rungs.map(off)),
    gold: placeOf(ladder, 79),
    right: SPOT_KEYS.filter((spot) => {
      const [grown, places] = across(ladder, spot);
      return Math.round(grown) === places;
    }).length,
    expected_pm: one?.wave_pm ?? null,
    found_pm: one && gap !== undefined ? FOUND_PM[gap] : null,
  };
}

/** Of every line measured: its series, its element's place in the reader's row, and the place less its steps. */
export function drift(ladder: Ladder): (readonly [Series, number, number])[] {
  return (["K", "L"] as const).flatMap((series) =>
    measured(series).map((number) => {
      const place = placeOf(ladder, number);
      return [series, place, place - stepsOf(series, LINES_PM[series][number])] as const;
    }),
  );
}

/** From each element to the next, chromium to zinc: how much the atomic weight grows, and how many steps the line. */
export function strides(): (readonly [number, number, number])[] {
  const k = LINES_PM.K;
  return Object.keys(WEIGHTS)
    .map(Number)
    .filter((n) => n > 23)
    .map((n) => [n, WEIGHTS[n] - WEIGHTS[n - 1], stepsOf("K", k[n]) - stepsOf("K", k[n - 1])] as const);
}

/**
 * Twenty tests, one hit, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/multiple_testing.py`,
 * held to it by `simulate.test.ts`: what a study of many colours finds though none works, the hundred studies it is one of, and
 * how often chance alone passes the line.
 *
 * Why here: a new study and a hundred of them are drawn at a press. The generator (Mulberry32) works on 32-bit numbers, so a seed
 * gives the same study as in the engine. Python's bell curve is replaced by Marsaglia's series and halving, to the same digits. A
 * change to the model is made in Python first.
 */

const PEOPLE = 50;
const SPREAD_MS = 40;
const EFFECT_MS = 22.4;
export const TESTS: readonly [number, number] = [1, 100];
export const LEVELS: readonly number[] = [10, 5, 1];
export const MOST_SEED = 9999;
export const LOT = 100;
/** Beyond so many spreads the bell curve holds nothing a double could show, and so often the line is halved in on. */
const REACH = 9;
const HALVINGS = 60;

/** The engine's `Setup`: the colours, how often chance may pass the line, %, whether the line is Bonferroni's, and the draw. */
export interface Setup {
  tests: number;
  level_pct: number;
  corrected: boolean;
  seed: number;
}

/** The engine's `Study`. */
export interface Study {
  first_ms: number[];
  second_ms: number[];
  hits: number[];
  held: number[];
  chance_pct: number[];
}

/** The engine's `RiskFigures`. */
export interface RiskFigures {
  single_pct: number;
  line_ms: number;
  any_pct: number;
  average: number;
  found_pct: number;
}

/** The engine's `Lot`. */
export interface Lot {
  alarmed: boolean[];
  hits: number;
  held: number;
}

/** The engine's bounds, which its `Setup` checks as it is made. */
function checkSetup({ tests, level_pct, seed }: Setup): void {
  if (!Number.isInteger(tests) || tests < TESTS[0] || tests > TESTS[1]) {
    throw new Error(`${TESTS[0]} to ${TESTS[1]} colours are tested, a whole number`);
  }
  if (!LEVELS.includes(level_pct)) throw new Error("chance may pass the line in 10, 5 or 1 % of the tests");
  if (!Number.isInteger(seed) || seed < 0 || seed > MOST_SEED) {
    throw new Error(`the seed is a whole number from 0 to ${MOST_SEED}`);
  }
}

/** How much the difference of two means scatters by chance, ms. */
const ERROR_MS = SPREAD_MS * Math.sqrt(2 / PEOPLE);

/** The share of the bell curve below `z`, by Marsaglia's series. */
function below(z: number): number {
  if (z <= -REACH) return 0;
  if (z >= REACH) return 1;
  let term = z;
  let total = z;
  let previous = 0;
  for (let i = 3; total !== previous; i += 2) {
    previous = total;
    term *= (z * z) / i;
    total += term;
  }
  return 0.5 + (total * Math.exp(-0.5 * z * z)) / Math.sqrt(2 * Math.PI);
}

/** The share of single tests in which chance passes the line. */
const singleOf = ({ tests, level_pct, corrected }: Setup) => level_pct / 100 / (corrected ? tests : 1);

/** Where the line is, ms, if chance passes it in this share of the tests. */
function lineOf(single: number): number {
  let low = 0;
  let high = REACH;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    if (below(middle) < 1 - single / 2) low = middle;
    else high = middle;
  }
  return (ERROR_MS * (low + high)) / 2;
}

/** Every colour's two differences, ms: a pair of draws from the bell curve a colour (Box and Muller). */
function drawn(tests: number, seed: number): [number, number][] {
  let state = seed;
  const even = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  return Array.from({ length: tests }, () => {
    const far = ERROR_MS * Math.sqrt(-2 * Math.log(1 - even()));
    const turn = 2 * Math.PI * even();
    return [far * Math.cos(turn), far * Math.sin(turn)];
  });
}

function found(tests: number, seed: number, line_ms: number): Study {
  const pairs = drawn(tests, seed);
  const hits = pairs.flatMap(([first], i) => (Math.abs(first) > line_ms ? [i] : []));
  return {
    first_ms: pairs.map(([first]) => first),
    second_ms: pairs.map(([, second]) => second),
    hits,
    held: hits.filter((i) => Math.sign(pairs[i][0]) * pairs[i][1] > line_ms),
    chance_pct: hits.map((i) => 200 * (1 - below(Math.abs(pairs[i][0]) / ERROR_MS))),
  };
}

/** What the setup's study finds; a hit is confirmed beyond the same line on the same side. */
export function study(setup: Setup): Study {
  checkSetup(setup);
  return found(setup.tests, setup.seed, lineOf(singleOf(setup)));
}

/** The hundred studies with the seeds from the setup's full hundred on. */
export function lot(setup: Setup): Lot {
  checkSetup(setup);
  const line_ms = lineOf(singleOf(setup));
  const start = setup.seed - (setup.seed % LOT);
  const studies = Array.from({ length: LOT }, (_, i) => found(setup.tests, start + i, line_ms));
  return {
    alarmed: studies.map((one) => one.hits.length > 0),
    hits: studies.reduce((sum, one) => sum + one.hits.length, 0),
    held: studies.reduce((sum, one) => sum + one.held.length, 0),
  };
}

/** The page's numbers for so many tests with this line. */
export function figures(setup: Setup): RiskFigures {
  checkSetup(setup);
  const single = singleOf(setup);
  const line_ms = lineOf(single);
  return {
    single_pct: 100 * single,
    line_ms,
    any_pct: 100 * (1 - (1 - single) ** setup.tests),
    average: setup.tests * single,
    found_pct: 100 * (1 - below((line_ms - EFFECT_MS) / ERROR_MS) + below((-line_ms - EFFECT_MS) / ERROR_MS)),
  };
}

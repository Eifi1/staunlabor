/**
 * Positive, and mostly healthy still, in the browser: the port of
 * `backend/staunlabor/domain/experiments/positive_test.py`, held to it by `simulate.test.ts`.
 *
 * What a thousand tested come to on average, and the thousand as a crowd in a fixed shuffled order. No route: the page
 * asks this port at every step of a slider.
 */

export const PEOPLE = 1000;
export const SICK = [1, 500] as const;
export const SENSITIVITY_PCT = [50, 100] as const;
export const SPECIFICITY_PCT = [80, 100] as const;
export const KINDS = ["illness", "mail"] as const;
export type Kind = (typeof KINDS)[number];
const CROWD_SEED = 452;

export interface Setup {
  kind: Kind;
  /** The ill, or the spam, of a thousand. */
  sick: number;
  sensitivity_pct: number;
  specificity_pct: number;
  /** How many tests in a row must alarm: 1 or 2. */
  tests: number;
}

/** Pantel and Lin's spam filter as Graham reports it; that half the mail is spam is assumed. */
export const MAIL: Setup = { kind: "mail", sick: 500, sensitivity_pct: 92, specificity_pct: 98.84, tests: 1 };

export interface BayestestFigures {
  hits: number;
  missed: number;
  false_alarms: number;
  alarm_right: number;
  quiet_right: number;
  all_right: number;
  factor: number | null;
}

function check(setup: Setup): void {
  if (!KINDS.includes(setup.kind)) throw new Error(`what is sorted is one of ${KINDS.join(", ")}`);
  for (const [name, value, [low, high]] of [
    ["the ill of a thousand", setup.sick, SICK],
    ["the sensitivity", setup.sensitivity_pct, SENSITIVITY_PCT],
    ["the specificity", setup.specificity_pct, SPECIFICITY_PCT],
  ] as const) {
    if (!(value >= low && value <= high)) throw new Error(`${name} must be from ${low} to ${high}`);
  }
  if (setup.tests !== 1 && setup.tests !== 2) throw new Error("one test or two");
  if (setup.kind === "mail" && setup.tests !== 1) throw new Error("mail is filtered once");
}

/** The share of the ill and of the healthy for whom that many tests in a row gave an alarm. */
function alarms(setup: Setup, tests: number): [number, number] {
  const found = setup.sensitivity_pct / 100;
  const mistaken = (100 - setup.specificity_pct) / 100;
  return tests === 1 ? [found, mistaken] : [found * found, mistaken * mistaken];
}

/** What a thousand tested come to on average. */
export function figures(setup: Setup): BayestestFigures {
  check(setup);
  const [found, mistaken] = alarms(setup, setup.tests);
  const healthy = PEOPLE - setup.sick;
  const hits = setup.sick * found;
  const missed = setup.sick * (1 - found);
  const false_alarms = healthy * mistaken;
  const passed = healthy * (1 - mistaken);
  return {
    hits,
    missed,
    false_alarms,
    alarm_right: hits / (hits + false_alarms),
    quiet_right: passed / (passed + missed),
    all_right: (hits + passed) / PEOPLE,
    factor: mistaken > 0 ? found / mistaken : null,
  };
}

/** The thousand places, shuffled (Fisher and Yates) by the site's generator, mulberry32. */
function order(): number[] {
  const places = Array.from({ length: PEOPLE }, (_, i) => i);
  let state = CROWD_SEED;
  for (let i = PEOPLE - 1; i > 0; i -= 1) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const j = Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (i + 1));
    [places[i], places[j]] = [places[j], places[i]];
  }
  return places;
}

const ORDER = order();

/** The thousand, one number each: how many alarms in a row (0, 1 or 2), and 3 more for the ill. The means, rounded to
 *  whole people; the ill stand at the front of the shuffled order, the false alarms at its end. */
export function crowd(setup: Setup): number[] {
  check(setup);
  const people = new Array<number>(PEOPLE).fill(0);
  for (const place of ORDER.slice(0, Math.floor(setup.sick + 0.5))) people[place] = 3;
  for (let tests = 1; tests <= setup.tests; tests += 1) {
    const [found, mistaken] = alarms(setup, tests);
    for (const place of ORDER.slice(0, Math.floor(setup.sick * found + 0.5))) people[place] += 1;
    for (const place of ORDER.slice(PEOPLE - Math.floor((PEOPLE - setup.sick) * mistaken + 0.5))) people[place] += 1;
  }
  return people;
}

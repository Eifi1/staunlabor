/**
 * What the page "How old is Ötzi?" holds: whose carbon is counted, how, and how far
 * the count has come (`Setup`), and what follows from it. Pure, apart from the page
 * (`carbon-page.tsx`), so that the page keeps the play and `carbon-controls.tsx` its
 * sliders. Every number is the port's (`simulate/carbon.ts`).
 */

import type { CarbonRequest } from "@/shared/types/experiments";
import { settingNumber, type CheckSetting } from "./check-setting";
import {
  LIBBY_MEAN_LIFE,
  measure,
  METHODS,
  shareAt,
  STEPS,
  type Dated,
  type MethodName,
  type Run,
  type Sample,
} from "./simulate/carbon";

export const PEOPLE = ["iceman", "coal", "own"] as const;
export type Who = (typeof PEOPLE)[number];
export const WAYS: readonly MethodName[] = ["decays", "atoms"];

/** Everything the reader sets, and how far the measurement has come. */
export interface Setup {
  who: Who;
  method: MethodName;
  /** The reader's own sample's age, radiocarbon years. */
  age: number;
  grams: number;
  fresh_percent: number;
  seed: number;
  /** Steps counted so far, of the engine's `STEPS`. */
  steps: number;
  /** Whether the ETH's published value stands in place of a count. */
  lab: boolean;
  /** What the ETH found for Ötzi, and its error. */
  iceman: { age: number; error: number };
}

/** The age the reader's own sample starts with: a mammoth's, say. */
const OWN_AGE = 20_000;

export function startOf(start: CarbonRequest): Setup {
  return {
    who: "iceman",
    method: "decays",
    age: OWN_AGE,
    grams: start.grams,
    fresh_percent: 0,
    seed: start.seed,
    steps: 0,
    lab: false,
    iceman: { age: start.age, error: start.error },
  };
}

export function sampleOf(setup: Pick<Setup, "who" | "age" | "grams" | "fresh_percent" | "iceman">): Sample {
  const { who, grams, fresh_percent } = setup;
  return { age: who === "own" ? setup.age : setup.iceman.age, grams, fresh_percent, dead: who === "coal" };
}

/** What stands on the page now: nothing before the first step, the ETH's value, or the count's. */
export function datedOf(setup: Setup, counted: Run): Dated | null {
  if (setup.lab) {
    const { age, error } = setup.iceman;
    const share = shareAt(age);
    return { kind: "age", share, share_error: (share * error) / LIBBY_MEAN_LIFE, age, age_error: error };
  }
  const { steps, method } = setup;
  if (steps === 0) return null;
  return measure(sampleOf(setup), METHODS[method], counted.counts[steps], counted.blanks[steps], steps);
}

/** The minutes counted so far. */
export const minutesOf = (setup: Setup) => setup.steps * METHODS[setup.method].step_min;

/** An age or its error as laboratories round it: to fives, tens or hundreds, by the error's size. */
export function rounded(years: number, error: number): number {
  const to = error < 50 ? 5 : error < 1000 ? 10 : 100;
  return Math.max(to, Math.round(years / to) * to);
}

/** An age and its error as the page says them: a count's rounded, a published value as it was published. */
export function said({ age, age_error: error }: Dated, lab: boolean): { age: number; error: number } {
  return lab ? { age, error } : { age: rounded(age, error), error: rounded(error, error) };
}

/** The setup a check case asks for, counted as far as it says. */
export function setupFrom(current: Setup, setting: CheckSetting, seed: number): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    ...current,
    who: PEOPLE.find((one) => one === setting.who) ?? current.who,
    method: WAYS.find((one) => one === setting.method) ?? current.method,
    age: n("age", current.age),
    grams: n("grams", current.grams),
    fresh_percent: n("fresh_percent", 0),
    seed,
    steps: n("steps", STEPS),
    lab: n("lab", 0) === 1,
  };
}

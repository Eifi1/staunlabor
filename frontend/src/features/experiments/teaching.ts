/**
 * "For teaching" (Marcel, 2026-12-05: "Tabelle + Pilot 10"; `docs/plan.md`,
 * "More ways in"): for ten exhibits first, a pilot, the school levels a page
 * suits and about how long it takes in class. The two questions to follow on
 * with and the misconception each exhibit shows up are words, in the
 * catalogues (`experiments.teaching.<exhibit>`).
 *
 * These are judgements, not the engine's: Marcel checks them before the pilot
 * grows to every exhibit. They say nothing a page's own text does not: the
 * misconception is the one its "trick" takes apart, and the questions ask
 * what the page lets a class find out.
 */

import type { Exhibit } from "./exhibits";

/** Lower and upper secondary school, and university. */
export type SchoolLevel = "sek1" | "sek2" | "uni";

export interface TeachingEntry {
  levels: readonly SchoolLevel[];
  /** About how long the exhibit takes in class, trying it and talking it over. */
  minutes: number;
}

/** The teaching page, beside the page of every exhibit. */
export const TEACHING_PATH = "/teaching";

export const TEACHING: Readonly<Partial<Record<Exhibit, TeachingEntry>>> = {
  cradle: { levels: ["sek1", "sek2"], minutes: 15 },
  peg: { levels: ["sek1", "sek2"], minutes: 10 },
  platform: { levels: ["sek1", "sek2"], minutes: 10 },
  ship: { levels: ["sek2"], minutes: 15 },
  galton: { levels: ["sek1", "sek2"], minutes: 15 },
  sky: { levels: ["sek1", "sek2"], minutes: 10 },
  doppler: { levels: ["sek1", "sek2"], minutes: 10 },
  ring: { levels: ["sek2", "uni"], minutes: 15 },
  stirling: { levels: ["sek2"], minutes: 15 },
  chair: { levels: ["sek1", "sek2"], minutes: 10 },
};

/** An exhibit's checks and their sources: `CHECKS_ANCHOR` in `check-section.tsx`,
 *  spelt here so the teaching page does not load the checks' formulas
 *  (`teaching.test.tsx` holds the two together). */
export const CHECKS_HASH = "#check-it";

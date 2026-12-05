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
 *
 * The areas of the Lehrplan 21 an exhibit touches are there to place it, not
 * to claim it follows a curriculum (Marcel, 2026-12-05: "Es soll nicht den
 * Anschein erwecken, als würde es einem Lehrplan folgen. Eher eine
 * Information zur Einordnung"): its Kompetenzbereiche only, as
 * zh.lehrplan.ch names them, never a single competence the page would have to
 * be shown to meet.
 */

import type { Exhibit } from "./exhibits";

/** Lower and upper secondary school, and university. */
export type SchoolLevel = "sek1" | "sek2" | "uni";

/** Kompetenzbereiche of the Lehrplan 21: Natur und Technik's energy (NT.4),
 *  mechanics and electricity (NT.5), senses and signals (NT.6), and
 *  Mathematik's quantities, functions, data and chance (MA.3). */
export type CurriculumArea = "NT.4" | "NT.5" | "NT.6" | "MA.3";

/** An area's key in the catalogues (`experiments.teaching_page.lp21.<key>`). */
export const areaKey = (area: CurriculumArea) => area.replace(".", "").toLowerCase();

export interface TeachingEntry {
  levels: readonly SchoolLevel[];
  /** About how long the exhibit takes in class, trying it and talking it over. */
  minutes: number;
  /** The Lehrplan 21's areas it touches, to place it, not as a claim. */
  areas: readonly CurriculumArea[];
}

/** The teaching page, beside the page of every exhibit. */
export const TEACHING_PATH = "/teaching";

export const TEACHING: Readonly<Partial<Record<Exhibit, TeachingEntry>>> = {
  cradle: { levels: ["sek1", "sek2"], minutes: 15, areas: ["NT.4", "NT.5"] },
  peg: { levels: ["sek1", "sek2"], minutes: 10, areas: ["NT.4"] },
  platform: { levels: ["sek1", "sek2"], minutes: 10, areas: ["NT.5"] },
  ship: { levels: ["sek2"], minutes: 15, areas: ["NT.5"] },
  galton: { levels: ["sek1", "sek2"], minutes: 15, areas: ["MA.3"] },
  sky: { levels: ["sek1", "sek2"], minutes: 10, areas: ["NT.6"] },
  doppler: { levels: ["sek1", "sek2"], minutes: 10, areas: ["NT.6"] },
  ring: { levels: ["sek2", "uni"], minutes: 15, areas: ["NT.5"] },
  stirling: { levels: ["sek2"], minutes: 15, areas: ["NT.4"] },
  chair: { levels: ["sek1", "sek2"], minutes: 10, areas: ["NT.6"] },
};

/** An exhibit's checks and their sources: `CHECKS_ANCHOR` in `check-section.tsx`,
 *  spelt here so the teaching page does not load the checks' formulas
 *  (`teaching.test.tsx` holds the two together). */
export const CHECKS_HASH = "#check-it";

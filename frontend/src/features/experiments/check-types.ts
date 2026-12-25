/**
 * The shape of an exhibit's checks: its limiting cases as computed
 * (`checks/<exhibit>.json`, written by `scripts/write-checks.py`) and the
 * formula of each (`checks/<exhibit>.ts`). Every exhibit's page imports its own
 * file and hands it to the frame, so a reader's first load carries no exhibit's
 * and a page only its own (2026-12-24: one file of all 545 exhibits' was in the
 * entry chunk of every visit).
 */

export interface CheckSource {
  cite: string;
  url: string;
  /** As the source has it, untranslated. */
  quote: string;
}

export interface CheckCase {
  key: string;
  unit: string;
  expected: number;
  measured: number;
  /** Relative, or absolute where the expected value is zero. */
  deviation: number;
  tolerance: number;
  /** No source states the formula as used: the case's words give the step. */
  derived: boolean;
  setting: Record<string, number | string>;
  sources: CheckSource[];
}

/** A symbol of a formula's legend; its words are `experiments.checks.symbols.<key>`. */
export interface CheckSymbol {
  tex: string;
  key: string;
  unit?: string;
}

/** The formula as the case's source states it (or as the case's step derives
 *  it), with the legend of its symbols: no formula stands alone. */
export interface CheckFormula {
  tex: string;
  symbols: CheckSymbol[];
}

export interface ExhibitChecks {
  cases: CheckCase[];
  /** By the case's key. */
  formulas: Record<string, CheckFormula>;
}

/** An exhibit's cases with their formulas. The file's inferred type gives each
 *  case the settings of all the others as `undefined`; the shape is the one above. */
export function exhibitChecks(
  cases: readonly { key: string }[],
  formulas: Record<string, CheckFormula>,
): ExhibitChecks {
  return { cases: cases as CheckCase[], formulas };
}

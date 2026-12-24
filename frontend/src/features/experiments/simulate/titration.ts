/**
 * The drop that turns it all, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/acid_titration.py` — the acidity after
 * every drop from one equation solved by halving, the share of the dye that has
 * changed, the drop that turns it, and what that drop says about the acid —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the drops fall frame by frame, and the reader changes acid and dye
 * while they do. A change to the model is made in Python first.
 */

export type Acid = "hydrochloric" | "acetic";
export type Indicator = "phenolphthalein" | "bromothymol" | "methyl_orange";

export const KW = 1e-14;
export const DROP_ML = 0.05;
export const ACIDS: Readonly<Record<Acid, number | null>> = { hydrochloric: null, acetic: 4.756 };
export const INDICATORS: Readonly<Record<Indicator, readonly [number | null, number]>> = {
  phenolphthalein: [9.05, 9.5],
  bromothymol: [null, 7.0],
  methyl_orange: [null, 3.47],
};
export const TURNED = 0.5 - 1e-6;
export const BEGUN = 0.1;
export const STRENGTH = [0.001, 0.2] as const;
export const FLASK_ML = [5.0, 50.0] as const;
export const MOST_TIMES = 2;

const LEAST_H = 1e-15;
const MOST_H = 10.0;
const HALVINGS = 56;

/** The engine's `Flask`: the acid, the dye, how strong acid and lye are, how much acid, the drops of lye. */
export interface Flask {
  acid: Acid;
  indicator: Indicator;
  strength_mol_l: number;
  flask_ml: number;
  drops: number;
}

/** The engine's `TitrationFigures`. */
export interface TitrationFigures {
  base_ml: number;
  hydrogen_mol_l: number;
  ph: number;
  share: number;
  next_step: number;
  equivalence_drops: number;
  begun_drop: number;
  turning_drop: number;
  ph_before: number;
  ph_turned: number;
  share_before: number;
  share_turned: number;
  acid_mmol: number;
  counted_mmol: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Flask.__post_init__`: the same bounds, the same refusals. */
function checkFlask(flask: Flask): void {
  if (!(flask.acid in ACIDS)) throw new Error("the acid is hydrochloric or acetic");
  if (!(flask.indicator in INDICATORS)) {
    throw new Error("the indicator is phenolphthalein, bromothymol or methyl_orange");
  }
  if (!within(flask.strength_mol_l, STRENGTH)) throw new Error("the solutions are 0.001 to 0.2 mol/L");
  if (!within(flask.flask_ml, FLASK_ML)) throw new Error("the flask holds 5 to 50 mL of acid");
  if (!Number.isInteger(flask.drops) || flask.drops < 0 || flask.drops > mostDrops(flask)) {
    throw new Error("the drops are whole, up to twice as many as the acid takes");
  }
}

/** `n = V/v`: the drops that hold as much lye as the flask holds acid. */
function equivalenceDrops(flask: Flask): number {
  return flask.flask_ml / DROP_ML;
}

/** How many drops the page lets fall. */
export function mostDrops(flask: Flask): number {
  return Math.floor(Math.round(MOST_TIMES * equivalenceDrops(flask) * 1e6) / 1e6);
}

/** `[H⁺]` after `drops` drops: the root of `[Na⁺] + [H⁺] − Kw/[H⁺] − [A⁻]`, by halving its powers. */
function hydrogenMolL(flask: Flask, drops: number): number {
  const baseMl = drops * DROP_ML;
  const volumeMl = flask.flask_ml + baseMl;
  const sodium = (flask.strength_mol_l * baseMl) / volumeMl;
  const acid = (flask.strength_mol_l * flask.flask_ml) / volumeMl;
  const pka = ACIDS[flask.acid];
  const ka = pka === null ? null : 10 ** -pka;
  let low = LEAST_H;
  let high = MOST_H;
  for (let k = 0; k < HALVINGS; k++) {
    const h = Math.sqrt(low * high);
    const anion = ka === null ? acid : (acid * ka) / (ka + h);
    if (sodium + h - KW / h - anion > 0) high = h;
    else low = h;
  }
  return Math.sqrt(low * high);
}

/** `pH = −log₁₀[H⁺]` after `drops` drops. */
export function phAfter(flask: Flask, drops: number): number {
  return -Math.log10(hydrogenMolL(flask, drops));
}

/** The share of the dye that has given its hydrogen away: `1/(1 + [H⁺]/K₂·(1 + [H⁺]/K₁))`. */
export function share(indicator: Indicator, ph: number): number {
  if (!(indicator in INDICATORS)) {
    throw new Error("the indicator is phenolphthalein, bromothymol or methyl_orange");
  }
  if (!Number.isFinite(ph)) throw new Error("a pH is a number");
  const [first, second] = INDICATORS[indicator];
  const held = first === null ? 1.0 : 1 + 10 ** (first - ph);
  return 1 / (1 + 10 ** (second - ph) * held);
}

/** The first drop with `wanted` of the dye changed: naught where it is so from the start. */
function firstDrop(flask: Flask, wanted: number): number {
  if (share(flask.indicator, phAfter(flask, 0)) >= wanted) return 0;
  let low = 0;
  let high = mostDrops(flask);
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (share(flask.indicator, phAfter(flask, middle)) >= wanted) high = middle;
    else low = middle;
  }
  return high;
}

/** The flask after its drops, and its end point: the first drop with half the dye changed. */
export function figures(flask: Flask): TitrationFigures {
  checkFlask(flask);
  const hydrogen = hydrogenMolL(flask, flask.drops);
  const ph = -Math.log10(hydrogen);
  const turned = firstDrop(flask, TURNED);
  const before = phAfter(flask, Math.max(0, turned - 1));
  const after = phAfter(flask, turned);
  return {
    base_ml: flask.drops * DROP_ML,
    hydrogen_mol_l: hydrogen,
    ph,
    share: share(flask.indicator, ph),
    next_step: phAfter(flask, flask.drops + 1) - ph,
    equivalence_drops: equivalenceDrops(flask),
    begun_drop: firstDrop(flask, BEGUN),
    turning_drop: turned,
    ph_before: before,
    ph_turned: after,
    share_before: share(flask.indicator, before),
    share_turned: share(flask.indicator, after),
    acid_mmol: flask.strength_mol_l * flask.flask_ml,
    counted_mmol: flask.strength_mol_l * turned * DROP_ML,
  };
}

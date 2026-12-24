/**
 * How blood loads and unloads oxygen, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/oxygen_binding.py` — Hill's curve and
 * Severinghaus' fit to compare it with, the shift by acid, the air's pressure
 * over the height, the oxygen in the lung, and the page's figures — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader climbs, breathes harder and lets the muscle work, and
 * the blood and the curves follow at once. Closed forms, no time loop. A change
 * to the model is made in Python first.
 */

const OXYGEN_SHARE = 0.21;
const VAPOUR_MMHG = 47.0;
const CO2_MMHG = 40.0;
const EXCHANGE = 0.85;
const LUNG_PH = 7.4;
export const BOHR = 1.2;
export const FULL_ML = 1.34 * 150.0;

/** The engine's `Blood`: the height, how hard one breathes, the pressure and pH
 *  where the blood gives, and the carrier's p50, Hill coefficient and shift by acid. */
export interface Blood {
  height_m: number;
  breathing: number;
  tissue_mmhg: number;
  tissue_ph: number;
  p50_mmhg: number;
  hill: number;
  bohr: number;
}

/** The engine's `OxygenFigures`. */
export interface OxygenFigures {
  air_mmhg: number;
  lung_mmhg: number;
  tissue_mmhg: number;
  loaded: number;
  left: number;
  given_ml: number;
  given_share: number | null;
  lone_ml: number;
  rest_at_mmhg: number | null;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Blood.__post_init__`: the same bounds, the same refusals. */
function checkBlood(b: Blood): void {
  if (!within(b.height_m, 0, 9_000)) throw new Error("the height is 0 to 9000 m");
  if (!within(b.breathing, 1, 8)) throw new Error("one breathes 1 to 8 times as much air as at rest");
  if (!within(b.tissue_mmhg, 0.5, 150)) throw new Error("the tissue's oxygen pressure is 0.5 to 150 mmHg");
  if (!within(b.tissue_ph, 6.8, LUNG_PH)) throw new Error(`the tissue's pH is 6.8 to ${LUNG_PH}`);
  if (!within(b.p50_mmhg, 1, 100)) throw new Error("the carrier is half full at 1 to 100 mmHg");
  if (!within(b.hill, 1, 4)) throw new Error("Hill's coefficient is 1 to 4");
  if (!within(b.bohr, 0, 3)) throw new Error("the shift by acid is 0 to 3 a unit of pH");
}

function checkPressure(p: number): void {
  if (!within(p, 0, 1_000)) throw new Error("an oxygen pressure is 0 to 1000 mmHg");
}

export function saturation(p: number, p50: number, hill: number): number {
  checkPressure(p);
  if (p === 0) return 0;
  return 1 / (1 + (p50 / p) ** hill);
}

export function severinghaus(p: number): number {
  checkPressure(p);
  const cubic = p * p * p + 150 * p;
  return cubic / (cubic + 23_400);
}

export function shiftedP50(b: Blood): number {
  return b.p50_mmhg * Math.exp(b.bohr * (LUNG_PH - b.tissue_ph));
}

function airMmhg(height_m: number): number {
  const km = height_m / 1_000;
  return Math.exp(6.63268 - 0.1112 * km - 0.00149 * km * km);
}

export function lungMmhg(height_m: number, breathing: number): number {
  const breathedIn = OXYGEN_SHARE * (airMmhg(height_m) - VAPOUR_MMHG);
  const taken = (CO2_MMHG / breathing) * (OXYGEN_SHARE + (1 - OXYGEN_SHARE) / EXCHANGE);
  return Math.max(0, breathedIn - taken);
}

function pressureFor(share: number, p50: number, hill: number): number {
  return p50 * (share / (1 - share)) ** (1 / hill);
}

/** What a litre of blood hands over between two pressures, ml of oxygen. */
export function givenMl(b: Blood, lung: number, tissue: number): number {
  return FULL_ML * (saturation(lung, b.p50_mmhg, b.hill) - saturation(tissue, shiftedP50(b), b.hill));
}

/** The engine's `replace(b, hill=1.0, bohr=0.0)`: the same carrier, each seat on its own. */
export const lone = (b: Blood): Blood => ({ ...b, hill: 1, bohr: 0 });

/** What a litre of blood hands over at rest at sea level: the engine's `REST_ML`. */
const REST_ML = FULL_ML * (saturation(lungMmhg(0, 1), 26.6, 2.7) - saturation(40, 26.6, 2.7));

export function figures(b: Blood): OxygenFigures {
  checkBlood(b);
  const lung = lungMmhg(b.height_m, b.breathing);
  const tissue = Math.min(b.tissue_mmhg, lung);
  const loaded = saturation(lung, b.p50_mmhg, b.hill);
  const given = givenMl(b, lung, tissue);
  const kept = loaded - REST_ML / FULL_ML;
  return {
    air_mmhg: airMmhg(b.height_m),
    lung_mmhg: lung,
    tissue_mmhg: tissue,
    loaded,
    left: saturation(tissue, shiftedP50(b), b.hill),
    given_ml: given,
    given_share: loaded > 0 ? given / (FULL_ML * loaded) : null,
    lone_ml: givenMl(lone(b), lung, tissue),
    rest_at_mmhg: kept > 0 ? pressureFor(kept, shiftedP50(b), b.hill) : null,
  };
}

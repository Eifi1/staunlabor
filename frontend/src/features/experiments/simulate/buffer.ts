/**
 * Blood does not turn sour so easily, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/blood_buffer.py` — the pH of water, of
 * blood's bicarbonate under a lid and of the same open to a lung after so many
 * drops of acid, from the balance of the charges, and the acid each takes per
 * step of pH — held to it by `simulate.test.ts`.
 *
 * Why here: the drops fall frame by frame while the reader changes the breath.
 * A change to the model is made in Python first.
 */

type Vessel = "water" | "lid" | "lungs";

export const PK = 6.1;
export const SOLUBILITY = 0.03;
export const BICARBONATE = 24.0;
export const REST_MMHG = 40.0;
export const PKW = 13.62;
export const DROP_MMOL_L = 0.05;
export const MOST_DROPS = 600;
export const PCO2_MMHG = [20.0, 80.0] as const;
export const SPRINT_MMHG = 31.4;
export const SPRINT_DROPS = 273;

const K = 10 ** -PK;
const KW = 10 ** -PKW;
const TOTAL = (BICARBONATE + SOLUBILITY * REST_MMHG) / 1000;
const LEAST_H = 1e-9;
const MOST_H = 1.0;
const HALVINGS = 56;

/** The engine's `Drip`: the drops of acid in each litre, the carbon dioxide's pressure the lung keeps. */
export interface Drip {
  drops: number;
  pco2_mmhg: number;
}

/** The engine's `Contents`: one glass. */
interface Contents {
  ph: number;
  hydrogen_mmol_l: number;
  bicarbonate_mmol_l: number;
  dioxide_mmol_l: number;
  capacity_mmol_l: number;
}

/** The engine's `BufferFigures`. */
export interface BufferFigures {
  acid_mmol_l: number;
  water: Contents;
  lid: Contents;
  lungs: Contents;
  neutral_ph: number;
  lid_neutral_drop: number;
  lungs_neutral_drop: number;
}

/** The engine's `Drip.__post_init__`: the same bounds, the same refusals. */
function checkDrip({ drops, pco2_mmhg }: Drip): void {
  if (!Number.isInteger(drops) || drops < 0 || drops > MOST_DROPS) throw new Error("the drops are whole, 0 to 600");
  if (!(pco2_mmhg >= PCO2_MMHG[0] && pco2_mmhg <= PCO2_MMHG[1])) {
    throw new Error("the lung keeps 20 to 80 mmHg of carbon dioxide");
  }
}

/** The positive root of `h² + charge·h − product = 0`, without a difference of near numbers. */
function openRoot(charge: number, product: number): number {
  const root = Math.sqrt(charge * charge + 4 * product);
  return charge > 0 ? (2 * product) / (charge + root) : (root - charge) / 2;
}

/** `[H⁺]` in a glass with so much acid in it, from the balance of its charges. */
function hydrogenMolL(vessel: Vessel, acidMmolL: number, pco2Mmhg: number): number {
  const acid = acidMmolL / 1000;
  if (vessel === "water") return openRoot(-acid, KW);
  const charge = BICARBONATE / 1000 - acid;
  if (vessel === "lungs") return openRoot(charge, KW + (K * SOLUBILITY * pco2Mmhg) / 1000);
  let low = LEAST_H;
  let high = MOST_H;
  for (let k = 0; k < HALVINGS; k++) {
    const h = Math.sqrt(low * high);
    if (charge + h - KW / h - (TOTAL * K) / (K + h) > 0) high = h;
    else low = h;
  }
  return Math.sqrt(low * high);
}

/** The acid a litre takes per step of pH, mmol/L, at that pH. */
export function capacity(vessel: "lid" | "lungs", ph: number, pco2Mmhg: number = REST_MMHG): number {
  if (!Number.isFinite(ph)) throw new Error("a pH is a number");
  const h = 10 ** -ph;
  const buffered = vessel === "lid" ? (TOTAL * K * h) / (K + h) ** 2 : (K * SOLUBILITY * pco2Mmhg) / 1000 / h;
  return 1000 * Math.LN10 * (h + KW / h + buffered);
}

function contents(vessel: Vessel, acidMmolL: number, pco2Mmhg: number): Contents {
  const h = hydrogenMolL(vessel, acidMmolL, pco2Mmhg);
  const ph = -Math.log10(h);
  const shared = { ph, hydrogen_mmol_l: 1000 * h };
  if (vessel === "water") {
    return {
      ...shared,
      bicarbonate_mmol_l: 0,
      dioxide_mmol_l: 0,
      capacity_mmol_l: 1000 * Math.LN10 * (h + KW / h),
    };
  }
  const dioxide = vessel === "lid" ? (1000 * TOTAL * h) / (K + h) : SOLUBILITY * pco2Mmhg;
  return {
    ...shared,
    bicarbonate_mmol_l: vessel === "lid" ? (1000 * TOTAL * K) / (K + h) : (dioxide * K) / h,
    dioxide_mmol_l: dioxide,
    capacity_mmol_l: capacity(vessel, ph, pco2Mmhg),
  };
}

/** The first drop with which the glass is no longer above water's neutral pH. */
function neutralDrop(vessel: Vessel, pco2Mmhg: number): number {
  const h = Math.sqrt(KW);
  const left = vessel === "lid" ? (1000 * TOTAL * K) / (K + h) : (SOLUBILITY * pco2Mmhg * K) / h;
  return Math.max(0, Math.ceil((BICARBONATE - left) / DROP_MMOL_L));
}

/** The three glasses after the same drops. */
export function figures(drip: Drip): BufferFigures {
  checkDrip(drip);
  const acid = drip.drops * DROP_MMOL_L;
  return {
    acid_mmol_l: acid,
    water: contents("water", acid, drip.pco2_mmhg),
    lid: contents("lid", acid, drip.pco2_mmhg),
    lungs: contents("lungs", acid, drip.pco2_mmhg),
    neutral_ph: PKW / 2,
    lid_neutral_drop: neutralDrop("lid", drip.pco2_mmhg),
    lungs_neutral_drop: neutralDrop("lungs", drip.pco2_mmhg),
  };
}

/**
 * How soap carries grease into water, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/soap_micelles.py` — the limit from which
 * balls form, by the tail's length; the soap that swims alone and the soap in
 * balls, from the law of mass action by halving; the grease the balls hold —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the soap runs in frame by frame, and the chart asks for a hundred
 * baths at once. A change to the model is made in Python first.
 */

type Pairs = readonly (readonly [number, number])[];

export const MEASURED: Pairs = [
  [10, 32.7],
  [12, 8.16],
  [14, 2.05],
];
export const OTHERS: Pairs = [
  [8, 130.0],
  [9, 64.58],
  [11, 16.0],
];
export const RULE_B = (Math.log10(MEASURED[0][1]) - Math.log10(MEASURED[2][1])) / 4;
export const RULE_A = MEASURED.reduce((sum, [, limit]) => sum + Math.log10(limit), 0) / 3 + 12 * RULE_B;
export const HELD = 2.0;
export const WINDOW_NM = [40.0, 24.0, 8.0] as const;

const END_NM = 0.28;
const LINK_NM = 0.1265;
const SECTION_NM2 = 0.21;
const SDS_G_MOL = 288.38;
const LINK_G_MOL = 14.027;
const GREASE_G_MOL = 226.448;
const SEEN_PER_MMOL = WINDOW_NM[0] * WINDOW_NM[1] * WINDOW_NM[2] * 6.02214076e-4;
const TAIL = [8, 16] as const;
const TOTAL = [0.0, 200.0] as const;
const HALVINGS = 60;

/** The engine's `Bath`: the carbons of the soap's tail, and the soap in the water, mmol/L. */
export interface Bath {
  tail: number;
  total_mmol: number;
}

/** The engine's `SoapFigures`. */
export interface SoapFigures {
  limit_mmol: number;
  ball: number;
  singles_mmol: number;
  in_balls_mmol: number;
  share: number;
  balls_mmol: number;
  seen_singles: number;
  seen_balls: number;
  soap_g_l: number;
  grease_g_l: number;
}

/** The engine's `Bath.__post_init__`: the same bounds, the same refusals. */
function checkBath(bath: Bath): void {
  if (!Number.isInteger(bath.tail) || bath.tail < TAIL[0] || bath.tail > TAIL[1]) {
    throw new Error("the tail has 8 to 16 carbons");
  }
  if (!(bath.total_mmol >= TOTAL[0] && bath.total_mmol <= TOTAL[1])) throw new Error("the soap is 0 to 200 mmol/L");
}

/** The limit from which balls form, mmol/L: `10^(A − B·N)`. */
export function limitMmol(tail: number): number {
  return 10 ** (RULE_A - RULE_B * tail);
}

/** The molecules in a ball: `4π·l³/(3v)` with `v = 0.21 nm²·l`, to the nearest whole one. */
function ball(tail: number): number {
  const length = END_NM + (tail - 1) * LINK_NM;
  return Math.floor((4 * Math.PI * length * length) / (3 * SECTION_NM2) + 0.5);
}

/** `ln K` of `n S ⇌ M`, concentrations in mmol/L, from the limit. */
function logK(tail: number): number {
  const n = ball(tail);
  const bend = (limitMmol(tail) * (2 * n * n - n)) / (2 * n * n - 2);
  return Math.log((n - 2) / (n * n * (2 * n - 1))) + (1 - n) * Math.log(bend);
}

/** `[S]`, the soap that swims alone: the root of `[S] + n·K·[S]ⁿ = S_tot`, by halving. */
function singlesMmol(bath: Bath): number {
  const total = bath.total_mmol;
  if (total === 0) return 0;
  const n = ball(bath.tail);
  const logNk = Math.log(n) + logK(bath.tail);
  let low = 0;
  let high = total;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    // In logarithms: a power of 74 leaves the range of the numbers.
    if (middle >= total || logNk + n * Math.log(middle) > Math.log(total - middle)) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** Everything the page shows of a bath. */
export function figures(bath: Bath): SoapFigures {
  checkBath(bath);
  const n = ball(bath.tail);
  const singles = singlesMmol(bath);
  const inBalls = singles > 0 ? Math.exp(Math.log(n) + logK(bath.tail) + n * Math.log(singles)) : 0;
  const balls = inBalls / n;
  return {
    limit_mmol: limitMmol(bath.tail),
    ball: n,
    singles_mmol: singles,
    in_balls_mmol: inBalls,
    share: bath.total_mmol > 0 ? inBalls / bath.total_mmol : 0,
    balls_mmol: balls,
    seen_singles: singles * SEEN_PER_MMOL,
    seen_balls: balls * SEEN_PER_MMOL,
    soap_g_l: (bath.total_mmol * (SDS_G_MOL + LINK_G_MOL * (bath.tail - 12))) / 1000,
    grease_g_l: (balls * HELD * GREASE_G_MOL) / 1000,
  };
}

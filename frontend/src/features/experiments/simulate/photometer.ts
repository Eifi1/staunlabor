/**
 * The grease spot between two lamps, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/grease_photometer.py` — the lamps'
 * light on the paper by the inverse square, the spinning disc's share, the
 * paper and the spot as Kubelka and Munk's sheets, the spot's contrast from
 * either side, where it vanishes, the stretch where the eye misses it and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader slides the paper, picks the lamps, the disc, the grease
 * and the eye, and the spot, the chart and the figures follow at once. Closed
 * forms, no time loop. Not ported: the page's start, which the page takes from
 * the defaults. A change to the model is made in Python first.
 */

export const LAMPS = {
  candle: 1.0,
  hefner: 0.92,
  bulb25: 200.0 / (4 * Math.PI),
  bulb40: 450.0 / (4 * Math.PI),
  bulb60: 800.0 / (4 * Math.PI),
} as const;
export const GRAMMAGE_KG_M2 = 0.08;
export const SCATTER_M2_KG = 30.0;
export const ABSORB_M2_KG = 0.3;
export const WEBER_LOW = 0.01;
/** The page's other marks for the eye, not the engine's: German Wikipedia's 2 % and the best
 *  laboratory eye on a large target in daylight, 0.272 % (Crumey's C∞). */
export const WEBER_HIGH = 0.02;
export const LAB_THRESHOLD = 2.72e-3;
export const SHORTEST_M = 0.5;
export const LONGEST_M = 5.0;
export const NEAREST_M = 0.01;
export const LEAST_OPEN = 0.01;
export const LEAST_GREASE = 0.01;
export const LEAST_THRESHOLD = 0.001;
export const MOST_THRESHOLD = 0.2;

/** A lamp, by its name in `LAMPS`. */
export type Lamp = keyof typeof LAMPS;
export const LAMP_NAMES = Object.keys(LAMPS) as Lamp[];

/** The engine's `Bench`: the lamps; the bench and the paper's distance from the left lamp, m; the
 *  disc's open share; the grease's share of the scattering; the eye's threshold. */
export interface Bench {
  left: Lamp;
  right: Lamp;
  length_m: number;
  position_m: number;
  open_share: number;
  grease: number;
  threshold: number;
}

/** The engine's `Sheet`: the shares thrown back and let through. */
export interface Sheet {
  reflectance: number;
  transmittance: number;
}

/** The engine's `PhotometerFigures`. */
export interface PhotometerFigures {
  left_cd: number;
  right_cd: number;
  left_lx: number;
  right_lx: number;
  ratio: number;
  paper_r: number;
  paper_t: number;
  spot_r: number;
  spot_t: number;
  contrast_left: number;
  contrast_right: number;
  seen_left: boolean;
  seen_right: boolean;
  balance_m: number;
  null_left_m: number | null;
  null_right_m: number | null;
  band_from_m: number;
  band_to_m: number;
  error_low: number | null;
  error_high: number | null;
  found_ratio: number;
  true_ratio: number;
  found_error: number;
}

const finite = (x: number) => Number.isFinite(x);
const isLamp = (name: string): name is Lamp => Object.hasOwn(LAMPS, name);

/** The engine's `Bench.__post_init__`: the same bounds, the same refusals. */
export function checkBench(b: Bench): void {
  if (!isLamp(b.left) || !isLamp(b.right)) throw new Error(`a lamp is one of ${LAMP_NAMES.join(", ")}`);
  if (!(finite(b.length_m) && b.length_m >= SHORTEST_M && b.length_m <= LONGEST_M)) {
    throw new Error(`the bench is ${SHORTEST_M} to ${LONGEST_M} m from lamp to lamp`);
  }
  if (!(finite(b.position_m) && b.position_m >= NEAREST_M && b.position_m <= b.length_m - NEAREST_M)) {
    throw new Error("the paper stands at least a centimetre from either lamp");
  }
  if (!(finite(b.open_share) && b.open_share >= LEAST_OPEN && b.open_share <= 1)) {
    throw new Error(`the disc is open ${LEAST_OPEN} to 1 of the time`);
  }
  if (!(finite(b.grease) && b.grease >= LEAST_GREASE && b.grease <= 1)) {
    throw new Error(`the spot keeps ${LEAST_GREASE} to 1 of the paper's scattering`);
  }
  if (!(finite(b.threshold) && b.threshold >= LEAST_THRESHOLD && b.threshold <= MOST_THRESHOLD)) {
    throw new Error(`the eye's threshold is ${LEAST_THRESHOLD} to ${MOST_THRESHOLD}`);
  }
}

export function sheet(scatter: number, absorb: number): Sheet {
  if (!(finite(scatter) && scatter > 0 && finite(absorb) && absorb >= 0)) {
    throw new Error("a sheet scatters more than naught and absorbs naught or more");
  }
  if (absorb === 0) return { reflectance: scatter / (scatter + 1), transmittance: 1 / (scatter + 1) };
  const a = 1 + absorb / scatter;
  const b = Math.sqrt(a * a - 1);
  const y = b * scatter;
  const under = a * Math.sinh(y) + b * Math.cosh(y);
  return { reflectance: Math.sinh(y) / under, transmittance: b / under };
}

export function paper(): Sheet {
  return sheet(SCATTER_M2_KG * GRAMMAGE_KG_M2, ABSORB_M2_KG * GRAMMAGE_KG_M2);
}

export function spot(grease: number): Sheet {
  if (!(finite(grease) && grease >= LEAST_GREASE && grease <= 1)) {
    throw new Error(`the spot keeps ${LEAST_GREASE} to 1 of the paper's scattering`);
  }
  return sheet(grease * SCATTER_M2_KG * GRAMMAGE_KG_M2, ABSORB_M2_KG * GRAMMAGE_KG_M2);
}

export function illuminanceLx(intensityCd: number, distanceM: number): number {
  if (!(finite(intensityCd) && intensityCd >= 0 && finite(distanceM) && distanceM > 0)) {
    throw new Error("a lamp shines naught candelas or more from more than naught metres");
  }
  return intensityCd / distanceM ** 2;
}

export function ratio(b: Bench): number {
  const left = b.open_share * illuminanceLx(LAMPS[b.left], b.position_m);
  return left / illuminanceLx(LAMPS[b.right], b.length_m - b.position_m);
}

export function contrast(front: number, back: number, plain: Sheet, greased: Sheet): number {
  const seen = plain.reflectance * front + plain.transmittance * back;
  if (!(seen > 0)) throw new Error("the paper is lit from one side at least");
  return (greased.reflectance * front + greased.transmittance * back) / seen - 1;
}

export function positionFor(b: Bench, lightRatio: number): number {
  if (!(finite(lightRatio) && lightRatio > 0)) throw new Error("a ratio of light is more than naught");
  const k = Math.sqrt((lightRatio * LAMPS[b.right]) / (b.open_share * LAMPS[b.left]));
  return b.length_m / (1 + k);
}

export function nullRatio(plain: Sheet, greased: Sheet): number | null {
  const gain = greased.transmittance - plain.transmittance;
  const loss = plain.reflectance - greased.reflectance;
  if (gain <= 0 || loss <= 0) return null;
  return gain / loss;
}

/** The engine's `band`: the ratios of light between which neither side shows the spot; 0 and
 *  Infinity where no light from that side makes it show. */
export function band(plain: Sheet, greased: Sheet, threshold: number): [number, number] {
  if (!(finite(threshold) && threshold > 0)) throw new Error("a threshold is more than naught");
  const where = (share: number): number | null => {
    const top = greased.transmittance - share * plain.transmittance;
    const bottom = share * plain.reflectance - greased.reflectance;
    return top > 0 && bottom > 0 ? top / bottom : null;
  };
  const bright = where(1 + threshold);
  const dark = where(1 - threshold);
  const leftLo = bright ?? 0;
  const leftHi = dark ?? Infinity;
  const rightLo = finite(leftHi) ? 1 / leftHi : 0;
  const rightHi = leftLo > 0 ? 1 / leftLo : Infinity;
  return [Math.max(leftLo, rightLo), Math.min(leftHi, rightHi)];
}

export function figures(b: Bench): PhotometerFigures {
  checkBench(b);
  const plain = paper();
  const greased = spot(b.grease);
  const rho = ratio(b);
  const left = b.open_share * illuminanceLx(LAMPS[b.left], b.position_m);
  const right = illuminanceLx(LAMPS[b.right], b.length_m - b.position_m);
  const cLeft = contrast(rho, 1, plain, greased);
  const cRight = contrast(1, rho, plain, greased);
  const zero = nullRatio(plain, greased);
  const [lo, hi] = band(plain, greased, b.threshold);
  const gap = b.length_m - b.position_m;
  const foundRatio = b.open_share * (gap / b.position_m) ** 2;
  const trueRatio = LAMPS[b.right] / LAMPS[b.left];
  return {
    left_cd: LAMPS[b.left],
    right_cd: LAMPS[b.right],
    left_lx: left,
    right_lx: right,
    ratio: rho,
    paper_r: plain.reflectance,
    paper_t: plain.transmittance,
    spot_r: greased.reflectance,
    spot_t: greased.transmittance,
    contrast_left: cLeft,
    contrast_right: cRight,
    seen_left: Math.abs(cLeft) >= b.threshold,
    seen_right: Math.abs(cRight) >= b.threshold,
    balance_m: positionFor(b, 1),
    null_left_m: zero !== null ? positionFor(b, zero) : null,
    null_right_m: zero !== null ? positionFor(b, 1 / zero) : null,
    band_from_m: finite(hi) ? positionFor(b, hi) : 0,
    band_to_m: lo > 0 ? positionFor(b, lo) : b.length_m,
    error_low: lo > 0 ? lo - 1 : null,
    error_high: finite(hi) ? hi - 1 : null,
    found_ratio: foundRatio,
    true_ratio: trueRatio,
    found_error: foundRatio / trueRatio - 1,
  };
}

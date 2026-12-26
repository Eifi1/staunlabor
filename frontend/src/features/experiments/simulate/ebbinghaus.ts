/**
 * Among giants, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ebbinghaus_circles.py` — by how much a disc looks larger or smaller among
 * small and among large circles at a distance, where small ones change nothing, the curves and what twelve people
 * saw — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and its numbers follow the slider at once, and the visitor's settings stay on the page. Closed
 * forms, no time loop. Not ported: what other studies found, which only the text names. A change to the model is made
 * in Python first.
 */

export const DISC_DEG = 0.56;
export const RING_DEG = { small: 0.2, large: 0.84 } as const;
export const CIRCLES = 8;
const FITS = { small: [-2.22, 0.03168, 2.227], large: [0.06759, -0.3819, -0.3056] } as const;
const GAPS_DEG = [0.14, 0.42, 0.7, 1.13, 1.55, 2.25, 4.5] as const;
/** At each distance: how many people, how many saw the disc larger, the mean, the lowest and the highest `g`. */
const MEASURED = {
  small: [
    [12, 11, 0.1374, -0.1954, 0.3877],
    [12, 7, 0.0769, -0.1137, 0.4138],
    [12, 8, 0.0404, -0.1386, 0.3156],
    [12, 6, -0.0195, -0.1487, 0.1379],
    [12, 5, -0.0229, -0.1627, 0.1369],
    [12, 3, -0.0486, -0.1723, 0.0679],
    [12, 2, -0.0987, -0.2966, 0.0213],
  ],
  large: [
    [12, 1, -0.1732, -0.377, 0.0021],
    [10, 0, -0.1774, -0.3225, -0.0691],
    [12, 1, -0.2173, -0.4347, 0.0059],
    [12, 0, -0.2552, -0.4989, -0.0937],
    [12, 0, -0.2768, -0.4574, -0.0831],
    [12, 0, -0.28, -0.49, -0.069],
    [12, 0, -0.235, -0.3912, -0.045],
  ],
} as const;
export const GAP_WIDTHS = [0.25, 4] as const;
/** The visitor's settings: the given disc and where the other one starts, in the drawing's units. */
export const ROUNDS = [
  [100, 132],
  [92, 68],
  [108, 141],
  [96, 72],
  [104, 128],
  [90, 66],
  [106, 137],
  [94, 71],
  [110, 144],
  [98, 74],
] as const;
const CHART_STEPS = 75;

export type Ring = keyof typeof FITS;

/** The engine's `Setup`: which circles stand round the disc, and how far from its edge, in widths of the disc. */
export interface Setup {
  ring: Ring;
  gap: number;
}

/** The engine's `EbbinghausFigures`. */
export interface EbbinghausFigures {
  gap_deg: number;
  error: number;
  between: number;
}

/** The engine's `Measured`. */
export interface Measured {
  gap: number;
  people: number;
  larger: number;
  mean: number;
  lowest: number;
  highest: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(FITS, s.ring)) throw new Error("the circles are small or large");
  if (!(s.gap >= GAP_WIDTHS[0] && s.gap <= GAP_WIDTHS[1])) {
    throw new Error("the circles stand 0.25 to 4 widths of the disc away");
  }
}

/** `g`: the logarithm to the base 2 of the matched disc over the true one. */
function exponent(ring: Ring, gap: number): number {
  const [a, b, c] = FITS[ring];
  return a * (gap * DISC_DEG) ** b + c;
}

/** `2^g − 1`: by how much the disc looks larger than it is, a share of it. */
function error(ring: Ring, gap: number): number {
  return 2 ** exponent(ring, gap) - 1;
}

/** `(−c/a)^(1/b)`: how far small circles stand when the disc looks as large as it is, in widths of the disc. */
export function turningGap(): number {
  const [a, b, c] = FITS.small;
  return (-c / a) ** (1 / b) / DISC_DEG;
}

export function figures(s: Setup): EbbinghausFigures {
  checkSetup(s);
  return {
    gap_deg: s.gap * DISC_DEG,
    error: error(s.ring, s.gap),
    between: 2 ** (exponent("small", s.gap) - exponent("large", s.gap)) - 1,
  };
}

/** The fitted curve over the distances shown. */
export function byGap(ring: Ring): [number, number][] {
  const [low, high] = GAP_WIDTHS;
  return Array.from({ length: CHART_STEPS + 1 }, (_, k) => {
    const gap = low + ((high - low) * k) / CHART_STEPS;
    return [gap, error(ring, gap)];
  });
}

/** What the twelve people saw, at every distance measured. */
export function measured(ring: Ring): Measured[] {
  return MEASURED[ring].map(([people, larger, mean, low, high], k) => ({
    gap: GAPS_DEG[k] / DISC_DEG,
    people,
    larger,
    mean: 2 ** mean - 1,
    lowest: 2 ** low - 1,
    highest: 2 ** high - 1,
  }));
}

/**
 * The still picture that seems to turn, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/peripheral_drift.py` — four motion detectors on one cycle
 * of black, first grey, white, second grey as it appears out of an even grey, each output through a
 * curve, then the sum.
 *
 * Held to the engine by `simulate.test.ts` (`cases/driftillusion.json`). A change to the model is made
 * in both, in one commit.
 */

/** The even grey before the pattern appears, of white's light; black is 0, white 1. */
export const BEFORE = 0.5;
/** The bounds of the curve's steepness. */
export const STEEPNESS: readonly [number, number] = [0.5, 20];
/** Below this a sum is naught: rounding only. */
export const NAUGHT = 1e-12;

/** Measured, 2017: how fast the disc was turned back, degrees a second. */
export const MEASURED_DEG_S = 1;
/** Where the illusion was marked and where strongest (first and second grey, per cent), and the opposite one. */
export const MARKED_FIRST: readonly [number, number] = [0, 25];
export const MARKED_SECOND: readonly [number, number] = [20, 75];
export const STRONGEST: readonly [number, number] = [20, 60];
export const OPPOSITE: readonly [number, number] = [70, 95];

export type Curve = "saturating" | "straight" | "accelerating";
export const CURVES: readonly Curve[] = ["saturating", "straight", "accelerating"];

/** The two greys, per cent of white's light, the detectors' curve and how steep it is. */
export interface Pattern {
  first_percent: number;
  second_percent: number;
  curve: Curve;
  steepness: number;
}

type Four = [number, number, number, number];

/** The engine's `DriftFigures`. */
export interface DriftFigures {
  raw: Four;
  bent: Four;
  along: number;
  against: number;
  net: number;
  share: number | null;
  direction: number;
}

function check(p: Pattern): void {
  for (const grey of [p.first_percent, p.second_percent])
    if (!(grey >= 0 && grey <= 100)) throw new Error("a grey is 0 to 100 per cent of white");
  if (!CURVES.includes(p.curve)) throw new Error("the curve is saturating, straight or accelerating");
  if (!(p.steepness >= STEEPNESS[0] && p.steepness <= STEEPNESS[1])) throw new Error("the steepness is 0.5 to 20");
}

function bend(x: number, curve: Curve, k: number): number {
  if (curve === "straight") return x;
  if (curve === "saturating") return Math.atan(k * x) / Math.atan(k);
  return Math.tan(x * Math.atan(k)) / k;
}

/** The four detectors as the pattern appears: the grey before times left less right. */
function outputs(first: number, second: number): Four {
  return [BEFORE * (0 - first), BEFORE * (first - 1), BEFORE * (1 - second), BEFORE * second];
}

export function figures(p: Pattern): DriftFigures {
  check(p);
  const raw = outputs(p.first_percent / 100, p.second_percent / 100);
  const [a, b, c, d] = raw.map((x) => bend(x, p.curve, p.steepness));
  const along = c + d;
  const against = -a - b;
  const sum = along - against;
  const net = Math.abs(sum) < NAUGHT ? 0 : sum;
  // Black and half grey: the most of any pair.
  const most = Math.abs(2 * bend(BEFORE / 2, p.curve, p.steepness) - bend(BEFORE, p.curve, p.steepness));
  return {
    raw,
    bent: [a, b, c, d],
    along,
    against,
    net,
    share: p.curve === "straight" ? null : net / most,
    direction: Math.sign(net),
  };
}

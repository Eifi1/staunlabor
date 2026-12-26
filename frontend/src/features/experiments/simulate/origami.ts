/**
 * Folded, and open in one pull, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/miura_fold.py` (the
 * page's figures of one fold), held to it by `simulate.test.ts`.
 *
 * Why here: the drawings follow the pull at once. Closed forms, no time loop. Not ported: the page's start, which it takes from the
 * defaults. A change to the model is made in Python first.
 */

/** An A3 page, mm: along the straight creases and across them. */
export const LENGTH_MM = 420;
export const WIDTH_MM = 297;

export const PULL_PCT: readonly [number, number] = [0, 100];
export const SLANT_DEG: readonly [number, number] = [45, 90];
export const PANELS: readonly [number, number] = [2, 15];
export const SHEET_MM: readonly [number, number] = [0.01, 1];

/** The engine's `Fold`: the pull, per cent, the creases' slant, degrees, panels along and across, the sheet's thickness, mm. */
export interface Fold {
  pull_pct: number;
  slant_deg: number;
  columns: number;
  strips: number;
  sheet_mm: number;
}

/** The engine's `OrigamiFigures`. */
export interface OrigamiFigures {
  along_mm: number;
  across_mm: number;
  strip_deg: number;
  column_deg: number;
  reach_mm: number;
  step_mm: number;
  rise_mm: number;
  shift_mm: number;
  length_mm: number;
  width_mm: number;
  length_share: number;
  width_share: number;
  widening: number | null;
  packet_mm: number;
  packet_high_mm: number;
  slip_mm: number;
  smaller: number;
  layers: number;
  stack_mm: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (radian: number) => (radian * 180) / Math.PI;
const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Fold.__post_init__`: the same bounds, the same refusals. */
function checkFold(fold: Fold): void {
  if (!within(fold.pull_pct, PULL_PCT)) throw new Error("the sheet is pulled open by 0 to 100 per cent");
  if (!within(fold.slant_deg, SLANT_DEG)) throw new Error("the creases meet at 45 to 90 degrees");
  for (const panels of [fold.columns, fold.strips]) {
    if (!Number.isInteger(panels) || !within(panels, PANELS))
      throw new Error("the sheet is parted into 2 to 15 whole panels each way");
  }
  if (!within(fold.sheet_mm, SHEET_MM)) throw new Error("the sheet is 0.01 to 1 mm thick");
}

/** Half the angle at a straight and at a zigzag crease, radians. */
function halves(pullPct: number, slantDeg: number): readonly [number, number] {
  const both = (Math.PI * pullPct) / 100;
  // At right angles one way after the other, exactly.
  if (slantDeg === SLANT_DEG[1]) return [Math.min(both, Math.PI / 2), Math.max(0, both - Math.PI / 2)];
  const k = Math.cos(radians(slantDeg));
  const apart = Math.asin(((1 - k) / (1 + k)) * Math.sin(both));
  return [(both + apart) / 2, (both - apart) / 2];
}

export function figures(fold: Fold): OrigamiFigures {
  checkFold(fold);
  const slant = radians(fold.slant_deg);
  const right = fold.slant_deg === SLANT_DEG[1];
  const cos = right ? 0 : Math.cos(slant);
  const sin = right ? 1 : Math.sin(slant);
  const [strip, column] = halves(fold.pull_pct, fold.slant_deg);
  const along = LENGTH_MM / fold.columns;
  const across = WIDTH_MM / fold.strips / sin;
  const xi = sin * Math.sin(strip);
  const zeta = Math.hypot(cos, sin * Math.sin(column));
  const shift = across * Math.hypot(cos, sin * Math.cos(strip));
  const slip = LENGTH_MM * cos;
  const packet = slip + across;
  const layers = fold.columns * fold.strips;
  return {
    along_mm: along,
    across_mm: across,
    strip_deg: degrees(2 * strip),
    column_deg: degrees(2 * column),
    reach_mm: along * zeta,
    step_mm: across * xi,
    rise_mm: along * sin * Math.cos(column),
    shift_mm: shift,
    length_mm: LENGTH_MM * zeta + shift,
    width_mm: fold.strips * across * xi,
    length_share: zeta,
    width_share: Math.sin(strip),
    widening: right || fold.pull_pct === 0 ? null : 1 / xi ** 2 - 1,
    packet_mm: packet,
    packet_high_mm: along * sin,
    slip_mm: slip,
    smaller: (LENGTH_MM * WIDTH_MM) / (packet * along * sin),
    layers,
    stack_mm: layers * fold.sheet_mm,
  };
}

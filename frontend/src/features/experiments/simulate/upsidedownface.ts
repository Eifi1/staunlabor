/**
 * The face with its eyes and mouth turned over, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/thatcher_effect.py` — where the expression tips, where a late hand marks it, the
 * visitor's own marks and the pairs of 2014 without the false alarms — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor's marks never leave the page, and the model answers the sliders at once. There is no route; a
 * change to the model is made in Python first.
 */

export const TIPPING_2000_DEG = [94.0, 100.0];
export const TIPPING_2003_DEG = 72.0;
export const RIGHT_2014_PCT = [
  [83.7, 94.6, 14.8, 93.4],
  [87.2, 95.4, 40.1, 87.7],
  [87.2, 93.5, 47.9, 94.5],
];
export const FEWEST = 3;

/** The engine's `Turning`: where the expression tips, how far apart on the two ways, how fast the face turns and how late
 *  the hand is. */
export interface Turning {
  centre_deg: number;
  overlap_deg: number;
  speed_deg_s: number;
  delay_s: number;
}

/** The engine's `TurningFigures`. */
export interface TurningFigures {
  tips_toward_deg: number;
  tips_away_deg: number;
  marked_toward_deg: number;
  marked_away_deg: number;
  marked_overlap_deg: number;
  hand_deg: number;
  sweep_s: number;
}

/** The engine's `Reading`: the mean each way, their middle, how far apart, and that distance's standard error. */
export interface Reading {
  toward_deg: number;
  away_deg: number;
  centre_deg: number;
  overlap_deg: number;
  error_deg: number | null;
}

/** The engine's `_check`. */
function check(value: number, low: number, high: number, says: string): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(says);
}

/** The page's numbers for `t`. */
export function figures(t: Turning): TurningFigures {
  check(t.centre_deg, 60, 120, "the middle of the tipping is 60 to 120 degrees");
  check(t.overlap_deg, 0, 40, "the two ways lie 0 to 40 degrees apart");
  check(t.speed_deg_s, 4, 30, "the face turns at 4 to 30 degrees a second");
  check(t.delay_s, 0, 1, "the hand is 0 to 1 s late");
  const toward = t.centre_deg - t.overlap_deg / 2;
  const away = t.centre_deg + t.overlap_deg / 2;
  const late = t.speed_deg_s * t.delay_s;
  return {
    tips_toward_deg: toward,
    tips_away_deg: away,
    marked_toward_deg: toward - late,
    marked_away_deg: away + late,
    marked_overlap_deg: t.overlap_deg + 2 * late,
    hand_deg: 2 * late,
    sweep_s: 180 / t.speed_deg_s,
  };
}

/** How far from upright the turned-over eyes and mouth stand while the face stands `faceDeg` from upright. */
export function partsDeg(faceDeg: number): number {
  check(faceDeg, 0, 180, "the face stands 0 to 180 degrees from upright");
  return 180 - faceDeg;
}

const mean = (marks: readonly number[]) => marks.reduce((a, b) => a + b, 0) / marks.length;

/** The square of the mean's standard error. */
function error2(marks: readonly number[]): number {
  const middle = mean(marks);
  return marks.reduce((all, mark) => all + (mark - middle) ** 2, 0) / (marks.length - 1) / marks.length;
}

/** What the marks on the way to upright and on the way back say. */
export function readMarks(toward: readonly number[], away: readonly number[]): Reading {
  if (!toward.length || !away.length) throw new Error("it takes a mark on each way");
  for (const mark of [...toward, ...away]) check(mark, 0, 180, "a mark lies at 0 to 180 degrees");
  const [near, far] = [mean(toward), mean(away)];
  const sure = Math.min(toward.length, away.length) >= FEWEST;
  return {
    toward_deg: near,
    away_deg: far,
    centre_deg: (near + far) / 2,
    overlap_deg: far - near,
    error_deg: sure ? Math.sqrt(error2(toward) + error2(away)) : null,
  };
}

/** Of a hundred changed pairs those really told apart, if the others are called "different" as often as an unchanged pair. */
export function toldApart(changedPct: number, samePct: number): number {
  check(changedPct, 0, 100, "right answers are 0 to 100 per cent");
  if (!(samePct > 0 && samePct <= 100)) {
    throw new Error("right answers to unchanged pairs are more than 0 and at most 100 per cent");
  }
  return 100 * (1 - (100 - changedPct) / samePct);
}

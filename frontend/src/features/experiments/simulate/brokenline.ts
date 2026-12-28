/**
 * The line behind the bar, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/poggendorff.py` — where a slanting line comes out behind a
 * bar, where the eye expects it, and what a visitor's own setting says of the turn — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the figure and its numbers follow the sliders at once, and the visitor's settings stay
 * on the page. Closed forms, no time loop. Their mean and its range are `misjudge.ts`'s `summary`,
 * as the engine's are its module's. A change to the model is made in Python first.
 */

/** The settings' rounds: the line's angle, the bar's width, the height at which the far piece starts. */
export const ROUNDS = [
  [45, 60, 95],
  [55, 80, 20],
  [40, 50, 95],
  [50, 90, 35],
  [60, 70, 80],
  [45, 80, 40],
  [35, 50, 110],
  [55, 60, 10],
  [40, 70, 120],
  [50, 55, 15],
] as const;
export const ANGLES = Array.from({ length: 21 }, (_, k) => 30 + 2 * k);

/** The engine's `Setup`. */
export interface Setup {
  angle_deg: number;
  width: number;
  turn_deg: number;
}

/** The engine's `BrokenlineFigures`. */
export interface BrokenlineFigures {
  height: number;
  expected: number;
  offset: number;
  share: number;
}

/** The engine's `Reading`. */
export interface Reading {
  offset: number;
  turn_deg: number;
}

function checkAngle(angleDeg: number): void {
  if (!(angleDeg >= 30 && angleDeg <= 70)) throw new Error("the line makes 30 to 70 degrees with the bar's edge");
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  checkAngle(s.angle_deg);
  if (!(s.width >= 20 && s.width <= 100)) throw new Error("the bar is 20 to 100 wide");
  if (!(s.turn_deg >= -5 && s.turn_deg <= 15)) throw new Error("the hidden piece is turned by -5 to 15 degrees");
}

/** `cot α`: how far a line climbs behind a bar of width one. */
const climb = (angleDeg: number) => 1 / Math.tan((angleDeg * Math.PI) / 180);

export function figures(s: Setup): BrokenlineFigures {
  checkSetup(s);
  const straight = climb(s.angle_deg);
  const seen = climb(s.angle_deg + s.turn_deg);
  return {
    height: s.width * straight,
    expected: s.width * seen,
    offset: s.width * (straight - seen),
    share: straight - seen,
  };
}

/** What a setting of the far piece, `height` above the near one, comes to. */
export function reading(angleDeg: number, width: number, height: number): Reading {
  checkAngle(angleDeg);
  if (!(Number.isFinite(width) && width > 0 && Number.isFinite(height) && height >= 0)) {
    throw new Error("a width above naught and a height of naught or more");
  }
  return {
    offset: width * climb(angleDeg) - height,
    turn_deg: (Math.atan2(width, height) * 180) / Math.PI - angleDeg,
  };
}

/** The offset over the line's angle, as a share of the bar's width. */
export function byAngle(turnDeg: number): [number, number][] {
  return ANGLES.map((angle) => [angle, figures({ angle_deg: angle, width: 60, turn_deg: turnDeg }).share]);
}

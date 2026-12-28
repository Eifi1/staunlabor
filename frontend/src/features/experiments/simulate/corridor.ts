/**
 * Two equal figures in a drawn corridor, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/ponzo_corridor.py` — how tall the far one would be if the
 * corridor were real, how much larger it looks, and what a visitor's own setting says of that — held to
 * it by `simulate.test.ts`.
 *
 * Why here: the drawing and its numbers follow the sliders at once, and the visitor's settings stay on
 * the page. Closed forms, no time loop. Their mean and its range are `misjudge.ts`'s `summary`, as the
 * engine's are its module's. A change to the model is made in Python first.
 */

/** Where the near figure stands and how tall it is, metres; where the far one stands in the tries. */
export const NEAR_M = 3;
export const FIGURE_M = 0.9;
export const RUN_FAR_M = 9;
/** The tries' rounds, in the drawing's units: the near figure's height, the far one's at the start. */
export const ROUNDS = [
  [66, 88],
  [72, 46],
  [62, 84],
  [75, 50],
  [69, 92],
  [64, 40],
  [74, 96],
  [60, 38],
  [70, 91],
  [65, 42],
] as const;
export const FARS_M = Array.from({ length: 13 }, (_, k) => 3 + k / 2);

/** The engine's `Setup`. */
export interface Setup {
  far_m: number;
  index: number;
}

/** The engine's `CorridorFigures`. */
export interface CorridorFigures {
  height_m: number;
  seen: number;
  larger_pct: number;
  believed_m: number;
  match_pct: number;
}

/** The engine's `Reading`. */
export interface Reading {
  larger_pct: number;
  index: number;
}

function checkFar(farM: number): void {
  if (!(farM >= NEAR_M && farM <= 9)) throw new Error("the far figure stands 3 to 9 metres away");
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  checkFar(s.far_m);
  if (!(s.index >= 0 && s.index <= 1)) throw new Error("the index runs from 0 to 1");
}

export function figures(s: Setup): CorridorFigures {
  checkSetup(s);
  const deep = s.far_m / NEAR_M;
  const seen = deep ** s.index;
  return {
    height_m: FIGURE_M * deep,
    seen,
    larger_pct: 100 * (seen - 1),
    believed_m: NEAR_M * seen,
    match_pct: 100 / seen,
  };
}

/** What a setting comes to: the far figure `share` times as tall as the near one when both looked equal. */
export function reading(farM: number, share: number): Reading {
  checkFar(farM);
  if (farM === NEAR_M) throw new Error("at one distance a setting tells nothing of the depth");
  if (!(Number.isFinite(share) && share > 0)) throw new Error("a share above naught");
  return { larger_pct: 100 * (1 / share - 1), index: -Math.log(share) / Math.log(farM / NEAR_M) };
}

/** How many times as tall the far figure looks, over its distance in the drawing. */
export function byDistance(index: number): [number, number][] {
  return FARS_M.map((far) => [far, figures({ far_m: far, index }).seen]);
}

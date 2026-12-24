/**
 * The mobile, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mobile_balance.py` — four rods and five leaves, solved from the leaves up to
 * the ceiling: what hangs at each rod's ends, how it tilts, and where its thread would have to hold it for it to hang
 * level — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves threads and weights, and the drawing follows at once. Closed forms, no time loop. Not
 * ported: the page's level mobile, which the page takes from the defaults. A change to the model is made in Python
 * first.
 */

export const LENGTHS_CM = [40, 18, 24, 12] as const;
export const LEAVES_G = [1, 9] as const;
export const BAILS_CM = [2, 12] as const;
export const RODS_G_PER_CM = [0, 0.2] as const;
export const LEVEL_DEG = 0.5;
export const PUZZLES = [
  [24, 6, 16, 2],
  [16, 14, 16, 9],
  [24, 4.5, 16, 7.5],
] as const;

/** The engine's `Mobile`: the leaves A to E, the threads of rods 1 to 4 from each rod's left end, the bail, the rods' weight. */
export interface Mobile {
  leaves_g: readonly number[];
  threads_cm: readonly number[];
  bail_cm: number;
  rod_g_per_cm: number;
}

/** The engine's `RodFigures`. */
export interface RodFigures {
  left_g: number;
  right_g: number;
  carried_g: number;
  offset_cm: number;
  tilt_deg: number;
  level_cm: number;
}

/** The engine's `MobileFigures`. */
export interface MobileFigures {
  rods: RodFigures[];
  level: number;
  steepest: number;
}

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Mobile.__post_init__`: the same bounds, the same refusals. */
function checkMobile(m: Mobile): void {
  if (m.leaves_g.length !== 5 || !m.leaves_g.every((g) => within(g, LEAVES_G))) {
    throw new Error("the mobile has five leaves of 1 to 9 grams");
  }
  if (m.threads_cm.length !== LENGTHS_CM.length || !m.threads_cm.every((p, k) => within(p, [0, LENGTHS_CM[k]]))) {
    throw new Error("each of the four threads holds its rod between its ends");
  }
  if (!within(m.bail_cm, BAILS_CM)) throw new Error("the bail stands 2 to 12 cm above the rod");
  if (!within(m.rod_g_per_cm, RODS_G_PER_CM)) throw new Error("a centimetre of rod weighs 0 to 0.2 grams");
}

function rodAt(m: Mobile, k: number, left: number, right: number): RodFigures {
  const length = LENGTHS_CM[k];
  const thread = m.threads_cm[k];
  const own = m.rod_g_per_cm * length;
  const carried = left + right + own;
  const offset = (right * (length - thread) - left * thread + own * (length / 2 - thread)) / carried;
  return {
    left_g: left,
    right_g: right,
    carried_g: carried,
    offset_cm: offset,
    tilt_deg: (Math.atan2(offset, m.bail_cm) * 180) / Math.PI,
    level_cm: (length * (right + own / 2)) / carried,
  };
}

export function figures(m: Mobile): MobileFigures {
  checkMobile(m);
  const [a, b, c, d, e] = m.leaves_g;
  const fourth = rodAt(m, 3, d, e);
  const third = rodAt(m, 2, c, fourth.carried_g);
  const second = rodAt(m, 1, a, b);
  const first = rodAt(m, 0, second.carried_g, third.carried_g);
  const rods = [first, second, third, fourth];
  const tilts = rods.map((rod) => Math.abs(rod.tilt_deg));
  return {
    rods,
    level: tilts.filter((tilt) => tilt <= LEVEL_DEG).length,
    steepest: tilts.indexOf(Math.max(...tilts)),
  };
}

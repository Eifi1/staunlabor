/**
 * How large the house on cushions' scene draws its movements. Its own file, because the drawing
 * (`baseisolation-views.tsx`) and the caption under it (`baseisolation-page.tsx`) both need it.
 */

import { most, type Course, type QuakeFigures } from "./simulate/baseisolation";

/** How far the ground, the slab over it, the slab in all and a roof may move in the drawing, units; and the most
 *  units to a centimetre. */
const REACH = { ground: 30, slab: 30, all: 30, lean: 14, most: 1.5 } as const;
/** Units to a centimetre at the houses' own scale: 84 units are 12 m. */
const TRUE_SCALE = 0.07;

/** Units to a centimetre in the scene, so that this quake's furthest ways stay in it. */
export function scaleOf(run: Course, shown: QuakeFigures): number {
  return Math.min(
    REACH.most,
    REACH.ground / most(run.ground_cm),
    REACH.slab / shown.room_cm,
    REACH.all / most(run.slab_cm.map((way, i) => way + run.ground_cm[i])),
    REACH.lean / Math.max(shown.fixed_cm, shown.isolated_cm),
  );
}

/** How many times their true size the scene draws the movements: some 18 at the start, less than 1 for the widest. */
export const exaggeration = (run: Course, shown: QuakeFigures): number => scaleOf(run, shown) / TRUE_SCALE;

/**
 * What the differential's page moves and how it is coloured, shared by its
 * drawings: how far each rear wheel has turned (the cage is always their
 * average, so it needs no angle of its own), and one colour a part.
 */

/** The rear wheels' angles, rad. */
export interface Angles {
  left: number;
  right: number;
}

/** The chart hues: the left and the right wheel with their gears, the cage and all it carries. */
export const HUES = { left: 0, right: 1, cage: 2 } as const;

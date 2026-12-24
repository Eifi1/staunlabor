/**
 * The squared paper of the page of the isomers: joining a carbon atom to a free arm, taking
 * one off an end, and what the reader has found so far.
 *
 * Apart from `isomers-page.tsx`: what a press does, without React. Which molecule a drawing
 * is, is the port's to say (`simulate/isomers.ts`); a drawing's own bends stay the reader's.
 */

import { isomersOf, known, laid, neighbours, type Isomer, type Laid, type Place } from "./simulate/isomers";

/** The four ways an arm can point on squared paper. */
export const SIDES = { left: [-1, 0], up: [0, -1], right: [1, 0], down: [0, 1] } as const;
export type Side = keyof typeof SIDES;

/** An arm of a carbon atom that holds hydrogen: whose, which way, and whether the square
 *  behind it is taken by an atom it is not joined to. */
export interface FreeArm {
  atom: number;
  side: Side;
  blocked: boolean;
}

const beside = ([x, y]: Place, side: Side): Place => [x + SIDES[side][0], y + SIDES[side][1]];
const same = ([a, b]: Place, [c, d]: Place) => a === c && b === d;

/** Every arm that holds hydrogen: four an atom, less its bonds. */
export function freeArms({ skeleton, places }: Laid): FreeArm[] {
  const holds = neighbours(skeleton);
  return places.flatMap((place, atom) =>
    (Object.keys(SIDES) as Side[]).flatMap((side) => {
      const there = places.findIndex((other) => same(other, beside(place, side)));
      return holds[atom].includes(there) ? [] : [{ atom, side, blocked: there >= 0 }];
    }),
  );
}

/** A carbon atom in the place of a hydrogen atom. */
export const joined = ({ skeleton, places }: Laid, atom: number, side: Side): Laid => ({
  skeleton: [...skeleton, atom],
  places: [...places, beside(places[atom], side)],
});

/** The atoms at an end, which can be taken off; the last one stays. */
export const ends = ({ skeleton }: Laid): number[] =>
  neighbours(skeleton).flatMap((held, atom) => (held.length === 1 ? [atom] : []));

/** The drawing without one of its ends, numbered anew from what is left. */
export function without({ skeleton, places }: Laid, end: number): Laid {
  const holds = neighbours(skeleton);
  const order = [holds[end][0]];
  const parents = [-1];
  for (let k = 0; k < order.length; k += 1)
    for (const next of holds[order[k]])
      if (next !== end && !order.includes(next)) {
        order.push(next);
        parents.push(k);
      }
  return { skeleton: parents, places: order.map((atom) => places[atom]) };
}

/** The reader's desk: how many carbon atoms it shall be, the drawing, what is found, and what
 *  the drawing just turned out to be. */
export interface Desk {
  carbons: number;
  board: Laid;
  found: readonly Isomer[];
  last: { isomer: Isomer; how: "new" | "again" | "shown" } | null;
}

/** A drawing put on the desk; a finished one is looked up among those found. */
function placed(desk: Desk, board: Laid, shown = false): Desk {
  if (board.skeleton.length < desk.carbons) return { ...desk, board, last: null };
  const isomer = known(board.skeleton);
  const before = desk.found.includes(isomer);
  return {
    ...desk,
    board,
    found: before ? desk.found : [...desk.found, isomer],
    last: { isomer, how: shown ? "shown" : before ? "again" : "new" },
  };
}

/** A desk with nothing found but what is laid on it. */
export const begun = (carbons: number, isomer: Isomer): Desk =>
  placed({ carbons, board: laid("n1"), found: [], last: null }, laid(isomer), true);

export const join = (desk: Desk, atom: number, side: Side) => placed(desk, joined(desk.board, atom, side));
export const takeOff = (desk: Desk, end: number): Desk => ({ ...desk, board: without(desk.board, end), last: null });
export const wiped = (desk: Desk): Desk => ({ ...desk, board: laid("n1"), last: null });

/** Another number of atoms: the drawing stays if one can go on with it, else a chain one atom short. */
export function resized(desk: Desk, carbons: number): Desk {
  const fits = desk.board.skeleton.length < carbons;
  return { ...desk, carbons, board: fits ? desk.board : laid(`n${carbons - 1}` as Isomer), last: null };
}

/** What is found with so many atoms as asked for, and what is not. */
export const foundOf = (desk: Desk) => desk.found.filter((isomer) => laid(isomer).skeleton.length === desk.carbons);
export const missingOf = (desk: Desk) => isomersOf(desk.carbons).filter((isomer) => !desk.found.includes(isomer));

/** The next one not yet found, laid out. */
export function revealed(desk: Desk): Desk {
  const [next] = missingOf(desk);
  return next ? placed(desk, laid(next), true) : desk;
}

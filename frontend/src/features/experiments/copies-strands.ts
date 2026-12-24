/**
 * Which strands the picture of the DNA copies shows, and where: `piecesAt`,
 * `copiedAt`, `childrenOf`, `gridOf`.
 *
 * The numbers are the port's (`simulate/copies.ts`): how many pieces of each kind
 * there are after a round. This file only picks at most sixteen to draw in the
 * same shares and lays them out; it follows one piece of the start, whatever else
 * is in the tube.
 */

import type { Round, Tube } from "./simulate/copies";

/** The wanted stretch, as shares of the width a piece is drawn in. */
export const WANTED = [0.3, 0.7] as const;
/** So many pieces at most are drawn before a round; after it there are up to twice as many. */
const MOST_BEFORE = 16;

/** A strand from … to, as shares of that width; an original goes from 0 to 1, and in truth far beyond. */
export type Strand = readonly [number, number];
/** A double piece: the upper strand is read to the right, the lower to the left. */
export interface Piece {
  top: Strand;
  bottom: Strand;
}

const ALL: Strand = [0, 1];
const SHORT: Strand = WANTED;
const WHOLE: Piece = { top: ALL, bottom: ALL };

/** The strand built on `strand`: from its starter to where the other one ends. */
const onTop = (strand: Strand): Strand => [strand[0], WANTED[1]];
const onBottom = (strand: Strand): Strand => [WANTED[0], strand[1]];

/** The four kinds as they are drawn; two of them have a mirror image, taken in turn. */
const DRAWN: Record<"whole" | "first" | "mixed" | "short", readonly Piece[]> = {
  whole: [WHOLE],
  first: [
    { top: ALL, bottom: onTop(ALL) },
    { top: onBottom(ALL), bottom: ALL },
  ],
  mixed: [
    { top: SHORT, bottom: onTop(ALL) },
    { top: onBottom(ALL), bottom: SHORT },
  ],
  short: [{ top: SHORT, bottom: SHORT }],
};
const KINDS = ["whole", "first", "mixed", "short"] as const;

/** The pieces after a round in which the first `copied` of `pieces` were copied. */
export function childrenOf(pieces: readonly Piece[], copied: number): Piece[] {
  return pieces.flatMap((piece, k) =>
    k < copied
      ? [
          { top: piece.top, bottom: onTop(piece.top) },
          { top: onBottom(piece.bottom), bottom: piece.bottom },
        ]
      : [piece],
  );
}

/** `n` places shared out by `weights`, the largest remainders first. */
function sharedOut(weights: readonly number[], n: number): number[] {
  const total = weights.reduce((sum, w) => sum + w, 0);
  const exact = weights.map((w) => (w / total) * n);
  const counts = exact.map(Math.floor);
  const byRest = exact.map((x, k) => [x - counts[k], k]).sort((a, b) => b[0] - a[0]);
  const left = n - counts.reduce((sum, c) => sum + c, 0);
  for (const [, k] of byRest.slice(0, left)) counts[k] += 1;
  return counts;
}

/** How many pieces one of the start has become, as whole as a picture needs it. */
const family = (tube: Tube, round: Round) => Math.max(1, Math.round(round.copies / tube.start));

/** How many of the `drawn` pieces the round after `rounds[n]` copies. */
export function copiedAt(tube: Tube, rounds: readonly Round[], n: number, drawn: number): number {
  const next = rounds.at(n + 1);
  if (!next || n + 1 >= rounds.length) return 0;
  const all = family(tube, rounds[n]);
  const grown = all <= MOST_BEFORE ? family(tube, next) - all : Math.round(drawn * rounds[n].copied);
  return Math.min(drawn, Math.max(0, grown));
}

/** The pieces drawn after round `n`: the whole family of one while it is small, then sixteen of it. */
export function piecesAt(tube: Tube, rounds: readonly Round[], n: number): Piece[] {
  if (family(tube, rounds[n]) <= MOST_BEFORE) {
    let pieces: Piece[] = [WHOLE];
    for (let k = 0; k < n; k++) pieces = childrenOf(pieces, copiedAt(tube, rounds, k, pieces.length));
    return pieces;
  }
  const round = rounds[n];
  const counts = sharedOut(
    KINDS.map((kind) => round[kind]),
    MOST_BEFORE,
  );
  return KINDS.flatMap((kind, k) => Array.from({ length: counts[k] }, (_, i) => DRAWN[kind][i % DRAWN[kind].length]));
}

/** Where `count` pieces lie in a field: their middles, the width and the height each has. */
export function gridOf(count: number, wide: number, high: number) {
  const columns = count <= 2 ? 1 : count <= 8 ? 2 : 4;
  const rows = Math.ceil(count / columns);
  const w = wide / columns;
  const h = high / rows;
  return {
    w,
    h,
    at: (k: number): readonly [number, number] => [w * ((k % columns) + 0.5), h * (Math.floor(k / columns) + 0.5)],
  };
}

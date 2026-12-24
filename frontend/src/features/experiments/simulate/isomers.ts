/**
 * Same formula, another shape, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/alkane_isomers.py` — a molecule's skeleton, its name
 * in brackets that no drawing changes, the molecules counted without building one, Wiener's
 * two numbers and his boiling point, the forty molecules the page knows and how each is laid
 * on squared paper — held to it by `simulate.test.ts`.
 *
 * Why here: the reader joins the atoms and hears at once whether the molecule was there
 * before. Not ported: `grown`, which builds them all; the page shows the known forty, and the
 * tests hold these to be all. A change to the model is made in Python first.
 */

/** For every carbon atom the one it was joined to, the first to none (−1). */
export type Skeleton = readonly number[];
/** A square of the paper: across, and down. */
export type Place = readonly [number, number];

export const ARMS = 4;
export const LEAST_CARBONS = 4;
export const MOST_CARBONS = 8;
export const MOST_COUNTED = 30;

export const STRAIGHT_C: Readonly<Record<string, number>> = { 4: -0.5, 5: 36.1, 6: 68.7, 7: 98.4, 8: 125.7 };

/** The engine's `KNOWN`: how far below its straight chain a molecule boils, °C. */
// prettier-ignore
export const KNOWN = {
  n1: null, n2: null, n3: null,
  n4: 0, "2m3": 11.2,
  n5: 0, "2m4": 8.2, "22m3": 26.6,
  n6: 0, "2m5": 8.5, "3m5": 5.4, "22m4": 19, "23m4": 10.8,
  n7: 0, "2m6": 8.4, "3m6": 6.5, "3e5": 5, "22m5": 19.2, "23m5": 8.7, "24m5": 17.9, "33m5": 12.4,
  "223m4": 17.5,
  n8: 0, "2m7": 8, "3m7": 6.7, "4m7": 8, "3e6": 7.1, "22m6": 18.8, "23m6": 10.1, "24m6": 16.2,
  "25m6": 16.6, "33m6": 13.7, "34m6": 8, "3e2m5": 10, "3e3m5": 7.4, "223m5": 15.8, "224m5": 26.4,
  "233m5": 10.9, "234m5": 12.2, "2233m4": 19.4,
} as const;

/** A known molecule's short name. */
export type Isomer = keyof typeof KNOWN;

/** A molecule on squared paper: its skeleton, and the square each atom stands on. */
export interface Laid {
  skeleton: Skeleton;
  places: readonly Place[];
}

/** Whether a check case's word is a molecule the page knows. */
export const isIsomer = (name: unknown): name is Isomer => typeof name === "string" && Object.hasOwn(KNOWN, name);

/** Who holds whom; refuses what is no skeleton. */
export function neighbours(skeleton: Skeleton): number[][] {
  if (skeleton[0] !== -1) throw new Error("a skeleton begins with an atom joined to none");
  const holds: number[][] = skeleton.map(() => []);
  skeleton.forEach((parent, atom) => {
    if (atom === 0) return;
    if (!(Number.isInteger(parent) && parent >= 0 && parent < atom))
      throw new Error("every further atom is joined to an earlier one");
    holds[atom].push(parent);
    holds[parent].push(atom);
  });
  if (holds.some((held) => held.length > ARMS)) throw new Error(`a carbon atom has ${ARMS} arms`);
  return holds;
}

/** The one or two atoms left when the ends are taken off, round by round. */
function centre(holds: number[][]): number[] {
  const arms = holds.map((held) => held.length);
  let left = holds.length;
  let ends = arms.flatMap((k, atom) => (k <= 1 ? [atom] : []));
  while (left > 2) {
    left -= ends.length;
    const inner: number[] = [];
    for (const end of ends)
      for (const atom of holds[end]) {
        arms[atom] -= 1;
        if (arms[atom] === 1) inner.push(atom);
      }
    ends = inner;
  }
  return ends;
}

const written = (holds: number[][], atom: number, above: number): string =>
  `(${holds[atom]
    .filter((k) => k !== above)
    .map((k) => written(holds, k, atom))
    .sort()
    .join("")})`;

/** The molecule's name in brackets, the same for every drawing of it. */
export function code(skeleton: Skeleton): string {
  const holds = neighbours(skeleton);
  return centre(holds)
    .map((atom) => written(holds, atom, -1))
    .sort()
    .at(-1)!;
}

/** `f(x^every)` for `f(x)`, as long as `f`. */
const spread = (series: readonly number[], every: number) =>
  series.map((_, k) => (k % every === 0 ? series[k / every] : 0));

const times = (f: readonly number[], g: readonly number[]) =>
  f.map((_, k) => f.slice(0, k + 1).reduce((sum, value, j) => sum + value * g[k - j], 0));

/** How many branches of `k` carbon atoms there are, hanging by one arm; no atom counts as one. */
function planted(most: number): number[] {
  const branches = [1];
  while (branches.length <= most) {
    const k = branches.length - 1;
    const cube = times(times(branches, branches), branches)[k];
    const pair = times(branches, spread(branches, 2))[k];
    branches.push((cube + 3 * pair + 2 * spread(branches, 3)[k]) / 6);
  }
  return branches;
}

/** How many molecules of so many carbon atoms there are, none of them built: skeletons with
 *  one atom marked, less those with one bond marked, plus those whose marked bond has the
 *  same on both sides. */
export function count(carbons: number): number {
  if (!(Number.isInteger(carbons) && carbons >= 1 && carbons <= MOST_COUNTED))
    throw new Error(`counted are the molecules of 1 to ${MOST_COUNTED} carbon atoms`);
  const r = planted(carbons);
  const [r2, r3, r4] = [2, 3, 4].map((k) => spread(r, k));
  const square = times(r, r);
  const k = carbons - 1;
  const fours =
    times(square, square)[k] + 6 * times(square, r2)[k] + 8 * times(r, r3)[k] + 3 * times(r2, r2)[k] + 6 * r4[k];
  const same = carbons % 2 === 0 ? r[carbons / 2] : 0;
  let pairs = 0;
  for (let j = 1; j < carbons; j += 1) pairs += r[j] * r[carbons - j];
  return fours / 24 - (pairs + same) / 2 + same;
}

/** How many bonds lie between each two carbon atoms. */
function distances(skeleton: Skeleton): number[] {
  neighbours(skeleton);
  const far: number[][] = [];
  skeleton.forEach((parent, atom) => {
    far.push(skeleton.map(() => 0));
    for (let other = 0; other < atom; other += 1) far[atom][other] = far[other][atom] = far[parent][other] + 1;
  });
  return far.flatMap((row, atom) => row.slice(0, atom));
}

/** Wiener's `w`: the bonds between each two carbon atoms, added up. */
export const pathNumber = (skeleton: Skeleton) => distances(skeleton).reduce((sum, d) => sum + d, 0);

/** Wiener's `p`: the pairs of carbon atoms with three bonds between them. */
export const threeApart = (skeleton: Skeleton) => distances(skeleton).filter((d) => d === 3).length;

/** The boiling point by Wiener's formula, °C, from the straight chain's own; null below four
 *  carbon atoms and above eight. */
export function estimateC(skeleton: Skeleton): number | null {
  const n = skeleton.length;
  if (!(n in STRAIGHT_C)) return null;
  const straight = skeleton.map((_, k) => k - 1);
  const shorter = pathNumber(straight) - pathNumber(skeleton);
  const fewer = threeApart(straight) - threeApart(skeleton);
  return STRAIGHT_C[n] - (98 / n ** 2) * shorter - 5.5 * fewer;
}

/** The molecule of a short name, its chain from left to right and its branches up, the second
 *  on the same atom down. */
export function laid(isomer: Isomer): Laid {
  const chain = Number(isomer.at(-1));
  const skeleton = Array.from({ length: chain }, (_, k) => k - 1);
  const places: Place[] = skeleton.map((_, k) => [k, 0]);
  const taken = new Set<number>();
  for (const [, where, kind] of isomer.matchAll(/(\d+)([em])/g))
    for (const digit of where) {
      const atom = Number(digit) - 1;
      const way = taken.has(atom) ? 1 : -1;
      taken.add(atom);
      for (let k = 0; k < (kind === "e" ? 2 : 1); k += 1) {
        skeleton.push(k === 0 ? atom : skeleton.length - 1);
        places.push([atom, way * (k + 1)]);
      }
    }
  return { skeleton, places };
}

/** The measured boiling point, °C; null below four carbon atoms. */
export function boilsC(isomer: Isomer): number | null {
  const drop = KNOWN[isomer];
  return drop === null ? null : STRAIGHT_C[laid(isomer).skeleton.length] - drop;
}

/** The known molecules, by their names in brackets. */
const BY_CODE = new Map((Object.keys(KNOWN) as Isomer[]).map((isomer) => [code(laid(isomer).skeleton), isomer]));

/** Which known molecule a skeleton is, however it was drawn. */
export function known(skeleton: Skeleton): Isomer {
  const isomer = BY_CODE.get(code(skeleton));
  if (!isomer) throw new Error(`known are the molecules of 1 to ${MOST_CARBONS} carbon atoms`);
  return isomer;
}

/** The known molecules of so many carbon atoms, the straight chain first. */
export const isomersOf = (carbons: number): Isomer[] =>
  [...BY_CODE.values()].filter((isomer) => laid(isomer).skeleton.length === carbons);

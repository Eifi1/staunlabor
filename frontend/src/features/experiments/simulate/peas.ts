/**
 * Mendel's peas, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/mendel_peas.py` — the grandparents' pod,
 * the peas that one of the children bears, how often a hidden wrinkled copy shows
 * and how far chance throws a harvest off — held to it by `simulate.test.ts`.
 *
 * Why here: the reader sows another child and harvests while the count runs. The
 * generator is 32-bit integer steps, so the port lands on the engine's harvest pea
 * for pea. A change to the model is made in Python first.
 */

export const POD = 8;
const MENDEL_ROUND = 5474;
export const MENDEL_WRINKLED = 1850;
/** Round and wrinkled peas of Mendel's first ten plants, and of the two he gives as the extremes. */
export const MENDEL_PLANTS: readonly (readonly [number, number])[] = [
  [45, 12],
  [27, 8],
  [24, 7],
  [19, 10],
  [32, 11],
  [26, 6],
  [88, 24],
  [22, 10],
  [28, 6],
  [25, 7],
];
export const MENDEL_EXTREMES: readonly (readonly [number, number])[] = [
  [43, 2],
  [14, 15],
];
/** As many as Mendel counted, and no more, are harvested here. */
export const MOST_SEEDS = MENDEL_ROUND + MENDEL_WRINKLED;

const STEP = 0x6d2b79f5;

/** Who the child's flowers are dusted by. */
export type Partner = "self" | "wrinkled";

/** The engine's `Bed`: the grandparents by their copies of `r`, the child sown (from 1), its partner, the harvest. */
export interface Bed {
  mother: number;
  father: number;
  child: number;
  partner: Partner;
  seeds: number;
  seed: number;
}

/** The engine's `PeasFigures`. */
export interface PeasFigures {
  round: number;
  wrinkled: number;
  hidden: number;
  share: number;
  expected: number;
  if_hidden: number;
  scatter: number;
  unseen: number;
}

const whole = (value: number, low: number, high: number) => Number.isInteger(value) && value >= low && value <= high;

/** The engine's `Bed.__post_init__`: the same bounds, the same refusals. */
function check(bed: Bed): void {
  if (!whole(bed.mother, 0, 2) || !whole(bed.father, 0, 2)) throw new Error("a pea carries 0, 1 or 2 wrinkled copies");
  if (!whole(bed.child, 1, POD)) throw new Error(`one of the ${POD} children is sown`);
  if (!whole(bed.seeds, 1, MOST_SEEDS)) throw new Error(`1 to ${MOST_SEEDS} peas are harvested`);
  if (!whole(bed.seed, 0, 0xffffffff)) throw new Error("a seed is a whole number of 32 bits");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** One pea: a copy drawn from each parent's two, throws `index` and the next. */
function pea(mother: number, father: number, seed: number, index: number): number {
  return (2 * draw(seed, index) < mother ? 1 : 0) + (2 * draw(seed, index + 1) < father ? 1 : 0);
}

/** The grandparents' pod: each child's copies of `r`. */
export function children(bed: Bed): number[] {
  check(bed);
  return Array.from({ length: POD }, (_, i) => pea(bed.mother, bed.father, bed.seed, 2 * i));
}

const pollenOf = (bed: Bed, plant: number) => (bed.partner === "self" ? plant : 2);

/** The sown child's peas in the order they are harvested: each one's copies of `r`. */
export function crop(bed: Bed): number[] {
  const plant = children(bed)[bed.child - 1];
  const first = 2 * POD + 2 * MOST_SEEDS * (bed.child - 1);
  return Array.from({ length: bed.seeds }, (_, i) => pea(plant, pollenOf(bed, plant), bed.seed, first + 2 * i));
}

/** How often a pea is `rr`, by its parents' copies of `r`. */
const bothWrinkled = (mother: number, father: number) => (mother / 2) * (father / 2);

/** The share of wrinkled peas borne by a child with a hidden `r`. */
export const ifHidden = (partner: Partner): number => bothWrinkled(1, partner === "self" ? 1 : 2);

/** The standard deviation of the share among `peas` that each have `chance`. */
export const scatter = (chance: number, peas: number): number => Math.sqrt((chance * (1 - chance)) / peas);

/** The harvest counted, beside what a child with a hidden `r` would bear. */
export function figures(bed: Bed, peas: readonly number[] = crop(bed)): PeasFigures {
  const wrinkled = peas.filter((copies) => copies === 2).length;
  const plant = children(bed)[bed.child - 1];
  const chance = ifHidden(bed.partner);
  return {
    round: peas.length - wrinkled,
    wrinkled,
    hidden: peas.filter((copies) => copies === 1).length,
    share: wrinkled / peas.length,
    expected: bothWrinkled(plant, pollenOf(bed, plant)),
    if_hidden: chance,
    scatter: scatter(chance, peas.length),
    unseen: (1 - chance) ** peas.length,
  };
}

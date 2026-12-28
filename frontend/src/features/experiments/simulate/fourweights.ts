/**
 * Four weights for forty loads, in the browser: a port of `backend/staunlabor/domain/experiments/balanced_ternary.py` — what the two pans
 * carry, where the weights stand for a load, every load that a set of weights can weigh, and the weights that leave no gap — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves a weight, and the balance answers at once. No time loop. A change to the model is made in Python first.
 */

export type SetName = "threes" | "twos" | "coins";

/** Where a weight stands: 1 on the right pan, −1 beside the load, 0 aside. */
export type Place = -1 | 0 | 1;

/** The page's sets of weights, kg. */
export const SETS: Record<SetName, readonly number[]> = {
  threes: [1, 3, 9, 27],
  twos: [1, 2, 4, 8],
  coins: [1, 2, 5, 10],
};

const MOST_WEIGHTS = 6;
const PLACES: readonly Place[] = [-1, 0, 1];

/** The engine's `Weighing`: the load on the left pan, kg; the weights, kg, the lightest first; and where each stands. */
export interface Weighing {
  load_kg: number;
  weights: readonly number[];
  places: readonly number[];
}

/** The engine's `WeighingFigures`: what the pans carry, and the left less the right. */
export interface WeighingFigures {
  left_kg: number;
  right_kg: number;
  over_kg: number;
}

/** The engine's `Reach`: every load the right pan alone and both pans can match, and how far each goes from 1 without a gap. */
export interface Reach {
  right_only: number[];
  both: number[];
  right_only_to_kg: number;
  both_to_kg: number;
}

/** The engine's `Step`: a new weight and the loads it adds. */
export interface Step {
  weight_kg: number;
  least_kg: number;
  most_kg: number;
}

/** The engine's refusals. */
function checkWeights(weights: readonly number[]): void {
  if (weights.length < 1 || weights.length > MOST_WEIGHTS)
    throw new Error(`there must be 1 to ${MOST_WEIGHTS} weights`);
  if (weights.some((w, i) => !Number.isInteger(w) || w < 1 || (i > 0 && weights[i - 1] >= w)))
    throw new Error("the weights must be whole kilograms, the lightest first");
}

const sum = (values: readonly number[]) => values.reduce((total, v) => total + v, 0);

/** What the two pans carry. */
export function figures({ load_kg, weights, places }: Weighing): WeighingFigures {
  checkWeights(weights);
  if (!Number.isInteger(load_kg) || load_kg < 1) throw new Error("load_kg must be whole and at least 1");
  if (places.length !== weights.length || places.some((place) => !PLACES.some((p) => p === place)))
    throw new Error("every weight needs a place: -1, 0 or 1");
  const on = (side: Place) => sum(weights.filter((_, i) => places[i] === side));
  const left = load_kg + on(-1);
  const right = on(1);
  return { left_kg: left, right_kg: right, over_kg: left - right };
}

/** Every way of placing `count` weights, the last weight's place changing fastest. */
function placings(count: number): Place[][] {
  if (count === 0) return [[]];
  return placings(count - 1).flatMap((before) => PLACES.map((place) => [...before, place]));
}

/** For every load that can be weighed the places taken: fewest weights beside the load, then fewest weights, then the first found. */
function ways(weights: readonly number[]): Map<number, Place[]> {
  const found = new Map<number, { beside: number; used: number; places: Place[] }>();
  for (const places of placings(weights.length)) {
    const load = sum(weights.map((w, i) => w * places[i]));
    if (load <= 0) continue;
    const beside = places.filter((place) => place === -1).length;
    const used = places.filter((place) => place !== 0).length;
    const old = found.get(load);
    if (!old || beside < old.beside || (beside === old.beside && used < old.used))
      found.set(load, { beside, used, places });
  }
  return new Map([...found].sort(([a], [b]) => a - b).map(([load, { places }]) => [load, places]));
}

/** Where the weights stand for a level balance; null if these weights cannot weigh the load. */
export function solve(load: number, weights: readonly number[]): Place[] | null {
  checkWeights(weights);
  return ways(weights).get(load) ?? null;
}

/** The end of the run 1, 2, 3 … in `loads`. */
function withoutGap(loads: readonly number[]): number {
  const gap = loads.findIndex((load, k) => load !== k + 1);
  return gap < 0 ? loads.length : gap;
}

/** Every load that `weights` can weigh, with the right pan alone and with both. */
export function reach(weights: readonly number[]): Reach {
  checkWeights(weights);
  const found = [...ways(weights)];
  const both = found.map(([load]) => load);
  const rightOnly = found.filter(([, places]) => !places.includes(-1)).map(([load]) => load);
  return {
    right_only: rightOnly,
    both,
    right_only_to_kg: withoutGap(rightOnly),
    both_to_kg: withoutGap(both),
  };
}

/** The heaviest next weight that leaves no gap, `count` times over, beginning with nothing: 1, 3, 9, 27 … */
export function ladder(count: number): Step[] {
  if (!(count >= 1 && count <= MOST_WEIGHTS)) throw new Error(`count must be 1 to ${MOST_WEIGHTS}`);
  const steps: Step[] = [];
  let within = 0;
  for (let k = 0; k < count; k += 1) {
    const weight = 2 * within + 1;
    steps.push({ weight_kg: weight, least_kg: weight - within, most_kg: weight + within });
    within += weight;
  }
  return steps;
}

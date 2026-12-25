/**
 * The small box that feels heavier, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/size_weight.py` — how much heavier one of two boxes feels than the other, by Pisu,
 * Graf and Adams's equation (2), and the weight at which both feel alike — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders, and the drawing and the chart follow at once. A change to the model is made in
 * Python first.
 */

const BETA_1 = 1.23;
const BETA_2 = 126.43;
const BETA_3 = 0.13;
const BETA_4 = 27814;
const BETA_5 = -17919;
const SIGMA_G = 76.44;
const TESTED = [0.315, 0.685] as const;
const HALVINGS = 60;

export const SMALL_CM3: [number, number] = [500, 700];
export const LARGE_CM3: [number, number] = [750, 1000];
export const SMALL_G: [number, number] = [175, 475];
export const LARGE_G: [number, number] = [175, 575];

/** The engine's `Boxes`: volumes in cm³, weights in grams. */
export interface Boxes {
  small_cm3: number;
  large_cm3: number;
  small_g: number;
  large_g: number;
}

/** The engine's `Figures`; every difference is the large box's less the small one's. */
export interface WeightFigures {
  true_g: number;
  felt_g: number;
  small_density: number;
  large_density: number;
  pull: number;
  balance_g: number;
  tested: boolean;
}

function checkBoxes(boxes: Boxes): void {
  const bounds: [keyof Boxes, [number, number]][] = [
    ["small_cm3", SMALL_CM3],
    ["large_cm3", LARGE_CM3],
    ["small_g", SMALL_G],
    ["large_g", LARGE_G],
  ];
  for (const [name, [low, high]] of bounds) {
    const value = boxes[name];
    if (!(value >= low && value <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

/** How many grams heavier a box feels for each g/cm³ it is denser than the other, by their difference in weight. */
export function densityPull(differenceG: number): number {
  const bell = Math.exp(-((differenceG / SIGMA_G) ** 2) / 2) / (SIGMA_G * Math.sqrt(2 * Math.PI));
  return BETA_2 + (BETA_4 - BETA_5) * bell;
}

/** How much heavier the large box feels than the small one if it weighs `largeG`: equation (2). */
export function feltG(boxes: Boxes, largeG: number): number {
  const difference = largeG - boxes.small_g;
  const denser = largeG / boxes.large_cm3 - boxes.small_g / boxes.small_cm3;
  return (BETA_1 - BETA_3) * difference + densityPull(difference) * denser;
}

/** The large box's weight at which both feel alike: between "weighs the same" and "is as dense", by halving. */
function balanceG(boxes: Boxes): number {
  let low = boxes.small_g;
  let high = (boxes.small_g * boxes.large_cm3) / boxes.small_cm3;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (feltG(boxes, middle) < 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** Everything the page shows of these two boxes. */
export function figures(boxes: Boxes): WeightFigures {
  checkBoxes(boxes);
  const small = boxes.small_g / boxes.small_cm3;
  const large = boxes.large_g / boxes.large_cm3;
  const difference = boxes.large_g - boxes.small_g;
  return {
    true_g: difference,
    felt_g: feltG(boxes, boxes.large_g),
    small_density: small,
    large_density: large,
    pull: densityPull(difference),
    balance_g: balanceG(boxes),
    tested: [small, large].every((density) => density >= TESTED[0] && density <= TESTED[1]),
  };
}

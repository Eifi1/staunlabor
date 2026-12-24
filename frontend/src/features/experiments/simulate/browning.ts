/**
 * Lemon on the apple, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/redox_browning.py` (the mixture's
 * pH, the enzyme's activity at it, the vitamin's pause, the change of colour
 * and the page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the bowls brown frame by frame and the figures follow the sliders
 * at once. No time loop; the pH is found by halving. A change to the model is
 * made in Python first.
 */

export type AppleName = "fuji" | "mutsu" | "orin" | "tsugaru" | "jonagold" | "kogyoku";

/** The engine's `Apple`: a kind as measured, grated, at 20 °C. */
interface Apple {
  rate_min: number;
  extent: number;
  ph: number;
  acid_g: number;
  phenol_mg: number;
}

export const APPLES: Record<AppleName, Apple> = {
  fuji: { rate_min: 0.258, extent: 33.4, ph: 4.13, acid_g: 0.19, phenol_mg: 33.7 },
  mutsu: { rate_min: 0.156, extent: 31.6, ph: 3.63, acid_g: 0.24, phenol_mg: 40.6 },
  orin: { rate_min: 0.133, extent: 31.3, ph: 4.11, acid_g: 0.12, phenol_mg: 34.2 },
  tsugaru: { rate_min: 0.052, extent: 21.1, ph: 4.07, acid_g: 0.18, phenol_mg: 29.0 },
  jonagold: { rate_min: 0.027, extent: 21.5, ph: 3.63, acid_g: 0.28, phenol_mg: 52.4 },
  kogyoku: { rate_min: 0.023, extent: 34.0, ph: 3.22, acid_g: 0.44, phenol_mg: 49.5 },
};

export const ACTIVITY: readonly (readonly [number, number])[] = [
  [2.0, 0.0],
  [3.0, 0.6],
  [3.4, 0.86],
  [3.7, 0.96],
  [3.9, 1.0],
  [4.2, 0.89],
  [4.5, 0.77],
  [4.9, 0.59],
  [6.0, 0.0],
];

export const CHLOROGENIC_G = 354.31;
export const ASCORBIC_G = 176.12;
export const CITRIC_G = 192.12;
export const MALIC_G = 134.09;
export const POTASSIUM_G = 39.098;
export const MALIC_PKA = [3.4, 5.2] as const;
export const CITRIC_PKA = [3.13, 4.76, 6.39] as const;
export const ASCORBIC_PKA = [4.1] as const;
export const JUICE_G_ML = 244.0 / 236.588;
export const JUICE_ASCORBIC_MG = 38.7;
export const JUICE_POTASSIUM_MG = 103.0;
export const JUICE_CITRIC_G_ML = 1.44 / 29.5735;
export const PULP_G = 100.0;
export const HALVINGS = 50;
export const JUICE_ML = [0.0, 100.0] as const;
export const POWDER_MG = [0.0, 200.0] as const;
export const MINUTES = [0.0, 120.0] as const;

/** The engine's `Setup`: the apple, the lemon juice and the vitamin powder in 100 g of it, the clock. */
export interface Setup {
  apple: AppleName;
  juice_ml: number;
  powder_mg: number;
  minutes: number;
}

/** The engine's `BrowningFigures`. */
export interface BrowningFigures {
  ph_apple: number;
  ph_juice: number;
  ph: number;
  speed: number;
  phenol_mmol: number;
  vitamin_mmol: number;
  hold_min: number;
  half_min: number;
  half_bare_min: number;
  shade: number;
  shade_bare: number;
  vitamin_left: number;
}

function within(value: number, [low, high]: readonly [number, number], message: string): void {
  if (!(value >= low && value <= high)) throw new Error(message);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!Object.hasOwn(APPLES, setup.apple)) throw new Error("no such apple was measured");
  within(setup.juice_ml, JUICE_ML, "the lemon juice is naught to 100 ml");
  within(setup.powder_mg, POWDER_MG, "the powder is naught to 200 mg of vitamin C");
  within(setup.minutes, MINUTES, "the clock runs for two hours");
}

/** How many protons a molecule of an acid with these steps has given away, on average. */
function chargeOf(steps: readonly number[], hydrogen: number): number {
  let weight = 1;
  let total = 1;
  let given = 0;
  steps.forEach((pka, i) => {
    weight *= 10 ** -pka / hydrogen;
    total += weight;
    given += (i + 1) * weight;
  });
  return given / total;
}

type Acid = readonly [amount: number, steps: readonly number[]];

/** The pH at which the charges balance, `[K⁺] + [H⁺] = Σ c·z`, by halving. */
function phOf(acids: readonly Acid[], potassium: number): number {
  let low = 0;
  let high = 7;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    const hydrogen = 10 ** -middle;
    const negative = acids.reduce((sum, [amount, steps]) => sum + amount * chargeOf(steps, hydrogen), 0);
    if (potassium + hydrogen > negative) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The enzyme's activity at a pH, its best taken as one: straight lines between the measured points. */
export function activity(ph: number): number {
  for (let i = 1; i < ACTIVITY.length; i += 1) {
    const [left, low] = ACTIVITY[i - 1];
    const [right, high] = ACTIVITY[i];
    if (left <= ph && ph <= right) return low + ((high - low) * (ph - left)) / (right - left);
  }
  return 0;
}

/** `ΔE = B·(1 − e^(−s·k·(t − t_h)))`: the change of colour after `minutes`; naught until the vitamin is gone. */
export function shadeOf(apple: AppleName, speed: number, holdMin: number, minutes: number): number {
  const kind = APPLES[apple];
  return kind.extent * (1 - Math.exp(-speed * kind.rate_min * Math.max(0, minutes - holdMin)));
}

function mixturePh(setup: Setup, vitaminMmol: number): number {
  const kind = APPLES[setup.apple];
  const litres = (PULP_G + setup.juice_ml) / 1000;
  const hydrogen = 10 ** -kind.ph;
  const given = chargeOf(MALIC_PKA, hydrogen);
  const malic = (2 * kind.acid_g) / MALIC_G / (2 - given);
  let potassium = malic * given - (hydrogen * PULP_G) / 1000;
  potassium += (setup.juice_ml * JUICE_G_ML * JUICE_POTASSIUM_MG) / 100 / 1000 / POTASSIUM_G;
  const citric = (setup.juice_ml * JUICE_CITRIC_G_ML) / CITRIC_G;
  const acids: Acid[] = [
    [malic / litres, MALIC_PKA],
    [citric / litres, CITRIC_PKA],
    [vitaminMmol / 1000 / litres, ASCORBIC_PKA],
  ];
  return phOf(acids, potassium / litres);
}

function juicePh(): number {
  const vitamin = (JUICE_G_ML * JUICE_ASCORBIC_MG) / 100 / ASCORBIC_G;
  const acids: Acid[] = [
    [(1000 * JUICE_CITRIC_G_ML) / CITRIC_G, CITRIC_PKA],
    [vitamin, ASCORBIC_PKA],
  ];
  return phOf(acids, (JUICE_G_ML * JUICE_POTASSIUM_MG) / 100 / POTASSIUM_G);
}

/** The page's numbers for a bowl at the clock's moment. */
export function figures(setup: Setup): BrowningFigures {
  checkSetup(setup);
  const kind = APPLES[setup.apple];
  const phenol = kind.phenol_mg / CHLOROGENIC_G;
  const vitamin = ((setup.juice_ml * JUICE_G_ML * JUICE_ASCORBIC_MG) / 100 + setup.powder_mg) / ASCORBIC_G;
  const ph = mixturePh(setup, vitamin);
  const speed = activity(ph) / activity(kind.ph);
  const hold = vitamin / (speed * kind.rate_min * phenol);
  return {
    ph_apple: kind.ph,
    ph_juice: juicePh(),
    ph,
    speed,
    phenol_mmol: phenol,
    vitamin_mmol: vitamin,
    hold_min: hold,
    half_min: hold + Math.log(2) / (speed * kind.rate_min),
    half_bare_min: Math.log(2) / kind.rate_min,
    shade: shadeOf(setup.apple, speed, hold, setup.minutes),
    shade_bare: shadeOf(setup.apple, 1, 0, setup.minutes),
    vitamin_left: hold > 0 ? Math.max(0, 1 - setup.minutes / hold) : 0,
  };
}

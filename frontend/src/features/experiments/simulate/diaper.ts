/**
 * The gel in the glass, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/swelling_gel.py`:
 * the push of the ions and of the mixing, the pull of the net, the net's two numbers from its two weighings, the salt the
 * gel keeps out, and where a glass of it comes to rest; held to it by `simulate.test.ts`.
 *
 * Why here: the glass, the net and the chart follow the visitor's sliders at once. No time loop. A change to the model is
 * made in Python first.
 */

const GAS = 8.314462618;
const WARM_K = 298.15;
const RT_KPA = GAS * WARM_K;
const LINK_G = 94.0;
const SALT_G = 58.44;
const SHARE = 0.25;
const POWDER = 1.22;
const WATER_L = 0.018;
const CHI_0 = 0.45;
const CHI_1 = 0.21;
export const WEIGHED_G_L = 10.0;
export const POWDER_G = [0.2, 10] as const;
export const WATER_ML = [100, 300] as const;
export const SALT_G_L = [0, 36] as const;
const HALVINGS = 80;

export type Gel = "loose" | "medium" | "tight";

/** The engine's `Weighed`: g/g in deionised water and in salt water, and the paper's fit `A·c^b`. */
interface Weighed {
  pure: number;
  salted: number;
  fit_a: number;
  fit_b: number;
}

export const GELS: Record<Gel, Weighed> = {
  loose: { pure: 372.6, salted: 50.8, fit_a: 22.0, fit_b: -0.43 },
  medium: { pure: 92.4, salted: 25.7, fit_a: 12.0, fit_b: -0.39 },
  tight: { pure: 22.4, salted: 11.8, fit_a: 7.7, fit_b: -0.24 },
};

/** The engine's `Glass`. */
export interface Glass {
  gel: Gel;
  powder_g: number;
  water_ml: number;
  salt_g_l: number;
}

/** The engine's `GlassFigures`. */
export interface GlassFigures {
  per_gram: number;
  held_ml: number;
  free_ml: number;
  swollen: number;
  all_held: boolean;
  most_per_gram: number;
  least_g: number;
  inside_g_l: number;
  outside_g_l: number;
  ion_kpa: number;
  mixing_kpa: number;
  net_kpa: number;
}

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Glass.__post_init__`: the same bounds, the same refusals. */
function checkGlass(glass: Glass): void {
  if (!Object.hasOwn(GELS, glass.gel)) throw new Error("the net is loose, medium or tight");
  if (!within(glass.powder_g, POWDER_G)) throw new Error("the powder weighs 0.2 to 10 g");
  if (!within(glass.water_ml, WATER_ML)) throw new Error("the glass holds 100 to 300 mL");
  if (!within(glass.salt_g_l, SALT_G_L)) throw new Error("the water has 0 to 36 g of salt a litre");
}

function charge(perGram: number): number {
  return (SHARE * 1000) / (LINK_G * perGram);
}

function ionKpa(perGram: number, outside: number): number {
  return RT_KPA * (Math.hypot(charge(perGram), 2 * outside) - 2 * outside);
}

function swelling(perGram: number): number {
  return 1 + POWDER * perGram;
}

function mixingKpa(perGram: number): number {
  const phi = 1 / swelling(perGram);
  return (-RT_KPA / WATER_L) * (Math.log(1 - phi) + phi + (CHI_0 + CHI_1 * phi) * phi ** 2);
}

function netKpa(perGram: number, stiffKpa: number, longest: number): number {
  const j = swelling(perGram);
  const x2 = (j / longest) ** (2 / 3);
  return (stiffKpa * j ** (-1 / 3) * (1 - x2 / 3)) / (1 - x2);
}

function crossing(falls: (x: number) => number, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (falls(middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

const networks = new Map<Gel, readonly [number, number]>();

/** The engine's `network`, kept once worked out. */
function network(gel: Gel): readonly [number, number] {
  const kept = networks.get(gel);
  if (kept) return kept;
  const weighed = GELS[gel];
  const pushPure = ionKpa(weighed.pure, 0) + mixingKpa(weighed.pure);
  const pushSalted = ionKpa(weighed.salted, WEIGHED_G_L / SALT_G) + mixingKpa(weighed.salted);
  const ratio = pushPure / pushSalted;
  const dry = swelling(weighed.pure);
  const tooSteep = (over: number) => {
    const longest = dry * (1 + over);
    return netKpa(weighed.pure, 1, longest) / netKpa(weighed.salted, 1, longest) - ratio;
  };
  const longest = dry * (1 + crossing(tooSteep, 0, 10));
  const found = [pushSalted / netKpa(weighed.salted, 1, longest), longest] as const;
  networks.set(gel, found);
  return found;
}

function outsideMol(perGram: number, glass: Glass): number {
  const inside = perGram * glass.powder_g;
  const outside = glass.water_ml - inside;
  const salt = (glass.salt_g_l / SALT_G) * glass.water_ml;
  if (salt === 0) return 0;
  const half = charge(perGram) / 2;
  const square = salt * (salt + 2 * inside * half);
  return square / ((salt + inside * half) * outside + inside * Math.sqrt(square + (half * outside) ** 2));
}

function excessKpa(perGram: number, outside: number, gel: Gel): number {
  return ionKpa(perGram, outside) + mixingKpa(perGram) - netKpa(perGram, ...network(gel));
}

/** What a gram takes up in plenty of salt water. */
export function uptake(gel: Gel, saltGL: number): number {
  const most = (network(gel)[1] - 1) / POWDER;
  return crossing((q) => excessKpa(q, saltGL / SALT_G, gel), 0, most);
}

/** The measurements' course as Arens et al. fitted it, for 0.017 to 0.6 mol/L. */
export function course(gel: Gel, saltGL: number): number {
  const weighed = GELS[gel];
  return weighed.fit_a * (saltGL / SALT_G) ** weighed.fit_b;
}

function mostPerGram(glass: Glass): number {
  const salt = glass.salt_g_l / SALT_G;
  const excess = (q: number) => excessKpa(q, Math.sqrt(salt * (salt + charge(q))), glass.gel);
  return crossing(excess, 0, (network(glass.gel)[1] - 1) / POWDER);
}

export function figures(glass: Glass): GlassFigures {
  checkGlass(glass);
  const most = mostPerGram(glass);
  const offered = glass.water_ml / glass.powder_g;
  const allHeld = offered <= most;
  const longest = (network(glass.gel)[1] - 1) / POWDER;
  const q = allHeld
    ? offered
    : crossing((x) => excessKpa(x, outsideMol(x, glass), glass.gel), 0, Math.min(offered, longest));
  const held = allHeld ? glass.water_ml : q * glass.powder_g;
  const outside = outsideMol(q, glass);
  const half = charge(q) / 2;
  const inside = (outside * outside) / (Math.hypot(half, outside) + half);
  return {
    per_gram: q,
    held_ml: held,
    free_ml: glass.water_ml - held,
    swollen: swelling(q),
    all_held: allHeld,
    most_per_gram: most,
    least_g: glass.water_ml / most,
    inside_g_l: inside * SALT_G,
    outside_g_l: outside * SALT_G,
    ion_kpa: ionKpa(q, outside),
    mixing_kpa: mixingKpa(q),
    net_kpa: netKpa(q, ...network(glass.gel)),
  };
}

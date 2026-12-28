/**
 * Why bones show in an X-ray, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/xray_contrast.py` — what each
 * element swallows and throws aside, the shares missing behind the bone and behind the bone without calcium, the grain, and the film's
 * pixels drawn from the seed — held to it by `simulate.test.ts`.
 *
 * Why here: the film follows the sliders at once. Not ported: the page's start, which comes with the defaults. A change to the model is
 * made in Python first.
 */

/** The bounds: a ray's energy, keV; the limb with its bone, cm; the rays sent to a pixel; the draw. */
export const ENERGIES_KEV = [15, 150] as const;
export const LIMBS_CM = [2, 25] as const;
export const RAYS = [10, 100_000] as const;
export const MOST_SEED = 4_294_967_295;
const BONE_CM = 1;

type Values = readonly number[];
type Atom = "H" | "C" | "N" | "O" | "Na" | "Mg" | "P" | "S" | "Cl" | "K" | "Ca";
type Mixture = Partial<Record<Atom, number>>;

/** XCOM's energies, keV, and for each element what it swallows and what it throws aside, cm²/g. */
const ROWS_KEV: Values = [15, 20, 30, 40, 50, 60, 80, 100, 150];
const SWALLOWED: Record<Atom, Values> = {
  H: [0.0006739, 0.0002499, 6.166e-5, 2.284e-5, 1.058e-5, 5.649e-6, 2.105e-6, 9.822e-7, 2.495e-7],
  C: [0.5585, 0.2177, 0.05706, 0.02193, 0.01042, 0.005671, 0.002169, 0.001031, 0.0002706],
  N: [0.9674, 0.3808, 0.101, 0.03907, 0.01866, 0.01019, 0.003919, 0.001869, 0.0004919],
  O: [1.542, 0.6124, 0.1641, 0.06395, 0.03068, 0.01681, 0.006497, 0.003111, 0.0008228],
  Na: [4.317, 1.756, 0.4854, 0.1927, 0.0937, 0.05187, 0.02032, 0.009826, 0.002638],
  Mg: [5.937, 2.433, 0.6784, 0.2711, 0.1324, 0.07346, 0.02894, 0.01403, 0.003786],
  P: [11.88, 4.97, 1.421, 0.5771, 0.2852, 0.1597, 0.06369, 0.03117, 0.008533],
  S: [14.95, 6.29, 1.814, 0.7403, 0.367, 0.206, 0.08256, 0.04051, 0.01114],
  Cl: [17.28, 7.314, 2.127, 0.8719, 0.4338, 0.2443, 0.09825, 0.04834, 0.01336],
  K: [24.38, 10.45, 3.084, 1.277, 0.6398, 0.3623, 0.1468, 0.07264, 0.02025],
  Ca: [29.11, 12.55, 3.729, 1.552, 0.78, 0.4428, 0.18, 0.08931, 0.025],
};
const THROWN: Record<Atom, Values> = {
  H: [0.37581, 0.36919, 0.35692, 0.34581, 0.3355, 0.32606, 0.30913, 0.29438, 0.26512],
  C: [0.24887, 0.22428, 0.19915, 0.18575, 0.17671, 0.16961, 0.15881, 0.15032, 0.13439],
  N: [0.2689, 0.2371, 0.2057, 0.18974, 0.17928, 0.17157, 0.16, 0.15107, 0.13477],
  O: [0.294, 0.25288, 0.21377, 0.19455, 0.18256, 0.17398, 0.16134, 0.15199, 0.13523],
  Na: [0.377, 0.3009, 0.23437, 0.20415, 0.18667, 0.1749, 0.15933, 0.14869, 0.13084],
  Mg: [0.4202, 0.3302, 0.252, 0.21701, 0.19684, 0.18352, 0.16615, 0.15457, 0.13562],
  P: [0.5057, 0.3848, 0.2787, 0.2325, 0.20656, 0.18973, 0.16872, 0.15533, 0.13473],
  S: [0.5555, 0.4193, 0.2991, 0.24694, 0.21789, 0.19917, 0.176, 0.16145, 0.13942],
  Cl: [0.5677, 0.4261, 0.2994, 0.2446, 0.21452, 0.19522, 0.17132, 0.15664, 0.13464],
  K: [0.6408, 0.4787, 0.3283, 0.2634, 0.22794, 0.2056, 0.17839, 0.16184, 0.13789],
  Ca: [0.6877, 0.5145, 0.3498, 0.2783, 0.2395, 0.21508, 0.18552, 0.16783, 0.14232],
};

const BONE: Mixture = { H: 0.034, C: 0.155, N: 0.042, O: 0.435, Na: 0.001, Mg: 0.002, P: 0.103, S: 0.003, Ca: 0.225 };
const FLESH: Mixture = { H: 0.102, C: 0.143, N: 0.034, O: 0.708, Na: 0.002, P: 0.003, S: 0.003, Cl: 0.002, K: 0.003 };
/** The bone whose calcium is oxygen, gram for gram. */
const SWAPPED: Mixture = { ...BONE, O: 0.435 + 0.225, Ca: 0 };
const BONE_G_CM3 = 1.92;
const FLESH_G_CM3 = 1.06;

/** The two atoms compared: atomic number and relative atomic mass. */
const CALCIUM = [20, 40.078] as const;
const OXYGEN = [8, 15.999] as const;

/** The film: columns and rows of pixels, the limb's columns, each bar's middle, half its width and its wider ends. */
export const COLS = 48;
export const ROWS = 28;
const LIMB_COLS = [4, 44] as const;
export const MIDDLES = [14, 33] as const;
const HALF = 3;
const KNOB = 2;
const KNOB_ROWS = 5;
const FEW = 30;

/** The engine's `Setup`. */
export interface Setup {
  energy_kev: number;
  limb_cm: number;
  rays: number;
  seed: number;
}

/** The engine's `Part`: an element of the bone, or all the others together. */
interface Part {
  name: "Ca" | "P" | "O" | "rest";
  weight: number;
  stopped: number;
}

/** The engine's `Figures`. */
export interface XrayvisionFigures {
  atom_ratio: number;
  power: number;
  bone_stops: number;
  flesh_stops: number;
  bone_swallowed: number;
  flesh_swallowed: number;
  beside: number;
  behind: number;
  behind_swapped: number;
  missing: number;
  missing_swapped: number;
  clarity: number;
  clarity_swapped: number;
  best_kev: number;
  parts: readonly Part[];
}

function within(name: string, value: number, [lowest, highest]: readonly [number, number]): void {
  if (!(value >= lowest && value <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  within("energy_kev", s.energy_kev, ENERGIES_KEV);
  within("limb_cm", s.limb_cm, LIMBS_CM);
  if (!Number.isInteger(s.rays) || !Number.isInteger(s.seed)) throw new Error("rays and seed must be whole numbers");
  within("rays", s.rays, RAYS);
  within("seed", s.seed, [0, MOST_SEED]);
}

/** The value at an energy, on the straight line between two rows with both scales logarithmic. */
function between(values: Values, energyKev: number): number {
  const i = ROWS_KEV.findIndex((row, k) => k > 0 && energyKev <= row);
  const share = Math.log(energyKev / ROWS_KEV[i - 1]) / Math.log(ROWS_KEV[i] / ROWS_KEV[i - 1]);
  return values[i - 1] * Math.exp(share * Math.log(values[i] / values[i - 1]));
}

/** What a gram of a mixture swallows and what it throws aside, cm²/g: the sum over its elements by weight. */
function perG(mixture: Mixture, energyKev: number): readonly [number, number] {
  let swallowed = 0;
  let thrown = 0;
  for (const [name, share] of Object.entries(mixture) as [Atom, number][]) {
    swallowed += share * between(SWALLOWED[name], energyKev);
    thrown += share * between(THROWN[name], energyKev);
  }
  return [swallowed, thrown];
}

const sum = ([a, b]: readonly [number, number]) => a + b;
const perCm = (mixture: Mixture, density: number, energyKev: number) => density * sum(perG(mixture, energyKev));

/** The share of the rays missing behind the bone and behind the bone without calcium, beside the flesh. */
export function missing(energyKev: number): readonly [number, number] {
  const flesh = perCm(FLESH, FLESH_G_CM3, energyKev);
  const lost = (m: Mixture) => 1 - Math.exp((flesh - perCm(m, BONE_G_CM3, energyKev)) * BONE_CM);
  return [lost(BONE), lost(SWAPPED)];
}

/** How far two pixels' counts stand apart, in scatters of their difference. */
const clarityOf = (beside: number, behind: number) => (beside - behind) / Math.sqrt(beside + behind);

/** The whole energy where the bone stands out most from its grain, for the same number of rays sent in. */
function bestKev(limbCm: number): number {
  let best: number = ENERGIES_KEV[0];
  let most = -Infinity;
  for (let energy: number = ENERGIES_KEV[0]; energy <= ENERGIES_KEV[1]; energy++) {
    const beside = Math.exp(-perCm(FLESH, FLESH_G_CM3, energy) * limbCm);
    const clear = clarityOf(beside, beside * (1 - missing(energy)[0]));
    if (clear > most) [best, most] = [energy, clear];
  }
  return best;
}

/** Who stops the rays in bone: calcium, phosphorus, oxygen and the rest. */
function partsAt(energyKev: number): readonly Part[] {
  const whole = sum(perG(BONE, energyKev));
  const named = (["Ca", "P", "O"] as const).map((name): Part => {
    const weight = BONE[name] ?? 0;
    return { name, weight, stopped: (weight * sum(perG({ [name]: 1 }, energyKev))) / whole };
  });
  const rest = (pick: (part: Part) => number) => 1 - named.reduce((all, part) => all + pick(part), 0);
  return [...named, { name: "rest", weight: rest((p) => p.weight), stopped: rest((p) => p.stopped) }];
}

/** What the page says of a setup. */
export function figures(s: Setup): XrayvisionFigures {
  checkSetup(s);
  const e = s.energy_kev;
  const ratio = (between(SWALLOWED.Ca, e) * CALCIUM[1]) / (between(SWALLOWED.O, e) * OXYGEN[1]);
  const bone = perG(BONE, e);
  const flesh = perG(FLESH, e);
  const beside = s.rays * Math.exp(-FLESH_G_CM3 * sum(flesh) * s.limb_cm);
  const [lost, lostSwapped] = missing(e);
  const behind = beside * (1 - lost);
  const behindSwapped = beside * (1 - lostSwapped);
  return {
    atom_ratio: ratio,
    power: Math.log(ratio) / Math.log(CALCIUM[0] / OXYGEN[0]),
    bone_stops: 1 - Math.exp(-BONE_G_CM3 * sum(bone)),
    flesh_stops: 1 - Math.exp(-FLESH_G_CM3 * sum(flesh)),
    bone_swallowed: bone[0] / sum(bone),
    flesh_swallowed: flesh[0] / sum(flesh),
    beside,
    behind,
    behind_swapped: behindSwapped,
    missing: lost,
    missing_swapped: lostSwapped,
    clarity: clarityOf(beside, behind),
    clarity_swapped: clarityOf(beside, behindSwapped),
    best_kev: bestKev(s.limb_cm),
    parts: partsAt(e),
  };
}

/** The mean count of a pixel: open air beside the limb, flesh, or one of the bars, wider at its ends. */
function meanAt(s: Setup, shown: XrayvisionFigures, col: number, row: number): number {
  if (col < LIMB_COLS[0] || col >= LIMB_COLS[1]) return s.rays;
  const half = HALF + (Math.min(row, ROWS - 1 - row) < KNOB_ROWS ? KNOB : 0);
  if (Math.abs(col - MIDDLES[0]) <= half) return shown.behind;
  if (Math.abs(col - MIDDLES[1]) <= half) return shown.behind_swapped;
  return shown.beside;
}

/** Mulberry32 from `seed`: the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** One pixel's count: Poisson's chances added up until they pass a draw, or for many rays a point of the bell curve. */
function countOf(mean: number, draw: () => number): number {
  if (mean > FEW) {
    const far = Math.sqrt(-2 * Math.log(1 - draw()));
    return Math.max(0, Math.floor(mean + Math.sqrt(mean) * far * Math.cos(2 * Math.PI * draw()) + 0.5));
  }
  const u = draw();
  let count = 0;
  let chance = Math.exp(-mean);
  let below = chance;
  while (u >= below && count < 200) {
    count += 1;
    chance *= mean / count;
    below += chance;
  }
  return count;
}

/** The rays counted in each pixel of the film, row by row, for the setup `shown` belongs to. */
export function picture(s: Setup, shown: XrayvisionFigures): number[] {
  const draw = mulberry(s.seed);
  return Array.from({ length: ROWS * COLS }, (_, i) => countOf(meanAt(s, shown, i % COLS, Math.floor(i / COLS)), draw));
}

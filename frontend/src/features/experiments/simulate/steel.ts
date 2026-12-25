/**
 * Hard by quenching, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/steel_hardening.py` — the series for a cooling
 * plate, the sum that says how much of the steel had time to become pearlite, what is
 * left for martensite, and the hardness of the mixture — held to it by `simulate.test.ts`.
 *
 * Why here: a slider asks for a whole new cooling, and the film shows every moment of it.
 * A change to the model is made in Python first.
 */

export const CARBON = 0.76;
export const MANGANESE = 0.6;
const SILICON = 0.2;
const GRAIN = 6;
export const EUTECTOID_C = 727;
export const MARTENSITE_C = 539 - 423 * CARBON - 30.4 * MANGANESE;
const MARBURGER = 0.011;
const FACTOR = Math.exp(-4.25 + 4.12 * CARBON + 4.36 * MANGANESE + 0.44 * SILICON);
const ACTIVATION_K = 13_840;

export const START_C = 875;
export const BATH_C = 20;
const CONDUCTIVITY = 27.3;
const CAPACITY = 7850 * 650;
const TRANSFER = { air: 70, oil: 1100, water: 5000 } as const;
const FURNACE_K_S = 1 / 60;
export const MEDIA = ["furnace", "air", "oil", "water"] as const;
export const LEAST_MM = 1;
export const MOST_MM = 40;
const READ_C = 720;

const HARD_HV = 799;
const FURNACE_HV = 212;
const AIR_HV = 322;
const MOST_HV = 400;
const AIR_K_S = 1.9;

const MODES = 30;
export const LAYERS = 12;
export const STEPS = 280;
const DECADES = 3.5;
export const FIRST = 0.01;
const TABLE = 720;

export type Medium = (typeof MEDIA)[number];

/** The engine's `Blade`. */
export interface Blade {
  medium: Medium;
  thickness_mm: number;
}

/** The engine's `History`: the middle first, the face last. */
export interface History {
  times: number[];
  temps: number[][];
  sums: number[][];
}

/** The engine's `SteelFigures`. */
export interface SteelFigures {
  middle_k_s: number;
  critical_k_s: number;
  half_k_s: number;
  pearlite: number[];
  hrc: number[];
  hard_mm: number;
  left: number;
}

/** The engine's bounds, refused in its words. */
function checkBlade(blade: Blade): void {
  if (!MEDIA.includes(blade.medium)) throw new Error("a blade cools in the furnace, in air, in oil or in water");
  const mm = blade.thickness_mm;
  if (!(Number.isFinite(mm) && LEAST_MM <= mm && mm <= MOST_MM)) throw new Error("a blade is 1 to 40 mm thick");
}

// ── the cooling ──────────────────────────────────────────────────────────────

/** A blade's series: its `μ_n` and `C_n`, and `a/l²`; none in the furnace. */
interface Series {
  modes: (readonly [number, number])[];
  pace: number;
}

function seriesOf(blade: Blade): Series | null {
  if (blade.medium === "furnace") return null;
  const half = blade.thickness_mm / 2000;
  const biot = (TRANSFER[blade.medium] * half) / CONDUCTIVITY;
  const modes = Array.from({ length: MODES }, (_, n) => {
    let low = n * Math.PI;
    let high = (n + 0.5) * Math.PI;
    let mu = low;
    for (let k = 0; k < 60; k++) {
      mu = (low + high) / 2;
      if (mu * Math.tan(mu) < biot) low = mu;
      else high = mu;
    }
    return [mu, (4 * Math.sin(mu)) / (2 * mu + Math.sin(2 * mu))] as const;
  });
  return { modes, pace: CONDUCTIVITY / CAPACITY / half ** 2 };
}

/** The temperature `t` seconds after the start, `depth` from naught (the middle) to one (the face). */
function tempC(series: Series | null, depth: number, t: number): number {
  if (series === null) return Math.max(BATH_C, START_C - FURNACE_K_S * t);
  if (t === 0) return START_C;
  let left = 0;
  for (const [mu, c] of series.modes) left += c * Math.cos(mu * depth) * Math.exp(-mu * mu * series.pace * t);
  return BATH_C + (START_C - BATH_C) * left;
}

/** When the middle has cooled to `to`. */
function middleAtS(series: Series | null, to: number): number {
  if (series === null) return (START_C - to) / FURNACE_K_S;
  let low = 0;
  let high = 1;
  while (tempC(series, 0, high) > to) high *= 2;
  let t = low;
  for (let k = 0; k < 60; k++) {
    t = (low + high) / 2;
    if (tempC(series, 0, t) > to) low = t;
    else high = t;
  }
  return t;
}

/** How fast the middle cools as it passes 720 °C, K/s. */
function middleRate(series: Series | null): number {
  if (series === null) return FURNACE_K_S;
  const t = middleAtS(series, READ_C);
  let sum = 0;
  for (const [mu, c] of series.modes) sum += c * mu * mu * series.pace * Math.exp(-mu * mu * series.pace * t);
  return (START_C - BATH_C) * sum;
}

// ── the race ─────────────────────────────────────────────────────────────────

/** `1/τ₁`: how fast austenite turns to pearlite at `at` °C, 1/s; naught from 727 °C up. */
function rateS(at: number): number {
  if (at >= EUTECTOID_C) return 0;
  return (2 ** (0.32 * GRAIN) * (EUTECTOID_C - at) ** 3 * Math.exp(-ACTIVATION_K / (at + 273.15))) / FACTOR;
}

/** `S(X)` at `X = (1 − cos θ)/2`, θ in TABLE equal steps to π. */
const SIGMOID: readonly number[] = (() => {
  const step = Math.PI / TABLE;
  const table = [0];
  let total = 0;
  for (let k = 0; k < TABLE; k++) {
    const angle = (k + 0.5) * step;
    const x = (1 - Math.cos(angle)) / 2;
    total += ((Math.sin(angle) / 2) * step) / (x ** (0.4 * (1 - x)) * (1 - x) ** (0.4 * x));
    table.push(total);
  }
  return table;
})();

/** `S(X)`, between the table's points along θ. */
function sigmoid(share: number): number {
  const at = (Math.acos(1 - 2 * share) / Math.PI) * TABLE;
  const k = Math.min(TABLE - 1, Math.floor(at));
  return SIGMOID[k] + (SIGMOID[k + 1] - SIGMOID[k]) * (at - k);
}

/** The share that is pearlite once the sum `∫ dt/τ₁` has come to `total`; naught before the first per cent. */
export function pearliteShare(total: number): number {
  if (total < sigmoid(FIRST)) return 0;
  if (total >= SIGMOID[TABLE]) return 1;
  let low = 0;
  let high = TABLE;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (SIGMOID[middle] <= total) low = middle;
    else high = middle;
  }
  const angle = ((low + (total - SIGMOID[low]) / (SIGMOID[high] - SIGMOID[low])) * Math.PI) / TABLE;
  return (1 - Math.cos(angle)) / 2;
}

/** `τ(X, T)`: how long steel held at `at` °C takes to become pearlite to `share`, s. */
export function heldS(share: number, at: number): number {
  return sigmoid(share) / rateS(at);
}

/** The even cooling, K/s, that leaves just `share` pearlite. */
function criticalRate(share: number): number {
  const low = 200;
  const steps = 527;
  let whole = (rateS(low) + rateS(low + steps)) / 2;
  for (let k = 1; k < steps; k++) whole += rateS(low + k);
  return whole / sigmoid(share);
}

/** What of the steel is martensite at `at` °C: of the austenite the pearlite left. */
export function martensiteShare(pearlite: number, at: number): number {
  return at >= MARTENSITE_C ? 0 : (1 - pearlite) * (1 - Math.exp(-MARBURGER * (MARTENSITE_C - at)));
}

// ── the hardness ─────────────────────────────────────────────────────────────

/** Rockwell C of a mixture whose pearlite formed while the middle passed 720 °C at `rate` K/s. */
function hardnessHrc(pearlite: number, rate: number): number {
  const steep = Math.log10(rate / FURNACE_K_S) / Math.log10(AIR_K_S / FURNACE_K_S);
  const soft = Math.min(MOST_HV, FURNACE_HV + (AIR_HV - FURNACE_HV) * steep);
  const hv = pearlite * soft + (1 - pearlite) * HARD_HV;
  return 31.49 + 7.96683e-2 * hv - 3.55432e-5 * hv * hv - 6.72816e3 / hv;
}

// ── a whole cooling ──────────────────────────────────────────────────────────

/** How the blade cools, `layers` steps from the middle to the face; with none, the middle alone. */
export function history(blade: Blade, layers = LAYERS): History {
  checkBlade(blade);
  const series = seriesOf(blade);
  const end = middleAtS(series, BATH_C + 1);
  const times = Array.from({ length: STEPS + 1 }, (_, k) => end * 10 ** (-DECADES * (1 - k / STEPS)));
  const temps: number[][] = [];
  const sums: number[][] = [];
  for (let j = 0; j <= layers; j++) {
    const layer = times.map((t) => tempC(series, layers > 0 ? j / layers : 0, t));
    const added = [0];
    for (let k = 1; k <= STEPS; k++)
      added.push(added[k - 1] + ((rateS(layer[k - 1]) + rateS(layer[k])) / 2) * (times[k] - times[k - 1]));
    temps.push(layer);
    sums.push(added);
  }
  return { times, temps, sums };
}

/** The share of the way from the face to the middle that is less than half pearlite. */
function hardDepth(pearlite: readonly number[]): number {
  if (pearlite[LAYERS] >= 0.5) return 0;
  for (let j = LAYERS - 1; j >= 0; j--)
    if (pearlite[j] >= 0.5)
      return (LAYERS - 1 - j + (0.5 - pearlite[j + 1]) / (pearlite[j] - pearlite[j + 1])) / LAYERS;
  return 1;
}

/** The page's numbers for the cold blade, from its `history`. */
export function figures(blade: Blade, whole: History = history(blade)): SteelFigures {
  const rate = middleRate(seriesOf(blade));
  const pearlite = whole.sums.map((layer) => pearliteShare(layer[STEPS]));
  const face = pearlite[LAYERS];
  return {
    middle_k_s: rate,
    critical_k_s: criticalRate(FIRST),
    half_k_s: criticalRate(0.5),
    pearlite,
    hrc: pearlite.map((p) => hardnessHrc(p, rate)),
    hard_mm: (blade.thickness_mm / 2) * hardDepth(pearlite),
    left: 1 - face - martensiteShare(face, BATH_C),
  };
}

/** The hardness in the middle of a blade so thick. */
export function middleHrc(medium: Medium, thicknessMm: number): number {
  const blade: Blade = { medium, thickness_mm: thicknessMm };
  return hardnessHrc(pearliteShare(history(blade, 0).sums[0][STEPS]), middleRate(seriesOf(blade)));
}

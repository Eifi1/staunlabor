/**
 * The hob that stays cold, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/induction_cooker.py` — how deep the
 * current goes in the pan's bottom, what a square of it resists, the current at
 * a place in it, the resistance the pan adds to the coil (Acero's integral over
 * the coil's turns), and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader changes the pan, lifts it and turns the hob up, and the
 * drawing and both charts follow at once. Python's complex numbers are written
 * out as pairs. Closed forms and one integral, no time loop; the coil's shape is
 * worked out once. Not ported: the page's start, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */
import { besselJ1 } from "./bucket";

export const MU_0 = 4e-7 * Math.PI;

export type Metal = "steel" | "magnetic" | "stainless" | "aluminium" | "copper";
/** The metals: resistivity in Ω·m and relative permeability. */
export const METALS: Record<Metal, readonly [number, number]> = {
  steel: [0.23e-6, 200.0],
  magnetic: [0.622e-6, 200.0],
  stainless: [0.74e-6, 1.0],
  aluminium: [0.0285e-6, 1.0],
  copper: [0.0173e-6, 1.0],
};

export const TURNS = 25;
export const INNER_M = 0.025;
export const OUTER_M = 0.075;
export const STRANDS = 30;
export const STRAND_M = 0.2e-3;
export const WIRE_S_M = 5.8e7;
export const MOST_A = 30.0;
export const LAST_PER_M = 2000.0;
export const STEPS = 200;
export const WATER_KG = 1.0;
export const WATER_J_KG_K = 4184.0;
export const COLD_C = 20.0;
export const BOIL_C = 100.0;

/** The engine's `Setup`: the bottom's metal and thickness, its height over the coil, the frequency, the power asked. */
export interface Setup {
  metal: Metal;
  thickness_mm: number;
  gap_mm: number;
  khz: number;
  asked_w: number;
}

/** The engine's `InductionhobFigures`. */
export interface InductionhobFigures {
  skin_mm: number;
  sheet_mohm: number;
  pan_ohm: number;
  coil_a: number;
  limited: boolean;
  pan_w: number;
  coil_w: number;
  share: number;
  boil_s: number;
  far_share: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(METALS, s.metal)) throw new Error(`no metal '${s.metal}'`);
  if (!(s.thickness_mm >= 0.001 && s.thickness_mm <= 20)) throw new Error("the bottom is 0.001 to 20 mm thick");
  if (!(s.gap_mm >= 4 && s.gap_mm <= 100)) throw new Error("the pan is 4 to 100 mm above the coil");
  if (!(s.khz >= 10 && s.khz <= 200)) throw new Error("the coil runs at 10 to 200 kHz");
  if (!(s.asked_w >= 50 && s.asked_w <= 5000)) throw new Error("the hob is asked for 50 to 5000 W");
}

// ── complex numbers, as pairs ──────────────────────────────────────────────

type Complex = readonly [number, number];
const times = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
const over = ([a, b]: Complex, [c, d]: Complex): Complex => {
  const n = c * c + d * d;
  return [(a * c + b * d) / n, (b * c - a * d) / n];
};
const exp = ([a, b]: Complex): Complex => [Math.exp(a) * Math.cos(b), Math.exp(a) * Math.sin(b)];
/** The root of a number whose two parts are naught or more. */
const root = ([a, b]: Complex): Complex => {
  const x = Math.sqrt((Math.hypot(a, b) + a) / 2);
  return [x, b / (2 * x)];
};

// ── the model ──────────────────────────────────────────────────────────────

function skinM(s: Setup): number {
  const [rho, muR] = METALS[s.metal];
  return Math.sqrt((2 * rho) / (2 * Math.PI * s.khz * 1000 * MU_0 * muR));
}

function sheetOhm(s: Setup): number {
  const g = 1 / skinM(s);
  const x = (-2 * g * s.thickness_mm) / 1000;
  const back = exp([x, x]);
  const [re] = over(times([g, g], [1 + back[0], back[1]]), [1 - back[0], -back[1]]);
  return METALS[s.metal][0] * re;
}

export function currentShare(s: Setup, share: number): number {
  if (!(share >= 0 && share <= 1)) throw new Error("a place in the bottom is between its two faces");
  const x = s.thickness_mm / 1000 / skinM(s);
  const near = exp([-x * share, -x * share]);
  const far = exp([-x * (2 - share), -x * (2 - share)]);
  const back = exp([-2 * x, -2 * x]);
  return Math.hypot(near[0] + far[0], near[1] + far[1]) / Math.hypot(1 + back[0], back[1]);
}

function coilOhm(): number {
  const length = TURNS * Math.PI * (INNER_M + OUTER_M);
  return length / (STRANDS * WIRE_S_M * Math.PI * (STRAND_M / 2) ** 2);
}

const betaAt = (k: number) => LAST_PER_M * ((k + 0.5) / STEPS) ** 2;

let shape: readonly number[] | null = null;
/** The engine's `coil_shape`: `[Σ aᵢ·J₁(aᵢβ)]²` at every step, worked out once. */
function coilShape(): readonly number[] {
  shape ??= Array.from({ length: STEPS }, (_, k) => {
    let sum = 0;
    for (let i = 0; i < TURNS; i++) {
      const a = INNER_M + ((OUTER_M - INNER_M) * i) / (TURNS - 1);
      sum += a * besselJ1(a * betaAt(k));
    }
    return sum ** 2;
  });
  return shape;
}

export function panOhm(s: Setup): number {
  const [rho, muR] = METALS[s.metal];
  const omega = 2 * Math.PI * s.khz * 1000;
  const rings = coilShape();
  let total = 0;
  for (let k = 0; k < STEPS; k++) {
    const beta = betaAt(k);
    const eta = root([beta * beta, (omega * MU_0 * muR) / rho]);
    const phi = over([beta * muR - eta[0], -eta[1]], [beta * muR + eta[0], eta[1]]);
    const back = exp([(-2 * eta[0] * s.thickness_mm) / 1000, (-2 * eta[1] * s.thickness_mm) / 1000]);
    const again = times(times(phi, phi), back);
    const seen = over(times(phi, [1 - back[0], -back[1]]), [1 - again[0], -again[1]]);
    total -= seen[1] * Math.exp((-2 * beta * s.gap_mm) / 1000) * rings[k] * 2 * Math.sqrt(beta * LAST_PER_M);
  }
  return (omega * MU_0 * Math.PI * total) / STEPS;
}

export function figures(s: Setup): InductionhobFigures {
  checkSetup(s);
  const pan = panOhm(s);
  const coil = coilOhm();
  const wanted = Math.sqrt(s.asked_w / pan);
  const amps = Math.min(MOST_A, wanted);
  const heat = amps * amps * pan;
  return {
    skin_mm: skinM(s) * 1000,
    sheet_mohm: sheetOhm(s) * 1000,
    pan_ohm: pan,
    coil_a: amps,
    limited: wanted > MOST_A,
    pan_w: heat,
    coil_w: amps * amps * coil,
    share: pan / (pan + coil),
    boil_s: (WATER_KG * WATER_J_KG_K * (BOIL_C - COLD_C)) / heat,
    far_share: currentShare(s, 1),
  };
}

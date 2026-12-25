/**
 * Together they melt sooner, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/eutectic_alloy.py` — the melt and the
 * crystals that last side by side from the Gibbs energies of NIST's database, the
 * lever rule, the cooling crucible with its halt, and the simplest estimate from the
 * two pure metals — held to it by `simulate.test.ts`.
 *
 * Why here: the alloy and the clock are set by hand and the drawing follows. A
 * cooling curve takes a few thousandths of a second, so the last one is kept
 * for the frames in between. A change to the model is made in Python first.
 */

type Phase = "melt" | "lead" | "tin";
export type Metal = "lead" | "tin";
type Terms = readonly [number, number, number, readonly (readonly [number, number])[]];
type Pair = readonly [Terms, Terms];

export const LEAD_K = 600.61;
export const TIN_K = 505.08;
export const START_C = 350.0;
export const END_C = 100.0;
export const LEAD_FREE_C = 217.2;
export const ZERO_K = 273.15;

const GAS = 8.31451;
const LEAD_G = 207.2;
const TIN_G = 118.69;
const ALLOY_G = 100.0;
const ROOM_C = 25.0;
const LOSS_W_K = 0.1;

const LEAD_SOLID: Pair = [
  [
    -7650.085,
    101.700244,
    -24.5242231,
    [
      [-0.00365895, 2],
      [-2.4395e-7, 3],
    ],
  ],
  [
    -10531.095,
    154.243182,
    -32.4913959,
    [
      [0.00154613, 2],
      [8.054e25, -9],
    ],
  ],
];
const TIN_SOLID: Pair = [
  [
    -5855.135,
    65.443315,
    -15.961,
    [
      [-0.0188702, 2],
      [3.121167e-6, 3],
      [-61960.0, -1],
    ],
  ],
  [
    2524.724,
    4.005269,
    -8.2590486,
    [
      [-0.016814429, 2],
      [2.623131e-6, 3],
      [-1081244.0, -1],
      [-1.2307e25, -9],
    ],
  ],
];
const LEAD_MELT: Pair = [
  [4672.123, -7.750683, 0.0, [[-6.019e-19, 7]]],
  [4853.138, -8.067136, 0.0, [[-8.054e25, -9]]],
];
const TIN_MELT: Pair = [
  [7103.092, -14.087767, 0.0, [[1.47031e-18, 7]]],
  [6971.587, -13.814382, 0.0, [[1.2307e25, -9]]],
];
const TIN_IN_LEAD = [5510.0, -8.46] as const;
const LEAD_IN_TIN = [489.0, 3.52] as const;
type Line = readonly [number, number];
const MIXING: Record<Phase, readonly [Line, Line]> = {
  melt: [
    [5368.0, 0.93414],
    [97.8, 0.09354],
  ],
  lead: [
    [4758.8, 2.4719],
    [2293.4, -4.9197],
  ],
  tin: [
    [19693.75, -15.89485],
    [0.0, 0.0],
  ],
};
const NEWTON = 60;
const HALVINGS = 60;

/** `melt` all liquid, `paste` crystals in the melt as it cools, `halt` the temperature stands, `solid`. */
type Stage = "melt" | "paste" | "halt" | "solid";

/** The engine's `Alloy`: the tin, % by weight, and the time since the pouring, s. */
export interface Alloy {
  tin: number;
  seconds: number;
}

/** The engine's `Eutectic`. */
interface Eutectic {
  celsius: number;
  melt_tin: number;
  lead_tin: number;
  tin_tin: number;
}

/** The engine's `Curve`. */
interface Curve {
  seconds: number[];
  celsius: number[];
  halt_from_s: number;
  halt_to_s: number;
  halt_melt: number;
}

/** The engine's `SolderFigures`. */
export interface SolderFigures {
  stage: Stage;
  celsius: number;
  melt_g: number;
  crystals_g: number;
  halted_g: number;
  first: Metal | null;
  melt_tin: number | null;
  crystal_tin: number | null;
  begins_c: number;
  ends_c: number;
  halt_s: number;
  end_s: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

function checkTin(tin: number): void {
  if (!within(tin, 0, 100)) throw new Error("the alloy holds 0 to 100 % of tin");
}

const termsAt = (rows: Pair, change: number, kelvin: number) => (kelvin <= change ? rows[0] : rows[1]);

function gibbs([a, b, c, powers]: Terms, kelvin: number): number {
  return a + b * kelvin + c * kelvin * Math.log(kelvin) + powers.reduce((sum, [k, n]) => sum + k * kelvin ** n, 0);
}

/** `G − T·dG/dT` of the same terms, J/mol. */
function enthalpy([a, , c, powers]: Terms, kelvin: number): number {
  return a - c * kelvin + powers.reduce((sum, [k, n]) => sum + (1 - n) * k * kelvin ** n, 0);
}

/** The pure metals' Gibbs energy in a phase over their own crystals', lead and tin, J/mol. */
function overSolid(phase: Phase, kelvin: number): Line {
  if (phase === "melt") {
    return [gibbs(termsAt(LEAD_MELT, LEAD_K, kelvin), kelvin), gibbs(termsAt(TIN_MELT, TIN_K, kelvin), kelvin)];
  }
  if (phase === "lead") return [0, TIN_IN_LEAD[0] + TIN_IN_LEAD[1] * kelvin];
  return [LEAD_IN_TIN[0] + LEAD_IN_TIN[1] * kelvin, 0];
}

/** The chemical potentials of lead and tin in a phase and the curvature of the Gibbs energy, J/mol. */
function potentials(phase: Phase, x: number, kelvin: number): readonly [number, number, number] {
  const [[a0, b0], [a1, b1]] = MIXING[phase];
  const l0 = a0 + b0 * kelvin;
  const l1 = a1 + b1 * kelvin;
  const [lead, tin] = overSolid(phase, kelvin);
  const excess = x * (1 - x) * (l0 + l1 * (1 - 2 * x));
  const slope = l0 * (1 - 2 * x) + l1 * (1 - 6 * x + 6 * x * x);
  return [
    lead + GAS * kelvin * Math.log(1 - x) + excess - x * slope,
    tin + GAS * kelvin * Math.log(x) + excess + (1 - x) * slope,
    (GAS * kelvin) / (x * (1 - x)) - 2 * l0 + l1 * (12 * x - 6),
  ];
}

const byWeight = (x: number) => (100 * x * TIN_G) / (x * TIN_G + (1 - x) * LEAD_G);
const byAtoms = (tin: number) => tin / TIN_G / (tin / TIN_G + (100 - tin) / LEAD_G);
/** No further than half way to a pure metal at a time. */
const kept = (old: number, next: number) => Math.min(Math.max(next, old / 2), (1 + old) / 2);

/** The tin in the melt and in the crystals that last beside it, % by weight, by Newton's method. */
export function sideBySide(crystals: Metal, kelvin: number): readonly [number, number] {
  let x = crystals === "lead" ? (LEAD_K - kelvin) / 200 : 1 - (TIN_K - kelvin) / 200;
  let z = crystals === "lead" ? (LEAD_K - kelvin) / 560 : 1 - (TIN_K - kelvin) / 5000;
  for (let i = 0; i < NEWTON; i++) {
    const [leadM, tinM, bendM] = potentials("melt", x, kelvin);
    const [leadC, tinC, bendC] = potentials(crystals, z, kelvin);
    const offLead = leadM - leadC;
    const offTin = tinM - tinC;
    const dx = ((1 - z) * offLead + z * offTin) / (bendM * (x - z));
    const dz = ((1 - x) * offLead + x * offTin) / (bendC * (x - z));
    const nx = kept(x, x + dx);
    const nz = kept(z, z + dz);
    const moved = Math.abs(nx - x) + Math.abs(nz - z);
    x = nx;
    z = nz;
    if (moved < 1e-14) break;
  }
  return [byWeight(x), byWeight(z)];
}

function findEutectic(): Eutectic {
  let low = 450;
  let high = 500;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (sideBySide("lead", middle)[0] > sideBySide("tin", middle)[0]) low = middle;
    else high = middle;
  }
  const [melt, lead] = sideBySide("lead", high);
  return { celsius: high - ZERO_K, melt_tin: melt, lead_tin: lead, tin_tin: sideBySide("tin", high)[1] };
}

/** Where melt, lead's and tin's crystals last side by side. */
export const EUTECTIC: Eutectic = findEutectic();

const crystalsOf = (tin: number): Metal => (tin < EUTECTIC.melt_tin ? "lead" : "tin");

/** The temperature at which the melt (or the crystals beside it) holds `tin`, °C, by halving. */
function lineC(tin: number, ofMelt: boolean): number {
  const crystals = crystalsOf(tin);
  let low = EUTECTIC.celsius + ZERO_K;
  let high = crystals === "lead" ? LEAD_K : TIN_K;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    const [melt, solid] = sideBySide(crystals, middle);
    if ((ofMelt ? melt : solid) > tin === (crystals === "lead")) low = middle;
    else high = middle;
  }
  return high - ZERO_K;
}

const isPure = (tin: number) => tin === 0 || tin === 100;
/** Whether some of the alloy is still melt when it reaches the eutectic temperature. */
const halts = (tin: number) => tin > EUTECTIC.lead_tin && tin < EUTECTIC.tin_tin;

function findFreezing(tin: number): Line {
  if (isPure(tin)) {
    const pure = (tin === 0 ? LEAD_K : TIN_K) - ZERO_K;
    return [pure, pure];
  }
  const ends = tin >= EUTECTIC.lead_tin && tin <= EUTECTIC.tin_tin ? EUTECTIC.celsius : lineC(tin, false);
  return [lineC(tin, true), ends];
}

/** The heat a gram of a phase holds, J/g. */
function heatJG(phase: Phase, tin: number, kelvin: number): number {
  const x = byAtoms(tin);
  let lead = enthalpy(termsAt(LEAD_SOLID, LEAD_K, kelvin), kelvin);
  let own = enthalpy(termsAt(TIN_SOLID, TIN_K, kelvin), kelvin);
  if (phase === "melt") {
    lead += enthalpy(termsAt(LEAD_MELT, LEAD_K, kelvin), kelvin);
    own += enthalpy(termsAt(TIN_MELT, TIN_K, kelvin), kelvin);
  } else if (phase === "lead") own += TIN_IN_LEAD[0];
  else lead += LEAD_IN_TIN[0];
  const [[a0], [a1]] = MIXING[phase];
  const molar = (1 - x) * lead + x * own + x * (1 - x) * (a0 + a1 * (1 - 2 * x));
  return molar / (x * TIN_G + (1 - x) * LEAD_G);
}

interface Mix {
  melt: number;
  meltTin: number;
  crystalTin: number;
  heat: number;
}

/** The alloy at or above the temperature where the last melt freezes; the melt's share by the lever rule. */
function freezingMix(tin: number, celsius: number, begins: number): Mix {
  const kelvin = celsius + ZERO_K;
  if (celsius >= begins) return { melt: 1, meltTin: tin, crystalTin: tin, heat: heatJG("melt", tin, kelvin) };
  const crystals = crystalsOf(tin);
  const [meltTin, crystalTin] = sideBySide(crystals, kelvin);
  const melt = Math.min(1, Math.max(0, (tin - crystalTin) / (meltTin - crystalTin)));
  const heat = melt * heatJG("melt", meltTin, kelvin) + (1 - melt) * heatJG(crystals, crystalTin, kelvin);
  return { melt, meltTin, crystalTin, heat };
}

/** The heat of the alloy with nothing molten left, J/g. */
function solidHeat(tin: number, celsius: number): number {
  const kelvin = celsius + ZERO_K;
  if (!halts(tin)) return heatJG(crystalsOf(tin), tin, kelvin);
  const { lead_tin, tin_tin } = EUTECTIC;
  const lead = (tin_tin - tin) / (tin_tin - lead_tin);
  return lead * heatJG("lead", lead_tin, kelvin) + (1 - lead) * heatJG("tin", tin_tin, kelvin);
}

/** From one temperature down to another, a degree at a time. */
const steps = (high: number, low: number) => [
  ...Array.from({ length: Math.ceil(high - low) }, (_, i) => high - i),
  low,
];

function secondsFor([t1, h1]: Line, [t2, h2]: Line): number {
  if (t1 === t2) return (ALLOY_G * (h1 - h2)) / (LOSS_W_K * (t1 - ROOM_C));
  const capacity = (ALLOY_G * (h1 - h2)) / (t1 - t2);
  return (capacity / LOSS_W_K) * Math.log((t1 - ROOM_C) / (t2 - ROOM_C));
}

interface Cooling {
  begins: number;
  ends: number;
  curve: Curve;
}

function cool(tin: number): Cooling {
  const [begins, ends] = findFreezing(tin);
  const above = (t: number): Line => [t, freezingMix(tin, t, begins).heat];
  const path = steps(START_C, begins).map(above);
  if (begins > ends) path.push(...steps(begins, ends).slice(1).map(above));
  const row = path.length - 1;
  path.push(...steps(ends, END_C).map((t): Line => [t, solidHeat(tin, t)]));
  const seconds = [0];
  for (let i = 1; i < path.length; i++) seconds.push(seconds[i - 1] + secondsFor(path[i - 1], path[i]));
  const melt = isPure(tin) ? 1 : halts(tin) ? freezingMix(tin, ends, begins).melt : 0;
  const curve = {
    seconds,
    celsius: path.map(([t]) => t),
    halt_from_s: seconds[row],
    halt_to_s: melt > 0 ? seconds[row + 1] : seconds[row],
    halt_melt: melt,
  };
  return { begins, ends, curve };
}

/** The alloy last asked for: the frames of a run ask for the same one. */
let last: { tin: number; cooling: Cooling } | null = null;

function coolingOf(tin: number): Cooling {
  checkTin(tin);
  if (last?.tin !== tin) last = { tin, cooling: cool(tin) };
  return last.cooling;
}

/** The crucible from 350 to 100 °C, by its heat and what it loses to the room. */
export const curveOf = (tin: number): Curve => coolingOf(tin).curve;

function celsiusAt(c: Curve, seconds: number): number {
  for (let i = 1; i < c.seconds.length; i++) {
    if (seconds > c.seconds[i]) continue;
    const t0 = c.seconds[i - 1];
    const t1 = c.seconds[i];
    if (t1 === t0) return c.celsius[i];
    return c.celsius[i - 1] + ((c.celsius[i] - c.celsius[i - 1]) * (seconds - t0)) / (t1 - t0);
  }
  return c.celsius[c.celsius.length - 1];
}

interface Moment {
  stage: Stage;
  celsius: number;
  mix: Mix | null;
  melt: number;
}

function momentOf(tin: number, { begins, ends, curve: c }: Cooling, seconds: number): Moment {
  if (seconds < c.halt_from_s) {
    const celsius = celsiusAt(c, seconds);
    const mix = freezingMix(tin, celsius, begins);
    return { stage: celsius >= begins ? "melt" : "paste", celsius, mix, melt: mix.melt };
  }
  if (seconds < c.halt_to_s) {
    const melt = (c.halt_melt * (c.halt_to_s - seconds)) / (c.halt_to_s - c.halt_from_s);
    return { stage: "halt", celsius: ends, mix: freezingMix(tin, ends, begins), melt };
  }
  return { stage: "solid", celsius: celsiusAt(c, seconds), mix: null, melt: 0 };
}

/** The crucible at one moment of its cooling; after its end it stays at 100 °C. */
export function figures({ tin, seconds }: Alloy): SolderFigures {
  if (!within(seconds, 0, 3600)) throw new Error("the time is 0 to 3600 s");
  const cooling = coolingOf(tin);
  const { begins, ends, curve: c } = cooling;
  const end = c.seconds[c.seconds.length - 1];
  const { stage, celsius, mix, melt } = momentOf(tin, cooling, Math.min(seconds, end));
  const pure = isPure(tin);
  const falling = stage === "melt" || stage === "paste";
  const crystals = falling ? 1 - melt : 1 - c.halt_melt;
  return {
    stage,
    celsius,
    melt_g: ALLOY_G * melt,
    crystals_g: ALLOY_G * crystals,
    halted_g: falling ? 0 : ALLOY_G * (c.halt_melt - melt),
    first: pure ? null : crystalsOf(tin),
    melt_tin: mix ? mix.meltTin : null,
    crystal_tin: mix && stage !== "melt" && !pure ? mix.crystalTin : null,
    begins_c: begins,
    ends_c: ends,
    halt_s: c.halt_to_s - c.halt_from_s,
    end_s: end,
  };
}

/** Where the metal would begin to freeze, pure, out of a melt whose atoms mix without preference, °C. */
export function idealLineC(metal: Metal, tin: number): number {
  checkTin(tin);
  const x = byAtoms(tin);
  const [share, melts] = metal === "lead" ? [1 - x, LEAD_K] : [x, TIN_K];
  if (share <= 0) throw new Error("a metal that is not in the melt does not freeze out of it");
  const heat = metal === "lead" ? enthalpy(LEAD_MELT[0], LEAD_K) : enthalpy(TIN_MELT[0], TIN_K);
  return 1 / (1 / melts - (GAS * Math.log(share)) / heat) - ZERO_K;
}

/** Where the two lines of the simplest estimate cross: the tin, %, and the temperature, °C. */
export function idealMeeting(): Line {
  let low = 1;
  let high = 99;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (idealLineC("lead", middle) > idealLineC("tin", middle)) low = middle;
    else high = middle;
  }
  return [high, idealLineC("lead", high)];
}

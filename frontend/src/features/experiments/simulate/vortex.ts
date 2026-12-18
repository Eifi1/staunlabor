/**
 * The vortex street, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/vortex_street.py` — the liquids'
 * viscosity, the Reynolds number, the regime, the standing eddies' length,
 * Roshko's Strouhal number, the street (its rate, its rows' spacing and width,
 * its speed and each vortex's circulation), the vortices drawn at a phase and
 * the count between two phases — held to it by `simulate.test.ts`.
 *
 * Why here: the sliders answer at once and the street moves at the browser's
 * frames; every figure is a closed form. There is no route; a change to the
 * physics is made in Python first. Not ported: the page's start (the rod and
 * the stream), which the page takes from the defaults.
 */

/** Water at 20 °C, Pa·s and kg/m³; unrefined sunflower oil at 25 °C. */
export const WATER_PA_S = 1.0016e-3;
export const WATER_KG_M3 = 998.2;
export const OIL_PA_S = 0.04914;
export const OIL_KG_M3 = 918.8;
export type Liquid = "water" | "oil";
export const LIQUIDS: readonly Liquid[] = ["water", "oil"];

/** Where the stream first leaves the rod (Sen, Mittal & Biswas). */
export const SEPARATION_RE = 6.29;
/** The eddies' length in rod diameters at Re = 40 (Linnick & Fasel). */
export const EDDY_AT = 40.0;
export const EDDY_LENGTH_D = 2.28;
/** Where the eddies leave by turns. */
export const ONSET_RE = 47.0;
/** Roshko's two lines, `St = ROSHKO_ST·(1 − a/Re)`, and his ranges' ends. */
export const ROSHKO_ST = 0.212;
export const ROSHKO_STABLE = 21.2;
export const ROSHKO_IRREGULAR = 12.7;
export const STABLE_TOP_RE = 150.0;
export const IRREGULAR_RE = 300.0;
export const MOST_RE = 10_000.0;
/** The formula most often quoted (Wikipedia), `0.198·(1 − 19.7/Re)`, and where it starts. */
export const QUOTED_ST = 0.198;
export const QUOTED_A = 19.7;
export const QUOTED_FROM_RE = 250.0;
/** The street passes the rod at this share of the stream (Kim & Wu). */
export const STREET_SPEED = 0.81;
/** Kármán's stable spacing, `arcosh(√2)/π`. */
export const KARMAN_RATIO = Math.acosh(Math.sqrt(2)) / Math.PI;
/** The drawing's choice: where a vortex leaves, rod diameters behind its middle. */
export const FORMATION_D = 1.5;
/** The street counts as there at the onset itself, within this share. */
export const AT_ONSET = 1e-9;
/** The rod 1 mm to 10 cm across, the stream 1 mm/s to 1 m/s. */
export const LEAST_DIAMETER_M = 0.001;
export const MOST_DIAMETER_M = 0.1;
export const LEAST_SPEED_M_S = 0.001;
export const MOST_SPEED_M_S = 1.0;

export type Regime = "attached" | "eddies" | "stable" | "transition" | "irregular";

/** The engine's `Rod`. */
export interface Rod {
  diameter_m: number;
  speed_m_s: number;
  liquid: Liquid;
}

/** The engine's `Street`. */
export interface Street {
  strouhal: number;
  frequency_hz: number;
  period_s: number;
  wavelength_m: number;
  width_m: number;
  speed_m_s: number;
  lag_m_s: number;
  circulation_m2_s: number;
}

/** The engine's `VortexFigures`. */
export interface VortexFigures {
  reynolds: number;
  regime: Regime;
  eddy_length_d: number | null;
  onset_speed_m_s: number;
  street: Street | null;
}

/** A vortex drawn: its place in rod diameters, `y` up, and its turn (−1 clockwise). */
export type Vortex = [x: number, y: number, spin: number];

/** `ν = μ/ρ` of the liquid. */
export function viscosityM2S(liquid: Liquid): number {
  if (liquid === "water") return WATER_PA_S / WATER_KG_M3;
  if (liquid === "oil") return OIL_PA_S / OIL_KG_M3;
  throw new Error(`the liquid is one of ${LIQUIDS.join(", ")}`);
}

function checkDiameter(diameterM: number): void {
  if (!(LEAST_DIAMETER_M <= diameterM && diameterM <= MOST_DIAMETER_M))
    throw new Error("the rod is 1 mm to 10 cm across");
}

/** The engine's `Rod.__post_init__`: what no tank can be throws. */
export function checkRod(rod: Rod): Rod {
  checkDiameter(rod.diameter_m);
  if (!(LEAST_SPEED_M_S <= rod.speed_m_s && rod.speed_m_s <= MOST_SPEED_M_S)) {
    throw new Error("the stream runs at 1 mm/s to 1 m/s");
  }
  if ((rod.speed_m_s * rod.diameter_m) / viscosityM2S(rod.liquid) > MOST_RE) {
    throw new Error(`the Reynolds number stays at most ${MOST_RE}, where Roshko's measurements end`);
  }
  return rod;
}

/** `Re = U·D/ν`. */
export function reynolds(rod: Rod): number {
  return (rod.speed_m_s * rod.diameter_m) / viscosityM2S(rod.liquid);
}

function checkRe(re: number): void {
  if (!(Number.isFinite(re) && re > 0 && re <= MOST_RE)) {
    throw new Error(`the Reynolds number is more than naught and at most ${MOST_RE}`);
  }
}

/** Whether the eddies leave by turns: `Re ≥ 47`, within `AT_ONSET`. */
export function sheds(re: number): boolean {
  checkRe(re);
  return re >= ONSET_RE * (1 - AT_ONSET);
}

export function regime(re: number): Regime {
  checkRe(re);
  if (re < SEPARATION_RE) return "attached";
  if (!sheds(re)) return "eddies";
  if (re < STABLE_TOP_RE) return "stable";
  return re < IRREGULAR_RE ? "transition" : "irregular";
}

const roshko = (a: number, re: number) => ROSHKO_ST * (1 - a / re);

/** `St = f·D/U` by Roshko's two lines, joined straight between 150 and 300; `null` while nothing is shed. */
export function strouhal(re: number): number | null {
  if (!sheds(re)) return null;
  if (re < STABLE_TOP_RE) return roshko(ROSHKO_STABLE, re);
  if (re < IRREGULAR_RE) {
    const low = roshko(ROSHKO_STABLE, STABLE_TOP_RE);
    const high = roshko(ROSHKO_IRREGULAR, IRREGULAR_RE);
    return low + ((high - low) * (re - STABLE_TOP_RE)) / (IRREGULAR_RE - STABLE_TOP_RE);
  }
  return roshko(ROSHKO_IRREGULAR, re);
}

/** The formula most often quoted, for the trick's comparison only; `null` below Re = 250. */
export function quotedStrouhal(re: number): number | null {
  checkRe(re);
  if (re < QUOTED_FROM_RE) return null;
  return QUOTED_ST * (1 - QUOTED_A / re);
}

/** The standing eddies' length in rod diameters; `null` once they leave. */
export function eddyLengthD(re: number): number | null {
  if (sheds(re)) return null;
  if (re <= SEPARATION_RE) return 0.0;
  return (EDDY_LENGTH_D * (re - SEPARATION_RE)) / (EDDY_AT - SEPARATION_RE);
}

/** The slowest stream at which a rod `diameterM` across sheds: `47·ν/D`. */
export function onsetSpeedMS(diameterM: number, liquid: Liquid): number {
  checkDiameter(diameterM);
  return (ONSET_RE * viscosityM2S(liquid)) / diameterM;
}

/** The street behind `rod`, or `null` while nothing is shed. */
export function street(rod: Rod): Street | null {
  const st = strouhal(reynolds(rod));
  if (st === null) return null;
  const f = (st * rod.speed_m_s) / rod.diameter_m;
  const speed = STREET_SPEED * rod.speed_m_s;
  const lag = rod.speed_m_s - speed;
  const wavelength = speed / f;
  return {
    strouhal: st,
    frequency_hz: f,
    period_s: 1 / f,
    wavelength_m: wavelength,
    width_m: KARMAN_RATIO * wavelength,
    speed_m_s: speed,
    lag_m_s: lag,
    circulation_m2_s: 2 * Math.sqrt(2) * wavelength * lag,
  };
}

/** The page's numbers for `rod`; the rod checked first, as the engine checks it when it is made. */
export function figures(rod: Rod): VortexFigures {
  checkRod(rod);
  const re = reynolds(rod);
  return {
    reynolds: re,
    regime: regime(re),
    eddy_length_d: eddyLengthD(re),
    onset_speed_m_s: onsetSpeedMS(rod.diameter_m, rod.liquid),
    street: street(rod),
  };
}

function checkPhase(phase: number): void {
  if (!(Number.isFinite(phase) && phase >= 0)) throw new Error("the phase counts the periods from naught on");
}

/** The street at the phase `φ` out to `lengthD` rod diameters behind the rod's
 *  middle, newest first; the vortex `k` left at `φ = k/2`. */
export function vortices(re: number, phase: number, lengthD: number): Vortex[] {
  checkPhase(phase);
  if (!(Number.isFinite(lengthD) && FORMATION_D <= lengthD && lengthD <= 1000)) {
    throw new Error(`the street is drawn from ${FORMATION_D} to 1000 rod diameters`);
  }
  const st = strouhal(re);
  if (st === null) return [];
  const spacing = STREET_SPEED / st;
  const half = (KARMAN_RATIO * spacing) / 2;
  const newest = Math.floor(2 * phase);
  const oldest = Math.ceil(2 * (phase - (lengthD - FORMATION_D) / spacing));
  const out: Vortex[] = [];
  for (let k = newest; k >= oldest; k--) {
    // Python's `k % 2` is never negative; JavaScript's is for a negative `k`.
    const side = ((k % 2) + 2) % 2 === 0 ? 1 : -1;
    out.push([FORMATION_D + (phase - k / 2) * spacing, side * half, -side]);
  }
  return out;
}

/** How many vortices left the side above and the side below between two phases. */
export function shed(phaseFrom: number, phaseTo: number): [number, number] {
  checkPhase(phaseFrom);
  checkPhase(phaseTo);
  if (phaseTo < phaseFrom) throw new Error("the phase only grows");
  const above = Math.floor(phaseTo) - Math.floor(phaseFrom);
  const below = Math.floor(phaseTo - 0.5) - Math.floor(phaseFrom - 0.5);
  return [above, below];
}

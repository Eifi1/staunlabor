/**
 * The chimney that catches the smoke, in the browser: a port of `backend/staunlabor/domain/experiments/electrostatic_precipitator.py`
 * — the charge a grain of smoke picks up among the ions, how fast the field then pulls it, and how much is left in the gas along the
 * plates — held to it by `simulate.test.ts`.
 *
 * Why here: the smoke thins out while the reader changes the voltage. A change to the model is made in Python first.
 */

const EPS0 = 8.854e-12;
const E_C = 1.602176634e-19;
const K_J_K = 1.380649e-23;
const GAS_K = 422;
const AIR_PA = 101_325;
const R_AIR = 287.05;
const GAP_M = 0.114;
const WIRE_M = 0.00135;

export const KILOVOLTS = [5, 45] as const;
export const GRAIN_UM = [0.1, 10] as const;
export const PLATES_M = [1, 20] as const;
export const SPEED_M_S = [0.5, 3] as const;

/** The engine's `Setup`: the switch, the wires' kilovolts, a grain's size, µm, the plates' length, m, the gas's speed, m/s. */
export interface Setup {
  on: boolean;
  kilovolts: number;
  grain_um: number;
  plates_m: number;
  speed_m_s: number;
}

export type State = "off" | "weak" | "works" | "sparks";

/** The engine's `SmokefilterFigures`. */
export interface SmokefilterFigures {
  state: State;
  escaped: number;
  charges: number;
  drift_cm_s: number;
  seconds: number;
  area_s_m: number;
  worst_um: number | null;
  worst_escaped: number | null;
  onset_kv: number;
  spark_kv: number;
}

const inside = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!inside(s.kilovolts, ...KILOVOLTS)) throw new Error("the wires are at 5 to 45 kilovolts");
  if (!inside(s.grain_um, ...GRAIN_UM)) throw new Error("a grain is 0.1 to 10 µm across");
  if (!inside(s.plates_m, ...PLATES_M)) throw new Error("the plates are 1 to 20 m long");
  if (!inside(s.speed_m_s, ...SPEED_M_S)) throw new Error("the gas moves at 0.5 to 3 m/s");
}

function sparkKv(): number {
  return (6.3e5 * (273 / GAS_K) ** 1.65 * GAP_M) / 1000;
}

function onsetKv(): number {
  const density = 293 / GAS_K;
  const surface = 0.6 * 3.126e6 * density * (1 + 0.0301 * Math.sqrt(density / WIRE_M));
  return (surface * WIRE_M * Math.log(((4 / Math.PI) * GAP_M) / WIRE_M)) / 1000;
}

function stateOf(s: Setup): State {
  if (!s.on) return "off";
  if (s.kilovolts < onsetKv()) return "weak";
  return s.kilovolts <= sparkKv() ? "works" : "sparks";
}

/** The engine's `_Charging`: the charge the field can drive onto a grain, C, and its time, s; the stray ions' charge and time. */
interface Charging {
  fieldC: number;
  fieldS: number;
  heatC: number;
  heatS: number;
}

function charging(s: Setup): Charging {
  const field = (1000 * s.kilovolts) / GAP_M;
  const mobility = 1.1e-6 * GAS_K;
  const ions = (4.12e-32 * field ** 5) / (E_C * mobility * field);
  const d = 1e-6 * s.grain_um;
  const heat = K_J_K * GAS_K;
  return {
    fieldC: 3 * Math.PI * EPS0 * d * d * field,
    fieldS: (4 * EPS0) / (ions * E_C * mobility),
    heatC: (2 * Math.PI * EPS0 * d * heat) / E_C,
    heatS: (8 * EPS0 * heat) / (d * 25.72 * Math.sqrt(GAS_K) * ions * E_C ** 2),
  };
}

const chargeC = (c: Charging, t: number) => (c.fieldC * t) / (t + c.fieldS) + c.heatC * Math.log1p(t / c.heatS);

const viscosity = () => 1.72e-5 * (GAS_K / 273) ** 0.71;

function slip(grainUm: number): number {
  const free = (viscosity() / AIR_PA) * Math.sqrt((Math.PI * R_AIR * GAS_K) / 2);
  const d = 1e-6 * grainUm;
  return 1 + ((2 * free) / d) * (1.26 + 0.4 * Math.exp((-1.1 * d) / (2 * free)));
}

function mobilityOf(s: Setup): number {
  const atPlate = (1000 * s.kilovolts) / GAP_M / 1.75;
  return (atPlate * slip(s.grain_um)) / (3 * Math.PI * viscosity() * 1e-6 * s.grain_um);
}

/** The engine's `left_after`: the share of the smoke still in the gas so many metres down the lane. */
export function leftAfter(s: Setup, metres: number): number {
  checkSetup(s);
  if (!inside(metres, 0, s.plates_m)) throw new Error("the lane runs from 0 to the plates' end");
  if (stateOf(s) !== "works") return 1;
  const c = charging(s);
  const t = metres / s.speed_m_s;
  const driven = c.fieldC * (t - c.fieldS * Math.log1p(t / c.fieldS));
  const strayed = c.heatC * ((t + c.heatS) * Math.log1p(t / c.heatS) - t);
  return Math.exp((-mobilityOf(s) * (driven + strayed)) / GAP_M);
}

/** The engine's `worst_um`: the size of which most gets through, tried ever more closely around the best. */
function worstUm(s: Setup): number {
  let [low, high] = GRAIN_UM.map((end) => Math.log(end));
  const left = (size: number) =>
    leftAfter({ ...s, grain_um: Math.min(GRAIN_UM[1], Math.max(GRAIN_UM[0], Math.exp(size))) }, s.plates_m);
  for (let round = 0; round < 4; round += 1) {
    const step = (high - low) / 40;
    let best = low;
    let most = left(low);
    for (let k = 1; k <= 40; k += 1) {
      const share = left(low + k * step);
      if (share > most) [best, most] = [low + k * step, share];
    }
    [low, high] = [Math.max(low, best - step), Math.min(high, best + step)];
  }
  return Math.exp((low + high) / 2);
}

/** The engine's `figures`: the page's numbers for one lane and one size of grain. */
export function figures(s: Setup): SmokefilterFigures {
  checkSetup(s);
  const state = stateOf(s);
  const works = state === "works";
  const seconds = s.plates_m / s.speed_m_s;
  const charge = works ? chargeC(charging(s), seconds) : 0;
  const worst = works ? worstUm(s) : null;
  return {
    state,
    escaped: leftAfter(s, s.plates_m),
    charges: charge / E_C,
    drift_cm_s: works ? 100 * mobilityOf(s) * charge : 0,
    seconds,
    area_s_m: seconds / GAP_M,
    worst_um: worst,
    worst_escaped: worst === null ? null : leftAfter({ ...s, grain_um: worst }, s.plates_m),
    onset_kv: onsetKv(),
    spark_kv: sparkKv(),
  };
}

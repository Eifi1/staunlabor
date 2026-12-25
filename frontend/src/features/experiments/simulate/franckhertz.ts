/**
 * The experiment of Franck and Hertz in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/franck_hertz.py`: the portions an electron still owes on its way through the
 * vapour as a queue, the part that reaches the plate, the voltages where that part drops, electrons drawn one by one from
 * Mulberry32, and the figures at one voltage; held to it by `simulate.test.ts`.
 *
 * Why here: the voltage runs up before the reader's eyes, with 200 electrons at every step. The page's start comes with
 * the defaults. A change to the model is made in Python first.
 */

export const GAP_MM = 7;
export const STEPS_EV: Record<Gas, number> = { mercury: 4.9, neon: 18.7, empty: 0 };
const LIGHT_EV: Record<Gas, number> = { mercury: 4.9, neon: 2.1, empty: 0 };
const PLANCK_JS = 6.62607015e-34;
const LIGHT_M_S = 299_792_458;
const CHARGE_C = 1.602176634e-19;
const ELECTRON_KG = 9.1093837139e-31;
export const MOST_V = 40;
export const LEAST_HOLD_V = 0.5;
export const MOST_HOLD_V = 3;
export const SHORTEST_MM = 0.02;
export const LONGEST_MM = 1;
export const COUNTED = 200;
export const SEED = 1914;
export const SLICES = 70;
const TENTHS = 10;
const DROP = 0.02;

export type Gas = "mercury" | "neon" | "empty";

/** The engine's `Tube`: the gas, the voltage, the one held against the electrons, the mean way to a hit. */
export interface Tube {
  gas: Gas;
  volts: number;
  hold_v: number;
  way_mm: number;
}

/** The engine's `Flight`: where one electron left a portion, mm; its energy at the mesh, eV; whether it reached the plate. */
export interface Flight {
  hits_mm: number[];
  left_ev: number;
  arrives: boolean;
}

/** The engine's `TubeFigures`. */
export interface TubeFigures {
  share: number;
  arrived: number;
  portions: number;
  left_ev: number;
  first_mm: number | null;
  speed_m_s: number | null;
  wave_nm: number | null;
  glow: number[];
}

/** The engine's check of a `Tube`. */
function tubeOk(tube: Tube): Tube {
  if (!Object.hasOwn(STEPS_EV, tube.gas)) throw new Error(`the gas is one of ${Object.keys(STEPS_EV).join(", ")}`);
  if (!(tube.volts >= 0 && tube.volts <= MOST_V)) throw new Error(`the voltage is 0 to ${MOST_V} V`);
  if (!(tube.hold_v >= LEAST_HOLD_V && tube.hold_v <= MOST_HOLD_V))
    throw new Error(`the voltage held against the electrons is ${LEAST_HOLD_V} to ${MOST_HOLD_V} V`);
  if (!(tube.way_mm >= SHORTEST_MM && tube.way_mm <= LONGEST_MM))
    throw new Error(`the mean way to a hit is ${SHORTEST_MM} to ${LONGEST_MM} mm`);
  return tube;
}

function payable(tube: Tube, energyEv: number): number {
  const step = STEPS_EV[tube.gas];
  return step ? Math.floor(energyEv / step + 1e-9) : 0;
}

/** How likely 0, 1, 2 … portions are still owed where an electron has gained `energyEv` in all. */
function waiting(tube: Tube, energyEv: number): number[] {
  let owed = [1];
  const step = STEPS_EV[tube.gas];
  const due = payable(tube, energyEv);
  for (let k = 1; k <= due; k += 1) {
    const until = k < due ? step : Math.max(0, energyEv - due * step);
    const mean = ((until / tube.volts) * GAP_MM) / tube.way_mm;
    const hits = [Math.exp(-mean)];
    for (let n = 1; n <= owed.length; n += 1) hits.push((hits[n - 1] * mean) / n);
    const before = [0, ...owed];
    const after = before
      .slice(1)
      .map((_, at) => before.slice(at + 1).reduce((sum, likely, more) => sum + likely * hits[more], 0));
    owed = [Math.max(0, 1 - after.reduce((sum, likely) => sum + likely, 0)), ...after];
  }
  return owed;
}

function paid(tube: Tube, energyEv: number): number {
  return payable(tube, energyEv) - waiting(tube, energyEv).reduce((sum, likely, n) => sum + n * likely, 0);
}

function through(tube: Tube, energyEv: number): number {
  if (energyEv <= tube.hold_v) return 0;
  return STEPS_EV[tube.gas] ? 1 - tube.hold_v / energyEv : 1;
}

/** What an electron still has at the mesh once it has paid every portion due, eV. */
export function leftEv(tube: Tube): number {
  return Math.max(0, tube.volts - payable(tube, tube.volts) * STEPS_EV[tube.gas]);
}

/** The part of all electrons that reach the plate. */
export function share(tube: Tube): number {
  const left = leftEv(tube);
  return waiting(tube, tube.volts).reduce(
    (sum, likely, n) => sum + likely * through(tube, left + n * STEPS_EV[tube.gas]),
    0,
  );
}

/** The voltages from which the share falls, looked through in tenths of a volt. */
export function drops(tube: Tube): number[] {
  const curve = Array.from({ length: MOST_V * TENTHS + 1 }, (_, tenth) => share({ ...tube, volts: tenth / TENTHS }));
  const found: number[] = [];
  let top = 0;
  let falling = false;
  curve.forEach((now, i) => {
    if (falling) {
      if (now > curve[top]) falling = false;
      top = i;
    } else if (now > curve[top]) {
      top = i;
    } else if (now <= curve[top] - DROP) {
      found.push(top / TENTHS);
      falling = true;
      top = i;
    }
  });
  return found;
}

/** The site's generator, mulberry32: numbers from 0 to 1. */
function mulberry(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `count` electrons, each with draws of its own, so that one keeps its luck as the voltage is turned. */
export function flights(tube: Tube, seed: number, count: number): Flight[] {
  const step = STEPS_EV[tube.gas];
  const due = payable(tube, tube.volts);
  return Array.from({ length: count }, (_, i) => {
    const draw = mulberry(seed + 1009 * i);
    const slant = draw();
    const hits: number[] = [];
    let at = 0;
    for (let k = 1; k <= due; k += 1) {
      at = Math.max(at, ((k * step) / tube.volts) * GAP_MM) - tube.way_mm * Math.log(1 - draw());
      if (at >= GAP_MM) break;
      hits.push(at);
    }
    const left = Math.max(0, tube.volts - hits.length * step);
    return { hits_mm: hits, left_ev: left, arrives: (step ? left * slant : left) > tube.hold_v };
  });
}

/** How many of the 200 electrons drawn at this voltage reach the plate; drawn anew for every tenth of a volt. */
export function arrivedOf(tube: Tube, seed: number): number {
  const own = seed + 7919 * Math.round(tube.volts * TENTHS);
  return flights(tube, own, COUNTED).filter((flight) => flight.arrives).length;
}

const waveNm = (energyEv: number) => ((PLANCK_JS * LIGHT_M_S) / (energyEv * CHARGE_C)) * 1e9;

/** The page's numbers at one voltage. */
export function figures(asked: Tube, seed: number): TubeFigures {
  const tube = tubeOk(asked);
  const step = STEPS_EV[tube.gas];
  const due = payable(tube, tube.volts);
  const until = Array.from({ length: SLICES + 1 }, (_, i) => paid(tube, (tube.volts * i) / SLICES));
  return {
    share: share(tube),
    arrived: arrivedOf(tube, seed),
    portions: due,
    left_ev: leftEv(tube),
    first_mm: due ? (step / tube.volts) * GAP_MM : null,
    speed_m_s: step ? Math.sqrt((2 * step * CHARGE_C) / ELECTRON_KG) : null,
    wave_nm: step ? waveNm(LIGHT_EV[tube.gas]) : null,
    glow: until.slice(1).map((after, i) => Math.max(0, after - until[i])),
  };
}

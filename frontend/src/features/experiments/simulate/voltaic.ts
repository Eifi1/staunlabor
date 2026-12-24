/**
 * Current from a lemon, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/voltaic_cell.py` — the voltages read
 * between two metals in citric acid, the current a row of lemons drives through
 * a lamp, the metal it uses up and the hydrogen it makes, and what dissolved
 * salts do to the voltage — held to it by `simulate.test.ts`.
 *
 * Why here: the reader picks plates, lemons and a lamp, and the drawing, the
 * chart and the clock follow at once. Closed forms, no time loop. A change to
 * the model is made in Python first.
 */

export const GAS_J_MOL_K = 8.31446261815324;
export const FARADAY_C_MOL = 96_485.33212331;
export const ELECTRON_C = 1.602176634e-19;
export const STANDARD_K = 298.15;
export const MEASURED_K = 294.15;
export const ATMOSPHERE_PA = 101_325;

export const METALS = ["zinc", "iron", "nickel", "copper"] as const;
export type Metal = (typeof METALS)[number];
export const STANDARD_V: Record<Metal, number> = { zinc: -0.7618, iron: -0.44, nickel: -0.257, copper: 0.34 };
export const MOLAR_G: Record<Metal, number> = { zinc: 65.38, iron: 55.845, nickel: 58.693, copper: 63.546 };
export const MEASURED_V: Partial<Record<Metal, Partial<Record<Metal, number>>>> = {
  copper: { nickel: 0.182, iron: 0.398, zinc: 0.914 },
  nickel: { iron: 0.429, zinc: 0.933 },
  iron: { zinc: 0.517 },
};
/** The slope of the voltage over ln[Zn²⁺] as measured with zinc sulfate and zinc chloride, V, and its error. */
export const MEASURED_SLOPES_V = [
  [-0.013, 0.0008],
  [-0.0136, 0.0008],
] as const;
export const LOAD_OHM = 1000;
export const LEMON_OHM = 1727;
export const LAMPS = ["red", "white", "bulb", "resistor"] as const;
export type Lamp = (typeof LAMPS)[number];
export const RED_V = 1.7;
export const WHITE_V = 3.4;
export const BULB_V = 2.38;
export const BULB_A = 0.5;
export const ELECTRONS = 2;
export const MOST_LEMONS = 100;
export const LEAST_OHM = 100;
export const MOST_OHM = 10_000;
export const MOST_HOURS = 24;

/** The engine's `Battery`. */
export interface Battery {
  left: Metal;
  right: Metal;
  lemons: number;
  resistance_ohm: number;
  lamp: Lamp;
  hours: number;
}

/** The engine's `VoltaicFigures`. */
export interface VoltaicFigures {
  negative: Metal | null;
  cell_v: number;
  table_v: number;
  open_v: number;
  current_a: number;
  most_a: number;
  lamp_v: number;
  lamp_w: number;
  lit: boolean;
  needed: number | null;
  bulb_lemons: number | null;
  dissolved_kg: number;
  hydrogen_m3: number;
  electrons_s: number;
}

/** The engine's `Battery.__post_init__`: the same bounds, the same refusals. */
function check(b: Battery): void {
  if (!METALS.includes(b.left) || !METALS.includes(b.right)) throw new Error(`a plate is one of ${METALS.join(", ")}`);
  if (!Number.isInteger(b.lemons) || b.lemons < 1 || b.lemons > MOST_LEMONS) {
    throw new Error(`the row has 1 to ${MOST_LEMONS} whole lemons`);
  }
  if (!(b.resistance_ohm >= LEAST_OHM && b.resistance_ohm <= MOST_OHM)) {
    throw new Error(`a lemon's resistance is ${LEAST_OHM} to ${MOST_OHM} ohms`);
  }
  if (!LAMPS.includes(b.lamp)) throw new Error(`the lamp is one of ${LAMPS.join(", ")}`);
  if (!(b.hours >= 0 && b.hours <= MOST_HOURS)) throw new Error(`the current has flowed for 0 to ${MOST_HOURS} hours`);
}

function negative(left: Metal, right: Metal): Metal | null {
  if (left === right) return null;
  return STANDARD_V[left] < STANDARD_V[right] ? left : right;
}

export function measuredV(left: Metal, right: Metal): number {
  const minus = negative(left, right);
  if (minus === null) return 0;
  return MEASURED_V[minus === left ? right : left]?.[minus] ?? 0;
}

const dropV = (lamp: Lamp) => (lamp === "red" ? RED_V : lamp === "white" ? WHITE_V : 0);
const loadOhm = (lamp: Lamp) => (lamp === "bulb" ? BULB_V / BULB_A : lamp === "resistor" ? LOAD_OHM : 0);

export function currentA(b: Battery, lemons: number): number {
  const push = lemons * measuredV(b.left, b.right) - dropV(b.lamp);
  return Math.max(0, push) / (lemons * b.resistance_ohm + loadOhm(b.lamp));
}

function lemonsNeeded(b: Battery): number | null {
  const one = measuredV(b.left, b.right);
  const drop = dropV(b.lamp);
  return one > 0 && drop > 0 ? Math.floor(drop / one) + 1 : null;
}

function lemonsForBulb(b: Battery): number | null {
  const one = measuredV(b.left, b.right);
  return one > 0 ? Math.ceil((BULB_V * BULB_A * 4 * b.resistance_ohm) / one ** 2) : null;
}

const moles = (chargeC: number) => chargeC / (ELECTRONS * FARADAY_C_MOL);

/** What `10^decades` times the dissolved zinc does to a zinc and copper lemon's voltage, V. */
export function shiftV(decades: number): number {
  return ((-GAS_J_MOL_K * MEASURED_K) / (ELECTRONS * FARADAY_C_MOL)) * Math.log(10) * decades;
}

export function figures(b: Battery): VoltaicFigures {
  check(b);
  const one = measuredV(b.left, b.right);
  const minus = negative(b.left, b.right);
  const current = currentA(b, b.lemons);
  const lamp = b.lemons * (one - current * b.resistance_ohm);
  const charge = current * b.hours * 3600;
  return {
    negative: minus,
    cell_v: one,
    table_v: Math.abs(STANDARD_V[b.right] - STANDARD_V[b.left]),
    open_v: b.lemons * one,
    current_a: current,
    most_a: one / b.resistance_ohm,
    lamp_v: lamp,
    lamp_w: lamp * current,
    lit: b.lamp === "bulb" ? current >= BULB_A : current > 0 && b.lamp !== "resistor",
    needed: lemonsNeeded(b),
    bulb_lemons: lemonsForBulb(b),
    dissolved_kg: minus ? (moles(charge) * MOLAR_G[minus]) / 1000 : 0,
    hydrogen_m3: (moles(charge) * GAS_J_MOL_K * STANDARD_K) / ATMOSPHERE_PA,
    electrons_s: current / ELECTRON_C,
  };
}

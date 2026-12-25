/**
 * Saving up for a flash, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/camera_flash.py` — a capacitor filled
 * at an even power and emptied through a lit xenon tube of fixed resistance —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the picture asks for the charge at every frame while it fills.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

const CELL_V = 1.5;
const CELL_OHM = 0.2;
const LUMENS_PER_WATT = 35;
const LAMP_LM = 800;
export const CAPACITANCES_UF: readonly [number, number] = [40, 1000];
export const VOLTS: readonly [number, number] = [100, 500];
export const POWERS_W: readonly [number, number] = [0.5, 20];
export const TUBES_OHM: readonly [number, number] = [0.3, 3];
export const WAITS_S: readonly [number, number] = [0, 250];

/** The engine's `Flash`: the capacitor, its full voltage, what fills it, the lit tube, and the wait since it was empty. */
export interface Flash {
  capacitance_uf: number;
  volts: number;
  power_w: number;
  tube_ohm: number;
  waited_s: number;
}

/** The engine's `FlashFigures`. */
export interface FlashFigures {
  full_j: number;
  full_s: number;
  stored_j: number;
  share: number;
  volts_now: number;
  left_s: number;
  stops: number | null;
  tau_ms: number;
  tenth_ms: number;
  peak_a: number;
  peak_w: number;
  mean_w: number;
  squeeze: number;
  cells: number;
  lamp_s: number;
}

function check(flash: Flash): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the capacitance, µF,", flash.capacitance_uf, CAPACITANCES_UF],
    ["the full voltage, V,", flash.volts, VOLTS],
    ["the charging power, W,", flash.power_w, POWERS_W],
    ["the tube's resistance, ohms,", flash.tube_ohm, TUBES_OHM],
    ["the wait, s,", flash.waited_s, WAITS_S],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new RangeError(`${name} is ${low} to ${high}`);
    }
  }
}

/** The engine's `flash_w`: the power into the tube `ms` after the flash is let off. */
export function flashW(flash: Flash, ms: number): number {
  if (!(Number.isFinite(ms) && ms >= 0)) {
    throw new RangeError("the time after the start of the flash is naught or more");
  }
  const f = figures(flash);
  return f.peak_w * Math.exp((-2 * ms) / f.tau_ms);
}

/** The engine's `figures`: everything the page shows of one flash, let off after the wait. */
export function figures(flash: Flash): FlashFigures {
  check(flash);
  const farad = flash.capacitance_uf * 1e-6;
  const full = (farad * flash.volts ** 2) / 2;
  const fullS = full / flash.power_w;
  const stored = Math.min(flash.power_w * flash.waited_s, full);
  const volts = Math.sqrt((2 * stored) / farad);
  const tau = flash.tube_ohm * farad;
  const mean = stored / tau;
  const share = stored / full;
  return {
    full_j: full,
    full_s: fullS,
    stored_j: stored,
    share,
    volts_now: volts,
    left_s: Math.max(0, fullS - flash.waited_s),
    stops: share > 0 ? Math.log2(share) : null,
    tau_ms: 1000 * tau,
    tenth_ms: (1000 * tau * Math.LN10) / 2,
    peak_a: volts / flash.tube_ohm,
    peak_w: 2 * mean,
    mean_w: mean,
    squeeze: mean / flash.power_w,
    cells: (mean * 4 * CELL_OHM) / CELL_V ** 2,
    lamp_s: (stored * LUMENS_PER_WATT) / LAMP_LM,
  };
}

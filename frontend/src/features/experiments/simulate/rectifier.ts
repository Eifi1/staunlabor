/**
 * From to-and-fro to forwards, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/diode_bridge.py` —
 * an alternating voltage behind no, one or four diodes, and the capacitor that feeds the load between the crests — held to it by
 * `simulate.test.ts`.
 *
 * Why here: every slider redraws the waves at once, and the circuit runs at 60 frames a second. Closed forms and one halving, no
 * time loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

export const SOURCE_V = 12;
export const CREST_V = SOURCE_V * Math.sqrt(2);
export const STEADY_V = 0.1;
export const CAPACITOR_UF: readonly [number, number] = [0.1, 10_000];
export const LOAD_OHM: readonly [number, number] = [5, 500];
export const HERTZ: readonly [number, number] = [50, 100_000];
export const DROP_V: readonly [number, number] = [0, 1];

type Diodes = 0 | 1 | 4;
/** How many diodes stand one after the other in the current's way, by how many there are. */
const IN_THE_WAY: Record<Diodes, number> = { 0: 0, 1: 1, 4: 2 };

/** The engine's `Supply`: the diodes, the capacitor, µF, the load, ohm, the frequency, Hz, and the voltage one diode keeps, V. */
export interface Supply {
  diodes: Diodes;
  smoothed: boolean;
  capacitor_uf: number;
  load_ohm: number;
  hertz: number;
  drop_v: number;
}

export type CircuitKey = "old" | "new";
const OLD: Supply = { diodes: 4, smoothed: true, capacitor_uf: 2200, load_ohm: 20, hertz: 50, drop_v: 0.7 };
export const CIRCUITS: Record<CircuitKey, Supply> = {
  old: OLD,
  new: { ...OLD, capacitor_uf: 1.1, hertz: 100_000 },
};

/** The engine's `Supply.__post_init__`: the same bounds, the same refusals. */
function checkSupply(supply: Supply): void {
  if (!(supply.diodes in IN_THE_WAY)) throw new Error("there are no, one or four diodes");
  const bounds: [number, readonly [number, number], string][] = [
    [supply.capacitor_uf, CAPACITOR_UF, "the capacitor has 0.1 to 10000 µF"],
    [supply.load_ohm, LOAD_OHM, "the load has 5 to 500 ohm"],
    [supply.hertz, HERTZ, "the frequency is 50 to 100000 Hz"],
    [supply.drop_v, DROP_V, "a diode keeps 0 to 1 V"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** One charging after the other, in the source's phase, radians; the diodes' share of the crest, and the fall per radian. */
interface Cycle {
  period: number;
  on: number;
  off: number;
  lost: number;
  decay: number;
}

function cycleOf(supply: Supply): Cycle {
  const period = supply.diodes === 4 ? Math.PI : 2 * Math.PI;
  const lost = (IN_THE_WAY[supply.diodes] * supply.drop_v) / CREST_V;
  const opens = Math.asin(lost);
  if (!supply.smoothed) return { period, on: opens, off: Math.PI - opens, lost, decay: 0 };
  const decay = 1e6 / (2 * Math.PI * supply.hertz * supply.load_ohm * supply.capacitor_uf);
  // The source lets go when the capacitor alone gives the load its current: cos(x) + decay·(sin(x) - lost) = 0.
  const off = Math.atan(decay) + Math.acos((decay * lost) / Math.hypot(1, decay));
  const left = Math.sin(off) - lost;
  let low = opens;
  let high = Math.PI / 2;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (left * Math.exp(-decay * (period + middle - off)) > Math.sin(middle) - lost) low = middle;
    else high = middle;
  }
  return { period, on: high, off, lost, decay };
}

/** The engine's `Moment`: the source's and the load's voltage, V, and the way the current takes from the source; 0, valves shut. */
export interface Moment {
  source_v: number;
  load_v: number;
  way: 1 | 0 | -1;
}

/** The circuit so many of the source's swings after it rose through naught, long after it was switched on. */
export function moment(supply: Supply, cycles: number): Moment {
  checkSupply(supply);
  if (!(Number.isFinite(cycles) && cycles >= 0)) throw new Error("the time is naught or more");
  const angle = 2 * Math.PI * (cycles - Math.floor(cycles));
  const source = CREST_V * Math.sin(angle);
  const forth = angle < Math.PI ? 1 : -1;
  if (supply.diodes === 0) return { source_v: source, load_v: source, way: forth };
  const c = cycleOf(supply);
  const since = angle >= c.period ? angle - c.period : angle;
  if (c.on <= since && since <= c.off) {
    return { source_v: source, load_v: CREST_V * (Math.sin(since) - c.lost), way: forth };
  }
  if (!supply.smoothed) return { source_v: source, load_v: 0, way: 0 };
  const waited = since > c.off ? since - c.off : since + c.period - c.off;
  return { source_v: source, load_v: CREST_V * (Math.sin(c.off) - c.lost) * Math.exp(-c.decay * waited), way: 0 };
}

/** The engine's `SupplyFigures`. */
export interface SupplyFigures {
  highest_v: number;
  lowest_v: number;
  ripple_v: number;
  mean_v: number;
  mean_a: number;
  rule_v: number | null;
  feeding: number;
  pulses_hz: number;
  verdict: "alternating" | "pulsing" | "rippled" | "steady";
}

/** The page's numbers for one circuit. */
export function figures(supply: Supply): SupplyFigures {
  checkSupply(supply);
  if (supply.diodes === 0) {
    return {
      highest_v: CREST_V,
      lowest_v: -CREST_V,
      ripple_v: 2 * CREST_V,
      mean_v: 0,
      mean_a: 0,
      rule_v: null,
      feeding: 1,
      pulses_hz: supply.hertz,
      verdict: "alternating",
    };
  }
  const c = cycleOf(supply);
  const highest = CREST_V * (1 - c.lost);
  const pulses = supply.hertz * (supply.diodes === 4 ? 2 : 1);
  const feeding = (c.off - c.on) / c.period;
  if (!supply.smoothed) {
    const mean = (CREST_V * (2 * Math.cos(c.on) - c.lost * (c.off - c.on))) / c.period;
    return {
      highest_v: highest,
      lowest_v: 0,
      ripple_v: highest,
      mean_v: mean,
      mean_a: mean / supply.load_ohm,
      rule_v: null,
      feeding,
      pulses_hz: pulses,
      verdict: "pulsing",
    };
  }
  const fed = Math.cos(c.on) - Math.cos(c.off) - c.lost * (c.off - c.on);
  const waiting = c.period + c.on - c.off;
  const stored = ((Math.sin(c.off) - c.lost) * -Math.expm1(-c.decay * waiting)) / c.decay;
  const mean = (CREST_V * (fed + stored)) / c.period;
  // From the crest down to where the source takes over again: 1 - sin, without the loss of digits.
  const ripple = CREST_V * 2 * Math.sin((Math.PI / 2 - c.on) / 2) ** 2;
  const rule = (1e6 * mean) / (supply.load_ohm * pulses * supply.capacitor_uf);
  return {
    highest_v: highest,
    lowest_v: highest - ripple,
    ripple_v: ripple,
    mean_v: mean,
    mean_a: mean / supply.load_ohm,
    rule_v: rule < highest ? rule : null,
    feeding,
    pulses_hz: pulses,
    verdict: ripple < STEADY_V ? "steady" : "rippled",
  };
}

/**
 * The battery as a rocking chair, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lithium_cell.py` — the voltage at rest
 * from two fits, a charge at a steady current and then a steady voltage, the
 * cell in use, Faraday's law and what many rounds leave — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the ions' clock runs frame by frame and the reader moves the
 * sliders while it does. Not ported: the page's phone, which comes with the
 * defaults, and what a gram holds, which only the text states. A change to the model is made in Python first.
 */

export const F_C_MOL = 96_485.33212;
export const E_C = 1.602176634e-19;
export const LI_G_MOL = 6.94;
export const CAPACITY_AH = 4.0;
export const COBALT_EMPTY = 0.95;
export const COBALT_FULL = 0.45;
export const GRAPHITE_EMPTY = 0.02;
export const GRAPHITE_FULL = 0.87;
export const LIMIT_V = 4.1;
export const LOW_V = 3.0;
export const END_SHARE = 0.03;
export const STEP_S = 10.0;
export const MOST_STEPS = 100_000;
export const MODES = ["charge", "use"] as const;
export const CURRENT_A = [0.2, 10.0] as const;
export const RESISTANCE_OHM = [0.01, 0.2] as const;
export const START = [0.0, 1.0] as const;

export type Mode = (typeof MODES)[number];

/** The engine's `Phone`: charged or used, the current, the cell's resistance, the level at the start. */
export interface Phone {
  mode: Mode;
  current_a: number;
  resistance_ohm: number;
  start: number;
}

type Point = readonly [number, number];

/** The engine's `Course`: times and levels, straight between them. */
export interface Course {
  points: readonly Point[];
  limit_s: number | null;
  end_s: number;
  end_level: number;
  ended: "full" | "empty" | "low";
}

/** The engine's `Moment`. */
export interface Moment {
  level: number;
  volts: number;
  rest_v: number;
  current_a: number;
  lithium_mg: number;
  ions_per_s: number;
}

/** The engine's `LithiumFigures`. */
export interface LithiumFigures {
  eighty_s: number | null;
  limit_s: number | null;
  end_s: number;
  end_level: number;
  ended: Course["ended"];
  stored_wh: number;
}

const within = (x: number, [low, high]: readonly [number, number]) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Phone.__post_init__`: the same bounds, the same refusals. */
function checkPhone(phone: Phone): void {
  if (!MODES.includes(phone.mode)) throw new Error("the battery is charged or used");
  if (!within(phone.current_a, CURRENT_A)) throw new Error("the current is 0.2 to 10 A");
  if (!within(phone.resistance_ohm, RESISTANCE_OHM)) throw new Error("the resistance is 10 to 200 milliohms");
  if (!within(phone.start, START)) throw new Error("the level is naught to one");
}

/** `Q·M/F`. */
function lithiumG(chargeAh: number): number {
  return ((chargeAh * 3600) / F_C_MOL) * LI_G_MOL;
}

/** `U−(x)`: the graphite against lithium metal. */
function graphiteV(x: number): number {
  return (
    0.194 +
    1.5 * Math.exp(-120.0 * x) +
    0.0351 * Math.tanh((x - 0.286) / 0.083) -
    0.0045 * Math.tanh((x - 0.849) / 0.119) -
    0.035 * Math.tanh((x - 0.9233) / 0.05) -
    0.0147 * Math.tanh((x - 0.5) / 0.034) -
    0.102 * Math.tanh((x - 0.194) / 0.142) -
    0.022 * Math.tanh((x - 0.9) / 0.0164) -
    0.011 * Math.tanh((x - 0.124) / 0.0226) +
    0.0155 * Math.tanh((x - 0.105) / 0.029)
  );
}

/** `U+(y)`: the cobalt oxide against lithium metal. */
function cobaltV(y: number): number {
  const s = 1.062 * y;
  return (
    2.16216 +
    0.07645 * Math.tanh(30.834 - 54.4806 * s) +
    2.1581 * Math.tanh(52.294 - 50.294 * s) -
    0.14169 * Math.tanh(11.0923 - 19.8543 * s) +
    0.2051 * Math.tanh(1.4684 - 5.4888 * s) +
    0.2531 * Math.tanh((-s + 0.56478) / 0.1316) -
    0.02167 * Math.tanh((s - 0.525) / 0.006)
  );
}

/** `U = U+(y) − U−(x)`: the cell at rest. */
function openV(level: number): number {
  const y = COBALT_EMPTY - (COBALT_EMPTY - COBALT_FULL) * level;
  const x = GRAPHITE_EMPTY + (GRAPHITE_FULL - GRAPHITE_EMPTY) * level;
  return cobaltV(y) - graphiteV(x);
}

/** The level at which the cell at rest shows `volts`, by halving. */
function levelAt(volts: number): number {
  let low = 0.0;
  let high = 1.0;
  if (volts <= openV(low)) return low;
  if (volts >= openV(high)) return high;
  for (let i = 0; i < 60; i += 1) {
    const middle = (low + high) / 2;
    if (openV(middle) < volts) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** How fast the level rises at the held voltage, 1/s. */
function rate(phone: Phone, level: number): number {
  return (LIMIT_V - openV(level)) / phone.resistance_ohm / (CAPACITY_AH * 3600);
}

/** The course at the held voltage, to 3 % of the first current. */
function held(phone: Phone, from: Point): Point[] {
  const last = levelAt(LIMIT_V - END_SHARE * phone.current_a * phone.resistance_ohm);
  const points: Point[] = [];
  const h = STEP_S;
  let [t, level] = from;
  while (level < last && points.length < MOST_STEPS) {
    const a = rate(phone, level);
    const b = rate(phone, level + (h / 2) * a);
    const c = rate(phone, level + (h / 2) * b);
    const d = rate(phone, level + h * c);
    const gain = (h / 6) * (a + 2 * b + 2 * c + d);
    if (level + gain >= last) {
      points.push([t + (h * (last - level)) / gain, last]);
      break;
    }
    t += h;
    level += gain;
    points.push([t, level]);
  }
  return points;
}

/** From the start's level to the end of the charge, or of the phone's day. */
export function course(phone: Phone): Course {
  checkPhone(phone);
  const speed = phone.current_a / (CAPACITY_AH * 3600);
  const drop = phone.current_a * phone.resistance_ohm;
  const first: Point = [0.0, phone.start];
  if (phone.mode === "use") {
    const last = Math.min(phone.start, levelAt(LOW_V + drop));
    const end = (phone.start - last) / speed;
    return {
      points: [first, [end, last]],
      limit_s: null,
      end_s: end,
      end_level: last,
      ended: last === 0 ? "empty" : "low",
    };
  }
  const turn = Math.max(phone.start, levelAt(LIMIT_V - drop));
  const limit = (turn - phone.start) / speed;
  const points: Point[] = limit > 0 ? [first, [limit, turn]] : [first];
  points.push(...held(phone, [limit, turn]));
  const [end, last] = points[points.length - 1];
  return { points, limit_s: limit, end_s: end, end_level: last, ended: "full" };
}

function levelAfter(way: Course, tS: number): number {
  if (!(Number.isFinite(tS) && tS >= 0)) throw new Error("a time is naught or more");
  const points = way.points;
  if (tS >= way.end_s) return way.end_level;
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (points[middle][0] <= tS) low = middle;
    else high = middle;
  }
  const [t0, a] = points[low];
  const [t1, b] = points[high];
  return a + ((b - a) * (tS - t0)) / (t1 - t0);
}

/** When a charge first reaches `level`; null where it starts above it or ends below. */
function timeTo(way: Course, level: number): number | null {
  let before = way.points[0];
  if (level < before[1] || level > way.end_level) return null;
  for (const after of way.points.slice(1)) {
    if (after[1] >= level) {
      return before[0] + ((after[0] - before[0]) * (level - before[1])) / (after[1] - before[1]);
    }
    before = after;
  }
  return before[0];
}

/** The cell `tS` after the start; at the end the current is off. */
export function moment(phone: Phone, way: Course, tS: number): Moment {
  const level = levelAfter(way, tS);
  const rest = openV(level);
  const over = tS >= way.end_s;
  const charge = phone.mode === "charge";
  const flows = charge
    ? Math.max(0.0, Math.min(phone.current_a, (LIMIT_V - rest) / phone.resistance_ohm))
    : phone.current_a;
  const current = over ? 0.0 : flows;
  return {
    level,
    volts: rest + (charge ? 1 : -1) * current * phone.resistance_ohm,
    rest_v: rest,
    current_a: current,
    lithium_mg: 1000 * lithiumG(CAPACITY_AH * level),
    ions_per_s: current / E_C,
  };
}

/** `Q·∫U dz` by Simpson's rule: what the cell can give at rest from `level` down. */
function storedWh(level: number): number {
  const n = 400;
  const h = level / n;
  let inner = 0;
  for (let k = 1; k < n; k += 1) inner += (k % 2 ? 4 : 2) * openV(k * h);
  return ((CAPACITY_AH * h) / 3) * (openV(0.0) + inner + openV(level));
}

/** `(1 − ε)^N`: what is left of the lithium that goes to and fro. */
export function leftAfter(share: number, rounds: number): number {
  if (!within(share, [0, 1])) throw new Error("a share is naught to one");
  if (!(rounds >= 0)) throw new Error("the rounds are naught or more");
  return (1 - share) ** rounds;
}

/** The page's numbers for a whole course. */
export function figures(phone: Phone, way: Course): LithiumFigures {
  return {
    eighty_s: phone.mode === "charge" ? timeTo(way, 0.8) : null,
    limit_s: way.limit_s,
    end_s: way.end_s,
    end_level: way.end_level,
    ended: way.ended,
    stored_wh: storedWh(Math.max(phone.start, way.end_level)),
  };
}

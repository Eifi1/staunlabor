/**
 * The flush that stops itself, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/flush_toilet.py` — the tank that pours, the bowl, the spill over the tube's edge or the
 * siphon through the full tube, the tap the float shuts — held to it by `simulate.test.ts`.
 *
 * Why here: the page steps the water at the screen's pace. A change to the model is made in Python first.
 */

const G0 = 9.80665;
export const TANK_M2 = 0.04;
const CLOSES_M = 0.005;
const TAP_M3_S = 0.12e-3;
const BAND_M = 0.02;
const SHUT_M = 0.0005;
const BOWL_SHARE = 0.35;
export const SHAPE = 0.25;
export const DEEP_M = 0.1;
export const MOUTH_M = 0.06;
export const LEG_M = 0.25;
const LOSS = 2.0;
const RULE_L_S_CM2 = 0.24;
export const STEP_S = 0.005;
export const VALVE_MM = [20.0, 80.0] as const;
export const BORE_MM = [40.0, 60.0] as const;
export const LEVEL_MM = [60.0, 150.0] as const;
const HALVINGS = 14;

/** The engine's `Flush`: the valve's opening, the tube's bore and the height the float lets the tank fill to, mm. */
export interface Flush {
  valve_mm: number;
  bore_mm: number;
  level_mm: number;
}

/** The engine's `Moment`. */
export interface Moment {
  seconds: number;
  tank_m: number;
  bowl_m3: number;
  valve_open: boolean;
  siphon: boolean;
  started_s: number | null;
  stopped_s: number | null;
  drain_m3_s: number;
  tap_m3_s: number;
  tap_m3: number;
}

/** The engine's `FlushFigures`. */
export interface FlushFigures {
  poured_l_s: number;
  rule_l_s: number;
  top_mm: number;
  started_s: number | null;
  stopped_s: number | null;
  peak_l_s: number;
  least_l: number;
  tap_l: number;
  shut_s: number;
  narrowest_mm: number | null;
}

const within = (v: number, [low, high]: readonly [number, number]) => Number.isFinite(v) && low <= v && v <= high;

/** The engine's `Flush.__post_init__`: the same bounds, the same refusals. */
function checkFlush(flush: Flush): void {
  if (!within(flush.valve_mm, VALVE_MM)) throw new Error("the valve opens 20 to 80 mm");
  if (!within(flush.bore_mm, BORE_MM)) throw new Error("the tube is 40 to 60 mm wide");
  if (!within(flush.level_mm, LEVEL_MM)) throw new Error("the tank fills 60 to 150 mm high");
}

export function begin(flush: Flush): Moment {
  checkFlush(flush);
  return {
    seconds: 0,
    tank_m: flush.level_mm / 1000,
    bowl_m3: SHAPE * DEEP_M ** 2,
    valve_open: true,
    siphon: false,
    started_s: null,
    stopped_s: null,
    drain_m3_s: 0,
    tap_m3_s: 0,
    tap_m3: 0,
  };
}

export const aboveEdgeM = (bowlM3: number) => Math.sqrt(bowlM3 / SHAPE) - DEEP_M;
const areaM2 = (acrossMm: number) => (Math.PI * (acrossMm / 1000) ** 2) / 4;
const pouredM3S = (valveMm: number, tankM: number) => areaM2(valveMm) * Math.sqrt(2 * G0 * tankM);
const spilledM3S = (boreMm: number, aboveM: number) =>
  (((2 / 3) ** 1.5 * Math.sqrt(G0) * boreMm) / 1000) * Math.max(0, aboveM) ** 1.5;
const drawnM3S = (boreMm: number, aboveM: number) => areaM2(boreMm) * Math.sqrt((2 * G0 * (aboveM + LEG_M)) / LOSS);

function step(flush: Flush, now: Moment): Moment {
  const above = aboveEdgeM(now.bowl_m3);
  let { siphon, started_s, stopped_s } = now;
  if (!siphon && above >= flush.bore_mm / 1000) {
    siphon = true;
    started_s = now.seconds;
  } else if (siphon && above <= -MOUTH_M) {
    siphon = false;
    stopped_s = now.seconds;
  }
  const open = now.valve_open && now.tank_m > CLOSES_M;
  const missing = flush.level_mm / 1000 - now.tank_m;
  const tap = open || missing > SHUT_M ? TAP_M3_S * Math.min(1, missing / BAND_M) : 0;
  const poured = open ? pouredM3S(flush.valve_mm, now.tank_m) : 0;
  const drain = siphon ? drawnM3S(flush.bore_mm, above) : spilledM3S(flush.bore_mm, above);
  return {
    seconds: now.seconds + STEP_S,
    tank_m: now.tank_m + (((1 - BOWL_SHARE) * tap - poured) / TANK_M2) * STEP_S,
    bowl_m3: now.bowl_m3 + (poured + BOWL_SHARE * tap - drain) * STEP_S,
    valve_open: open,
    siphon,
    started_s,
    stopped_s,
    drain_m3_s: drain,
    tap_m3_s: tap,
    tap_m3: now.tap_m3 + tap * STEP_S,
  };
}

export const isOver = (now: Moment) => !now.valve_open && !now.siphon && now.tap_m3_s === 0 && now.seconds > 0;

export function advance(flush: Flush, now: Moment, steps: number): Moment {
  checkFlush(flush);
  if (!Number.isInteger(steps) || steps < 0) throw new Error("a run is naught or more whole steps");
  let at = now;
  for (let k = 0; k < steps && !isOver(at); k += 1) at = step(flush, at);
  return at;
}

function starts(flush: Flush): boolean {
  let now = begin(flush);
  while (now.valve_open && !now.siphon) now = step(flush, now);
  return now.siphon;
}

function narrowestMm(flush: Flush): number | null {
  let [low, high]: readonly [number, number] = VALVE_MM;
  if (!starts({ ...flush, valve_mm: high })) return null;
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (starts({ ...flush, valve_mm: middle })) high = middle;
    else low = middle;
  }
  return high;
}

export function figures(flush: Flush): FlushFigures {
  let now = begin(flush);
  let most = now.bowl_m3;
  let least = now.bowl_m3;
  let peak = 0;
  while (!isOver(now)) {
    now = step(flush, now);
    most = Math.max(most, now.bowl_m3);
    least = Math.min(least, now.bowl_m3);
    if (now.siphon) peak = Math.max(peak, now.drain_m3_s);
  }
  return {
    poured_l_s: 1000 * pouredM3S(flush.valve_mm, flush.level_mm / 1000),
    rule_l_s: RULE_L_S_CM2 * 1e4 * areaM2(flush.bore_mm),
    top_mm: 1000 * aboveEdgeM(most),
    started_s: now.started_s,
    stopped_s: now.stopped_s,
    peak_l_s: 1000 * peak,
    least_l: 1000 * least,
    tap_l: 1000 * now.tap_m3,
    shut_s: now.seconds,
    narrowest_mm: narrowestMm(flush),
  };
}

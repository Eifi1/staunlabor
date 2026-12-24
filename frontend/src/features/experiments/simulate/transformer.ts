/**
 * Two coils and no wire between (the page `transformer`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/coupled_coils.py` — the flux two turns share through the iron,
 * the two circuits, their figures on alternating voltage and on a battery, and any single moment —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the visitor moves the sliders and the drawing runs at 60 frames a second. Closed forms, no
 * time loop. Not ported: the page's start, which comes with the defaults. A change to the model is made
 * in Python first.
 */

export const VOLTS = 6;
export const FREQ_HZ = 50;
const OMEGA = 2 * Math.PI * FREQ_HZ;
export const MU_0 = 4e-7 * Math.PI;
export const MU_R = 1000;
export const IRON_M2 = 16e-4;
export const IRON_M = 0.48;
export const LEAK_H = 3e-8;
export const OHM_PER_TURN = (1.68e-8 * 0.2) / 0.28e-6;

export type Source = "mains" | "battery";

/** The engine's `Setup`: both coils' turns, the width of each of the two gaps, the lamp's resistance. */
export interface Setup {
  n1: number;
  n2: number;
  gap_mm: number;
  load_ohm: number;
}

/** The engine's `MainsFigures`: voltages and currents are effective values. */
export interface MainsFigures {
  promised_v: number;
  lamp_v: number;
  i1_a: number;
  i2_a: number;
  source_w: number;
  lamp_w: number;
  share: number;
  coupling: number;
  flux_uwb: number;
  iron_t: number;
}

/** The engine's `BatteryFigures`: the end, and the lamp's short voltage before it. */
export interface BatteryFigures {
  end_a: number;
  end_w: number;
  flash_v: number;
  flash_s: number;
  fade_s: number;
  flux_uwb: number;
  iron_t: number;
}

/** The engine's `Moment`. */
export interface Moment {
  source_v: number;
  lamp_v: number;
  i1_a: number;
  i2_a: number;
  flux_uwb: number;
}

interface Circuit {
  r1: number;
  r2: number;
  l1: number;
  l2: number;
  m: number;
  rest: number;
}

/** A complex number: its real and its imaginary part. */
type Complex = readonly [number, number];

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.n1, 1, 10_000) || !within(s.n2, 1, 10_000)) throw new Error("a coil has 1 to 10,000 turns");
  if (!within(s.gap_mm, 0, 50)) throw new Error("the gap is naught to 50 mm");
  if (!within(s.load_ohm, 0.1, 1e6)) throw new Error("the lamp has 0.1 ohm to a million");
}

/** The engine's `shared_h`: what two single turns share through the iron and its two gaps. */
export function sharedH(gapMm: number): number {
  return (MU_0 * IRON_M2) / (IRON_M / MU_R + (2 * gapMm) / 1000);
}

function circuit(s: Setup): Circuit {
  checkSetup(s);
  const shared = sharedH(s.gap_mm);
  return {
    r1: s.n1 * OHM_PER_TURN,
    r2: s.n2 * OHM_PER_TURN + s.load_ohm,
    l1: s.n1 ** 2 * (shared + LEAK_H),
    l2: s.n2 ** 2 * (shared + LEAK_H),
    m: s.n1 * s.n2 * shared,
    rest: (s.n1 * s.n2) ** 2 * LEAK_H * (2 * shared + LEAK_H),
  };
}

/** The engine's `currents`: both alternating currents, effective, against the source's voltage. */
function currents(c: Circuit): { i1: Complex; i2: Complex } {
  const re = c.r1 * c.r2 - OMEGA ** 2 * c.rest;
  const im = OMEGA * (c.l1 * c.r2 + c.l2 * c.r1);
  const size = re * re + im * im;
  const over = (a: number, b: number): Complex => [
    (VOLTS * (a * re + b * im)) / size,
    (VOLTS * (b * re - a * im)) / size,
  ];
  return { i1: over(c.r2, OMEGA * c.l2), i2: over(0, OMEGA * c.m) };
}

/** The engine's `mains`: the page's numbers on alternating voltage. */
export function mains(s: Setup): MainsFigures {
  const { i1, i2 } = currents(circuit(s));
  const shared = sharedH(s.gap_mm);
  const flux = Math.SQRT2 * shared * Math.hypot(s.n1 * i1[0] - s.n2 * i2[0], s.n1 * i1[1] - s.n2 * i2[1]);
  const right = Math.hypot(...i2);
  const lamp = right ** 2 * s.load_ohm;
  const source = VOLTS * i1[0];
  return {
    promised_v: (VOLTS * s.n2) / s.n1,
    lamp_v: right * s.load_ohm,
    i1_a: Math.hypot(...i1),
    i2_a: right,
    source_w: source,
    lamp_w: lamp,
    share: lamp / source,
    coupling: shared / (shared + LEAK_H),
    flux_uwb: flux * 1e6,
    iron_t: flux / IRON_M2,
  };
}

/** The engine's `rates`: the slow and the fast one at which the battery's currents settle. */
function rates(c: Circuit): { slow: number; fast: number } {
  const b = c.l1 * c.r2 + c.l2 * c.r1;
  const root = b + Math.sqrt(Math.max(0, b * b - 4 * c.rest * c.r1 * c.r2));
  return { slow: (2 * c.r1 * c.r2) / root, fast: root / (2 * c.rest) };
}

/** The engine's `battery`: the page's numbers for a battery switched on at the start. */
export function battery(s: Setup): BatteryFigures {
  const c = circuit(s);
  const { slow, fast } = rates(c);
  const at = Math.log(fast / slow) / (fast - slow);
  const end = VOLTS / c.r1;
  const flux = sharedH(s.gap_mm) * s.n1 * end;
  return {
    end_a: end,
    end_w: VOLTS * end,
    flash_v: moment(s, "battery", at).lamp_v,
    flash_s: at,
    fade_s: 1 / slow,
    flux_uwb: flux * 1e6,
    iron_t: flux / IRON_M2,
  };
}

/** Both currents `t` seconds after the battery is switched on. */
function afterSwitching(c: Circuit, t: number): { i1: number; i2: number } {
  const { slow, fast } = rates(c);
  const [early, late] = [Math.exp(-fast * t), Math.exp(-slow * t)];
  const end = VOLTS / c.r1;
  const part = (end * slow - (VOLTS * c.l2) / c.rest) / (fast - slow);
  return {
    i1: end * (1 - late) + part * (early - late),
    i2: ((VOLTS * c.m) / (c.rest * (fast - slow))) * (late - early),
  };
}

/** Both currents on the mains, `t` seconds after an upward crossing of the source's voltage. */
function onTheMains(c: Circuit, t: number): { i1: number; i2: number } {
  const { i1, i2 } = currents(c);
  const [cos, sin] = [Math.cos(OMEGA * t), Math.sin(OMEGA * t)];
  const now = ([re, im]: Complex) => Math.SQRT2 * (re * sin + im * cos);
  return { i1: now(i1), i2: now(i2) };
}

/** The engine's `moment`: the voltages, the currents and the shared flux `t` seconds in. */
export function moment(s: Setup, source: Source, t: number): Moment {
  if (!(Number.isFinite(t) && t >= 0)) throw new Error("a moment is naught or later");
  const c = circuit(s);
  const { i1, i2 } = source === "mains" ? onTheMains(c, t) : afterSwitching(c, t);
  return {
    source_v: source === "mains" ? Math.SQRT2 * VOLTS * Math.sin(OMEGA * t) : VOLTS,
    lamp_v: i2 * s.load_ohm,
    i1_a: i1,
    i2_a: i2,
    flux_uwb: sharedH(s.gap_mm) * (s.n1 * i1 - s.n2 * i2) * 1e6,
  };
}

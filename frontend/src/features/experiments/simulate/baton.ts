/**
 * The thrown baton, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/thrown_baton.py` — the balance point,
 * where any point of the stick is at any moment, what it needs besides gravity and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the stick flies at the screen's pace and the reader moves the mark and the sliders on the way. Closed forms, no time loop.
 * Not ported: the exhibit's throw, which the page takes from the defaults. A change to the model is made in Python first.
 */

const G0 = 9.80665;

/** The engine's `Throw`: the stick, m and kg, the release, m/s and turns a second, and the marked point, m from the ball's end. */
export interface Throw {
  length_m: number;
  rod_kg: number;
  ball_kg: number;
  tip_kg: number;
  up_m_s: number;
  along_m_s: number;
  turns_s: number;
  mark_m: number;
}

/** The engine's `BatonFigures`. */
export interface BatonFigures {
  balance_m: number;
  off_m: number;
  peak_m: number;
  flight_s: number;
  turns: number;
  extra_m_s2: number;
  inertia_kg_m2: number;
  momentum_kg_m2_s: number;
}

const BOUNDS: readonly (readonly [keyof Throw, number, number])[] = [
  ["length_m", 0.3, 1],
  ["rod_kg", 0, 0.3],
  ["ball_kg", 0, 0.3],
  ["tip_kg", 0, 0.3],
  ["up_m_s", 1, 8],
  ["along_m_s", 0, 4],
  ["turns_s", 0, 4],
];

const within = (v: number, lowest: number, highest: number) => v >= lowest && v <= highest;

/** The engine's `Throw.__post_init__`: the same bounds, the same refusals. */
function checkThrow(b: Throw): void {
  for (const [name, lowest, highest] of BOUNDS) {
    if (!within(b[name], lowest, highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
  if (!within(b.mark_m, 0, b.length_m)) throw new Error("mark_m must be on the stick");
  if (massKg(b) < 0.01) throw new Error("the stick must weigh at least 0.01 kg");
}

/** The whole stick. */
function massKg(b: Throw): number {
  return b.rod_kg + b.ball_kg + b.tip_kg;
}

/** `L·(m_rod/2 + m_tip)/M`: the centre of mass, from the ball's end. */
export function balanceM(b: Throw): number {
  return (b.length_m * (b.rod_kg / 2 + b.tip_kg)) / massKg(b);
}

/** About the centre of mass: the rod's `m·L²/12` moved there by the parallel-axis theorem, the two ends as points. */
function inertiaKgM2(b: Throw): number {
  const a = balanceM(b);
  const rod = b.rod_kg * (b.length_m ** 2 / 12 + (b.length_m / 2 - a) ** 2);
  return rod + b.ball_kg * a ** 2 + b.tip_kg * (b.length_m - a) ** 2;
}

/** The turning, rad/s. */
export function omega(b: Throw): number {
  return 2 * Math.PI * b.turns_s;
}

/** The point `s` from the ball's end, `t` after the release: along and up from where the centre of mass left, m. */
export function pointAt(b: Throw, s: number, t: number): [number, number] {
  const reach = s - balanceM(b);
  const angle = omega(b) * t;
  return [b.along_m_s * t + reach * Math.cos(angle), b.up_m_s * t - (G0 * t ** 2) / 2 + reach * Math.sin(angle)];
}

/** `ω²·|s − a|`: the acceleration a point needs besides gravity to keep to its circle. */
export function extraMS2(b: Throw, s: number): number {
  return omega(b) ** 2 * Math.abs(s - balanceM(b));
}

/** The page's numbers for `b`. */
export function figures(b: Throw): BatonFigures {
  checkThrow(b);
  const balance = balanceM(b);
  const flight = (2 * b.up_m_s) / G0;
  const inertia = inertiaKgM2(b);
  return {
    balance_m: balance,
    off_m: Math.abs(b.mark_m - balance),
    peak_m: pointAt(b, balance, flight / 2)[1],
    flight_s: flight,
    turns: b.turns_s * flight,
    extra_m_s2: extraMS2(b, b.mark_m),
    inertia_kg_m2: inertia,
    momentum_kg_m2_s: inertia * omega(b),
  };
}

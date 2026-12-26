/**
 * The hand through the board, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/board_break.py`
 * (the board's breaking force, bend and stored energy, the knock that loses a share, the swing on the board's spring under a
 * steady push, the slowest hand and the least push that break it, and the hand and board at a moment), held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the drawing follows at once. Closed forms, no time loop. Not ported: the page's
 * start, which comes with the defaults. A change to the model is made in Python first.
 */

export type Grain = "wide" | "narrow" | "along";

/** The engine's `Blow`: the board on its supports and the hand that comes down on it. */
export interface Blow {
  grain: Grain;
  span_cm: number;
  thick_mm: number;
  hand_kg: number;
  speed_m_s: number;
  push_n: number;
}

/** The engine's `KarateFigures`. */
export interface KarateFigures {
  force_n: number;
  break_mm: number;
  stored_j: number;
  stiffness_n_mm: number;
  board_kg: number;
  carried_j: number;
  kept_j: number;
  kept: number;
  lost_j: number;
  push_j: number;
  peak_mm: number;
  breaks: boolean;
  least_m_s: number;
  alone_m_s: number;
  least_push_n: number;
  bend_ms: number;
  after_m_s: number;
  start_ms: number;
  end_ms: number;
}

/** The engine's `Moment`: the hand's edge and the board's middle, mm below the unbent board. */
export interface Moment {
  hand_mm: number;
  bend_mm: number;
  broken: boolean;
}

const WIDTH_M = 0.29;
const TEST_SPAN_M = 0.26;
const TEST_THICK_M = 0.019;
const DENSITY_KG_M3 = 480.0;
const MOVING = 17 / 35;
const LEAD_MM = 10.0;
const LEAD_MS = 4.0;

/** The sliders' ends, which the engine keeps to as well. */
export const SPAN_CM: readonly [number, number] = [15.0, 40.0];
export const THICK_MM: readonly [number, number] = [10.0, 30.0];
export const HAND_KG: readonly [number, number] = [0.3, 1.5];
export const SPEED_M_S: readonly [number, number] = [0.0, 14.0];
export const PUSH_N: readonly [number, number] = [0.0, 1000.0];

const strengthPa = (force: number) => (3 * force * TEST_SPAN_M) / (2 * WIDTH_M * TEST_THICK_M ** 2);
const modulusPa = (force: number, bend: number) =>
  (force * TEST_SPAN_M ** 3) / (4 * WIDTH_M * TEST_THICK_M ** 3 * bend);

/** The boards' strength and stiffness, Pa. */
const WOODS: Readonly<Record<Grain, { strength_pa: number; modulus_pa: number }>> = {
  wide: { strength_pa: strengthPa(1000.0), modulus_pa: modulusPa(1000.0, 0.0049) },
  narrow: { strength_pa: strengthPa(2000.0), modulus_pa: modulusPa(2000.0, 0.0075) },
  along: { strength_pa: strengthPa(10_403.0), modulus_pa: 10.2e9 },
};

const within = (value: number, [low, high]: readonly [number, number]) =>
  Number.isFinite(value) && low <= value && value <= high;

/** The engine's `Blow.__post_init__`: the same bounds, the same refusals. */
function checkBlow(blow: Blow): void {
  if (!Object.hasOwn(WOODS, blow.grain)) throw new Error("the board is wide, narrow or along");
  if (!within(blow.span_cm, SPAN_CM)) throw new Error("the supports stand 15 to 40 cm apart");
  if (!within(blow.thick_mm, THICK_MM)) throw new Error("the board is 10 to 30 mm thick");
  if (!within(blow.hand_kg, HAND_KG)) throw new Error("the hand has 0.3 to 1.5 kg");
  if (!within(blow.speed_m_s, SPEED_M_S)) throw new Error("the hand arrives with 0 to 14 m/s");
  if (!within(blow.push_n, PUSH_N)) throw new Error("the arm pushes with 0 to 1000 N");
}

/** The force in N and the bend in m at which the board breaks, and its moving mass in kg. */
function board(blow: Blow) {
  const wood = WOODS[blow.grain];
  const span = blow.span_cm / 100;
  const thick = blow.thick_mm / 1000;
  return {
    force: (2 * wood.strength_pa * WIDTH_M * thick ** 2) / (3 * span),
    bend: (wood.strength_pa * span ** 2) / (6 * wood.modulus_pa * thick),
    mass: MOVING * DENSITY_KG_M3 * WIDTH_M * span * thick,
  };
}

/** The hand and the board's middle on the board's spring: `x = rest + reach·sin(ω·t − lag)`. */
function swing(blow: Blow) {
  const { force, bend, mass } = board(blow);
  const stiff = force / bend;
  const both = blow.hand_kg + mass;
  const omega = Math.sqrt(stiff / both);
  const rest = blow.push_n / stiff;
  const swung = (blow.hand_kg * blow.speed_m_s) / both / omega;
  return { omega, rest, reach: Math.hypot(rest, swung), lag: Math.atan2(rest, swung) };
}

const leadMs = (speed: number) => (speed * LEAD_MS <= LEAD_MM ? LEAD_MS : LEAD_MM / speed);

export function figures(blow: Blow): KarateFigures {
  checkBlow(blow);
  const { force, bend, mass } = board(blow);
  const { omega, rest, reach, lag } = swing(blow);
  const stored = (force * bend) / 2;
  const carried = (blow.hand_kg * blow.speed_m_s ** 2) / 2;
  const kept = blow.hand_kg / (blow.hand_kg + mass);
  const pushed = blow.push_n * bend;
  const alone = Math.sqrt((2 * stored) / (blow.hand_kg * kept));
  const peak = rest + reach;
  // A blow at the least speed itself breaks the board, however the last bit falls.
  const breaks = peak >= bend * (1 - 1e-12);
  let after = 0;
  let bendS = 0;
  let endMs = 0;
  if (breaks) {
    after = Math.sqrt(Math.max(0, (2 * (carried * kept + pushed - stored)) / (blow.hand_kg + mass)));
    bendS = (lag + Math.asin(Math.min(1, (bend - rest) / reach))) / omega;
    endMs = 1000 * bendS + leadMs(after);
  } else {
    bendS = peak > 0 ? (lag + Math.PI / 2) / omega : 0;
    endMs = 2000 * bendS;
  }
  return {
    force_n: force,
    break_mm: 1000 * bend,
    stored_j: stored,
    stiffness_n_mm: force / (1000 * bend),
    board_kg: mass,
    carried_j: carried,
    kept_j: carried * kept,
    kept,
    lost_j: carried * (1 - kept),
    push_j: pushed,
    peak_mm: 1000 * peak,
    breaks,
    least_m_s: alone * Math.sqrt(Math.max(0, 1 - (2 * blow.push_n) / force)),
    alone_m_s: alone,
    least_push_n: (force / 2) * Math.max(0, 1 - (blow.speed_m_s / alone) ** 2),
    bend_ms: 1000 * bendS,
    after_m_s: after,
    start_ms: -leadMs(blow.speed_m_s),
    end_ms: endMs,
  };
}

/** The hand and the board `at_ms` after the touch, up to the end of what is shown. */
export function motion(blow: Blow, at_ms: number): Moment {
  const shown = figures(blow);
  if (!within(at_ms, [shown.start_ms, shown.end_ms])) {
    throw new Error("a moment from the hand's coming to the end of what is shown");
  }
  if (at_ms <= 0) return { hand_mm: blow.speed_m_s * at_ms, bend_mm: 0, broken: false };
  if (shown.breaks && at_ms >= shown.bend_ms) {
    const down = shown.break_mm + shown.after_m_s * (at_ms - shown.bend_ms);
    return { hand_mm: down, bend_mm: down, broken: true };
  }
  const { omega, rest, reach, lag } = swing(blow);
  const bend = 1000 * (rest + reach * Math.sin((omega * at_ms) / 1000 - lag));
  return { hand_mm: bend, bend_mm: bend, broken: false };
}

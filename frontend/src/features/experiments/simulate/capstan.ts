/**
 * The rope round the bollard, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/capstan.py` — the pairs of rope and
 * post with their static and sliding coefficients, the pulls that hold, stop,
 * haul and keep hauling, where the rope goes from where it went, the tension
 * along it, the turns it takes and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader winds the rope and moves the sliders, and the drawing,
 * the status and the chart follow at once. Closed forms, no time loop. Not
 * ported: the page's start, which the page takes from the defaults. A change to
 * the model is made in Python first.
 */

export const TURN_RAD = 2 * Math.PI;
export const G0 = 9.80665;
export const FIBRE_KINETIC = 0.93;
export const WIRE_KINETIC = 0.9;
export const MOST_TURNS = 10.0;
export const STEP_TURNS = 0.25;

export type Pair = "euler" | "climbing" | "wire" | "hmpe";
export type Motion = "rest" | "out" | "in";

/** Each pair's static and sliding coefficient, as the engine's `PAIRS`. */
export const PAIRS: Record<Pair, [number, number]> = {
  euler: [1 / 3, FIBRE_KINETIC / 3],
  climbing: [0.25, 0.23],
  wire: [0.15, 0.15 * WIRE_KINETIC],
  hmpe: [0.1, 0.1 * FIBRE_KINETIC],
};

const MOTIONS: readonly Motion[] = ["rest", "out", "in"];

/** The engine's `Bollard`: turns, the two coefficients, the boat's and the hand's pull in N, the post's radius. */
export interface Bollard {
  turns: number;
  mu_static: number;
  mu_kinetic: number;
  load_n: number;
  hand_n: number;
  radius_m: number;
}

/** The engine's `CapstanFigures`. */
export interface CapstanFigures {
  moving: Motion;
  angle_rad: number;
  per_turn: number;
  factor: number;
  share: number;
  hold_n: number;
  catch_n: number;
  haul_n: number;
  turns_hold: number;
  turns_catch: number;
  enough_turns: number | null;
  load_end_n: number;
  hand_end_n: number;
  friction_n: number;
  press_n_cm: number;
  hand_kg: number;
  load_t: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Bollard.__post_init__`: the same bounds, the same refusals. */
export function checkBollard(b: Bollard): void {
  if (!(finite(b.turns) && b.turns >= 0 && b.turns <= MOST_TURNS)) {
    throw new Error(`the rope lies naught to ${MOST_TURNS} turns round the post`);
  }
  if (!(finite(b.mu_static) && b.mu_static >= 0.01 && b.mu_static <= 1)) {
    throw new Error("the static coefficient is 0.01 to 1");
  }
  if (!(finite(b.mu_kinetic) && b.mu_kinetic > 0 && b.mu_kinetic <= b.mu_static)) {
    throw new Error("the sliding coefficient is above naught and at most the static one");
  }
  for (const force of [b.load_n, b.hand_n]) {
    if (!(finite(force) && force >= 1e-3 && force <= 1e10)) throw new Error("a pull is 1 mN to 10 GN");
  }
  if (!(finite(b.radius_m) && b.radius_m >= 0.005 && b.radius_m <= 1)) {
    throw new Error("the post's radius is 5 mm to 1 m");
  }
}

function motionOk(moving: string): void {
  if (!MOTIONS.includes(moving as Motion)) throw new Error("the rope rests, runs out or is hauled in");
}

/** `φ = 2π·n`. */
export function angleRad(b: Bollard): number {
  return TURN_RAD * b.turns;
}

/** `e^(2πμ)`: what one more turn multiplies the hold by. */
export function perTurn(mu: number): number {
  return Math.exp(TURN_RAD * mu);
}

/** `T_load·e^(−μs·φ)`: the least pull that holds at rest. */
export function holdN(b: Bollard): number {
  return b.load_n * Math.exp(-b.mu_static * angleRad(b));
}

/** `T_load·e^(−μk·φ)`: the least pull that stops a running rope. */
export function catchN(b: Bollard): number {
  return b.load_n * Math.exp(-b.mu_kinetic * angleRad(b));
}

/** `T_load·e^(μs·φ)`: the pull that starts hauling in. */
export function haulN(b: Bollard): number {
  return b.load_n * Math.exp(b.mu_static * angleRad(b));
}

/** `T_load·e^(μk·φ)`: the pull that keeps hauling. */
export function keepN(b: Bollard): number {
  return b.load_n * Math.exp(b.mu_kinetic * angleRad(b));
}

/** `n = ln(T_load/T_hand)/(2πμ)`, naught where the hand pulls as hard or harder. */
export function turnsTo(loadN: number, handN: number, mu: number): number {
  if (!(finite(loadN) && finite(handN) && loadN > 0 && handN > 0)) throw new Error("both pulls are above naught");
  if (!(finite(mu) && mu > 0)) throw new Error("a coefficient is above naught");
  return Math.max(0, Math.log(loadN / handN) / (TURN_RAD * mu));
}

/** The engine's `motion`: where the rope goes now, from where it went. */
export function motion(b: Bollard, before: Motion): Motion {
  motionOk(before);
  if (before === "out" && b.hand_n < catchN(b)) return "out";
  if (before === "in" && b.hand_n > keepN(b)) return "in";
  if (b.hand_n < holdN(b)) return "out";
  if (b.hand_n > haulN(b)) return "in";
  return "rest";
}

/** The rope's tension `theta` radians round the post from the load's end, as the engine's `tension_n`. */
export function tensionN(b: Bollard, moving: Motion, theta: number): number {
  motionOk(moving);
  const phi = angleRad(b);
  if (!(finite(theta) && theta >= 0 && theta <= phi)) {
    throw new Error("a point on the rope lies between its two ends on the post");
  }
  if (moving === "out") return b.hand_n * Math.exp(b.mu_kinetic * (phi - theta));
  if (moving === "in") return b.load_n * Math.exp(b.mu_kinetic * theta);
  const falling = b.load_n * Math.exp(-b.mu_static * theta);
  const rising = b.hand_n * Math.exp(-b.mu_static * (phi - theta));
  return Math.max(Math.min(b.load_n, b.hand_n), falling, rising);
}

/** The fewest quarter turns that hold, as the engine's `enough_turns`; null where none or too many. */
export function enoughTurns(b: Bollard, moving: Motion): number | null {
  motionOk(moving);
  if (b.load_n <= b.hand_n) return null;
  const mu = moving === "out" ? b.mu_kinetic : b.mu_static;
  const n = Math.ceil(turnsTo(b.load_n, b.hand_n, mu) / STEP_TURNS) * STEP_TURNS;
  return n <= MOST_TURNS ? n : null;
}

/** The page's numbers for `b`, the rope having gone `before`. */
export function figures(b: Bollard, before: Motion): CapstanFigures {
  checkBollard(b);
  const moving = motion(b, before);
  const phi = angleRad(b);
  const loadEnd = tensionN(b, moving, 0);
  const handEnd = tensionN(b, moving, phi);
  return {
    moving,
    angle_rad: phi,
    per_turn: perTurn(b.mu_static),
    factor: Math.exp(b.mu_static * phi),
    share: Math.exp(-b.mu_static * phi),
    hold_n: holdN(b),
    catch_n: catchN(b),
    haul_n: haulN(b),
    turns_hold: turnsTo(b.load_n, b.hand_n, b.mu_static),
    turns_catch: turnsTo(b.load_n, b.hand_n, b.mu_kinetic),
    enough_turns: enoughTurns(b, moving),
    load_end_n: loadEnd,
    hand_end_n: handEnd,
    friction_n: Math.abs(loadEnd - handEnd),
    press_n_cm: Math.max(loadEnd, handEnd) / (b.radius_m * 100),
    hand_kg: b.hand_n / G0,
    load_t: b.load_n / G0 / 1000,
  };
}

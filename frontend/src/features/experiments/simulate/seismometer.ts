/**
 * The mass that stays put, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/seismograph.py` — the settled answer to a swinging floor and the exact step
 * under any shaking — held to it by `simulate.test.ts`.
 *
 * Why here: the pen has to follow a hand at 60 frames a second. No route; a change to the model is made in Python first.
 */

const G0 = 9.80665;
export const STEP_S = 0.002;
const HAND_MM_S = 100;
export const PAPER_MM = 18;
export const GROUND_S: readonly [number, number] = [0.2, 10];
export const AMPLITUDE_MM: readonly [number, number] = [1, 10];
export const OWN_S: readonly [number, number] = [0.5, 10];
export const DAMPING: readonly [number, number] = [0.05, 1.5];
const MOST_STEPS = 300_000;

/** The engine's `Setup`. */
export interface Setup {
  shake: "wave" | "hand";
  ground_s: number;
  amplitude_mm: number;
  own_s: number;
  damping: number;
}

/** The engine's `Moment`. */
export interface Moment {
  steps: number;
  floor_mm: number;
  written_mm: number;
  speed_mm_s: number;
}

/** The engine's `Response`. */
export interface Response {
  paper: number;
  mass: number;
  push: number;
}

/** The engine's `SeismoFigures`. */
export interface SeismoFigures {
  paper: number;
  written_mm: number;
  mass_mm: number;
  floor_m_s2: number;
  string_m: number;
  next_swing: number;
}

/** The floor at rest, the mass too. */
export const REST: Moment = { steps: 0, floor_mm: 0, written_mm: 0, speed_mm_s: 0 };

/** The engine's `Setup.__post_init__`. */
function check(setup: Setup): void {
  if (setup.shake !== "wave" && setup.shake !== "hand") {
    throw new Error("the floor swings by itself or follows a hand");
  }
  const bounds: [number, readonly [number, number], string][] = [
    [setup.ground_s, GROUND_S, "the floor's period is 0.2 to 10 s"],
    [setup.amplitude_mm, AMPLITUDE_MM, "the floor goes 1 to 10 mm to either side"],
    [setup.own_s, OWN_S, "the mass's own period is 0.5 to 10 s"],
    [setup.damping, DAMPING, "the damping is 0.05 to 1.5"],
  ];
  for (const [value, [low, high], words] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(words);
  }
}

/** The settled answer to a floor that swings once in `ground_s`. */
export function response(ground_s: number, own_s: number, damping: number): Response {
  const r = own_s / ground_s;
  const below = Math.hypot(1 - r * r, 2 * damping * r);
  return { paper: (r * r) / below, mass: Math.hypot(1, 2 * damping * r) / below, push: 1 / below };
}

/** The page's numbers for the floor's steady swing. */
export function figures(setup: Setup): SeismoFigures {
  check(setup);
  const settled = response(setup.ground_s, setup.own_s, setup.damping);
  const omega = (2 * Math.PI) / setup.ground_s;
  const h = setup.damping;
  return {
    paper: settled.paper,
    written_mm: setup.amplitude_mm * settled.paper,
    mass_mm: setup.amplitude_mm * settled.mass,
    floor_m_s2: (omega * omega * setup.amplitude_mm) / 1000,
    string_m: G0 * (setup.own_s / (2 * Math.PI)) ** 2,
    next_swing: h < 1 ? Math.exp((-Math.PI * h) / Math.sqrt(1 - h * h)) : 0,
  };
}

/** One step of the mass swinging freely against the floor: the new way and speed from the old. */
function free(setup: Setup): [number, number, number, number] {
  const omega = (2 * Math.PI) / setup.own_s;
  const h = setup.damping;
  const decay = Math.exp(-h * omega * STEP_S);
  const root = omega * Math.sqrt(Math.abs(1 - h * h));
  const turn = root * STEP_S;
  let [even, odd] = [1, STEP_S];
  if (turn >= 1e-9) {
    [even, odd] = h < 1 ? [Math.cos(turn), Math.sin(turn) / root] : [Math.cosh(turn), Math.sinh(turn) / root];
  }
  const pull = h * omega * odd;
  return [decay * (even + pull), decay * odd, -decay * omega * omega * odd, decay * (even - pull)];
}

/** `steps` steps on: the floor in its swing, or on its way to `target_mm` where a hand holds it. */
export function advance(setup: Setup, now: Moment, steps: number, target_mm = 0): Moment {
  check(setup);
  if (!(Number.isInteger(steps) && steps >= 0 && steps <= MOST_STEPS)) {
    throw new Error("the clock goes on by naught to 300000 whole steps");
  }
  if (!(Math.abs(target_mm) <= AMPLITUDE_MM[1])) throw new Error("a hand moves the floor by at most 10 mm");
  const [wayWay, waySpeed, speedWay, speedSpeed] = free(setup);
  const most = HAND_MM_S * STEP_S;
  let { floor_mm: x, written_mm: z, speed_mm_s: u } = now;
  for (let k = now.steps + 1; k <= now.steps + steps; k++) {
    const further =
      setup.shake === "wave"
        ? setup.amplitude_mm * Math.sin((2 * Math.PI * k * STEP_S) / setup.ground_s)
        : x + Math.min(most, Math.max(-most, target_mm - x));
    const speed = (further - x) / STEP_S;
    const apart = speed - u;
    const after = speedWay * z + speedSpeed * apart;
    z = wayWay * z + waySpeed * apart;
    x = further;
    u = speed - after;
  }
  return { steps: now.steps + steps, floor_mm: x, written_mm: z, speed_mm_s: u };
}

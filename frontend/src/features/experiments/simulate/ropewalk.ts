/**
 * The rope walker's pole, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/balance_walk.py` — body and pole about the rope, how slowly they
 * tip, how late an answer may come and by what share it may be wrong, the page's figures and the time loop
 * of the walker let go, held by a late answer or by the visitor's hand — held to it by `simulate.test.ts`.
 *
 * Why here: the walker answers a hand at 60 frames a second. A change to the model is made in Python first.
 */

const G_M_S2 = 9.81;
const BODY_KG = 78;
const CENTRE_M = 0.997;
const BODY_KG_M2 = 14.69;
export const POLE_KG = 13;
export const NOVICE_SHARE = 0.141;
export const START_RAD = (1 * Math.PI) / 180;
export const FALL_RAD = (30 * Math.PI) / 180;
const PUSH_N_M_S = 10;
const HAND_N_M = 80;
export const MOST_DROOP = 1 / 6;
const MOST_KG = 25;
const LENGTH_M = [1, 15] as const;
const DELAY_S = [0.05, 1.5] as const;
export const STEP_S = 0.005;
const HALVINGS = 60;
const PARTS = 400;

/** The engine's `Setup`: the pole's mass (naught: none), its length and droop, and how late the walker answers. */
export interface Setup {
  pole_kg: number;
  pole_m: number;
  droop_m: number;
  delay_s: number;
}

/** Who holds the walker: nobody, the reckoned walker who answers late, the visitor. */
export type Holder = "none" | "reflex" | "own";

/** The engine's `WalkFigures`. */
export interface WalkFigures {
  inertia_kg_m2: number;
  inertia_times: number;
  slowness_s: number;
  slowness_times: number;
  fall_s: number;
  critical_s: number;
  tolerance: number | null;
  room: "none" | "narrow" | "wide";
  hand_limit_s: number;
  centre_m: number;
  hang_m: number | null;
}

type State = readonly [tilt: number, speed: number];

/** The engine's `Walk`: the time, whether he has fallen, and tilt and speed since a reaction time ago. */
export interface Walk {
  t_s: number;
  fallen: boolean;
  past: readonly State[];
}

const within = (v: number, low: number, high: number) => v >= low && v <= high;

function checkSetup(s: Setup): void {
  if (!within(s.pole_kg, 0, MOST_KG)) throw new Error(`the pole weighs 0 to ${MOST_KG} kg`);
  if (!within(s.pole_m, LENGTH_M[0], LENGTH_M[1])) {
    throw new Error(`the pole is ${LENGTH_M[0]} to ${LENGTH_M[1]} m long`);
  }
  if (!within(s.droop_m, 0, s.pole_m * MOST_DROOP * (1 + 1e-12))) {
    throw new Error("the pole's ends droop by at most a sixth of its length");
  }
  if (!within(s.delay_s, DELAY_S[0], DELAY_S[1])) {
    throw new Error(`the reaction time is ${DELAY_S[0]} to ${DELAY_S[1]} s`);
  }
}

function inertiaKgM2(s: Setup): number {
  const [h, sag] = [CENTRE_M, s.droop_m];
  const pole = s.pole_kg * (s.pole_m ** 2 / 12 + h * h - (2 * h * sag) / 3 + (sag * sag) / 5);
  return BODY_KG_M2 + BODY_KG * CENTRE_M ** 2 + pole;
}

const weightNM = (s: Setup) => G_M_S2 * (BODY_KG * CENTRE_M + s.pole_kg * (CENTRE_M - s.droop_m / 3));

const slownessS = (s: Setup) => Math.sqrt(inertiaKgM2(s) / weightNM(s));

function fallS(slowness: number): number {
  const k = Math.sin(START_RAD / 2);
  const end = Math.acosh(Math.sin(FALL_RAD / 2) / k);
  const width = end / PARTS;
  let total = 0;
  for (let i = 0; i <= PARTS; i += 1) {
    const weight = i === 0 || i === PARTS ? 1 : i % 2 ? 4 : 2;
    total += weight / Math.sqrt(1 - (k * Math.cosh(i * width)) ** 2);
  }
  return (slowness * total * width) / 3;
}

/** `p(ω)·τ²` at `ω·τ = turn`: the edge of the region that holds. */
const edge = (x2: number, turn: number) => (x2 + turn * turn) * Math.cos(turn);

/** The middle of the region of gains that holds him, and its stability radius; null where none does. */
function gains(slowness: number, delay: number): readonly [p: number, d: number, tolerance: number] | null {
  const x2 = (delay / slowness) ** 2;
  if (x2 >= 2) return null;
  let low = 0;
  let high = Math.PI / 2;
  for (let i = 0; i < HALVINGS; i += 1) {
    const mid = (low + high) / 2;
    if (2 * mid * Math.cos(mid) > (x2 + mid * mid) * Math.sin(mid)) low = mid;
    else high = mid;
  }
  const most = edge(x2, low);
  high = Math.PI / 2;
  for (let i = 0; i < HALVINGS; i += 1) {
    const mid = (low + high) / 2;
    if (edge(x2, mid) > x2) low = mid;
    else high = mid;
  }
  const far = ((x2 + low * low) * Math.sin(low)) / low;
  return [(x2 + most) / 2 / delay ** 2, (x2 + far) / 2 / delay, (most - x2) / (most + x2)];
}

/** At rest, 1° off; before that upright. */
export function begin(s: Setup): Walk {
  checkSetup(s);
  const steps = Math.max(1, Math.round(s.delay_s / STEP_S));
  const upright = Array.from({ length: steps }, (): State => [0, 0]);
  return { t_s: 0, fallen: false, past: [...upright, [START_RAD, 0]] };
}

export const tiltOf = (walk: Walk): number => walk.past[walk.past.length - 1][0];

/** The same push for everyone. */
export function pushed(s: Setup, walk: Walk): Walk {
  const [tilt, speed] = walk.past[walk.past.length - 1];
  return { ...walk, past: [...walk.past.slice(0, -1), [tilt, speed + PUSH_N_M_S / inertiaKgM2(s)]] };
}

function moved(a: number, [tilt, speed]: State, first: number, last: number): State {
  const h = STEP_S;
  const middle = (first + last) / 2;
  const k1 = a * Math.sin(tilt) + first;
  const v2 = speed + (h / 2) * k1;
  const k2 = a * Math.sin(tilt + (h / 2) * speed) + middle;
  const v3 = speed + (h / 2) * k2;
  const k3 = a * Math.sin(tilt + (h / 2) * v2) + middle;
  const v4 = speed + h * k3;
  const k4 = a * Math.sin(tilt + h * v3) + last;
  return [tilt + (h / 6) * (speed + 2 * v2 + 2 * v3 + v4), speed + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)];
}

/** `steps` steps on; `hand` is −1, 0 or 1 of the visitor's full moment. */
export function later(s: Setup, walk: Walk, steps: number, holder: Holder, hand = 0): Walk {
  const slowness = slownessS(s);
  const a = 1 / slowness ** 2;
  const [p, d] = gains(slowness, s.delay_s) ?? [a, a * s.delay_s];
  const own = holder === "own" ? (hand * HAND_N_M) / inertiaKgM2(s) : 0;
  const pull = ([tilt, speed]: State) => (holder === "reflex" ? -p * tilt - d * speed : own);
  const past = [...walk.past];
  const keep = past.length;
  let { t_s, fallen } = walk;
  for (let i = 0; i < steps && !fallen; i += 1) {
    const n = past.length;
    const next = moved(a, past[n - 1], pull(past[n - keep]), pull(past[n - keep + 1]));
    past.push(next);
    t_s += STEP_S;
    fallen = Math.abs(next[0]) >= FALL_RAD;
  }
  return { t_s, fallen, past: past.slice(-keep) };
}

/** The page's numbers for one setup. */
export function figures(s: Setup): WalkFigures {
  checkSetup(s);
  const alone: Setup = { ...s, pole_kg: 0, droop_m: 0 };
  const inertia = inertiaKgM2(s);
  const slowness = slownessS(s);
  const held = gains(slowness, s.delay_s);
  return {
    inertia_kg_m2: inertia,
    inertia_times: inertia / inertiaKgM2(alone),
    slowness_s: slowness,
    slowness_times: slowness / slownessS(alone),
    fall_s: fallS(slowness),
    critical_s: Math.sqrt(2) * slowness,
    tolerance: held ? held[2] : null,
    room: held === null ? "none" : held[2] < NOVICE_SHARE ? "narrow" : "wide",
    hand_limit_s: Math.log(2) * slowness,
    centre_m: weightNM(s) / (G_M_S2 * (BODY_KG + s.pole_kg)),
    hang_m: s.pole_kg > 0 ? CENTRE_M * (1 + BODY_KG / s.pole_kg) : null,
  };
}

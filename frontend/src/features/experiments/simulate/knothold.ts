/**
 * The rope that pins itself down, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hitch_friction.py` (the pinch, the friction from which the hitch holds by itself and the
 * page's figures), held to it by `simulate.test.ts`.
 *
 * Why here: the drawing and the charts follow the sliders at once. Closed forms and one halving, no time loop. Not ported: the
 * page's start, which it takes from the defaults. A change to the model is made in Python first.
 */

/** The bounds: the friction of rope on post, the two diameters, mm, the load and the hand at the free end, N. */
export const FRICTION: readonly [number, number] = [0.05, 0.5];
export const ROPE_MM: readonly [number, number] = [2, 20];
export const POST_MM: readonly [number, number] = [40, 1000];
export const LOAD_N: readonly [number, number] = [100, 5000];
export const HAND_N: readonly [number, number] = [0, 100];

const MOST_RATIO = ROPE_MM[1] / POST_MM[0];
const HALVINGS = 60;

/** Tied in a clove hitch, or only wound twice round the post. */
export type Way = "hitch" | "turns";

/** The engine's `Setup`. */
export interface Setup {
  way: Way;
  friction: number;
  rope_mm: number;
  post_mm: number;
  load_n: number;
  hand_n: number;
}

/** The engine's `KnotholdFigures`. */
export interface KnotholdFigures {
  turn: number;
  pinch: number;
  gain: number;
  locks: boolean;
  holds: boolean;
  tensions_n: [number, number, number, number, number];
  press_n: number;
  threshold: number | null;
  post_most_mm: number | null;
}

const within = (value: number, [lo, hi]: readonly [number, number]) => value >= lo && value <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (setup.way !== "hitch" && setup.way !== "turns")
    throw new Error("the rope is tied in a hitch or only wound in turns");
  if (!within(setup.friction, FRICTION)) throw new Error("the friction coefficient is 0.05 to 0.5");
  if (!within(setup.rope_mm, ROPE_MM)) throw new Error("the rope is 2 to 20 mm thick");
  if (!within(setup.post_mm, POST_MM)) throw new Error("the post is 40 to 1000 mm thick");
  if (!within(setup.load_n, LOAD_N)) throw new Error("the load pulls with 100 to 5000 N");
  if (!within(setup.hand_n, HAND_N)) throw new Error("the hand holds with 0 to 100 N");
}

function squeeze(ratio: number): number {
  return (4 * Math.sqrt(ratio + 2 * ratio * ratio)) / (1 + 3 * ratio);
}

/** The friction from which a hitch holds by itself, for a rope of `ratio` times the post's diameter. */
export function threshold(ratio: number): number {
  let low = 0;
  let high = 1;
  const press = squeeze(ratio);
  for (let k = 0; k < HALVINGS; k += 1) {
    const middle = (low + high) / 2;
    if (press * middle * Math.exp(2 * Math.PI * middle) < 1) low = middle;
    else high = middle;
  }
  return high;
}

function leastRatio(friction: number): number | null {
  const press = Math.exp(-2 * Math.PI * friction) / friction;
  if (press > squeeze(MOST_RATIO)) return null;
  const a = 32 - 9 * press ** 2;
  const b = 16 - 6 * press ** 2;
  const c = press ** 2;
  return (2 * c) / (b + Math.sqrt(b * b + 4 * a * c));
}

export function figures(setup: Setup): KnotholdFigures {
  checkSetup(setup);
  const hitch = setup.way === "hitch";
  const ratio = setup.rope_mm / setup.post_mm;
  const turn = Math.exp(2 * Math.PI * setup.friction);
  const share = hitch ? squeeze(ratio) : 0;
  const pinch = setup.friction * share;
  const middle = setup.load_n / (turn + pinch);
  const needed = Math.max(0, middle / turn - pinch * middle);
  const least = hitch ? leastRatio(setup.friction) : null;
  return {
    turn,
    pinch,
    gain: pinch * turn,
    locks: pinch * turn >= 1,
    holds: setup.hand_n >= needed,
    tensions_n: [needed, middle / turn, middle, turn * middle, setup.load_n],
    press_n: share * middle,
    threshold: hitch ? threshold(ratio) : null,
    post_most_mm: least === null ? null : setup.rope_mm / least,
  };
}

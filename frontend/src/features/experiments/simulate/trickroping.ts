/**
 * The lasso that lies flat in the air, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/flat_loop_lasso.py` —
 * the loop's balance, the loop at any size, and how it opens or falls shut — held to it by `simulate.test.ts`.
 *
 * Why here: the loop follows the hand's speed at 60 frames a second. Not ported: the exhibit's lasso, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

const GRAVITY = 9.81;
const PACE_S = 0.5;
/** A loop with less of the rope than this counts as shut. */
export const SHUT_SHARE = 0.1;
const STEP_S = 0.005;
const TAU = 2 * Math.PI;
/** With this share of the rope in the loop the spoke would lie level. */
const LEVEL_SHARE = TAU / (TAU + 1);

/** The engine's `Lasso`: the rope's length, m, and mass, g/m, the hand's turns a second, the loop's share of the rope at the start. */
export interface Lasso {
  rope_m: number;
  gram_per_m: number;
  hand_hz: number;
  start_share: number;
}

/** The engine's `Balance`: nought for the last two if the hand is too slow for any loop. */
export interface Balance {
  least_hz: number;
  least_share: number;
  tipping_share: number;
  open_share: number;
}

/** The engine's `Loop`. */
export interface Loop {
  radius_m: number;
  spoke_m: number;
  angle_deg: number;
  drop_m: number;
  speed_m_s: number;
  spin_n: number;
  carry_n: number;
  tilt_deg: number;
}

function within(name: string, v: number, lowest: number, highest: number): void {
  if (!(Number.isFinite(v) && v >= lowest && v <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
}

/** The engine's `Lasso.__post_init__`: the same bounds, the same refusals. */
function checkLasso(lasso: Lasso): void {
  within("rope_m", lasso.rope_m, 1, 8);
  within("gram_per_m", lasso.gram_per_m, 5, 500);
  within("hand_hz", lasso.hand_hz, 0.5, 3.5);
  within("start_share", lasso.start_share, 0.15, 0.86);
}

function checkShare(share: number): void {
  if (!(share > 0 && share < LEVEL_SHARE)) throw new Error("share must be above 0 and leave the spoke sloping");
}

/** `sin θ = r/L`: the loop's radius over the spoke's length. */
const sineOf = (share: number) => share / (TAU * (1 - share));
const degrees = (angle: number) => (angle * 180) / Math.PI;

/** Where `isLow` turns false between `from` and `to`. */
function halved(from: number, to: number, isLow: (v: number) => boolean): number {
  let [low, high] = [from, to];
  for (let i = 0; i < 80; i++) {
    const middle = (low + high) / 2;
    if (isLow(middle)) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** The hand's speed at which the two pulls are equal with `share` of the rope in the loop, turns a second. */
export function balanceHz(ropeM: number, share: number): number {
  within("rope_m", ropeM, 1, 8);
  checkShare(share);
  const sine = sineOf(share);
  const radius = (share * ropeM) / TAU;
  return Math.sqrt((GRAVITY * (TAU + sine)) / (radius * Math.sqrt(1 - sine ** 2))) / TAU;
}

/** The share that asks for the slowest hand. */
function leastShare(): number {
  const sine = halved(0.1, 0.9, (s) => 1 / (TAU + s) - 1 / (s * (TAU * s + 1)) + s / (1 - s ** 2) < 0);
  return (TAU * sine) / (1 + TAU * sine);
}

/** The slowest hand for the rope, and the two loops the hand's speed can hold. */
export function balance(lasso: Lasso): Balance {
  checkLasso(lasso);
  const best = leastShare();
  const least = balanceHz(lasso.rope_m, best);
  const holds = lasso.hand_hz >= least;
  return {
    least_hz: least,
    least_share: best,
    tipping_share: holds ? halved(1e-6, best, (q) => balanceHz(lasso.rope_m, q) > lasso.hand_hz) : 0,
    open_share: holds ? halved(best, LEVEL_SHARE - 1e-9, (q) => balanceHz(lasso.rope_m, q) < lasso.hand_hz) : 0,
  };
}

/** The loop with `share` of the rope in it. */
export function loop(lasso: Lasso, share: number): Loop {
  checkLasso(lasso);
  checkShare(share);
  const sine = sineOf(share);
  const cosine = Math.sqrt(1 - sine ** 2);
  const radius = (share * lasso.rope_m) / TAU;
  const spoke = (1 - share) * lasso.rope_m;
  const speed = TAU * lasso.hand_hz * radius;
  const density = lasso.gram_per_m / 1000;
  // Tully and McDonald's (18), over the loop's weight: the eye weighs sin θ/2π of it, the spoke 1/(2π·sin θ).
  const eye = sine / TAU;
  const rest = 1 / (TAU * sine);
  const held = ((TAU + sine) / cosine) * (3 / 4 + eye + rest / 3) - ((1 + eye + rest / 2) * sine) / cosine;
  return {
    radius_m: radius,
    spoke_m: spoke,
    angle_deg: degrees(Math.asin(sine)),
    drop_m: spoke * cosine,
    speed_m_s: speed,
    spin_n: density * speed ** 2,
    carry_n: (density * GRAVITY * radius * (TAU + sine)) / cosine,
    tilt_deg: degrees(1 / held),
  };
}

/** `dq/dt`, 1/s. */
function rate(lasso: Lasso, share: number): number {
  const sine = sineOf(share);
  const radius = (share * lasso.rope_m) / TAU;
  // The spinning loop's pull over the one the spoke needs; with a level spoke no pull would carry the loop.
  const ratio =
    ((TAU * lasso.hand_hz) ** 2 * radius * Math.sqrt(Math.max(0, 1 - sine ** 2))) / (GRAVITY * (TAU + sine));
  return ((share / PACE_S) * (ratio - 1)) / (ratio + 1);
}

/** The loop's share of the rope `seconds` later; a loop once shut stays shut. */
export function advance(lasso: Lasso, share: number, seconds: number): number {
  checkLasso(lasso);
  if (!(Number.isFinite(seconds) && seconds >= 0 && seconds <= 60)) throw new Error("seconds must be 0 to 60");
  const count = Math.ceil(seconds / STEP_S);
  const h = seconds / count;
  let q = share;
  for (let i = 0; i < count; i++) {
    if (q <= SHUT_SHARE) return SHUT_SHARE;
    const k1 = rate(lasso, q);
    const k2 = rate(lasso, q + (h / 2) * k1);
    const k3 = rate(lasso, q + (h / 2) * k2);
    const k4 = rate(lasso, q + h * k3);
    q = Math.min(q + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4), LEVEL_SHARE - 1e-6);
  }
  return Math.max(q, SHUT_SHARE);
}

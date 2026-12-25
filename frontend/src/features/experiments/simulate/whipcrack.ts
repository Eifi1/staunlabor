/**
 * The whip that outruns sound, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/whip_crack.py` — the share of the cord that still moves, the strand's speed from
 * the energy, where the tip and the loop reach the speed of sound, and the clock along the loop's way — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the sliders and the loop, and the drawing and the chart follow at once. A change to the model
 * is made in Python first.
 */

export const SOUND_M_S = 343.0;
export const STEPS = 400;
export const LENGTH_M: [number, number] = [1.0, 5.0];
export const TIP_SHARE: [number, number] = [0.05, 1.0];
export const HAND_M_S: [number, number] = [5.0, 15.0];
export const PULL_M_S: [number, number] = [0.0, 10.0];
export const LOOP_M: [number, number] = [0.05, 0.4];

/** The engine's `Whip`: the cord's length, the tip's thickness over the grip's, the hand's speed, its pull back, the loop's
 *  height. */
export interface Whip {
  length_m: number;
  tip_share: number;
  hand_m_s: number;
  pull_m_s: number;
  loop_m: number;
}

/** The engine's `WhipFigures`. */
export interface WhipFigures {
  tip_m_s: number;
  loop_m_s: number;
  share: number;
  momentum: number;
  end_tip_m_s: number;
  end_loop_m_s: number;
  gain: number;
  tip_sound_m: number | null;
  crack_m: number | null;
}

/** The engine's `Whip.__post_init__`: the same bounds, the same refusals. */
function checkWhip(whip: Whip): void {
  const bounds: [string, number, [number, number]][] = [
    ["length, m,", whip.length_m, LENGTH_M],
    ["tip's share of the thickness", whip.tip_share, TIP_SHARE],
    ["hand's speed, m/s,", whip.hand_m_s, HAND_M_S],
    ["pull, m/s,", whip.pull_m_s, PULL_M_S],
    ["loop's height, m,", whip.loop_m, LOOP_M],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(`the ${name} is ${low} to ${high}`);
  }
  if (whip.pull_m_s > whip.hand_m_s) throw new Error("the hand draws back no faster than it threw");
}

/** `m/M = (r³ − τ³)/(1 − τ³)`: the share of the cord's mass in its last `left` metres. */
export function movingShare(whip: Whip, left: number): number {
  const k = left / whip.length_m;
  const tip = whip.tip_share;
  const r = tip + (1 - tip) * k;
  return (k * (r * r + r * tip + tip * tip)) / (1 + tip + tip * tip);
}

/** `w = (v₀ + u)·√(M/m)`: how fast the moving strand goes, seen from the hand. */
export function strandMS(whip: Whip, left: number): number {
  return (whip.hand_m_s + whip.pull_m_s) / Math.sqrt(movingShare(whip, left));
}

/** How much cord is left when `share` of the mass still moves. */
function leftAtShare(whip: Whip, share: number): number {
  const tip = whip.tip_share;
  if (tip === 1) return share * whip.length_m;
  const r = Math.cbrt(tip ** 3 + share * (1 - tip ** 3));
  return (whip.length_m * (r - tip)) / (1 - tip);
}

/** How much cord is left when the strand has the speed `strand`; null where the loop opens before. */
function leftAtStrand(whip: Whip, strand: number): number | null {
  const left = leftAtShare(whip, ((whip.hand_m_s + whip.pull_m_s) / strand) ** 2);
  return left >= whip.loop_m ? left : null;
}

/** When the loop has gone 0, 1, … `STEPS` equal parts of its way, seconds: Simpson's rule on each. */
export function clock(whip: Whip): number[] {
  checkWhip(whip);
  const step = (whip.length_m - whip.loop_m) / STEPS;
  const slow = Array.from({ length: 2 * STEPS + 1 }, (_, k) => 2 / strandMS(whip, whip.length_m - (k * step) / 2));
  const times = [0];
  for (let k = 0; k < STEPS; k++) {
    times.push(times[k] + (step / 6) * (slow[2 * k] + 4 * slow[2 * k + 1] + slow[2 * k + 2]));
  }
  return times;
}

/** The page's numbers for `whip` with `left` metres of its cord still moving. */
export function figures(whip: Whip, left: number): WhipFigures {
  checkWhip(whip);
  if (!(left >= whip.loop_m && left <= whip.length_m)) {
    throw new Error("the loop runs until what is left is as long as it is high");
  }
  const pull = whip.pull_m_s;
  const strand = strandMS(whip, left);
  const end = strandMS(whip, whip.loop_m);
  const share = movingShare(whip, left);
  return {
    tip_m_s: strand - pull,
    loop_m_s: strand / 2 - pull,
    share,
    momentum: Math.sqrt(share),
    end_tip_m_s: end - pull,
    end_loop_m_s: end / 2 - pull,
    gain: end / (whip.hand_m_s + pull),
    tip_sound_m: leftAtStrand(whip, SOUND_M_S + pull),
    crack_m: leftAtStrand(whip, 2 * (SOUND_M_S + pull)),
  };
}

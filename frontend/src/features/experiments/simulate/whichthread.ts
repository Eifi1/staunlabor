/**
 * Which thread snaps, in the browser: a port of `backend/staunlabor/domain/experiments/two_threads.py` — a ball between two threads, a pull that
 * grows evenly, what each thread carries, which one snaps and when, and where the border lies — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing moves at 60 frames a second and follows the sliders at once. Closed forms, no time loop. A change to the
 * model is made in Python first.
 */

import { G } from "./constants";

export type Thread = "sewing" | "fishing";

/** What a thread holds, N, and its spring constant times its length, N. */
const THREADS: Record<Thread, [number, number]> = { sewing: [12, 85], fishing: [30, 120] };

/** The engine's `Pull`: the thread, how long the hand takes to the force that snaps it, the ball's mass, each thread's length. */
export interface Pull {
  thread: Thread;
  pull_s: number;
  mass_kg: number;
  length_m: number;
}

/** The engine's `ThreadFigures`. */
export interface ThreadFigures {
  strength_n: number;
  weight_n: number;
  stiffness_n_m: number;
  swing_s: number;
  breaks: "upper" | "lower";
  break_s: number;
  upper_break_n: number;
  lower_break_n: number;
  border_s: number;
  windows_s: [number, number][];
  best_mass_kg: number;
  best_border_s: number;
  time_s: number;
  upper_n: number;
  lower_n: number;
  ball_m: number;
}

const within = (x: number, low: number, high: number) => Number.isFinite(x) && x >= low && x <= high;

/** The engine's `Pull.__post_init__`: the same bounds, the same refusals. */
function checkPull(p: Pull): void {
  if (!Object.hasOwn(THREADS, p.thread)) throw new Error("the thread is for sewing or for fishing");
  if (!within(p.pull_s, 0.01, 3)) throw new Error("the pull takes 0.01 to 3 s");
  if (!within(p.mass_kg, 0.05, 1.2)) throw new Error("the ball weighs 0.05 to 1.2 kg");
  if (!within(p.length_m, 0.1, 1)) throw new Error("a thread is 0.1 to 1 m long");
}

/** Where `rising` passes naught. */
function root(rising: (x: number) => number, from: number, to: number): number {
  let [low, high] = [from, to];
  for (let k = 0; k < 60; k += 1) {
    const middle = (low + high) / 2;
    if (rising(middle) > 0) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

/** The ranges of `u` with `sin(u)/u > share`, the first from naught. */
function windowsOf(share: number): [number, number][] {
  const found: [number, number][] = [[0, root((u) => share * u - Math.sin(u), 1e-9, Math.PI)]];
  for (let turn = 1; ; turn += 1) {
    const start = 2 * Math.PI * turn;
    // sin(u)/u is largest where tan u = u.
    const top = root((u) => Math.sin(u) - u * Math.cos(u), start, start + Math.PI / 2);
    if (Math.sin(top) <= share * top) return found;
    const opens = root((u) => Math.sin(u) - share * u, start, top);
    found.push([opens, root((u) => share * u - Math.sin(u), top, start + Math.PI)]);
  }
}

/** The page's numbers when `share` of the time until the snap is over. */
export function figures(p: Pull, share: number): ThreadFigures {
  checkPull(p);
  if (!within(share, 0, 1)) throw new Error("the moment lies between the pull's start and the snap");
  const [strength, timesLength] = THREADS[p.thread];
  const [weight, stiffness] = [p.mass_kg * G, timesLength / p.length_m];
  const omega = Math.sqrt(stiffness / p.mass_kg);
  const rate = strength / p.pull_s;
  /** How far the ball has moved, times the stiffness. */
  const moved = (t: number) => rate * (t - Math.sin(omega * t) / omega);
  const lower = weight + moved(p.pull_s) < strength;
  const snap = lower ? p.pull_s : root((t) => weight + moved(t) - strength, 0, p.pull_s);
  const [first, ...others] = windowsOf(weight / strength).map(([a, b]): [number, number] => [a / omega, b / omega]);
  const best = root((u) => -Math.sin(u) - u * Math.cos(u), Math.PI / 2, Math.PI);
  const now = share * snap;
  return {
    strength_n: strength,
    weight_n: weight,
    stiffness_n_m: stiffness,
    swing_s: (2 * Math.PI) / omega,
    breaks: lower ? "lower" : "upper",
    break_s: snap,
    upper_break_n: weight + moved(snap),
    lower_break_n: rate * snap,
    border_s: first[1],
    windows_s: others,
    best_mass_kg: (strength * Math.sin(best)) / (best * G),
    best_border_s: Math.sqrt((best * Math.sin(best) * strength) / (stiffness * G)),
    time_s: now,
    upper_n: weight + moved(now),
    lower_n: rate * now,
    ball_m: moved(now) / stiffness,
  };
}

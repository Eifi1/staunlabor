/**
 * The chain reaction on a leash, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/chain_reaction.py` — the neutrons that
 * follow on a thousand, at once and late, how long the power takes to double with the
 * latecomers and without them, its first jump, where the brake of warmth brings it to
 * rest, and point kinetics with six groups stepped by Runge–Kutta — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader moves the rods while the chain runs, and the lamp follows at
 * once. Not ported: the page's start, which comes with the defaults, and the figures
 * the prose quotes (Oklo, the heat after switching off, the mean delay).
 * A change to the model is made in Python first.
 */

export const GROUPS = [
  [0.0124, 0.000215],
  [0.0305, 0.001424],
  [0.111, 0.001274],
  [0.301, 0.002568],
  [1.14, 0.000748],
  [3.01, 0.000273],
] as const;
export const BETA = GROUPS.reduce((sum, [, share]) => sum + share, 0);
export const GENERATION_S = 1e-4;
export const BRAKE = 0.005;
export const WARM_S = 5.0;
export const STEP_S = 2e-3;
export const AWAY = 1000.0;
export const OUT = 1e-3;
export const LOWEST = 980.0;
export const HIGHEST = 1010.0;

const MODES = ["late", "none", "warm"] as const;
/** With the latecomers, without them, or with them and the brake of warmth. */
export type Mode = (typeof MODES)[number];

/** The engine's `Chain`. */
export interface Chain {
  next_per_1000: number;
  mode: Mode;
}

/** The engine's `State`: the core at one moment, in multiples of the start. */
export interface State {
  t_s: number;
  power: number;
  warmth: number;
  waiting: readonly number[];
}

/** The engine's `ReactorFigures`. */
export interface ReactorFigures {
  reactivity: number;
  at_once: number;
  late: number;
  waits: boolean;
  twofold_s: number | null;
  bare_twofold_s: number | null;
  jump: number | null;
  settles: number;
}

/** The engine's `Chain.__post_init__`: the same bounds, the same refusals. */
function checkChain(chain: Chain): void {
  if (!(chain.next_per_1000 >= LOWEST && chain.next_per_1000 <= HIGHEST)) {
    throw new Error(`the rods let ${LOWEST} to ${HIGHEST} neutrons follow on a thousand`);
  }
  if (!MODES.includes(chain.mode)) throw new Error(`a chain runs as one of ${MODES.join(", ")}`);
}

function reactivity(k: number): number {
  return (k - 1) / k;
}

function reactivityFor(perS: number): number {
  return perS * GENERATION_S + GROUPS.reduce((sum, [decay, share]) => sum + (share * perS) / (perS + decay), 0);
}

function rate(rho: number): number {
  if (rho === 0) return 0;
  let [low, high] = rho > 0 ? [0, rho / GENERATION_S] : [-GROUPS[0][0], 0];
  for (let i = 0; i < 100; i++) {
    const middle = (low + high) / 2;
    if (middle === low || middle === high) break;
    if (reactivityFor(middle) < rho) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function jump(rho: number): number | null {
  return rho < BETA ? BETA / (BETA - rho) : null;
}

export function figures(chain: Chain): ReactorFigures {
  checkChain(chain);
  const k = chain.next_per_1000 / 1000;
  const rho = reactivity(k);
  const now = k * (1 - BETA);
  return {
    reactivity: rho,
    at_once: 1000 * now,
    late: 1000 * k * BETA,
    waits: now < 1,
    twofold_s: rho === 0 ? null : Math.log(2) / Math.abs(rate(rho)),
    bare_twofold_s: rho === 0 ? null : Math.log(2) / Math.abs(rho / GENERATION_S),
    jump: jump(rho),
    settles: Math.max(0, 1 + rho / BRAKE),
  };
}

export function even(): State {
  return { t_s: 0, power: 1, warmth: 1, waiting: GROUPS.map(() => 1) };
}

/** The engine's `State.ended`: whether the model has stopped, run away or gone out. */
export function ended(state: State): boolean {
  return !(state.power > OUT && state.power < AWAY);
}

/** The waiting nuclei of all groups together, in multiples of the start. */
export function waitingAll(state: State): number {
  const all = GROUPS.reduce((sum, [decay, share]) => sum + share / decay, 0);
  return GROUPS.reduce((sum, [decay, share], i) => sum + (share / decay) * state.waiting[i], 0) / all;
}

function slopesOf(chain: Chain): (y: number[]) => number[] {
  const rho = reactivity(chain.next_per_1000 / 1000);
  const late = chain.mode !== "none";
  const brake = chain.mode === "warm" ? BRAKE : 0;
  return (y) => {
    const [n, w] = y;
    const now = rho - brake * (w - 1);
    const out = [0, (n - w) / WARM_S];
    let fed = 0;
    GROUPS.forEach(([decay, share], i) => {
      out.push(decay * (n - y[2 + i]));
      fed += share * y[2 + i];
    });
    out[0] = (late ? (now - BETA) * n + fed : now * n) / GENERATION_S;
    return out;
  };
}

export function advance(state: State, chain: Chain, steps: number): State {
  if (!Number.isInteger(steps) || steps < 0 || steps > 1_000_000) {
    throw new Error("a run takes naught to a million whole steps");
  }
  checkChain(chain);
  const slopes = slopesOf(chain);
  const h = STEP_S;
  const on = (y: number[], d: number[], by: number) => y.map((v, i) => v + by * d[i]);
  let y = [state.power, state.warmth, ...state.waiting];
  let done = 0;
  while (done < steps && y[0] > OUT && y[0] < AWAY) {
    const k1 = slopes(y);
    const k2 = slopes(on(y, k1, h / 2));
    const k3 = slopes(on(y, k2, h / 2));
    const k4 = slopes(on(y, k3, h));
    y = y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    done += 1;
  }
  const [power, warmth, ...waiting] = y;
  return { t_s: state.t_s + done * h, power, warmth, waiting };
}

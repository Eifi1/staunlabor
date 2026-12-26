/**
 * The string plucked and touched, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/touched_string.py` — the finger's
 * damping of each partial, what is left of each, its pull on the bridge, the
 * string's shape and the page's figures — held to it by `simulate.test.ts`.
 * The string itself, its pluck and its ring-down are `simulate/pluck.ts`, as
 * the engine takes them from the plucked string's.
 *
 * Why here: the bars, the string and the sound follow every frame. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

import { fundamentalHz, missing, NEAREST_END, pullN, ringDown, swingM, type Pluck, type PluckedString } from "./pluck";

export const PARTIALS = 16;
export const GRIP = 0.2;
export const RESTS_S = 0.5;
export const HEIGHT_M = 0.005;

/** The engine's `PluckedString()`: a metre, 121 N, 2.5 g a metre. */
const STRING: PluckedString = { length_m: 1.0, tension_n: 121.0, density_kg_m: 0.0025 };
const NUMBERS = Array.from({ length: PARTIALS }, (_, i) => i + 1);

/** The engine's `Setup`: where the string is plucked and touched, shares of its length from the bridge. */
export interface Setup {
  pluck_at: number;
  touch_at: number;
}

/** The engine's `PluckpointFigures`. */
export interface PluckpointFigures {
  fundamental_hz: number;
  missing: number[];
  spared: number[];
  left: number[];
  tone_hz: number | null;
  slowest: number;
  fundamental_fades_s: number;
  left_share: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusal. */
function check(setup: Setup): void {
  for (const at of [setup.pluck_at, setup.touch_at]) {
    if (!(at >= NEAREST_END && at <= 1 - NEAREST_END)) {
      throw new Error(
        `the string is plucked and touched ${NEAREST_END} to ${1 - NEAREST_END} of its length from the bridge`,
      );
    }
  }
}

const pluckOf = (at: number): Pluck => ({ at, height_m: HEIGHT_M, stop: 1 });

export function dampingPerS(n: number, touchAt: number): number {
  if (missing(pluckOf(touchAt), PARTIALS).includes(n)) return 0;
  return 2 * GRIP * fundamentalHz(STRING, pluckOf(touchAt)) * Math.sin(n * Math.PI * touchAt) ** 2;
}

function kept(setup: Setup, sinceS: number, touchedS: number): number[] {
  if (!(touchedS >= 0 && touchedS <= sinceS)) {
    throw new Error("the finger rests for naught to all of the time since the pluck");
  }
  return NUMBERS.map((n) => ringDown(n, sinceS) * Math.exp(-dampingPerS(n, setup.touch_at) * touchedS));
}

export function levels(setup: Setup, sinceS: number, touchedS: number): number[] {
  check(setup);
  const pluck = pluckOf(setup.pluck_at);
  const pulls = NUMBERS.map((n) => Math.abs(pullN(STRING, pluck, n)));
  const strongest = Math.max(...pulls);
  const share = kept(setup, sinceS, touchedS);
  return pulls.map((p, i) => (p / strongest) * share[i]);
}

/** The string at each of `xis`: what every place shares is worked out once. */
export function shapesM(setup: Setup, xis: readonly number[], cycles: number, sinceS: number, touchedS: number) {
  check(setup);
  const pluck = pluckOf(setup.pluck_at);
  const share = kept(setup, sinceS, touchedS);
  const now = NUMBERS.map((n, i) => swingM(pluck, n) * share[i] * Math.cos(2 * Math.PI * n * cycles));
  return xis.map((xi) => {
    if (!(xi >= 0 && xi <= 1)) throw new Error("a place on the string lies between the bridge (0) and the nut (1)");
    return now.reduce((sum, swing, i) => sum + swing * Math.sin((i + 1) * Math.PI * xi), 0);
  });
}

function slowestOf(setup: Setup, gone: number[]): number {
  const made = NUMBERS.filter((n) => !gone.includes(n)).map((n) => ({ n, rate: dampingPerS(n, setup.touch_at) }));
  const least = Math.min(...made.map(({ rate }) => rate));
  return made.filter(({ rate }) => rate < least + 1e-9)[0].n;
}

export function figures(setup: Setup): PluckpointFigures {
  check(setup);
  const f1 = fundamentalHz(STRING, pluckOf(setup.pluck_at));
  const gone = missing(pluckOf(setup.pluck_at), PARTIALS);
  const spared = missing(pluckOf(setup.touch_at), PARTIALS);
  const left = spared.filter((n) => !gone.includes(n));
  const own = -Math.log(ringDown(1, 1.0));
  return {
    fundamental_hz: f1,
    missing: gone,
    spared,
    left,
    tone_hz: left.length > 0 ? left[0] * f1 : null,
    slowest: slowestOf(setup, gone),
    fundamental_fades_s: 1 / (own + dampingPerS(1, setup.touch_at)),
    left_share: Math.max(...levels(setup, RESTS_S, RESTS_S)),
  };
}

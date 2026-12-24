/**
 * The clock that runs slow in flight, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/time_dilation.py` (the factor, the
 * share left, when each of the hundred decays and the page's figures), held to
 * it by `simulate.test.ts`.
 *
 * Why here: the hundred muons fall frame by frame and the figures follow the
 * sliders at once. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

export const LIGHT_M_S = 299_792_458.0;
export const LIFE_S = 2.1969811e-6;
export const MUONS = 100;
export const SUMMIT_M = 1917.0;
export const SUMMIT_SPEED = 0.9952;
export const MADE_M = 15_000.0;
export const SPEEDS = [0.8, 0.9999] as const;
export const HEIGHTS_M = [100.0, MADE_M] as const;
export const CLOCK_SPEED = 0.8;

/** The engine's `Setup`: the speed as a share of light's, the start's height, the share of the way flown. */
export interface Setup {
  speed: number;
  height_m: number;
  flown: number;
}

/** The engine's `MuonFigures`. */
export interface MuonFigures {
  gamma: number;
  ours_s: number;
  theirs_s: number;
  ours_now_s: number;
  theirs_now_s: number;
  way_m: number;
  life_s: number;
  share: number;
  share_alike: number;
  left: number;
  left_alike: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup({ speed, height_m, flown }: Setup): void {
  if (!(speed >= SPEEDS[0] && speed <= SPEEDS[1])) {
    throw new Error("the muons fly at 0.8 to 0.9999 of light's speed");
  }
  if (!(height_m >= HEIGHTS_M[0] && height_m <= HEIGHTS_M[1])) throw new Error("the muons start 100 m to 15 km up");
  if (!(flown >= 0 && flown <= 1)) throw new Error("the way flown is a share from 0 to 1");
}

export function gamma(speed: number): number {
  if (!(speed >= 0 && speed < 1)) throw new Error("a clock flies slower than light");
  return 1 / Math.sqrt(1 - speed * speed);
}

export function surviving(clockS: number): number {
  return Math.exp(-clockS / LIFE_S);
}

export function lifeS(k: number): number {
  return -LIFE_S * Math.log(1 - (k + 0.5) / MUONS);
}

function leftAt(clockS: number): number {
  let count = 0;
  for (let k = 0; k < MUONS; k += 1) if (lifeS(k) > clockS) count += 1;
  return count;
}

export function figures(setup: Setup): MuonFigures {
  checkSetup(setup);
  const slow = gamma(setup.speed);
  const ours = setup.height_m / (setup.speed * LIGHT_M_S);
  const now = setup.flown * ours;
  return {
    gamma: slow,
    ours_s: ours,
    theirs_s: ours / slow,
    ours_now_s: now,
    theirs_now_s: now / slow,
    way_m: setup.height_m / slow,
    life_s: slow * LIFE_S,
    share: surviving(ours / slow),
    share_alike: surviving(ours),
    left: leftAt(now / slow),
    left_alike: leftAt(now),
  };
}

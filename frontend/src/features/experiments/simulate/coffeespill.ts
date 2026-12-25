/**
 * Why coffee spills, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sloshing_cup.py` — how often the
 * coffee swings by itself, the steady wave each beat of the push keeps up, the
 * wave at a moment of the walk and when it first reaches the rim — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the drawing asks for the wave at every frame, and the charts follow
 * the sliders at once. Closed forms, no steps in time. A change to the model
 * is made in Python first.
 */

const G = 9.81;
export const ROOT = 1.8411837813406593;
export const TALL_CM = 9.5;
export const ACROSS_CM: readonly [number, number] = [4, 25];
export const DEPTH_CM: readonly [number, number] = [1, 9];
export const STEPS_HZ: readonly [number, number] = [1, 2.5];
export const SWAY_MM: readonly [number, number] = [0, 10];
export const SECOND_MM: readonly [number, number] = [0, 2];
export const DYING: readonly [number, number] = [0.1, 4];
const WATCH_S = 30;
const LOOKS_HZ = 500;
const PHASES = 180;

/** The engine's `Walk`: a cup and how it is carried. */
export interface Walk {
  across_cm: number;
  depth_cm: number;
  steps_hz: number;
  sway_mm: number;
  second_mm: number;
  dying: number;
}

/** The engine's `Beat`: one beat of the push and the steady wave it keeps up. */
interface Beat {
  omega: number;
  high_mm: number;
  lag: number;
}

/** The engine's `SpillFigures`. */
export interface SpillFigures {
  slosh_hz: number;
  second_hz: number;
  swings: number;
  steps_mm: number;
  second_mm: number;
  most_mm: number;
  rim_mm: number;
  spill_s: number | null;
  spill_step: number | null;
  worst_hz: number;
}

/** The engine's `Walk.__post_init__`: the same bounds, the same refusals. */
function checkWalk(walk: Walk): void {
  const bounds: [number, readonly [number, number], string][] = [
    [walk.across_cm, ACROSS_CM, "the cup is 4 to 25 cm across"],
    [walk.depth_cm, DEPTH_CM, "the coffee is 1 to 9 cm deep"],
    [walk.steps_hz, STEPS_HZ, "one takes 1 to 2.5 steps a second"],
    [walk.sway_mm, SWAY_MM, "the cup goes 0 to 10 mm with the steps"],
    [walk.second_mm, SECOND_MM, "the cup goes 0 to 2 mm with the second beat"],
    [walk.dying, DYING, "a wave dies away at 0.1 to 4 a second"],
  ];
  for (const [value, [low, high], words] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(words);
  }
}

const tanhOf = (walk: Walk) => Math.tanh((2 * ROOT * walk.depth_cm) / walk.across_cm);

function sloshHz(walk: Walk): number {
  return Math.sqrt(((G * ROOT) / (walk.across_cm / 200)) * tanhOf(walk)) / (2 * Math.PI);
}

function beats(walk: Walk): readonly [Beat, Beat] {
  const own = 2 * Math.PI * sloshHz(walk);
  const share = (2 * ROOT * tanhOf(walk)) / (ROOT * ROOT - 1);
  const beat = (omega: number, wayMm: number): Beat => {
    const stiff = own * own - omega * omega;
    const rubbed = 2 * walk.dying * omega;
    return {
      omega,
      high_mm: (share * wayMm * omega * omega) / Math.hypot(stiff, rubbed),
      lag: Math.atan2(rubbed, stiff),
    };
  };
  const pace = 2 * Math.PI * walk.steps_hz;
  return [beat(pace, walk.sway_mm), beat(2 * pace, walk.second_mm)];
}

/** The engine's `wave_mm` for one walk: what does not change with time is worked out once. */
export function waveOf(walk: Walk): (tS: number) => number {
  checkWalk(walk);
  const own = 2 * Math.PI * sloshHz(walk);
  const [a, b] = beats(walk);
  const even = -(a.high_mm * Math.cos(a.lag) + b.high_mm * Math.cos(b.lag));
  const odd = walk.dying * even - (a.high_mm * a.omega * Math.sin(a.lag) + b.high_mm * b.omega * Math.sin(b.lag));
  const free = Math.sqrt(own * own - walk.dying * walk.dying);
  return (tS) => {
    if (!(tS >= 0 && tS <= WATCH_S)) throw new Error("the walk is watched for 30 s");
    const swing = even * Math.cos(free * tS) + (odd / free) * Math.sin(free * tS);
    const steady = a.high_mm * Math.cos(a.omega * tS - a.lag) + b.high_mm * Math.cos(b.omega * tS - b.lag);
    return steady + Math.exp(-walk.dying * tS) * swing;
  };
}

/** The highest the wave stands at either wall once it has settled. */
export function mostMm(walk: Walk): number {
  checkWalk(walk);
  const [a, b] = beats(walk);
  let most = 0;
  for (let k = 0; k < PHASES; k++) {
    const turn = (2 * Math.PI * k) / PHASES;
    most = Math.max(most, Math.abs(a.high_mm * Math.cos(turn - a.lag) + b.high_mm * Math.cos(2 * turn - b.lag)));
  }
  return most;
}

function spillS(walk: Walk): number | null {
  const wave = waveOf(walk);
  const rim = 10 * (TALL_CM - walk.depth_cm);
  for (let k = 0; k <= WATCH_S * LOOKS_HZ; k++) {
    if (Math.abs(wave(k / LOOKS_HZ)) >= rim) return k / LOOKS_HZ;
  }
  return null;
}

export function figures(walk: Walk): SpillFigures {
  checkWalk(walk);
  const own = sloshHz(walk);
  const [first, second] = beats(walk);
  const spilled = spillS(walk);
  return {
    slosh_hz: own,
    second_hz: 2 * walk.steps_hz,
    swings: own / walk.steps_hz,
    steps_mm: first.high_mm,
    second_mm: second.high_mm,
    most_mm: mostMm(walk),
    rim_mm: 10 * (TALL_CM - walk.depth_cm),
    spill_s: spilled,
    spill_step: spilled === null ? null : Math.floor(spilled * walk.steps_hz) + 1,
    worst_hz: own / 2,
  };
}

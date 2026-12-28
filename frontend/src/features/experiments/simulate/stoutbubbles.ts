/**
 * The bubbles that sink, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/sinking_bubbles.py`: how fast a small
 * bubble rises in stout by itself, the film of clear beer at a leaning wall, how fast it runs and what the bubbles in it do; held to it by
 * `simulate.test.ts`.
 *
 * Why here: the page draws the bubbles frame by frame and asks at every step of a slider. Closed forms, no time loop. A change to the model is
 * made in Python first.
 */

const G = 9.81;
const BEER_KG_M3 = 1007;
const GAS_KG_M3 = 1.223;
const VISCOSITY = 2.06e-3;
export const SLOPE_M = 0.04;
export const GLASS_M = 0.15;

export const ANGLE_DEG: readonly [number, number] = [-20, 20];
export const BUBBLE_UM: readonly [number, number] = [30, 150];
export const GAS_PERCENT: readonly [number, number] = [1, 10];

/** The engine's `Setup`. */
export interface Setup {
  angle_deg: number;
  bubble_um: number;
  gas_percent: number;
}

/** The engine's `BubbleFigures`. */
export interface BubbleFigures {
  own_mm_s: number;
  reynolds: number;
  film_mm: number;
  ready_s: number;
  stream_mm_s: number;
  sinking_mm_s: number;
  settle_s: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the wall's lean, °,", s.angle_deg, ANGLE_DEG],
    ["the bubbles, µm,", s.bubble_um, BUBBLE_UM],
    ["the gas, %,", s.gas_percent, GAS_PERCENT],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

export function figures(setup: Setup): BubbleFigures {
  checkSetup(setup);
  const lean = (setup.angle_deg * Math.PI) / 180;
  const size = setup.bubble_um * 1e-6;
  const share = setup.gas_percent / 100;
  const lift = (BEER_KG_M3 - GAS_KG_M3) * G;
  const own = (lift * size ** 2) / (18 * VISCOSITY);
  let film = 0;
  let stream = 0;
  let ready = 0;
  if (lean > 0) {
    film = ((size ** 2 * SLOPE_M * Math.tan(lean)) / (6 * share)) ** (1 / 3);
    stream = (lift * share * Math.cos(lean) * film ** 2) / (2 * VISCOSITY);
    ready = film / (own * Math.sin(lean));
  }
  return {
    own_mm_s: 1000 * own,
    reynolds: (BEER_KG_M3 * own * size) / VISCOSITY,
    film_mm: 1000 * film,
    ready_s: ready,
    stream_mm_s: 1000 * stream,
    sinking_mm_s: 1000 * (stream - own * Math.cos(lean)),
    settle_s: GLASS_M / own,
  };
}

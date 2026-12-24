/**
 * Chain line or parabola, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hanging_cable.py`, held to it by `simulate.test.ts`.
 *
 * Why here: the reader hangs a road on the rope and the curve, the pull and the gap follow at once. No time loop: sums
 * along the rope at rest. Not ported: the page's start, which the page takes from the defaults. A change to the model is
 * made in Python first.
 */

export const SPAN_M: readonly [number, number] = [1.0, 2000.0];
export const SAG: readonly [number, number] = [0.01, 1.5];
export const LOAD_KN_M: readonly [number, number] = [0.01, 500.0];
export const STRIPS = 120;
export const HALVINGS = 60;
export const STEEPEST = 5.0;
export const PIECES = 60;

/** The engine's `Setup`: the span, m, the sag as a share of it, the road's share of the weight at the lowest point, and
 *  what a metre of rope and road weigh there, kN. */
export interface Setup {
  span_m: number;
  sag: number;
  road: number;
  load_kn_m: number;
}

export const GOLDEN_GATE: Setup = { span_m: 1280.0, sag: 144.0 / 1280.0, road: 165.0 / 213.7, load_kn_m: 213.7 };

/** The engine's `SuspensionFigures`. */
export interface SuspensionFigures {
  sag_m: number;
  length_m: number;
  middle_kn: number;
  tower_kn: number;
  weight_kn: number;
  times: number;
  halfway: number;
  halfway_chain: number;
  gap_m: number;
  gap_chain_m: number;
}

function within(value: number, [low, high]: readonly [number, number]): boolean {
  return value >= low && value <= high;
}

/** What the engine's `Setup` refuses. */
function check(s: Setup): void {
  if (!within(s.span_m, SPAN_M)) throw new Error("the towers stand 1 to 2000 m apart");
  if (!within(s.sag, SAG)) throw new Error("the rope sags by 1 to 150 % of the span");
  if (!within(s.road, [0, 1])) throw new Error("the road is 0 to 100 % of the weight");
  if (!within(s.load_kn_m, LOAD_KN_M)) throw new Error("rope and road weigh 0.01 to 500 kN a metre");
}

/** The reach, the height and the rope's length to where the slope is `sinh u`, by Simpson's rule, in units of `H/q`. */
function sums(road: number, u: number): [number, number, number] {
  const step = u / STRIPS;
  let reach = 0;
  let height = 0;
  let length = 0;
  for (let k = 0; k <= STRIPS; k++) {
    const c = Math.cosh(k * step);
    const part = ((k === 0 || k === STRIPS ? 1 : k % 2 === 1 ? 4 : 2) * c) / ((1 - road) * c + road);
    reach += part;
    height += part * Math.sinh(k * step);
    length += part * c;
  }
  return [(reach * step) / 3, (height * step) / 3, (length * step) / 3];
}

function steepness(road: number, sag: number): number {
  let low = 0;
  let high = STEEPEST;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    const [reach, height] = sums(road, middle);
    if (height < 2 * sag * reach) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** Half the rope, from the lowest point to a tower: how far out and how high above it, m. */
export function curve(s: Setup): [number, number][] {
  check(s);
  const end = steepness(s.road, s.sag);
  const scale = s.span_m / 2 / sums(s.road, end)[0];
  return Array.from({ length: PIECES + 1 }, (_, k): [number, number] => {
    const [reach, height] = sums(s.road, (end * k) / PIECES);
    return [scale * reach, scale * height];
  });
}

/** The parabola of the same span and sag, `xM` from the middle. */
export function parabolaM(s: Setup, xM: number): number {
  return s.sag * s.span_m * ((2 * xM) / s.span_m) ** 2;
}

function halfwayUp(road: number, sag: number): number {
  const end = steepness(road, sag);
  const [reach, height] = sums(road, end);
  let low = 0;
  let high = end;
  for (let k = 0; k < HALVINGS; k++) {
    const middle = (low + high) / 2;
    if (sums(road, middle)[0] < reach / 2) low = middle;
    else high = middle;
  }
  return sums(road, low)[1] / height;
}

/** How far the rope hangs under the parabola at most, m. */
export function gapM(s: Setup): number {
  return Math.max(...curve(s).map(([x, y]) => parabolaM(s, x) - y));
}

export function figures(s: Setup): SuspensionFigures {
  check(s);
  const end = steepness(s.road, s.sag);
  const [reach, , length] = sums(s.road, end);
  const a = s.span_m / 2 / reach;
  const middle = s.load_kn_m * a;
  const tower = middle * Math.cosh(end);
  const weight = 2 * middle * Math.sinh(end);
  return {
    sag_m: s.sag * s.span_m,
    length_m: 2 * a * length,
    middle_kn: middle,
    tower_kn: tower,
    weight_kn: weight,
    times: tower / weight,
    halfway: halfwayUp(s.road, s.sag),
    halfway_chain: halfwayUp(0, s.sag),
    gap_m: gapM(s),
    gap_chain_m: gapM({ ...s, road: 0 }),
  };
}

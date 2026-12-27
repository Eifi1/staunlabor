/**
 * The suitcase on the belt, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/friction_belt.py` — the sliding under a steady friction, the ways of suitcase and belt,
 * the motor's work and its two parts, and the suitcase at any moment on one belt or on several in steps — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader runs the belt and moves the sliders, and drawing and figures follow at once. Closed forms, no time loop.
 * A change to the model is made in Python first.
 */

const G0 = 9.80665;
type Range = readonly [number, number];
export const MASS_KG: Range = [1, 300];
export const SPEED_M_S: Range = [1, 3];
export const FRICTION: Range = [0.1, 0.7];
export const BELTS: Range = [1, 5];
const RIDE_M = 0.8;
const TRACK_M = 3;

/** The engine's `Drop`: the suitcase, the speed it is to reach, its friction on the belts, how many belts take it there. */
export interface Drop {
  mass_kg: number;
  speed_m_s: number;
  friction: number;
  belts: number;
}

/** The engine's `ConveyorFigures`. */
export interface ConveyorFigures {
  force_n: number;
  step_m_s: number;
  slide_s: number;
  case_m: number;
  belt_m: number;
  rub_m: number;
  motion_j: number;
  heat_j: number;
  motor_j: number;
  lost: number;
  there_s: number;
  end_s: number;
  ends_m: number[];
}

/** The engine's `Moment`. */
export interface Moment {
  belt: number;
  x_m: number;
  speed_m_s: number;
  rubbed_m: number;
  slides: boolean;
  slid_s: number;
  motion_j: number;
  heat_j: number;
  motor_j: number;
}

/** The engine's `Drop.__post_init__`: the same bounds, the same refusals. */
function checkDrop(drop: Drop): void {
  const bounds: [number, Range, string][] = [
    [drop.mass_kg, MASS_KG, "the suitcase weighs 1 to 300 kg"],
    [drop.speed_m_s, SPEED_M_S, "the last belt runs at 1 to 3 m/s"],
    [drop.friction, FRICTION, "the coefficient of friction is 0.1 to 0.7"],
    [drop.belts, BELTS, "there are 1 to 5 whole belts"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(says);
  }
  if (!Number.isInteger(drop.belts)) throw new Error("there are 1 to 5 whole belts");
}

function rideM(drop: Drop): number {
  const slide = drop.speed_m_s ** 2 / (2 * drop.friction * G0);
  return Math.max(RIDE_M, (TRACK_M - slide) / drop.belts);
}

/** How long the suitcase slides on a belt, and how long it rides on it after that. */
function beltS(drop: Drop, belt: number): [number, number] {
  const step = drop.speed_m_s / drop.belts;
  return [step / (drop.friction * G0), rideM(drop) / (belt * step)];
}

function beltM(drop: Drop, belt: number): number {
  const step = drop.speed_m_s / drop.belts;
  return ((belt - 0.5) * step ** 2) / (drop.friction * G0) + rideM(drop);
}

export function figures(drop: Drop): ConveyorFigures {
  checkDrop(drop);
  const n = drop.belts;
  const step = drop.speed_m_s / n;
  const slide = drop.speed_m_s / (drop.friction * G0);
  const force = drop.friction * drop.mass_kg * G0;
  const caseM = (drop.speed_m_s * slide) / 2;
  const heat = n * 0.5 * drop.mass_kg * step ** 2;
  let belt = 0;
  let end = 0;
  const ends: number[] = [];
  for (let k = 1; k <= n; k += 1) {
    belt += (k * step * slide) / n;
    const [slides, rides] = beltS(drop, k);
    end += slides + rides;
    ends.push((ends.at(-1) ?? 0) + beltM(drop, k));
  }
  const motor = force * belt;
  return {
    force_n: force,
    step_m_s: step,
    slide_s: slide,
    case_m: caseM,
    belt_m: belt,
    rub_m: belt - caseM,
    motion_j: 0.5 * drop.mass_kg * drop.speed_m_s ** 2,
    heat_j: heat,
    motor_j: motor,
    lost: heat / motor,
    there_s: end - beltS(drop, n)[1],
    end_s: end,
    ends_m: ends,
  };
}

export function moment(drop: Drop, atS: number): Moment {
  checkDrop(drop);
  if (!(Number.isFinite(atS) && atS >= 0)) throw new Error("the time counts from the drop");
  const step = drop.speed_m_s / drop.belts;
  const pull = drop.friction * G0;
  let belt = 1;
  let on = atS;
  let start = 0;
  let [slide, ride] = beltS(drop, belt);
  while (belt < drop.belts && on >= slide + ride) {
    on -= slide + ride;
    start += beltM(drop, belt);
    belt += 1;
    [slide, ride] = beltS(drop, belt);
  }
  on = Math.min(on, slide + ride);
  const sliding = Math.min(on, slide);
  const runs = belt * step;
  const speed = (belt - 1) * step + pull * sliding;
  const rubbed = step * sliding - (pull * sliding ** 2) / 2;
  const force = drop.mass_kg * pull;
  return {
    belt,
    x_m: start + runs * on - rubbed,
    speed_m_s: speed,
    rubbed_m: rubbed,
    slides: on < slide,
    slid_s: (belt - 1) * slide + sliding,
    motion_j: 0.5 * drop.mass_kg * speed ** 2,
    heat_j: (belt - 1) * 0.5 * drop.mass_kg * step ** 2 + force * rubbed,
    motor_j: (drop.mass_kg * step ** 2 * belt * (belt - 1)) / 2 + force * runs * sliding,
  };
}

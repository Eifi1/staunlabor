/**
 * The leaning ladder, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/leaning_ladder.py` — the friction its feet need with a climber at a place, how
 * far up he gets, the angle that holds him at the top and the wall's push — held to it by `simulate.test.ts`.
 *
 * Why here: the climber moves on every frame, and the drawing and the chart follow. A change to the model is made in
 * Python first.
 */

const G0 = 9.80665;
export const LENGTH_M = 5.0;
export const ANGLE_DEG: [number, number] = [45.0, 80.0];
export const FRICTION: [number, number] = [0.05, 1.0];
export const WALL_FRICTION: [number, number] = [0.0, 1.2];
export const CLIMBER_KG: [number, number] = [0.0, 150.0];
export const LADDER_KG: [number, number] = [5.0, 50.0];

/** The engine's `Setup`: the angle from the floor, the frictions at the feet and at the wall, the two masses. */
export interface Setup {
  angle_deg: number;
  friction: number;
  wall_friction: number;
  climber_kg: number;
  ladder_kg: number;
}

/** The engine's `Figures`. */
export interface LadderFigures {
  needed: number;
  empty: number;
  holds: boolean;
  furthest: number | null;
  steepness: number;
  top_deg: number;
  push_n: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [number, [number, number], string][] = [
    [s.angle_deg, ANGLE_DEG, "the angle is 45 to 80 degrees"],
    [s.friction, FRICTION, "the friction at the feet is 0.05 to 1"],
    [s.wall_friction, WALL_FRICTION, "the friction at the wall is 0 to 1.2"],
    [s.climber_kg, CLIMBER_KG, "the climber is 0 to 150 kg"],
    [s.ladder_kg, LADDER_KG, "the ladder is 5 to 50 kg"],
  ];
  for (const [value, [low, high], what] of bounds) {
    if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(what);
  }
}

/** `tan α`: how far up the ladder reaches for one out. */
function steepness(s: Setup): number {
  return Math.tan((s.angle_deg * Math.PI) / 180);
}

/** Where all the weight acts, as a share of the length, the climber at `place`. */
function loadShare(s: Setup, place: number): number {
  if (!(Number.isFinite(place) && place >= 0 && place <= 1)) {
    throw new Error("the climber stands between 0 and 1 of the length");
  }
  return (s.climber_kg * place + s.ladder_kg / 2) / (s.climber_kg + s.ladder_kg);
}

/** The least coefficient of friction at the feet with which the ladder can stand. */
export function needed(s: Setup, place: number): number {
  const share = loadShare(s, place);
  return share / (steepness(s) + s.wall_friction * (1 - share));
}

function furthest(s: Setup): number | null {
  if (needed(s, 1) <= s.friction) return 1;
  if (needed(s, 0) > s.friction || s.climber_kg === 0) return null;
  const most = (s.friction * (steepness(s) + s.wall_friction)) / (1 + s.friction * s.wall_friction);
  return (most * (s.climber_kg + s.ladder_kg) - s.ladder_kg / 2) / s.climber_kg;
}

function topAngle(s: Setup): number {
  const share = loadShare(s, 1);
  return (Math.atan(Math.max(0, share / s.friction - s.wall_friction * (1 - share))) * 180) / Math.PI;
}

function push(s: Setup, place: number): number {
  const weight = (s.climber_kg + s.ladder_kg) * G0;
  return (loadShare(s, place) * weight) / (steepness(s) + s.wall_friction);
}

/** Everything the page says of the ladder with its climber at `place`. */
export function figures(s: Setup, place: number): LadderFigures {
  checkSetup(s);
  const need = needed(s, place);
  return {
    needed: need,
    empty: needed({ ...s, climber_kg: 0 }, 0),
    holds: need <= s.friction,
    furthest: furthest(s),
    steepness: steepness(s),
    top_deg: topAngle(s),
    push_n: push(s, place),
  };
}

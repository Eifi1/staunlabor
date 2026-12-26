/**
 * Two cars head on, and the same car against a wall, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/head_on_crash.py` — the figures of both crashes and where the cars are at a moment — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader sets masses and speeds, and the film answers at once. A change to the model is made in Python first.
 */

const KMH = 3.6;
export const OWN_KG = [800, 3000] as const;
export const OTHER_KG = [800, 12000] as const;
export const OWN_KMH = [10, 100] as const;
export const OTHER_KMH = [0, 100] as const;
export const WALL_KMH = [1, 200] as const;
const TEST_KMH = 56.66;
const TEST_CRUSH_M = 0.447;
const RATE_S = TEST_KMH / KMH / TEST_CRUSH_M;

/** The engine's `Setup`: the reader's car and what comes the other way, kg and km/h, and the speed against the wall. */
export interface Setup {
  own_kg: number;
  other_kg: number;
  own_kmh: number;
  other_kmh: number;
  wall_kmh: number;
}

/** The engine's `HeadonFigures`: the page's numbers for both crashes. */
export interface HeadonFigures {
  wreck_kmh: number;
  own_change_kmh: number;
  other_change_kmh: number;
  own_kj: number;
  other_kj: number;
  wall_kj: number;
  own_crush_m: number;
  other_crush_m: number;
  wall_crush_m: number;
  times: number;
  stop_s: number;
}

/** The engine's `Moment`: where the two touch, where each front would end if it were whole, and the speeds, to the right above naught. */
export interface Moment {
  touch_m: number;
  own_m: number;
  other_m: number;
  wall_m: number;
  own_kmh: number;
  other_kmh: number;
  wall_kmh: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function check(s: Setup): void {
  const bounds: [number, readonly [number, number], string][] = [
    [s.own_kg, OWN_KG, "your car weighs 800 to 3000 kg"],
    [s.other_kg, OTHER_KG, "the other one weighs 800 to 12000 kg"],
    [s.own_kmh, OWN_KMH, "your car does 10 to 100 km/h"],
    [s.other_kmh, OTHER_KMH, "the other one does 0 to 100 km/h"],
    [s.wall_kmh, WALL_KMH, "against the wall it is 1 to 200 km/h"],
  ];
  for (const [value, [low, high], says] of bounds) {
    if (!(value >= low && value <= high)) throw new Error(says);
  }
}

/** `½·m·v²`, in kJ. */
const energyKj = (kg: number, kmh: number) => (kg * (kmh / KMH) ** 2) / 2000;

/** The page's numbers for both crashes. */
export function figures(s: Setup): HeadonFigures {
  check(s);
  const total = s.own_kg + s.other_kg;
  const closing = s.own_kmh + s.other_kmh;
  const own = (s.other_kg * closing) / total;
  const other = (s.own_kg * closing) / total;
  const ownKj = energyKj(s.own_kg, own);
  const wallKj = energyKj(s.own_kg, s.wall_kmh);
  return {
    wreck_kmh: (s.own_kg * s.own_kmh - s.other_kg * s.other_kmh) / total,
    own_change_kmh: own,
    other_change_kmh: other,
    own_kj: ownKj,
    other_kj: energyKj(s.other_kg, other),
    wall_kj: wallKj,
    own_crush_m: own / KMH / RATE_S,
    other_crush_m: other / KMH / RATE_S,
    wall_crush_m: s.wall_kmh / KMH / RATE_S,
    times: wallKj / ownKj,
    stop_s: Math.PI / 2 / RATE_S,
  };
}

/** Where all three cars are `seconds` after the touch, and how fast. */
export function moment(s: Setup, seconds: number): Moment {
  if (!Number.isFinite(seconds)) throw new Error("a moment is a number of seconds");
  const f = figures(s);
  if (seconds < 0) {
    return {
      touch_m: 0,
      own_m: (s.own_kmh / KMH) * seconds,
      other_m: (-s.other_kmh / KMH) * seconds,
      wall_m: (s.wall_kmh / KMH) * seconds,
      own_kmh: s.own_kmh,
      other_kmh: -s.other_kmh,
      wall_kmh: s.wall_kmh,
    };
  }
  const turn = Math.min(Math.PI / 2, RATE_S * seconds);
  const crushed = Math.sin(turn);
  const left = turn < Math.PI / 2 ? Math.cos(turn) : 0;
  const touch = (f.wreck_kmh / KMH) * seconds;
  return {
    touch_m: touch,
    own_m: touch + f.own_crush_m * crushed,
    other_m: touch - f.other_crush_m * crushed,
    wall_m: f.wall_crush_m * crushed,
    own_kmh: f.wreck_kmh + f.own_change_kmh * left,
    other_kmh: f.wreck_kmh - f.other_change_kmh * left,
    wall_kmh: s.wall_kmh * left,
  };
}

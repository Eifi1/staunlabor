/**
 * The mug that changes colour, in the browser: a port of `backend/staunlabor/domain/experiments/thermochromic.py` — the coatings'
 * loops, drink and wall as two bodies, and the coloured share that follows from where the wall has been — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the mug warms and cools while the reader watches and changes it. A change to the model is made in Python first.
 */

const DRINK_G = 250;
const WATER_J_GK = 4.184;
const WALL_G = 300;
const PORCELAIN_J_GK = 1.07;
const INSIDE_W_K = 12.5;
const ROOM_W_K = 0.5;

export const END_S = 14400;

export const DRINK_C = [5, 95] as const;
export const ROOM_C = [0, 35] as const;

export type CoatingName = "mixture" | "capsules" | "pen";
export type Before = "cold" | "hot";

/** The engine's `Loop`: a coating starts to fade, is clear, starts to colour again, is fully coloured, °C. */
export interface Loop {
  fade_c: number;
  clear_c: number;
  back_c: number;
  full_c: number;
}

export const COATINGS: Record<CoatingName, Loop> = {
  mixture: { fade_c: 22, clear_c: 38, back_c: 36, full_c: 20 },
  capsules: { fade_c: -6, clear_c: 10, back_c: -6, full_c: -18 },
  pen: { fade_c: 50, clear_c: 60, back_c: -10, full_c: -20 },
};

/** The engine's `Mug`: its coating, whether it was cold or hot before, the drink and the room, °C. */
export interface Mug {
  coating: CoatingName;
  before: Before;
  drink_c: number;
  room_c: number;
}

/** The engine's `Moment`: drink and wall, °C, and the coloured share. */
export interface Moment {
  drink_c: number;
  wall_c: number;
  share: number;
}

/** The engine's `MagicmugFigures`. */
export interface MagicmugFigures {
  extreme_c: number;
  clear_s: number | null;
  back_s: number | null;
  final: number;
  width_c: number;
}

const inside = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Mug.__post_init__`: the same bounds, the same refusals. */
function checkMug(mug: Mug): void {
  if (!Object.hasOwn(COATINGS, mug.coating)) throw new Error("the coating is mixture, capsules or pen");
  if (mug.before !== "cold" && mug.before !== "hot") throw new Error("the mug was cold or hot before");
  if (!inside(mug.drink_c, ...DRINK_C)) throw new Error("the drink is at 5 to 95 °C");
  if (!inside(mug.room_c, ...ROOM_C)) throw new Error("the room is at 0 to 35 °C");
}

const shareAt = (fullC: number, noneC: number, t_c: number) =>
  Math.min(1, Math.max(0, (noneC - t_c) / (noneC - fullC)));

/** The engine's `branches`: the coloured share at a temperature, coming from the cold and coming from the heat. */
export function branches(loop: Loop, t_c: number): readonly [number, number] {
  return [shareAt(loop.fade_c, loop.clear_c, t_c), shareAt(loop.full_c, loop.back_c, t_c)];
}

/** The share once the coating has gone to `t_c`: as it was, but between the two branches. */
function held(loop: Loop, share: number, t_c: number): number {
  const [fromCold, fromHot] = branches(loop, t_c);
  return Math.max(fromHot, Math.min(fromCold, share));
}

/** The slow and the fast rate of the two bodies, 1/s. */
function rates(): readonly [number, number] {
  const [drink, wall] = [DRINK_G * WATER_J_GK, WALL_G * PORCELAIN_J_GK];
  const total = INSIDE_W_K / drink + (INSIDE_W_K + ROOM_W_K) / wall;
  const product = (INSIDE_W_K * ROOM_W_K) / (drink * wall);
  const root = Math.sqrt(total * total - 4 * product);
  return [(total - root) / 2, (total + root) / 2];
}

/** Drink and wall `s` seconds after pouring, °C. */
function temperatures(mug: Mug, s: number): readonly [number, number] {
  const [slow, fast] = rates();
  const wallJK = WALL_G * PORCELAIN_J_GK;
  const size = (INSIDE_W_K * (mug.drink_c - mug.room_c)) / (wallJK * (fast - slow));
  const [a, b] = [size * Math.exp(-slow * s), size * Math.exp(-fast * s)];
  const wall = a - b;
  const drink = (wallJK * (fast * b - slow * a) + (INSIDE_W_K + ROOM_W_K) * wall) / INSIDE_W_K;
  return [mug.room_c + drink, mug.room_c + wall];
}

/** The engine's `turning_s`: when the wall is furthest from the room's temperature, s. */
export function turningS(): number {
  const [slow, fast] = rates();
  return Math.log(fast / slow) / (fast - slow);
}

const extremeC = (mug: Mug) => temperatures(mug, turningS())[1];

const startOf = (mug: Mug) => branches(COATINGS[mug.coating], mug.room_c)[mug.before === "cold" ? 0 : 1];

/** The engine's `moment`: the mug so long after pouring. */
export function moment(mug: Mug, s: number): Moment {
  checkMug(mug);
  if (!inside(s, 0, END_S)) throw new Error("the clock runs from 0 to 14400 s");
  const loop = COATINGS[mug.coating];
  const [drink_c, wall_c] = temperatures(mug, s);
  let share = startOf(mug);
  if (s > turningS()) share = held(loop, share, extremeC(mug));
  return { drink_c, wall_c, share: held(loop, share, wall_c) };
}

/** When the wall passes `wallC` between two moments, s, by halving. */
function when(mug: Mug, from: number, to: number, wallC: number): number {
  let [low, high] = [from, to];
  const rising = temperatures(mug, high)[1] > temperatures(mug, low)[1];
  for (let k = 0; k < 60; k++) {
    const middle = (low + high) / 2;
    if (temperatures(mug, middle)[1] < wallC === rising) low = middle;
    else high = middle;
  }
  return high;
}

/** The engine's `figures`: the page's numbers for one mug. */
export function figures(mug: Mug): MagicmugFigures {
  checkMug(mug);
  const loop = COATINGS[mug.coating];
  const [start, extreme, turn] = [startOf(mug), extremeC(mug), turningS()];
  const least = held(loop, start, extreme);
  let [clear, back]: [number | null, number | null] = [null, null];
  if (mug.drink_c > mug.room_c) {
    if (start > 0 && least === 0) clear = when(mug, 0, turn, loop.clear_c);
    const meets = loop.back_c - least * (loop.back_c - loop.full_c);
    if (least < 1 && temperatures(mug, END_S)[1] < meets) back = when(mug, turn, END_S, meets);
  }
  return {
    extreme_c: extreme,
    clear_s: clear,
    back_s: back,
    final: held(loop, least, mug.room_c),
    width_c: (loop.fade_c + loop.clear_c - loop.back_c - loop.full_c) / 2,
  };
}

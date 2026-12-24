/**
 * What a lightning rod protects, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/lightning_protection.py` — the ball
 * as large as lightning's last jump, where it rests on a house with rods, the
 * stretches of roof it still touches and the share of leaders that come there
 * — held to it by `simulate.test.ts`.
 *
 * Why here: the ball rolls as the reader watches and follows the sliders.
 * Closed forms, no time loop. A change to the model is made in Python first.
 */

export const FACTOR = 10;
export const POWER = 0.65;
/** The four levels: name, the ball's radius in m, the least peak current in kA, the share of flashes above it in %. */
export const CLASSES: readonly (readonly [string, number, number, number])[] = [
  ["I", 20, 3, 99],
  ["II", 30, 5, 97],
  ["III", 45, 10, 91],
  ["IV", 60, 16, 84],
];
export const HALF_M = 15;
export const RADIUS_M: readonly [number, number] = [20, 60];
export const RODS: readonly [number, number] = [0, 4];
export const ROD_M: readonly [number, number] = [0.5, 15];
export const HOUSE_M: readonly [number, number] = [4, 20];
export const LEADER_M: readonly [number, number] = [-50, 50];

/** The engine's `Setup`: the ball's radius, the rods and their height, the house's, and where the leader comes down. */
export interface Setup {
  radius_m: number;
  rods: number;
  rod_m: number;
  house_m: number;
  leader_m: number;
}

/** What the ball touches. */
type Struck = "rod" | "edge" | "roof" | "ground";

/** The engine's `Rest`: what is struck, the leader's head and the place touched. */
interface Rest {
  struck: Struck;
  head_m: number;
  x_m: number;
  y_m: number;
}

/** The engine's `LightningFigures`. */
export interface LightningFigures {
  rest: Rest;
  current_ka: number;
  sag_m: number | null;
  needed_m: number | null;
  safe: boolean;
  open_roof: [number, number][];
  catch_m: number;
  roof_share: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const outside = (value: number, [low, high]: readonly [number, number]) =>
    !(Number.isFinite(value) && value >= low && value <= high);
  if (outside(s.radius_m, RADIUS_M)) throw new Error(`the ball's radius is ${RADIUS_M[0]} to ${RADIUS_M[1]} m`);
  if (outside(s.rods, RODS) || !Number.isInteger(s.rods)) {
    throw new Error(`the roof carries ${RODS[0]} to ${RODS[1]} rods`);
  }
  if (outside(s.rod_m, ROD_M)) throw new Error(`a rod is ${ROD_M[0]} to ${ROD_M[1]} m high`);
  if (outside(s.house_m, HOUSE_M)) throw new Error(`the house is ${HOUSE_M[0]} to ${HOUSE_M[1]} m high`);
  if (outside(s.leader_m, LEADER_M)) throw new Error(`the leader comes down at ${LEADER_M[0]} to ${LEADER_M[1]} m`);
}

function currentKa(radius: number): number {
  return (radius / FACTOR) ** (1 / POWER);
}

function sagM(radius: number, apart: number): number {
  return radius - Math.sqrt(radius ** 2 - (apart / 2) ** 2);
}

function reachM(radius: number, tip: number): number {
  return tip < radius ? Math.sqrt(2 * radius * tip - tip ** 2) : radius;
}

export function rodPlaces(rods: number): number[] {
  if (rods < 2) return Array.from({ length: rods }, () => 0);
  return Array.from({ length: rods }, (_, k) => -HALF_M + (2 * HALF_M * k) / (rods - 1));
}

export function rest(s: Setup, x: number): Rest {
  const [r, top] = [s.radius_m, s.house_m + s.rod_m];
  let best: Rest = { struck: "ground", head_m: r, x_m: x, y_m: 0 };
  const near = Math.min(HALF_M, Math.max(-HALF_M, x));
  if (Math.abs(x - near) < r) {
    const head = s.house_m + Math.sqrt(r ** 2 - (x - near) ** 2);
    if (head > best.head_m) best = { struck: near === x ? "roof" : "edge", head_m: head, x_m: near, y_m: s.house_m };
  }
  for (const place of rodPlaces(s.rods)) {
    if (Math.abs(x - place) < r) {
      const head = top + Math.sqrt(r ** 2 - (x - place) ** 2);
      if (head > best.head_m) best = { struck: "rod", head_m: head, x_m: place, y_m: top };
    }
  }
  return best;
}

function neededM(s: Setup): number | null {
  if (s.rods === 0) return null;
  if (s.rods > 1) return sagM(s.radius_m, (2 * HALF_M) / (s.rods - 1));
  const middle = HALF_M + reachM(s.radius_m, s.house_m);
  return middle < s.radius_m ? sagM(s.radius_m, 2 * middle) - s.house_m : null;
}

function openRoof(s: Setup): [number, number][] {
  if (s.rods === 0) return [[-HALF_M, HALF_M]];
  const shade = reachM(s.radius_m, s.rod_m);
  const places = rodPlaces(s.rods);
  if (s.rods > 1) {
    return places
      .slice(1)
      .map((b, k): [number, number] => [places[k], b])
      .filter(([a, b]) => b - a > 2 * shade)
      .map(([a, b]): [number, number] => [a + shade, b - shade]);
  }
  const needed = neededM(s);
  if (needed !== null && s.rod_m >= needed) return [];
  const inner = Math.min(shade, HALF_M);
  return [
    [-HALF_M, -inner],
    [inner, HALF_M],
  ];
}

function onRoofM(s: Setup, open: [number, number][]): number {
  const onTop = open.reduce((sum, [a, b]) => sum + (b - a), 0);
  const beside = reachM(s.radius_m, s.house_m);
  if (s.rods === 0) return onTop + 2 * beside;
  if (s.rods > 1 || open.length === 0) return onTop;
  const apart = Math.hypot(HALF_M, s.rod_m);
  const both = HALF_M / 2 + (s.rod_m / apart) * Math.sqrt(s.radius_m ** 2 - apart ** 2 / 4);
  return onTop + 2 * (HALF_M + beside - Math.max(HALF_M, both));
}

export function figures(s: Setup): LightningFigures {
  checkSetup(s);
  const open = openRoof(s);
  const beside = HALF_M + reachM(s.radius_m, s.house_m);
  const tips = rodPlaces(s.rods).map((x) => Math.abs(x) + reachM(s.radius_m, s.house_m + s.rod_m));
  const caught = 2 * Math.max(beside, ...tips);
  return {
    rest: rest(s, s.leader_m),
    current_ka: currentKa(s.radius_m),
    sag_m: s.rods > 1 ? sagM(s.radius_m, (2 * HALF_M) / (s.rods - 1)) : null,
    needed_m: neededM(s),
    safe: open.length === 0,
    open_roof: open,
    catch_m: caught,
    roof_share: onRoofM(s, open) / caught,
  };
}

/**
 * Two squares fill a third, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/water_pythagoras.py`: the boxes on
 * a triangle's sides and their areas, the water that runs from two of them into the third by Torricelli's law, and the two squares sheared
 * into the big one; held to it by `simulate.test.ts`.
 *
 * Why here: the wheel turns and the water runs frame by frame. A change to the model is made in Python first.
 */

export type Point = readonly [number, number];
export type Polygon = readonly Point[];
export type Shape = "square" | "triangle" | "strip";

const DEPTH_CM = 3;
const STRIP_CM = 20;
const PASSAGE_CM2 = 4;
const GRAVITY = 981;
export const STEP_S = 0.01;
const STILL_CM = 1e-9;

export const SIDE_CM: readonly [number, number] = [20, 40];
export const ANGLE_DEG: readonly [number, number] = [60, 120];

/** The engine's `Setup`. */
export interface Setup {
  a_cm: number;
  b_cm: number;
  angle_deg: number;
  shape: Shape;
}

/** The engine's `PythagorasFigures`. */
export interface PythagorasFigures {
  c_cm: number;
  area_a_cm2: number;
  area_b_cm2: number;
  area_c_cm2: number;
  a_l: number;
  b_l: number;
  water_l: number;
  room_l: number;
  missing_l: number;
  share_percent: number;
}

/** The engine's `Water`. */
export interface Water {
  a_l: number;
  b_l: number;
  c_l: number;
  from_a_l_s: number;
  from_b_l_s: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number]][] = [
    ["the side a, cm,", s.a_cm, SIDE_CM],
    ["the side b, cm,", s.b_cm, SIDE_CM],
    ["the angle, °,", s.angle_deg, ANGLE_DEG],
  ];
  for (const [name, value, [least, most]] of bounds) {
    if (!(value >= least && value <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
  if (!["square", "triangle", "strip"].includes(s.shape)) {
    throw new Error("the boxes are squares, triangles or strips");
  }
}

function third({ a_cm: a, b_cm: b, angle_deg }: Setup): number {
  return Math.sqrt(a * a + b * b - 2 * a * b * Math.sin(radians(90 - angle_deg)));
}

function areaOf(side: number, shape: Shape): number {
  if (shape === "strip") return side * STRIP_CM;
  return side * side * (shape === "square" ? 1 : Math.sqrt(3) / 4);
}

export function figures(setup: Setup): PythagorasFigures {
  checkSetup(setup);
  const { a_cm: a, b_cm: b, shape } = setup;
  const c = third(setup);
  const [areaA, areaB, areaC] = [a, b, c].map((side) => areaOf(side, shape));
  const litres = DEPTH_CM / 1000;
  const beyond = -2 * a * b * Math.sin(radians(90 - setup.angle_deg));
  const missing = shape === "strip" ? (c - a - b) * STRIP_CM : areaOf(1, shape) * beyond;
  return {
    c_cm: c,
    area_a_cm2: areaA,
    area_b_cm2: areaB,
    area_c_cm2: areaC,
    a_l: areaA * litres,
    b_l: areaB * litres,
    water_l: (areaA + areaB) * litres,
    room_l: areaC * litres,
    missing_l: missing * litres,
    share_percent: (100 * (areaA + areaB)) / areaC,
  };
}

function box(p: Point, q: Point, shape: Shape): Polygon {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const side = Math.hypot(dx, dy);
  if (shape === "triangle") {
    const high = Math.sqrt(3) / 2;
    return [p, q, [(p[0] + q[0]) / 2 + high * dy, (p[1] + q[1]) / 2 - high * dx]];
  }
  const high = shape === "strip" ? STRIP_CM / side : 1;
  return [p, q, [q[0] + high * dy, q[1] - high * dx], [p[0] + high * dy, p[1] - high * dx]];
}

export function boxes(setup: Setup, turnDeg: number): [Polygon, Polygon, Polygon] {
  const { a_cm: a, b_cm: b, shape } = setup;
  const c = third(setup);
  const along = (b * b + c * c - a * a) / (2 * c);
  const high = Math.sqrt(Math.max(0, b * b - along * along));
  const turn = radians(turnDeg - 180);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [midX, midY] = [(c + along) / 3, high / 3];
  const placed = (x: number, y: number): Point => {
    const [fromX, fromY] = [x - midX, y - midY];
    return [fromX * cos - fromY * sin, fromX * sin + fromY * cos];
  };
  const [near, far, top] = [placed(0, 0), placed(c, 0), placed(along, high)];
  return [box(far, top, shape), box(top, near, shape), box(near, far, shape)];
}

/** The part of a box below a level, as an outline: empty if there is none. */
export function below(outline: Polygon, level: number): Point[] {
  return outline.flatMap(([x, y], i) => {
    const [x0, y0] = outline[(i || outline.length) - 1];
    const cut: Point[] = [];
    if (y0 < level !== y < level) cut.push([x0 + ((x - x0) * (level - y0)) / (y - y0), level]);
    if (y < level) cut.push([x, y]);
    return cut;
  });
}

function areaBelow(outline: Polygon, level: number): number {
  const part = below(outline, level);
  let twice = 0;
  for (let i = 1; i < part.length; i += 1) twice += part[i - 1][0] * part[i][1] - part[i][0] * part[i - 1][1];
  if (part.length === 0) return 0;
  const [first, last] = [part[0], part[part.length - 1]];
  return Math.abs(twice + last[0] * first[1] - first[0] * last[1]) / 2;
}

function levelOf(outline: Polygon, area: number): number {
  const heights = outline.map(([, y]) => y);
  let [low, high] = [Math.min(...heights), Math.max(...heights)];
  for (let i = 0; i < 44; i += 1) {
    const middle = (low + high) / 2;
    if (areaBelow(outline, middle) < area) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** How high so many litres stand in a box, cm. */
export function waterLevel(outline: Polygon, litres: number): number {
  return levelOf(outline, (litres * 1000) / DEPTH_CM);
}

interface Side {
  box: Polygon;
  water: number;
}

function through(giver: Side, taker: Side & { room: number }, sill: number, passage: number): number {
  const head = (moved: number) =>
    Math.max(levelOf(giver.box, giver.water - moved), sill) - Math.max(levelOf(taker.box, taker.water + moved), sill);
  const drop = head(0);
  if (drop < STILL_CM || taker.room <= 0) return 0;
  const most = Math.min(giver.water, taker.room, (passage * Math.sqrt(2 * GRAVITY * drop) * STEP_S) / DEPTH_CM);
  if (head(most) >= 0) return most;
  let [low, high] = [0, most];
  for (let i = 0; i < 30; i += 1) {
    const middle = (low + high) / 2;
    if (head(middle) >= 0) low = middle;
    else high = middle;
  }
  return low;
}

function evenOut(placed: readonly Polygon[], water: number[], sill: number): void {
  const giver = levelOf(placed[0], water[0]) > levelOf(placed[1], water[1]) ? 0 : 1;
  const taker = 1 - giver;
  const moved = through(
    { box: placed[giver], water: water[giver] },
    { box: placed[taker], water: water[taker], room: Infinity },
    sill,
    PASSAGE_CM2 / Math.sqrt(2),
  );
  water[giver] -= moved;
  water[taker] += moved;
}

export function pour(setup: Setup, turnDeg: number, litres: readonly [number, number, number], seconds: number): Water {
  checkSetup(setup);
  if (!(seconds >= 0 && seconds <= 60 && turnDeg >= 0 && turnDeg <= 360)) {
    throw new Error("pour for 0 to 60 s, the wheel turned by 0 to 360°");
  }
  if (!litres.every((value) => value >= 0)) throw new Error("a box holds naught or more");
  const placed = boxes(setup, turnDeg);
  const c = placed[2];
  const rooms = [setup.a_cm, setup.b_cm, third(setup)].map((side) => areaOf(side, setup.shape));
  const water = litres.map((value) => (value * 1000) / DEPTH_CM);
  const sills = [c[1][1], c[0][1]];
  const runs = [0, 0];
  for (let step = 0; step < Math.round(seconds / STEP_S); step += 1) {
    for (const i of [0, 1]) {
      const small = { box: placed[i], water: water[i], room: rooms[i] - water[i] };
      const big = { box: c, water: water[2], room: rooms[2] - water[2] };
      const into = through(small, big, sills[i], PASSAGE_CM2);
      const out = into === 0 ? through(big, small, sills[i], PASSAGE_CM2) : 0;
      water[i] += out - into;
      water[2] += into - out;
      runs[i] = ((into - out) * DEPTH_CM) / 1000 / STEP_S;
    }
    if (rooms[2] - water[2] < STILL_CM) evenOut(placed, water, Math.max(...sills));
  }
  const [a, b, inC] = water.map((value) => (value > STILL_CM ? (value * DEPTH_CM) / 1000 : 0));
  return { a_l: a, b_l: b, c_l: inC, from_a_l_s: runs[0], from_b_l_s: runs[1] };
}

export function sheared(a: number, b: number, stage: number): [Polygon, Polygon] {
  checkSetup({ a_cm: a, b_cm: b, angle_deg: 90, shape: "square" });
  if (!(stage >= 0 && stage <= 3)) throw new Error("the squares move in stages 0 to 3");
  const c = Math.sqrt(a * a + b * b);
  const [first, second, last] = [0, 1, 2].map((done) => Math.min(1, Math.max(0, stage - done)));
  const [foot, high] = [(b * b) / c, (a * b) / c];
  const down = c * second;
  const outline = (corner: number, sign: number, leg: number, other: number): Polygon => {
    const [upX, upY] = [(sign * leg) / c, other / c];
    const [outX, outY] = [(-sign * other) / c, leg / c];
    const push = other * first;
    const side = [outX * leg + upX * push, outY * leg + upY * push];
    const lower: Point = [corner, -down];
    const upper: Point = [foot, high - down - high * last];
    return [lower, upper, [upper[0] + side[0], upper[1] + side[1]], [lower[0] + side[0], lower[1] + side[1]]];
  };
  return [outline(c, -1, a, b), outline(0, 1, b, a)];
}

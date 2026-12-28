/**
 * The ski jump, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/ski_jump_landing.py` — the hill, the flight
 * under gravity, drag and lift in steps of 0.02 s, the touchdown and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the speed and the ground, and the jump follows at the screen's pace. Not ported: the page's jump, which comes
 * with the defaults. A change to the model is made in Python first.
 */

export type Flyer = "first" | "second" | "third" | "none";
export type Surface = "hill" | "own";
type Zone = "early" | "area" | "beyond";
export const FLYERS: readonly Flyer[] = ["first", "second", "third", "none"];
export const SURFACES: readonly Surface[] = ["hill", "own"];

const G = 9.81;
const PUSH_M_S = 2.2;
const STEP_S = 0.02;
const TABLE_DEG = 11.5;
const TABLE_M = 3;
export const K_M: readonly [number, number] = [107.24, -60.7];
const P_DEG = 37.27;
const K_DEG = 33.78;
const L_DEG = 31.37;
const RADIUS_M = 320;
const LOWEST_M = -84.06;

/** Gasser's table 2, drag and lift, 10⁻⁵ m⁻¹, for a path of 0°, 2°, … 44° downwards. */
const AIR_STEP_DEG = 2;
type Air = Readonly<Record<Exclude<Flyer, "none">, readonly number[]>>;
const DRAG: Air = {
  first: [
    185, 204, 223, 243, 261, 281, 301, 319, 338, 355, 372, 388, 403, 418, 432, 447, 462, 479, 502, 537, 614, 691, 767,
  ],
  second: [
    232, 245, 258, 272, 285, 298, 311, 325, 337, 350, 362, 374, 386, 398, 410, 422, 436, 453, 474, 504, 553, 602, 651,
  ],
  third: [
    261, 271, 282, 293, 304, 315, 326, 337, 347, 357, 367, 376, 386, 396, 407, 419, 432, 449, 471, 503, 555, 606, 658,
  ],
};
const LIFT: Air = {
  first: [
    93, 139, 185, 231, 275, 316, 354, 390, 424, 455, 484, 511, 534, 555, 574, 591, 605, 617, 628, 638, 655, 672, 689,
  ],
  second: [
    116, 180, 244, 308, 365, 396, 424, 450, 472, 492, 508, 522, 534, 543, 550, 555, 560, 565, 571, 582, 606, 629, 652,
  ],
  third: [
    130, 177, 224, 270, 316, 350, 382, 411, 436, 459, 479, 496, 510, 521, 531, 538, 545, 551, 558, 569, 590, 611, 632,
  ],
};

/** The bounds of the engine's `Jump`, which are the sliders' ends. */
export const SPEED_M_S: readonly [number, number] = [20, 28.4];
export const GROUND_DEG: readonly [number, number] = [0, 30];

/** The engine's `Jump`: the speed along the table, m/s, whose drag and lift, the hill as it is or a ground of `ground_deg`. */
export interface Jump {
  speed_m_s: number;
  flyer: Flyer;
  surface: Surface;
  ground_deg: number;
}

/** The engine's `Moment`. */
export interface Moment {
  t_s: number;
  x_m: number;
  z_m: number;
  speed_m_s: number;
  path_deg: number;
  over_m: number;
}

/** The engine's `JumpFigures`. */
export interface JumpFigures {
  flight_s: number;
  length_m: number;
  highest_m: number;
  speed_m_s: number;
  path_deg: number;
  slope_deg: number;
  into_m_s: number;
  along_m_s: number;
  height_m: number;
  zone: Zone;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Jump.__post_init__`: the same bounds, the same refusals. */
function checkJump(jump: Jump): void {
  for (const [name, [lowest, highest]] of [
    ["speed_m_s", SPEED_M_S],
    ["ground_deg", GROUND_DEG],
  ] as const) {
    if (!(jump[name] >= lowest && jump[name] <= highest)) throw new Error(`${name} must be ${lowest} to ${highest}`);
  }
  if (!FLYERS.includes(jump.flyer)) throw new Error(`flyer must be one of ${FLYERS.join(", ")}`);
  if (!SURFACES.includes(jump.surface)) throw new Error(`surface must be one of ${SURFACES.join(", ")}`);
}

/** The engine's `hill`: P and L on the circle through K, the cubic down to P, the circle after L. */
function hill() {
  const [p, k, last] = [P_DEG, K_DEG, L_DEG].map(radians);
  const pX = K_M[0] - RADIUS_M * (Math.sin(p) - Math.sin(k));
  const pZ = K_M[1] + RADIUS_M * (Math.cos(k) - Math.cos(p));
  const lX = K_M[0] + RADIUS_M * (Math.sin(k) - Math.sin(last));
  const lZ = K_M[1] - RADIUS_M * (Math.cos(last) - Math.cos(k));
  const first = Math.tan(p / 6);
  const drop = -TABLE_M - pZ - first * pX;
  const turn = Math.tan(p) - first;
  const runOut = (lZ - LOWEST_M) / (1 - Math.cos(last));
  return {
    p_m: [pX, pZ],
    l_m: [lX, lZ],
    knoll: [first, (3 * drop - turn * pX) / pX ** 2, (turn * pX - 2 * drop) / pX ** 3],
    run_out_m: runOut,
    end_m: lX + runOut * Math.sin(last),
  } as const;
}

export const HILL = hill();

/** The hill `x` metres out from the table's edge: its height, m, and how steeply it falls, degrees. */
export function ground(x: number): [number, number] {
  if (x <= HILL.p_m[0]) {
    const [a, b, c] = HILL.knoll;
    return [-TABLE_M - x * (a + x * (b + x * c)), degrees(Math.atan(a + x * (2 * b + 3 * c * x)))];
  }
  if (x <= HILL.l_m[0]) {
    const angle = Math.asin(Math.sin(radians(P_DEG)) - (x - HILL.p_m[0]) / RADIUS_M);
    return [HILL.p_m[1] - RADIUS_M * (Math.cos(angle) - Math.cos(radians(P_DEG))), degrees(angle)];
  }
  const angle = Math.asin(Math.max(0, HILL.end_m - x) / HILL.run_out_m);
  return [LOWEST_M + HILL.run_out_m * (1 - Math.cos(angle)), degrees(angle)];
}

/** The norm's reckoning: 1.005 times the straight distance from the table's edge. */
export function lengthM(x: number, z: number): number {
  return 1.005 * Math.hypot(x, z);
}

/** Drag and lift, 1/m, straight between the table's lines and held at its ends. */
function air(flyer: Flyer, path: number): [number, number] {
  if (flyer === "none") return [0, 0];
  const last = DRAG[flyer].length - 1;
  const place = Math.min(Math.max(path / AIR_STEP_DEG, 0), last);
  const line = Math.min(Math.floor(place), last - 1);
  const at = (row: readonly number[]) => (row[line] + (place - line) * (row[line + 1] - row[line])) * 1e-5;
  return [at(DRAG[flyer]), at(LIFT[flyer])];
}

/** x and z, m, the speed, m/s, and the path's steepness, rad. */
type State = readonly [number, number, number, number];

function changeOf([, , v, path]: State, flyer: Flyer): State {
  const [drag, lift] = air(flyer, degrees(path));
  const [sine, cosine] = [Math.sin(path), Math.cos(path)];
  return [v * cosine, -v * sine, G * sine - drag * v * v, (G * cosine - lift * v * v) / v];
}

const moved = (s: State, c: State, by: number): State => [
  s[0] + by * c[0],
  s[1] + by * c[1],
  s[2] + by * c[2],
  s[3] + by * c[3],
];

/** A step after Runge and Kutta. */
function stepped(s: State, flyer: Flyer, dt: number): State {
  const a = changeOf(s, flyer);
  const b = changeOf(moved(s, a, dt / 2), flyer);
  const c = changeOf(moved(s, b, dt / 2), flyer);
  const d = changeOf(moved(s, c, dt), flyer);
  const mean = (i: 0 | 1 | 2 | 3) => (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6;
  return moved(s, [mean(0), mean(1), mean(2), mean(3)], dt);
}

const over = (s: State) => s[1] - ground(s[0])[0];

/** The flight from the table's edge, step by step; the last moment is the touchdown on the hill. */
export function track(jump: Jump): Moment[] {
  checkJump(jump);
  let state: State = [
    0,
    0,
    Math.hypot(jump.speed_m_s, PUSH_M_S),
    radians(TABLE_DEG) - Math.atan(PUSH_M_S / jump.speed_m_s),
  ];
  const states: [number, State][] = [[0, state]];
  let steps = 0;
  for (;;) {
    const after = stepped(state, jump.flyer, STEP_S);
    if (over(after) <= 0) break;
    state = after;
    steps += 1;
    states.push([steps * STEP_S, state]);
  }
  let [low, high] = [0, STEP_S];
  for (let i = 0; i < 40; i += 1) {
    const middle = (low + high) / 2;
    if (over(stepped(state, jump.flyer, middle)) > 0) low = middle;
    else high = middle;
  }
  states.push([steps * STEP_S + high, stepped(state, jump.flyer, high)]);
  return states.map(([t, s]) => ({
    t_s: t,
    x_m: s[0],
    z_m: s[1],
    speed_m_s: s[2],
    path_deg: degrees(s[3]),
    over_m: over(s),
  }));
}

function zoneOf(x: number): Zone {
  if (x < HILL.p_m[0]) return "early";
  return x <= HILL.l_m[0] ? "area" : "beyond";
}

/** The page's numbers for `jump`. */
export function figures(jump: Jump): JumpFigures {
  const way = track(jump);
  const end = way[way.length - 1];
  const slope = jump.surface === "hill" ? ground(end.x_m)[1] : jump.ground_deg;
  const meet = radians(end.path_deg - slope);
  const into = end.speed_m_s * Math.sin(meet);
  return {
    flight_s: end.t_s,
    length_m: lengthM(end.x_m, end.z_m),
    highest_m: Math.max(...way.map((moment) => moment.over_m)),
    speed_m_s: end.speed_m_s,
    path_deg: end.path_deg,
    slope_deg: slope,
    into_m_s: into,
    along_m_s: end.speed_m_s * Math.cos(meet),
    height_m: into ** 2 / (2 * G),
    zone: zoneOf(end.x_m),
  };
}

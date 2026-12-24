/**
 * The table that stops wobbling, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/wobbly_table.py` — the grounds (the
 * terrace's waves drawn by Mulberry32, the hump, the slope, the tiles),
 * Baritompa et al.'s construction (legs 1 and 3 on the ground, the table
 * tipped until 2 and 4 hover equally, each step by halving), the table resting
 * on three legs, where leg 2 points, the standing places over a half turn and
 * the turn to the next, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the table by hand and changes the ground, and
 * the drawing, the chart and the figures follow at once. No time loop: every
 * stance is found anew at its turn. Not ported: the café table's size and the
 * terrace's seed, which the page takes from the defaults. A change to the
 * model is made in Python first.
 */

export const LONG_RATIO = 0.5;
/** As Python's `math.radians` and `math.degrees`: one product each, the same bits. */
const radians = (deg: number) => deg * (Math.PI / 180);
const degrees = (rad: number) => rad * (180 / Math.PI);
export const STEEPEST_DEG = degrees(Math.atan(1 / Math.sqrt(2)));
export const KINDS = ["terrace", "hump", "slope", "tiles"] as const;
export type Kind = (typeof KINDS)[number];
export const WAVES = 6;
export const SHORTEST_WAVE_M = 0.4;
export const LONGEST_WAVE_M = 1.6;
export const HUMP_RADIUS_M = 0.45;
export const HUMP_OFFSET_M = 0.3;
export const MOST_OFFSET_M = 0.6;
export const SLOPE_TOWARDS_DEG = 30.0;
export const TILE_STEP_M = 0.004;
export const TILE_JOINT_DEG = 60.6;
export const START_STEEPNESS_DEG = 5.0;
export const HALVINGS = 60;
export const TURN_HALVINGS = 40;
export const STEP_DEG = 0.5;
export const STANDS_M = 1e-9;
export const UPRIGHT_DEG = 90.0;

/** Mulberry32's step, added to the state for every draw, and the 32 bits kept. */
const STEP = 0x6d2b79f5;
const MASK = 0xffffffff;

export type Point = [number, number, number];
type Surface = (x: number, y: number) => number;
type Feet = [Point, Point, Point, Point];

/** The engine's `Ground`: the kind, nowhere steeper than, the terrace's seed, the hump's offset. */
export interface Ground {
  kind: Kind;
  steepness_deg: number;
  seed: number;
  offset_m: number;
}

/** The engine's `Table`: the top's short side, short over long, the legs. */
export interface Table {
  side_m: number;
  ratio: number;
  leg_m: number;
}

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Ground.__post_init__`: the same bounds, the same refusals. */
export function checkGround(g: Ground): void {
  if (!KINDS.includes(g.kind)) throw new Error(`a ground is one of ${KINDS.join(", ")}`);
  if (!(finite(g.steepness_deg) && g.steepness_deg >= 0 && g.steepness_deg <= STEEPEST_DEG + 1e-9)) {
    throw new Error(`the ground is nowhere steeper than naught to ${STEEPEST_DEG.toFixed(2)}°`);
  }
  if (!(Number.isInteger(g.seed) && g.seed >= 0 && g.seed <= MASK)) {
    throw new Error(`a seed is a whole number from 0 to ${MASK}`);
  }
  if (!(finite(g.offset_m) && g.offset_m >= 0 && g.offset_m <= MOST_OFFSET_M)) {
    throw new Error(`the hump's middle is naught to ${MOST_OFFSET_M * 100} cm beside the table's`);
  }
}

/** The engine's `Table.__post_init__`. */
export function checkTable(t: Table): void {
  if (!(finite(t.side_m) && t.side_m >= 0.3 && t.side_m <= 1.2)) throw new Error("the table is 30 cm to 1.2 m across");
  if (!(finite(t.ratio) && t.ratio >= LONG_RATIO && t.ratio <= 1)) {
    throw new Error("the table is square to twice as long as wide");
  }
  if (!(finite(t.leg_m) && t.leg_m >= 0.3 && t.leg_m <= 1.2)) throw new Error("the legs are 30 cm to 1.2 m long");
}

/** Mulberry32's draw `index` (from 0) from `seed`, in [0, 1). */
function draw(seed: number, index: number): number {
  const state = (seed + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The terrace's waves, each `[a, kx, ky, φ]`. */
export function waves(g: Ground): [number, number, number, number][] {
  const drawn: [number, number, number, number][] = [];
  for (let j = 0; j < WAVES; j++) {
    const towards = 2 * Math.PI * draw(g.seed, 4 * j);
    const length = SHORTEST_WAVE_M + (LONGEST_WAVE_M - SHORTEST_WAVE_M) * draw(g.seed, 4 * j + 1);
    const phase = 2 * Math.PI * draw(g.seed, 4 * j + 2);
    const share = 0.5 + draw(g.seed, 4 * j + 3);
    drawn.push([towards, (2 * Math.PI) / length, phase, share]);
  }
  const whole = drawn.reduce((sum, d) => sum + d[3], 0);
  const slope = Math.tan(radians(g.steepness_deg));
  return drawn.map(([a, k, phase, share]) => [((share / whole) * slope) / k, k * Math.cos(a), k * Math.sin(a), phase]);
}

function hump(g: Ground): Surface {
  const top = (Math.tan(radians(g.steepness_deg)) * 2 * HUMP_RADIUS_M) / Math.PI;
  return (x, y) => {
    const r = Math.hypot(x - g.offset_m, y);
    return r < HUMP_RADIUS_M ? top * Math.cos((Math.PI * r) / (2 * HUMP_RADIUS_M)) ** 2 : 0.0;
  };
}

/** Python's `%`, its result the divisor's sign. */
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Baritompa et al.'s figure 1, turned by `TILE_JOINT_DEG`. */
function tiles(x: number, y: number): number {
  const angle = mod(Math.atan2(y, x) - radians(TILE_JOINT_DEG), 2 * Math.PI);
  const high = angle < Math.PI / 2 || (Math.PI <= angle && angle < 1.5 * Math.PI);
  return high ? TILE_STEP_M : 0.0;
}

/** The ground's height at `(x, y)`, the table's spot the origin. */
export function surface(g: Ground): Surface {
  checkGround(g);
  if (g.kind === "terrace") {
    const drawn = waves(g);
    return (x, y) => drawn.reduce((sum, [a, kx, ky, phase]) => sum + a * Math.cos(kx * x + ky * y + phase), 0);
  }
  if (g.kind === "hump") return hump(g);
  if (g.kind === "slope") {
    const rise = Math.tan(radians(g.steepness_deg));
    const cx = Math.cos(radians(SLOPE_TOWARDS_DEG));
    const cy = Math.sin(radians(SLOPE_TOWARDS_DEG));
    return (x, y) => rise * (cx * x + cy * y);
  }
  return tiles;
}

export function steepestDeg(g: Ground): number {
  return g.kind === "tiles" ? UPRIGHT_DEG : g.steepness_deg;
}

export function halfDiagonalM(t: Table): number {
  return 0.5 * Math.hypot(t.side_m, t.side_m / t.ratio);
}

export function cornerAngle(t: Table): number {
  return 2 * Math.atan(t.ratio);
}

export function leastLegM(t: Table): number {
  return halfDiagonalM(t) / Math.sqrt(1 + t.ratio ** 2);
}

// ── vectors ──────────────────────────────────────────────────────────────────

const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Point, s: number): Point => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Point): Point => scale(a, 1 / Math.sqrt(a[0] ** 2 + a[1] ** 2 + a[2] ** 2));
const above = (g: Surface, p: Point) => p[2] - g(p[0], p[1]);

// ── the construction ─────────────────────────────────────────────────────────

/** The engine's `Hover`. */
export interface Hover {
  turn_deg: number;
  feet: Feet;
  hover_m: number;
}

function diagonal(g: Surface, half: number, ux: number, uy: number): [Point, Point] {
  let lo = 0.0;
  let hi = half;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = 0.5 * (lo + hi);
    const rise = g(mid * ux, mid * uy) - g(-mid * ux, -mid * uy);
    if (4 * mid * mid + rise * rise < 4 * half * half) lo = mid;
    else hi = mid;
  }
  const t = 0.5 * (lo + hi);
  return [
    [t * ux, t * uy, g(t * ux, t * uy)],
    [-t * ux, -t * uy, g(-t * ux, -t * uy)],
  ];
}

/** Legs 1 and 3 on the ground along `turnDeg`, the table tipped until 2 and 4 hover equally. */
export function hover(ground: Ground, table: Table, turnDeg: number): Hover {
  checkTable(table);
  if (!finite(turnDeg)) throw new Error("a turn is a number of degrees");
  const g = surface(ground);
  const half = halfDiagonalM(table);
  const beta = cornerAngle(table);
  const gamma = radians(turnDeg);
  const ux = Math.cos(gamma);
  const uy = Math.sin(gamma);
  const [a, c] = diagonal(g, half, ux, uy);
  const middle = scale(add(a, c), 0.5);
  const e1 = unit(sub(a, c));
  const e2: Point = [-uy, ux, 0.0];
  const e3 = cross(e1, e2);
  const legs = (theta: number): [Point, Point] => {
    const across = sub(scale(e2, Math.cos(theta)), scale(e3, Math.sin(theta)));
    const arm = add(scale(e1, half * Math.cos(beta)), scale(across, half * Math.sin(beta)));
    return [add(middle, arm), sub(middle, arm)];
  };
  const lean = (theta: number) => {
    const [b, d] = legs(theta);
    return above(g, b) - above(g, d);
  };
  let lo = -Math.PI / 2;
  let hi = Math.PI / 2;
  if (!(lean(lo) > 0 && 0 > lean(hi))) throw new Error("the ground is too steep for the table to be tipped here");
  for (let i = 0; i < HALVINGS; i++) {
    const mid = 0.5 * (lo + hi);
    if (lean(mid) > 0) lo = mid;
    else hi = mid;
  }
  const [b, d] = legs(0.5 * (lo + hi));
  return { turn_deg: turnDeg, feet: [a, b, c, d], hover_m: 0.5 * (above(g, b) + above(g, d)) };
}

/** `p` turned by `angle` about the line through `pivot` along the unit `axis` (Rodrigues). */
function rotate(p: Point, pivot: Point, axis: Point, angle: number): Point {
  const v = sub(p, pivot);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2];
  const turned = add(add(scale(v, cos), scale(cross(axis, v), sin)), scale(axis, along * (1 - cos)));
  return add(pivot, turned);
}

function rest(g: Surface, p: Point, q: Point, pressed: Point, other: Point): [Point, Point] {
  const axis = unit(sub(q, p));
  const way = cross(axis, sub(pressed, p))[2] > 0 ? -1.0 : 1.0;
  let lo = 0.0;
  let hi = Math.PI / 2;
  if (above(g, rotate(pressed, p, axis, way * hi)) >= 0) {
    throw new Error("the ground is too steep for the table to rest on three legs here");
  }
  for (let i = 0; i < HALVINGS; i++) {
    const mid = 0.5 * (lo + hi);
    if (above(g, rotate(pressed, p, axis, way * mid)) > 0) lo = mid;
    else hi = mid;
  }
  const angle = way * 0.5 * (lo + hi);
  return [rotate(pressed, p, axis, angle), rotate(other, p, axis, angle)];
}

/** The engine's `Stance`: the table resting on three legs (or four) at a turn. */
export interface Stance {
  turn_deg: number;
  hover_m: number;
  feet: Feet;
  hanging: number;
  gap_m: number;
  wobble_m: number;
  tilt_deg: number;
}

function tiltDeg([a, b, c, d]: Feet): number {
  const normal = cross(sub(a, c), sub(b, d));
  return degrees(Math.atan2(Math.hypot(normal[0], normal[1]), Math.abs(normal[2])));
}

const stanceOf = (turnDeg: number, h: number, feet: Feet, hanging: number, gap: number, wobble: number): Stance => ({
  turn_deg: turnDeg,
  hover_m: h,
  feet,
  hanging,
  gap_m: gap,
  wobble_m: wobble,
  tilt_deg: tiltDeg(feet),
});

/** How the table rests at `turnDeg`: leg 4 hanging when h > 0, leg 3 when h < 0, none when |h| ≤ 1 nm. */
export function stance(ground: Ground, table: Table, turnDeg: number): Stance {
  const held = hover(ground, table, turnDeg);
  const h = held.hover_m;
  if (Math.abs(h) <= STANDS_M) return stanceOf(turnDeg, h, held.feet, 0, 0.0, 0.0);
  const g = surface(ground);
  const [a, b, c, d] = held.feet;
  if (h > 0) {
    const [b2, d2] = rest(g, a, c, b, d);
    return stanceOf(turnDeg, h, [a, b2, c, d2], 4, above(g, d2), above(g, d2));
  }
  const up: Point = [0.0, 0.0, -h];
  const [a1, b1, c1, d1] = held.feet.map((p) => add(p, up)) as Feet;
  const [a2, c2] = rest(g, b1, d1, a1, c1);
  return stanceOf(turnDeg, h, [a2, b1, c2, d1], 3, above(g, c2), -above(g, c2));
}

/** Where leg 2 points at `turnDeg`: about a quarter turn on for a square. */
export function partnerDeg(ground: Ground, table: Table, turnDeg: number): number {
  const b = hover(ground, table, turnDeg).feet[1];
  return turnDeg + mod(degrees(Math.atan2(b[1], b[0])) - turnDeg, 360);
}

// ── turning ──────────────────────────────────────────────────────────────────

const side = (h: number) => (Math.abs(h) <= STANDS_M ? 0 : h > 0 ? 1 : -1);

function crossing(ground: Ground, table: Table, from: number, to: number, high: number): [number, boolean] {
  let lo = from;
  let hi = to;
  for (let i = 0; i < TURN_HALVINGS; i++) {
    const mid = 0.5 * (lo + hi);
    if (hover(ground, table, mid).hover_m > 0 === high > 0) lo = mid;
    else hi = mid;
  }
  const mid = 0.5 * (lo + hi);
  return [mid, side(hover(ground, table, mid).hover_m) === 0];
}

/** The engine's `Turning`: where the table stands over a half turn. */
export interface Turning {
  standing_deg: number[];
  everywhere: boolean;
  jumps_deg: number[];
  longest_deg: number | null;
}

function walk(ground: Ground, table: Table, start: number): [number, boolean][] {
  const found: [number, boolean][] = [];
  const steps = Math.round(180 / STEP_DEG);
  let last = side(hover(ground, table, start).hover_m);
  if (last === 0) found.push([start, true]);
  for (let k = 1; k <= steps; k++) {
    const turn = start + k * STEP_DEG;
    const now = side(hover(ground, table, turn).hover_m);
    if (now === 0 && k < steps) found.push([turn, true]);
    else if (now !== 0 && last !== 0 && now !== last) found.push(crossing(ground, table, turn - STEP_DEG, turn, last));
    last = now;
  }
  return found;
}

/** The standing places over a half turn from 0°. */
export function turning(ground: Ground, table: Table): Turning {
  const found = walk(ground, table, 0.0);
  const standing = found.filter(([, stands]) => stands).map(([turn]) => turn);
  const jumps = found.filter(([, stands]) => !stands).map(([turn]) => turn);
  if (standing.length === Math.round(180 / STEP_DEG)) {
    return { standing_deg: [], everywhere: true, jumps_deg: jumps, longest_deg: 0.0 };
  }
  if (standing.length === 0) return { standing_deg: [], everywhere: false, jumps_deg: jumps, longest_deg: null };
  const steps = standing.slice(1).map((b, i) => b - standing[i]);
  steps.push(standing[0] + 180 - standing[standing.length - 1]);
  return { standing_deg: standing, everywhere: false, jumps_deg: jumps, longest_deg: Math.max(...steps) };
}

/** How far to the left from `fromDeg` until all four stand, within a half turn; null if never. */
export function nextStandingDeg(ground: Ground, table: Table, fromDeg: number): number | null {
  const first = walk(ground, table, fromDeg).find(([, stands]) => stands);
  return first ? first[0] - fromDeg : null;
}

/** The engine's `TableFigures`. */
export interface TableFigures {
  now: Stance;
  turning: Turning;
  next_deg: number | null;
  partner_deg: number;
  partner_hover_m: number;
  steepest_deg: number;
  least_leg_m: number;
  within: boolean;
}

/** The page's numbers at `turnDeg`; the half turn's `turning` may be passed in, found once for a ground. */
export function figures(ground: Ground, table: Table, turnDeg: number, known?: Turning): TableFigures {
  const partner = partnerDeg(ground, table, turnDeg);
  const steep = steepestDeg(ground);
  const least = leastLegM(table);
  return {
    now: stance(ground, table, turnDeg),
    turning: known ?? turning(ground, table),
    next_deg: nextStandingDeg(ground, table, turnDeg),
    partner_deg: partner,
    partner_hover_m: hover(ground, table, partner).hover_m,
    steepest_deg: steep,
    least_leg_m: least,
    within: steep <= STEEPEST_DEG + 1e-9 && table.leg_m >= least,
  };
}

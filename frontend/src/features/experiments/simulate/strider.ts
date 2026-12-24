/**
 * The crank that walks, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/strandbeest_leg.py` — where two rods
 * meet, the leg at one place of its crank, the foot's path over a turn, every
 * foot of a walker, the walk and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the crank turns at 60 frames a second and a slider changes a rod
 * while it does. Closed forms, no time loop. A change to the model is made in
 * Python first.
 */

export const HOLY = {
  a: 38.0,
  b: 41.5,
  c: 39.3,
  d: 40.1,
  e: 55.8,
  f: 39.4,
  g: 36.7,
  h: 65.7,
  i: 49.0,
  j: 50.0,
  k: 61.9,
  l: 7.8,
  m: 15.0,
} as const;
export const SHORTEST = 1.0;
export const LONGEST = 200.0;
export const LEGS = [1, 2, 4, 6] as const;
export const STEPS = 720;
export const NEAR = 1.0;

/** The thirteen parts, by Jansen's letters. */
export type Part = keyof typeof HOLY;
export const PARTS = Object.keys(HOLY) as readonly Part[];

export type Point = readonly [number, number];

/** The engine's `Walker`: the thirteen lengths, cm, and how many legs the body stands on. */
export type Walker = Record<Part, number> & { legs: number };

/** The engine's `Pose`: the joints, from the crank's axle, x to the right and y up. */
export interface Pose {
  pivot: Point;
  pin: Point;
  upper: Point;
  outer: Point;
  knee: Point;
  heel: Point;
  foot: Point;
}

/** The engine's `Gait`: the hip, the way and the feet down at each step, and the way of one turn. */
export interface Gait {
  hip: number[];
  way: number[];
  down: number[];
  advance: number;
}

/** The engine's `StriderFigures`. */
export interface StriderFigures {
  goes: boolean;
  last_deg: number | null;
  width: number | null;
  lift: number | null;
  ground: number | null;
  hip: number | null;
  wobble: number | null;
  advance: number | null;
  down: number | null;
}

/** The engine's `Walker.__post_init__`: the same bounds, the same refusals. */
function checkWalker(w: Walker): void {
  for (const part of PARTS) {
    if (!(Number.isFinite(w[part]) && w[part] >= SHORTEST && w[part] <= LONGEST)) {
      throw new Error(`every part is ${SHORTEST} to ${LONGEST} cm long`);
    }
  }
  if (!LEGS.some((legs) => legs === w.legs)) throw new Error("the body stands on 1, 2, 4 or 6 legs");
}

function meet(p: Point, r: number, q: Point, s: number, side: number): Point | null {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const apart = Math.sqrt(dx * dx + dy * dy);
  if (apart === 0) return null;
  const along = (r * r - s * s + apart * apart) / (2 * apart);
  const square = r * r - along * along;
  if (square < 0) return null;
  const off = side * Math.sqrt(square);
  return [p[0] + (along * dx - off * dy) / apart, p[1] + (along * dy + off * dx) / apart];
}

export function pose(w: Walker, turnDeg: number): Pose | null {
  if (!Number.isFinite(turnDeg)) throw new Error("the crank's angle is a number");
  const turn = (turnDeg * Math.PI) / 180;
  const pivot: Point = [-w.a, -w.l];
  const pin: Point = [w.m * Math.cos(turn), w.m * Math.sin(turn)];
  const upper = meet(pin, w.j, pivot, w.b, -1);
  const knee = meet(pin, w.k, pivot, w.c, 1);
  if (!upper || !knee) return null;
  const outer = meet(upper, w.e, pivot, w.d, -1);
  if (!outer) return null;
  const heel = meet(outer, w.f, knee, w.g, -1);
  if (!heel) return null;
  const foot = meet(knee, w.i, heel, w.h, 1);
  return foot && { pivot, pin, upper, outer, knee, heel, foot };
}

export function footPath(w: Walker): (Point | null)[] {
  return Array.from({ length: STEPS }, (_, k) => pose(w, (k * 360) / STEPS)?.foot ?? null);
}

export function crankOffsets(legs: number): number[] {
  const cranks = Math.max(1, Math.floor(legs / 2));
  return Array.from({ length: cranks }, (_, n) => Math.floor((n * STEPS) / cranks));
}

export function feet(path: readonly Point[], legs: number, step: number): Point[] {
  const out: Point[] = [];
  for (const offset of crankOffsets(legs)) {
    const at = (step + offset) % STEPS;
    out.push(path[at]);
    if (legs > 1) {
      const [x, y] = path[(STEPS / 2 - at + STEPS) % STEPS];
      out.push([-x, y]);
    }
  }
  return out;
}

export function gait(path: readonly Point[], legs: number): Gait {
  const walk: Gait = { hip: [], way: [], down: [], advance: 0 };
  let now = feet(path, legs, 0);
  for (let step = 0; step < STEPS; step += 1) {
    const then = feet(path, legs, step + 1);
    let stands = 0;
    now.forEach(([, y], n) => {
      if (y < now[stands][1]) stands = n;
    });
    const low = now[stands][1];
    walk.hip.push(-low);
    walk.way.push(walk.advance);
    walk.down.push(now.filter(([, y]) => y <= low + NEAR).length);
    walk.advance += then[stands][0] - now[stands][0];
    now = then;
  }
  // A single foot is back where it was: naught, not what rounding leaves of 720 sums.
  if (legs === 1) walk.advance = 0;
  return walk;
}

const NOWHERE = { width: null, lift: null, ground: null, hip: null, wobble: null, advance: null, down: null };

export function figures(w: Walker): StriderFigures {
  checkWalker(w);
  const path = footPath(w);
  const reached = path.indexOf(null);
  if (reached >= 0) {
    return { goes: false, last_deg: reached === 0 ? null : ((reached - 1) * 360) / STEPS, ...NOWHERE };
  }
  const whole = path as Point[];
  const xs = whole.map(([x]) => x);
  const ys = whole.map(([, y]) => y);
  const low = Math.min(...ys);
  const walk = gait(whole, w.legs);
  const hip = Math.max(...walk.hip);
  return {
    goes: true,
    last_deg: 360,
    width: Math.max(...xs) - Math.min(...xs),
    lift: Math.max(...ys) - low,
    ground: ys.filter((y) => y <= low + NEAR).length / STEPS,
    hip,
    wobble: hip - Math.min(...walk.hip),
    advance: walk.advance,
    down: Math.min(...walk.down),
  };
}

/**
 * Throwing through prism goggles, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/prism_goggles.py` — the prisms' turn
 * from their prism dioptres and a thin prism's apex angle, a miss's distance at
 * the wall, the miss the thrower settles at, the expected miss some throws on,
 * the first throw through the ring, the seeded throws one by one and the
 * page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader throws ball by ball and moves the sliders, and the
 * drawing and the chart follow at once. The generator works on 32-bit integers
 * (`Math.imul`, `>>>`), so a seed gives the same scatter here as in the engine.
 * Not ported: the page's start (the goggles on, its seed), which comes with the
 * defaults. There is no route; a change to the model is made in Python first.
 */

export const LEARN = 0.11;
export const KEEP = 0.99;
export const SCATTER_DEG = 2.2;
export const RING_M = 0.4;
export const BALL_M = 0.07;
export const INDEX = 1.5;
export const MOST_DIOPTRES = 100.0;
export const NEAREST_M = 0.5;
export const FARTHEST_M = 10.0;
export const MOST_THROWS = 1000;

/** Degrees in a radian and radians in a degree, as Python's `math.degrees` and `math.radians` take them. */
const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

/** The engine's `Goggles`: the prisms' power in prism dioptres, the ring's distance. */
export interface Goggles {
  dioptres: number;
  distance_m: number;
}

/** The engine's `Throw`. */
export interface Throw {
  worn: boolean;
  correction_deg: number;
  expected_deg: number;
  miss_deg: number;
  aside_m: number;
  through: boolean;
}

/** The engine's `Run`: the throws, and the correction the hand carries into the next one. */
export interface Run {
  throws: Throw[];
  correction_deg: number;
}

/** The engine's `GogglesFigures`. */
export interface GogglesFigures {
  deviation_deg: number;
  shift_m: number;
  apex_deg: number;
  clear_m: number;
  settled_deg: number;
  halving: number;
  ring_throw: number | null;
}

const finite = (x: number) => Number.isFinite(x);

function dioptresOk(dioptres: number): void {
  if (!(finite(dioptres) && dioptres >= 0 && dioptres <= MOST_DIOPTRES)) {
    throw new Error(`the goggles' prisms have naught to ${MOST_DIOPTRES} prism dioptres`);
  }
}

function distanceOk(distance: number): void {
  if (!(finite(distance) && distance >= NEAREST_M && distance <= FARTHEST_M)) {
    throw new Error(`the ring hangs ${NEAREST_M} to ${FARTHEST_M} m away`);
  }
}

function angleOk(angle: number): void {
  if (!(finite(angle) && Math.abs(angle) < 90)) {
    throw new Error("an angle aside is less than a right angle either way");
  }
}

/** The engine's `Goggles.__post_init__`: the same bounds, the same refusals. */
export function checkGoggles(g: Goggles): void {
  dioptresOk(g.dioptres);
  distanceOk(g.distance_m);
}

/** `d` from `P = 100·tan d`: how far the prisms turn the light. */
export function deviationDeg(dioptres: number): number {
  dioptresOk(dioptres);
  return Math.atan(dioptres / 100) * RAD_TO_DEG;
}

/** `a = d/(n − 1)`: the apex angle of a thin prism of glass that turns the light by `d`. */
export function apexDeg(dioptres: number): number {
  return deviationDeg(dioptres) / (INDEX - 1);
}

/** `L·tan m`: how far aside of the ring a point `angleDeg` aside lies at the wall. */
export function asideM(angleDeg: number, distanceM: number): number {
  angleOk(angleDeg);
  distanceOk(distanceM);
  return distanceM * Math.tan(angleDeg * DEG_TO_RAD);
}

/** How far aside the ball's centre may land and the ball still go through the ring. */
export function clearM(): number {
  return (RING_M - BALL_M) / 2;
}

/** `A − B`: the share of the miss above its settled value left after a throw. */
export function ratio(): number {
  return KEEP - LEARN;
}

/** `m* = s·(1 − A)/(1 − A + B)`: the miss the thrower settles at through goggles shifting the view by `shiftDeg`. */
export function settledDeg(shiftDeg: number): number {
  angleOk(shiftDeg);
  return (shiftDeg * (1 - KEEP)) / (1 - KEEP + LEARN);
}

/** `ln 2/ln(1/(A − B))`: the throws it takes the miss above its settled value to halve. */
export function halving(): number {
  return Math.log(2) / -Math.log(ratio());
}

/** The miss of the throw `throws` on, without its scatter, through goggles shifting the
 *  view by `shiftDeg` (naught: without them), for a hand carrying `correctionDeg` now. */
export function expectedDeg(shiftDeg: number, correctionDeg: number, throws: number): number {
  angleOk(shiftDeg);
  angleOk(correctionDeg);
  if (!Number.isInteger(throws) || throws < 0 || throws > MOST_THROWS) {
    throw new Error(`naught to ${MOST_THROWS} whole throws on`);
  }
  const learned = shiftDeg - settledDeg(shiftDeg);
  return shiftDeg - (learned + (correctionDeg - learned) * ratio() ** throws);
}

/** The first throw (from one) from which, from a fresh start through the goggles, the
 *  throws land through the ring without their scatter; null where they never do. */
export function ringThrow(g: Goggles): number | null {
  const s = deviationDeg(g.dioptres);
  distanceOk(g.distance_m);
  const room = Math.atan(clearM() / g.distance_m) * RAD_TO_DEG;
  const low = settledDeg(s);
  if (s < room) return 1;
  if (low >= room) return null;
  const guess = Math.ceil(Math.log((room - low) / (s - low)) / Math.log(ratio()));
  let n = Math.min(MOST_THROWS, Math.max(0, guess));
  while (n > 0 && expectedDeg(s, 0, n - 1) < room) n -= 1;
  while (n < MOST_THROWS && expectedDeg(s, 0, n) >= room) n += 1;
  return expectedDeg(s, 0, n) < room ? n + 1 : null;
}

/** Mulberry32 from `seed`: a draw in [0, 1) per call. */
function draws(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normals from `seed` by Marsaglia's polar method, both of a pair in turn. */
function normals(seed: number): () => number {
  const draw = draws(seed);
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const z = spare;
      spare = null;
      return z;
    }
    for (;;) {
      const u = 2 * draw() - 1;
      const v = 2 * draw() - 1;
      const q = u * u + v * v;
      if (q > 0 && q < 1) {
        const f = Math.sqrt((-2 * Math.log(q)) / q);
        spare = v * f;
        return u * f;
      }
    }
  };
}

/** The throws whose goggles `worn` says, one after the other, from a fresh start;
 *  each scattered by a normal drawn from `seed`, none if it is null. */
export function throws(g: Goggles, worn: readonly boolean[], seed: number | null): Run {
  if (worn.length > MOST_THROWS) throw new Error(`at most ${MOST_THROWS} throws, each with the goggles on or off`);
  if (seed !== null && !(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("a seed is a whole number from naught to 2³² − 1");
  }
  checkGoggles(g);
  const s = deviationDeg(g.dioptres);
  const normal = seed === null ? null : normals(seed);
  const clear = clearM();
  const out: Throw[] = [];
  let c = 0;
  for (const on of worn) {
    const expected = (on ? s : 0) - c;
    const miss = expected + (normal ? SCATTER_DEG * normal() : 0);
    const x = asideM(miss, g.distance_m);
    out.push({
      worn: on,
      correction_deg: c,
      expected_deg: expected,
      miss_deg: miss,
      aside_m: x,
      through: Math.abs(x) < clear,
    });
    c = KEEP * c + LEARN * miss;
  }
  return { throws: out, correction_deg: c };
}

/** The page's numbers for goggles `g` at the ring's distance. */
export function figures(g: Goggles): GogglesFigures {
  checkGoggles(g);
  const d = deviationDeg(g.dioptres);
  return {
    deviation_deg: d,
    shift_m: asideM(d, g.distance_m),
    apex_deg: apexDeg(g.dioptres),
    clear_m: clearM(),
    settled_deg: settledDeg(d),
    halving: halving(),
    ring_throw: ringThrow(g),
  };
}

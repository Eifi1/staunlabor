/**
 * Kites and darts, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/penrose.py` — the sun and the star,
 * the cut that makes every half kite a half dart and two half kites and every
 * half dart a half kite and a half dart, the tally of half, whole and rim
 * tiles, and the vertices inside with their figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: a press cuts the patch again, up to 9870 half tiles, and the
 * drawing and the counts follow at once. The points are whole numbers
 * (`a + b·ζ + c·ζ² + d·ζ³`, `ζ = e^(iπ/5)`), so a cut lands on the same
 * corners here as in the engine, exactly; only `xy` turns them into floats,
 * with the same closed-form cosines. There is no route; a change is made in
 * Python first. Not ported: the page's start, which comes with the defaults
 * the page fetches, and what of the engine only the texts state — the
 * substitution matrix's powers, the ways the corners meet, the darts' notches
 * filled (`simulate.test.ts` writes them out from `vertices`).
 */

export type Start = "sun" | "star";
export type Kind = "kite" | "dart";
export type Figure = "sun" | "star" | "ace" | "deuce" | "jack" | "queen" | "king";

/** φ, the golden ratio. */
export const PHI = (1 + Math.sqrt(5)) / 2;
export const STARTS: readonly Start[] = ["sun", "star"];
export const MOST_STEPS = 7;
export const KITE: Kind = "kite";
export const DART: Kind = "dart";

/** The seven vertex figures and each one's kites and darts. */
export const FIGURES: readonly Figure[] = ["sun", "star", "ace", "deuce", "jack", "queen", "king"];
export const FIGURE_KITES = [5, 0, 2, 2, 3, 4, 2];
export const FIGURE_DARTS = [0, 5, 1, 2, 2, 1, 3];

/** The tiles' corners, each one's angle in a half tile in steps of 36°, and
 *  how many halves make it. */
export const CORNERS = ["head", "tail", "side", "notch", "tip", "wing"];
export const CORNER_ANGLES = [1, 2, 2, 3, 1, 1];
export const CORNER_HALVES = [2, 2, 1, 2, 2, 1];
export const ROUND = 10;

/** cos and sin of 36° and 72° in closed form, rounded as the engine's. */
export const COS_36 = PHI / 2;
export const COS_72 = (PHI - 1) / 2;
export const SIN_36 = Math.sqrt(10 - 2 * Math.sqrt(5)) / 4;
export const SIN_72 = Math.sqrt(10 + 2 * Math.sqrt(5)) / 4;

/** A point `a + b·ζ + c·ζ² + d·ζ³`. */
export type Point = readonly [number, number, number, number];

/** Half a tile: a kite's head, tail and side corner, or a dart's notch, tip
 *  and wing; `a` to `b` its axis. */
export interface Half {
  kind: Kind;
  a: Point;
  b: Point;
  c: Point;
}

const ORIGIN: Point = [0, 0, 0, 0];
const ONE: Point = [1, 0, 0, 0];
const INV_PHI: Point = [0, 0, 1, -1];
const INV_PHI_2: Point = [1, 0, -1, 1];

const turned = ([a, b, c, d]: Point): Point => [-d, a + d, b - d, c + d];
const plus = (p: Point, q: Point): Point => [p[0] + q[0], p[1] + q[1], p[2] + q[2], p[3] + q[3]];
const minus = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1], p[2] - q[2], p[3] - q[3]];

function times(p: Point, k: Point): Point {
  let out = ORIGIN;
  let t = p;
  for (const coefficient of k) {
    out = plus(out, [coefficient * t[0], coefficient * t[1], coefficient * t[2], coefficient * t[3]]);
    t = turned(t);
  }
  return out;
}

const toward = (p: Point, q: Point, share: Point): Point => plus(p, times(minus(q, p), share));

function power(k: number): Point {
  let out = ONE;
  for (let i = 0; i < ((k % 10) + 10) % 10; i++) out = turned(out);
  return out;
}

/** The point in the plane, the patch's middle at naught, the start's long side 1. */
export function xy([a, b, c, d]: Point): [number, number] {
  return [a + b * COS_36 + c * COS_72 - d * COS_72, b * SIN_36 + c * SIN_72 + d * SIN_72];
}

function checkStart(name: Start): void {
  if (!STARTS.includes(name)) throw new Error(`a patch starts as one of ${STARTS.join(", ")}`);
}

function checkSteps(steps: number): void {
  if (!Number.isInteger(steps) || steps < 0 || steps > MOST_STEPS)
    throw new Error(`a patch is cut 0 to ${MOST_STEPS} times`);
}

/** The sun, five kites with their heads together, or the star, five darts with their tips together. */
export function start(name: Start): Half[] {
  checkStart(name);
  const out: Half[] = [];
  for (let i = 0; i < 5; i++) {
    const axis = power(2 * i);
    for (const side of [power(2 * i + 1), power(2 * i - 1)]) {
      out.push(
        name === "sun"
          ? { kind: KITE, a: ORIGIN, b: axis, c: side }
          : { kind: DART, a: times(axis, INV_PHI), b: ORIGIN, c: side },
      );
    }
  }
  return out;
}

/** Every half tile cut into smaller ones, `1/φ` of its size. */
export function deflate(halves: readonly Half[]): Half[] {
  const out: Half[] = [];
  for (const h of halves) {
    if (h.kind === KITE) {
      const p = toward(h.a, h.c, INV_PHI_2);
      const w = toward(h.a, h.b, INV_PHI);
      out.push(
        { kind: DART, a: p, b: h.a, c: w },
        { kind: KITE, a: h.c, b: w, c: p },
        { kind: KITE, a: h.c, b: w, c: h.b },
      );
    } else {
      const s = toward(h.b, h.c, INV_PHI);
      out.push({ kind: KITE, a: h.b, b: h.a, c: s }, { kind: DART, a: s, b: h.c, c: h.a });
    }
  }
  return out;
}

const patches = new Map<string, Half[]>();

/** The start cut `steps` times; kept once cut. */
export function patch(name: Start, steps: number): Half[] {
  checkStart(name);
  checkSteps(steps);
  const key = `${name}${steps}`;
  let found = patches.get(key);
  if (!found) {
    found = steps === 0 ? start(name) : deflate(patch(name, steps - 1));
    patches.set(key, found);
  }
  return found;
}

export interface Tally {
  half_kites: number;
  half_darts: number;
  whole_kites: number;
  whole_darts: number;
  rim_kites: number;
  rim_darts: number;
}

const keyOf = (p: Point) => p.join(",");

/** The patch's tiles, halves paired by the axis they share. */
export function tally(name: Start, steps: number): Tally {
  const axes = new Map<string, number>();
  const out: Tally = { half_kites: 0, half_darts: 0, whole_kites: 0, whole_darts: 0, rim_kites: 0, rim_darts: 0 };
  for (const h of patch(name, steps)) {
    const [p, q] = [keyOf(h.a), keyOf(h.b)].sort();
    const key = `${h.kind}|${p}|${q}`;
    axes.set(key, (axes.get(key) ?? 0) + 1);
    if (h.kind === KITE) out.half_kites += 1;
    else out.half_darts += 1;
  }
  for (const [key, n] of axes) {
    const kite = key.startsWith(KITE);
    if (n === 2) {
      if (kite) out.whole_kites += 1;
      else out.whole_darts += 1;
    } else if (kite) out.rim_kites += 1;
    else out.rim_darts += 1;
  }
  return out;
}

/** A vertex inside the patch: where, its figure, its tiles' corners. */
export interface Vertex {
  x: number;
  y: number;
  figure: Figure;
  corners: number[];
}

function figureOf(kites: number, darts: number): Figure {
  const i = FIGURES.findIndex((_, j) => FIGURE_KITES[j] === kites && FIGURE_DARTS[j] === darts);
  if (i < 0) throw new Error(`${kites} kites and ${darts} darts at a vertex are no Penrose vertex`);
  return FIGURES[i];
}

const verticesKept = new Map<string, Vertex[]>();

/** Every vertex inside the patch, in the order its corners first appear. */
export function vertices(name: Start, steps: number): Vertex[] {
  const key = `${name}${steps}`;
  const kept = verticesKept.get(key);
  if (kept) return kept;
  const found = new Map<string, { point: Point; halves: number[] }>();
  for (const h of patch(name, steps)) {
    const first = h.kind === KITE ? 0 : 3;
    [h.a, h.b, h.c].forEach((p, i) => {
      const k = keyOf(p);
      let seen = found.get(k);
      if (!seen) {
        seen = { point: p, halves: new Array<number>(CORNERS.length).fill(0) };
        found.set(k, seen);
      }
      seen.halves[first + i] += 1;
    });
  }
  const out: Vertex[] = [];
  for (const { point, halves } of found.values()) {
    if (halves.reduce((sum, n, i) => sum + n * CORNER_ANGLES[i], 0) !== ROUND) continue;
    const whole = halves.map((n, i) => Math.floor(n / CORNER_HALVES[i]));
    const [x, y] = xy(point);
    const kites = whole[0] + whole[1] + whole[2];
    const darts = whole[3] + whole[4] + whole[5];
    out.push({ x, y, figure: figureOf(kites, darts), corners: whole });
  }
  verticesKept.set(key, out);
  return out;
}

/** How many of the inner vertices are each figure, in `FIGURES`' order. */
export function figureCounts(name: Start, steps: number): number[] {
  const found = vertices(name, steps);
  return FIGURES.map((f) => found.filter((v) => v.figure === f).length);
}

/** The half tile's area, the start's long side 1. */
export function halfArea(h: Half): number {
  const [[ax, ay], [bx, by], [cx, cy]] = [xy(h.a), xy(h.b), xy(h.c)];
  return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
}

/** A whole kite's or dart's area at the start, long side 1. */
export function tileArea(kind: Kind): number {
  if (kind !== KITE && kind !== DART) throw new Error("a tile is a kite or a dart");
  return 2 * halfArea(start(kind === KITE ? "sun" : "star")[0]);
}

export interface Figures extends Tally {
  steps: number;
  kites: number;
  darts: number;
  kites_per_dart: number | null;
  off_golden: number | null;
  long_side: number;
  kite_area_share: number;
  inner_vertices: number;
  figure_counts: number[];
}

/** The page's numbers for the start cut `steps` times. */
export function figures(name: Start, steps: number): Figures {
  const t = tally(name, steps);
  const ratio = t.half_darts ? t.half_kites / t.half_darts : null;
  const kiteArea = (t.half_kites * tileArea(KITE)) / 2;
  return {
    steps,
    ...t,
    kites: t.half_kites / 2,
    darts: t.half_darts / 2,
    kites_per_dart: ratio,
    off_golden: ratio === null ? null : ratio - PHI,
    long_side: PHI ** -steps,
    kite_area_share: kiteArea / (kiteArea + (t.half_darts * tileArea(DART)) / 2),
    inner_vertices: vertices(name, steps).length,
    figure_counts: figureCounts(name, steps),
  };
}

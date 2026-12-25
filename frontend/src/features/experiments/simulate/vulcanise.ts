/**
 * Sulphur makes the tyre, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rubber_crosslinks.py` — the share of the chains that hang in one piece, the
 * loops that carry, the stiffness and the limit of stretch they give, and the picture's forty chains with their
 * bridges — held to it by `simulate.test.ts`.
 *
 * Why here: every slider and every bridge of the animation asks anew. A change to the model is made in Python first.
 */

const GAS_J_MOL_K = 8.314462618;
const G0 = 9.80665;
const ROOM_K = 298.15;
const DENSITY_KG_M3 = 903;
const UNIT_G_MOL = 68.12;
const SULPHUR_G_MOL = 32.06;
const UNITS_A_LINK = 2.2;
const LOAD_PA = G0 / 1e-4;

export const MOST_BRIDGES = 200;
export const LEAST_MASS = 100;
export const MOST_MASS = 1000;
export const MOST_ATOMS = 8;
const HALVINGS = 80;

/** The picture: its box, its chains and the bridges it can show. */
export const BOX_W = 100;
export const BOX_H = 60;
export const CHAINS = 40;
const STEPS = 40;
const STEP = 2.6;
const TURN = 1.7;
const SEED = 7;
export const DRAWN = 120;

/** Wood's rubber: bridges a molecule, and how far its stiffness had risen since the start of the net, MPa. */
export const MEASURED: readonly (readonly [number, number])[] = [
  [4.93, 0.0971],
  [12.1, 0.2737],
  [19.2, 0.4503],
  [26.3, 0.6269],
  [33.5, 0.8035],
];

/** The engine's `Rubber`. */
export interface Rubber {
  bridges: number;
  mass_kg_mol: number;
  atoms: number;
}

/** The engine's `RubberFigures`. */
export interface RubberFigures {
  share: number;
  loops: number;
  closing: number;
  stiffness_pa: number;
  units: number | null;
  limit: number | null;
  stretch: number | null;
  sulphur_g: number;
}

/** The engine's bounds, refused in its words. */
function checkRubber(rubber: Rubber): void {
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && lo <= v && v <= hi;
  if (!within(rubber.bridges, 0, MOST_BRIDGES)) throw new Error("0 to 200 bridges a chain");
  if (!within(rubber.mass_kg_mol, LEAST_MASS, MOST_MASS)) throw new Error("a chain weighs 100 to 1000 kg/mol");
  if (!within(rubber.atoms, 1, MOST_ATOMS)) throw new Error("a bridge has 1 to 8 sulphur atoms");
}

/** `P = 1 − e^(−2bP)`: the share of the chains in the one great piece; naught up to half a bridge a chain. */
function share(bridges: number): number {
  if (bridges <= 0.5) return 0;
  let low = Math.log(2 * bridges) / (2 * bridges);
  let high = 1;
  for (let k = 0; k < HALVINGS; k += 1) {
    const mid = (low + high) / 2;
    if (-Math.expm1(-2 * bridges * mid) > mid) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** `ξ = b·(1 − (1 − P)²) − P`: the independent loops of the great piece, for each chain there is. */
function loops(bridges: number): number {
  const p = share(bridges);
  return Math.max(0, bridges * p * (2 - p) - p);
}

/** `G = 2ξ·ρRT/M`: the shear modulus the bridges give. */
function stiffnessPa(rubber: Rubber): number {
  const chains = DENSITY_KG_M3 / rubber.mass_kg_mol;
  return 2 * loops(rubber.bridges) * chains * GAS_J_MOL_K * ROOM_K;
}

/** `n = N/(2b)`: isoprene units from bridge to bridge along a chain; null without a bridge. */
function unitsBetween(rubber: Rubber): number | null {
  if (rubber.bridges === 0) return null;
  return (1000 * rubber.mass_kg_mol) / UNIT_G_MOL / (2 * rubber.bridges);
}

/** `√(n/2.2)`: how many times its length the net can be stretched; null where there is no net. */
function limit(rubber: Rubber): number | null {
  const units = unitsBetween(rubber);
  return units === null || rubber.bridges <= 0.5 ? null : Math.sqrt(units / UNITS_A_LINK);
}

/** How many times its length the strip has with the kilogram on it, at most the limit; null where it flows. */
function stretch(rubber: Rubber): number | null {
  const most = limit(rubber);
  const stiff = stiffnessPa(rubber);
  if (most === null || stiff === 0) return null;
  const pull = LOAD_PA / stiff;
  if (most - 1 / most ** 2 <= pull) return most;
  let low = 1;
  let high = most;
  for (let k = 0; k < HALVINGS; k += 1) {
    const mid = (low + high) / 2;
    if (mid - 1 / mid ** 2 < pull) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The page's numbers for one rubber. */
export function figures(rubber: Rubber): RubberFigures {
  checkRubber(rubber);
  const held = loops(rubber.bridges);
  return {
    share: share(rubber.bridges),
    loops: held,
    closing: rubber.bridges > 0 ? held / rubber.bridges : 0,
    stiffness_pa: stiffnessPa(rubber),
    units: unitsBetween(rubber),
    limit: limit(rubber),
    stretch: stretch(rubber),
    sulphur_g: (rubber.bridges * rubber.atoms * SULPHUR_G_MOL) / rubber.mass_kg_mol,
  };
}

// ── the picture ──────────────────────────────────────────────────────────────

type Point = readonly [number, number];
type Bridge = readonly [number, number, number, number];

/** The engine's `Net`: every chain's points, and the bridges in the order they come (two chains, and where). */
export interface Net {
  chains: readonly (readonly Point[])[];
  bridges: readonly Bridge[];
}

/** The engine's `Cluster`: the chains of the largest piece, and the bridges that closed a loop. */
interface Cluster {
  members: number[];
  closing: number[];
}

/** Mulberry32 from `seed`: the next draw in [0, 1). */
function mulberry(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One chain: steps of one length, each turned a little from the last, thrown back at the box's walls. */
function wander(draw: () => number): Point[] {
  let x = draw() * BOX_W;
  let y = draw() * BOX_H;
  let heading = draw() * 2 * Math.PI;
  const inside = (v: number, most: number) => 0 <= v && v <= most;
  const points: Point[] = [[x, y]];
  for (let k = 0; k < STEPS; k += 1) {
    heading += (draw() - 0.5) * TURN;
    if (!inside(x + STEP * Math.cos(heading), BOX_W)) heading = Math.PI - heading;
    if (!inside(y + STEP * Math.sin(heading), BOX_H)) heading = -heading;
    x += STEP * Math.cos(heading);
    y += STEP * Math.sin(heading);
    points.push([x, y]);
  }
  return points;
}

/** Where the stretch from a to b crosses the one from c to d. */
function crossing(a: Point, b: Point, c: Point, d: Point): Point | null {
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const across = ux * vy - uy * vx;
  if (across === 0) return null;
  const s = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / across;
  const t = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / across;
  return 0 <= s && s < 1 && 0 <= t && t < 1 ? [a[0] + s * ux, a[1] + s * uy] : null;
}

/** All crossings of chain `i` with chain `j`, in the order of their steps. */
function crossings(chains: readonly Point[][], i: number, j: number): Bridge[] {
  const [one, other] = [chains[i], chains[j]];
  const found: Bridge[] = [];
  for (let k = 0; k < STEPS; k += 1)
    for (let m = 0; m < STEPS; m += 1) {
      if (Math.abs(one[k][0] - other[m][0]) > 2 * STEP || Math.abs(one[k][1] - other[m][1]) > 2 * STEP) continue;
      const at = crossing(one[k], one[k + 1], other[m], other[m + 1]);
      if (at !== null) found.push([i, j, at[0], at[1]]);
    }
  return found;
}

/** The picture's chains, and its bridges at crossings of two chains drawn at random. */
export function net(): Net {
  const draw = mulberry(SEED);
  const chains = Array.from({ length: CHAINS }, () => wander(draw));
  const found: Bridge[] = [];
  for (let i = 0; i < CHAINS; i += 1) for (let j = i + 1; j < CHAINS; j += 1) found.push(...crossings(chains, i, j));
  for (let k = 0; k < DRAWN; k += 1) {
    const pick = k + Math.floor(draw() * (found.length - k));
    [found[k], found[pick]] = [found[pick], found[k]];
  }
  return { chains, bridges: found.slice(0, DRAWN) };
}

/** The largest piece once the first `count` bridges are in, the one of the first chain among equals. */
export function cluster(drawn: Net, count: number): Cluster {
  if (!(Number.isInteger(count) && 0 <= count && count <= DRAWN)) throw new Error("the picture has 0 to 120 bridges");
  let piece = Array.from({ length: CHAINS }, (_, i) => i);
  const closing: number[] = [];
  drawn.bridges.slice(0, count).forEach(([i, j], k) => {
    const [keep, gone] = [piece[i], piece[j]];
    if (keep === gone) closing.push(k);
    piece = piece.map((of) => (of === gone ? keep : of));
  });
  const sizes = piece.map((of) => piece.filter((other) => other === of).length);
  const largest = piece[sizes.indexOf(Math.max(...sizes))];
  return { members: piece.flatMap((of, i) => (of === largest ? [i] : [])), closing };
}

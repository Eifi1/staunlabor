/**
 * Floating over graphite, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/diamagnetic_levitation.py` — the
 * ring's field on its axis and its slopes, the cube's moment and mass, the
 * floor's push and stiffness from the image dipole, the cube's rest (lying,
 * floating or stuck to the lid), the hump above it, the window of the ring's
 * heights and the figures — held to it by `simulate.test.ts`.
 *
 * Why here: the ring's slider answers at once, and the charts ask for a rest
 * at every one of their rows; every figure is a closed form or a halving.
 * There is no route; a change to the physics is made in Python first. Not
 * ported: the page's start, which comes with the defaults.
 */
import { G } from "./constants";

/** The magnetic constant, N/A² (CODATA 2022). */
export const MU0 = 1.25663706127e-6;

/** The ring (assumed): remanence T, outer and inner radius m, thickness m. */
export const RING_REMANENCE_T = 0.32;
export const RING_OUTER_M = 0.05;
export const RING_INNER_M = 0.02;
export const RING_THICK_M = 0.02;

/** The cube (assumed): remanence T, density kg/m³. */
export const CUBE_REMANENCE_T = 1.3;
export const CUBE_DENSITY_KG_M3 = 7500.0;

/** The box's height inside, m: the lid a stuck cube clings to. */
export const BOX_M = 0.02;

export type Floor = "pyrolytic" | "bismuth" | "edge" | "none";
/** The floors' −χ (Simon et al., Table I). */
export const FLOORS: Record<Floor, number> = { pyrolytic: 450e-6, bismuth: 170e-6, edge: 85e-6, none: 0.0 };
export const FLOOR_NAMES = Object.keys(FLOORS) as Floor[];
/** Water's −χ and density, kg/m³ (Berry & Geim). */
export const WATER_CHI = 8.8e-6;
export const WATER_DENSITY_KG_M3 = 1000.0;

/** The page's ranges: the cube's edge, m; the ring's face over the floor, m. */
export const EDGE_MIN_M = 0.003;
export const EDGE_MAX_M = 0.01;
export const RING_LOW_M = 0.09;
export const RING_HIGH_M = 0.2;
/** Halvings of a bracket. */
export const HALVINGS = 64;
/** How far below the ring a balance is sought, m. */
export const FAR_M = 2.0;

export type State = "lies" | "floats" | "sticks";

/** The engine's `Levitator`: the cube's edge, m, and the floor. */
export interface Levitator {
  edge_m: number;
  floor: Floor;
}

/** The engine's `Levitator.__post_init__`: the same bounds, the same refusals.
 *  Every entry below that takes a levitator asks it, through `cubeOf`. */
function checkLevitator(lev: Levitator): void {
  if (!(EDGE_MIN_M <= lev.edge_m && lev.edge_m <= EDGE_MAX_M)) throw new Error("a cube of 3 to 10 mm");
  if (!(lev.floor in FLOORS)) throw new Error("a floor of pyrolytic graphite, bismuth, graphite on edge or none");
}

function checkedRing(ringM: number): void {
  if (!(RING_LOW_M <= ringM && ringM <= RING_HIGH_M)) throw new Error("the ring 90 to 200 mm over the floor");
}

// ── the ring's field on its axis ────────────────────────────────────────────

const g0 = (x: number, r: number) => x / Math.sqrt(x * x + r * r);
const g1 = (x: number, r: number) => (r * r) / (x * x + r * r) ** 1.5;
const g2 = (x: number, r: number) => (-3 * r * r * x) / (x * x + r * r) ** 2.5;

function ring(belowM: number, part: (x: number, r: number) => number): number {
  if (belowM <= 0) throw new Error("a point below the ring's face");
  const top = belowM + RING_THICK_M;
  const outer = part(top, RING_OUTER_M) - part(belowM, RING_OUTER_M);
  const inner = part(top, RING_INNER_M) - part(belowM, RING_INNER_M);
  return (RING_REMANENCE_T / 2) * (outer - inner);
}

/** The ring's field on its axis `belowM` under its face, T (Simon et al.'s eq. 34, the hole an opposite cylinder). */
export function fieldT(belowM: number): number {
  return ring(belowM, g0);
}

/** `dB/dH`, T/m. */
export function gradientTM(belowM: number): number {
  return ring(belowM, g1);
}

/** `d²B/dH²`, T/m². */
export function curvatureTM2(belowM: number): number {
  return ring(belowM, g2);
}

// ── the cube ────────────────────────────────────────────────────────────────

/** `M = B_r·s³/μ₀`, A·m². */
export function momentAM2(edgeM: number): number {
  if (edgeM <= 0) throw new Error("a cube of some size");
  return (CUBE_REMANENCE_T * edgeM ** 3) / MU0;
}

export function massKg(edgeM: number): number {
  if (edgeM <= 0) throw new Error("a cube of some size");
  return CUBE_DENSITY_KG_M3 * edgeM ** 3;
}

/** The floor's push on a dipole `heightM` over it, N (Simon et al.'s eq. 20). */
export function floorPushN(moment: number, heightM: number, chi: number): number {
  if (heightM <= 0 || chi < 0) throw new Error("a cube over the floor and a diamagnet's −χ");
  const d = 2 * heightM;
  return (3 * MU0 * moment * moment * chi) / (4 * Math.PI * d ** 4);
}

/** `k_f = 6μ₀M²|χ|/(π·D⁵)`, N/m (Simon et al.'s eq. 21). */
export function floorStiffnessNM(moment: number, heightM: number, chi: number): number {
  if (heightM <= 0 || chi < 0) throw new Error("a cube over the floor and a diamagnet's −χ");
  const d = 2 * heightM;
  return (6 * MU0 * moment * moment * chi) / (Math.PI * d ** 5);
}

/** The ring's pull up on the cube, `−M·dB/dH`, N. */
export function pullN(moment: number, belowM: number): number {
  return -moment * gradientTM(belowM);
}

interface Cube {
  moment: number;
  weightN: number;
  halfM: number;
  lidM: number;
  chi: number;
}

function cubeOf(lev: Levitator): Cube {
  checkLevitator(lev);
  const half = lev.edge_m / 2;
  return {
    moment: momentAM2(lev.edge_m),
    weightN: massKg(lev.edge_m) * G,
    halfM: half,
    lidM: BOX_M - half,
    chi: FLOORS[lev.floor],
  };
}

function netN(c: Cube, ringM: number, heightM: number): number {
  return pullN(c.moment, ringM - heightM) + floorPushN(c.moment, heightM, c.chi) - c.weightN;
}

function verticalNM(c: Cube, ringM: number, heightM: number): number {
  return floorStiffnessNM(c.moment, heightM, c.chi) - c.moment * curvatureTM2(ringM - heightM);
}

function halve(holds: (x: number) => boolean, low: number, high: number): number {
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (holds(mid)) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/** The cube's middle where `k_v = 0`, m over the floor, or null. */
export function turningM(lev: Levitator, ringM: number): number | null {
  checkedRing(ringM);
  const c = cubeOf(lev);
  if (verticalNM(c, ringM, c.halfM) <= 0 || verticalNM(c, ringM, c.lidM) >= 0) return null;
  return halve((a) => verticalNM(c, ringM, a) > 0, c.halfM, c.lidM);
}

export interface Rest {
  state: State;
  height_m: number;
}

/** The cube's rest under the ring `ringM` over the floor; `stuck` if it clings to the lid now. */
export function rest(lev: Levitator, ringM: number, stuck = false): Rest {
  checkedRing(ringM);
  const c = cubeOf(lev);
  if (stuck && netN(c, ringM, c.lidM) >= 0) return { state: "sticks", height_m: c.lidM };
  if (netN(c, ringM, c.halfM) <= 0) return { state: "lies", height_m: c.halfM };
  const turn = turningM(lev, ringM);
  const top = turn === null ? c.lidM : turn;
  if (netN(c, ringM, top) >= 0) return { state: "sticks", height_m: c.lidM };
  return { state: "floats", height_m: halve((a) => netN(c, ringM, a) > 0, c.halfM, top) };
}

/** The unstable balance above the turning point, m over the floor, or null. */
export function humpM(lev: Levitator, ringM: number): number | null {
  checkedRing(ringM);
  const c = cubeOf(lev);
  const turn = turningM(lev, ringM);
  const start = turn === null ? c.halfM : turn;
  if (!(netN(c, ringM, start) < 0 && 0 < netN(c, ringM, c.lidM))) return null;
  return halve((a) => netN(c, ringM, a) < 0, start, c.lidM);
}

// ── the window ──────────────────────────────────────────────────────────────

function inflectionM(): number {
  const top = halve((h) => gradientTM(h) > 0, 1e-6, FAR_M);
  return halve((h) => curvatureTM2(h) < 0, top, FAR_M);
}

/** Beyond this the pull falls monotonically with the distance, m. */
export const INFLECTION_M = inflectionM();

/** Where under the ring (beyond its inflection) it pulls `pull` N, m, or null. */
export function belowForPullM(moment: number, pull: number): number | null {
  if (pull <= 0) throw new Error("a pull up of some size");
  if (pullN(moment, INFLECTION_M) < pull) return null;
  return halve((h) => pullN(moment, h) > pull, INFLECTION_M, FAR_M);
}

function ringForRestM(c: Cube, heightM: number): number | null {
  const need = c.weightN - floorPushN(c.moment, heightM, c.chi);
  if (need <= 0) return null;
  const below = belowForPullM(c.moment, need);
  return below === null ? null : heightM + below;
}

export interface Window {
  lift_m: number;
  jump_m: number;
  top_m: number;
  release_m: number;
  width_m: number;
}

/** Where the cube lifts off, where it jumps, how high it floats, and where a stuck cube lets go. */
export function window(lev: Levitator): Window {
  const c = cubeOf(lev);
  const lift = ringForRestM(c, c.halfM);
  const release = ringForRestM(c, c.lidM);
  if (lift === null || release === null) throw new Error("a cube the ring can lift");
  const stiff = (a: number) => {
    const r = ringForRestM(c, a);
    return r !== null && verticalNM(c, r, a) > 0;
  };
  if (!stiff(c.halfM)) return { lift_m: lift, jump_m: lift, top_m: c.halfM, release_m: release, width_m: 0 };
  const top = halve(stiff, c.halfM, c.lidM);
  const jump = ringForRestM(c, top);
  if (jump === null) throw new Error("a cube the ring can lift");
  return { lift_m: lift, jump_m: jump, top_m: top, release_m: release, width_m: lift - jump };
}

// ── what the page states ────────────────────────────────────────────────────

/** `k_h = M/2·(B″ − B′²/2B)`, N/m. */
export function sidewaysNM(moment: number, belowM: number): number {
  const b = fieldT(belowM);
  if (b <= 0) throw new Error("beyond where the ring's field turns");
  return (moment / 2) * (curvatureTM2(belowM) - gradientTM(belowM) ** 2 / (2 * b));
}

/** `√(k/m)/2π`, Hz; naught where nothing holds. */
export function bounceHz(stiffness: number, mass: number): number {
  if (mass <= 0) throw new Error("a cube of some mass");
  return Math.sqrt(Math.max(stiffness, 0.0) / mass) / (2 * Math.PI);
}

/** `B·B′ = μ₀ρg/|χ|`, T²/m (Berry & Geim's eq. 4). */
export function levitationProductT2M(densityKgM3: number, chi: number): number {
  if (densityKgM3 <= 0 || chi <= 0) throw new Error("a diamagnet of some density and −χ");
  return (MU0 * densityKgM3 * G) / chi;
}

export interface GraphiteFigures {
  state: State;
  height_m: number;
  gap_m: number;
  pull_n: number;
  push_n: number;
  weight_n: number;
  field_t: number;
  product_t2_m: number;
  vertical_n_m: number | null;
  sideways_n_m: number | null;
  vertical_hz: number | null;
  sideways_hz: number | null;
}

export function figures(lev: Levitator, ringM: number, stuck = false): GraphiteFigures {
  const c = cubeOf(lev);
  const r = rest(lev, ringM, stuck);
  const below = ringM - r.height_m;
  const floats = r.state === "floats";
  const kv = floats ? verticalNM(c, ringM, r.height_m) : null;
  const kh = floats ? sidewaysNM(c.moment, below) : null;
  const mass = massKg(lev.edge_m);
  return {
    state: r.state,
    height_m: r.height_m,
    gap_m: r.height_m - c.halfM,
    pull_n: pullN(c.moment, below),
    push_n: floorPushN(c.moment, r.height_m, c.chi),
    weight_n: c.weightN,
    field_t: fieldT(below),
    product_t2_m: fieldT(below) * Math.abs(gradientTM(below)),
    vertical_n_m: kv,
    sideways_n_m: kh,
    vertical_hz: kv === null ? null : bounceHz(kv, mass),
    sideways_hz: kh === null ? null : bounceHz(kh, mass),
  };
}

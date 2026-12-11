/**
 * Leonardo's bridge, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/leonardo_bridge.py` — the bend at every
 * crossbar, `tan(θ/2) = 4·d/ℓ`, the crossbars on their circle, the pairs and
 * their contacts, the walker's weight shared between two crossbars, and the
 * contact forces that balance every stick with the least friction (one linear
 * solve) — held to it by `simulate.test.ts`.
 *
 * Why here: the reader drags the walker across, adds sticks, makes them longer
 * or thicker, and the arrows, the friction each contact needs and the verdict
 * follow at once. No time loop: one solve of at most 208 equations a change,
 * and a change to the model is made in Python first.
 */

import { G } from "./constants";

export const WOOD_KG_M3 = 500.0;
export const OVERHANG = 1.0;
export const FEWEST_CROSSBARS = 2;
export const MOST_CROSSBARS = 16;
export const SHORTEST_M = 0.2;
export const LONGEST_M = 4.0;
export const THINNEST_M = 0.005;
export const THICKEST_M = 0.15;
export const SLENDER = 10.0;
export const DENSEST_KG_M3 = 1200.0;
export const HEAVIEST_WALKER_KG = 150.0;
export const GRIP_DRY: readonly [number, number] = [0.25, 0.62];
export const GRIP_WET = 0.2;
export const VERDICTS = ["smooth", "rough", "slips", "apart"] as const;
export type Verdict = (typeof VERDICTS)[number];

function checkStick(lengthM: number, thicknessM: number): void {
  if (!(lengthM >= SHORTEST_M && lengthM <= LONGEST_M)) {
    throw new Error(`a stick is between ${SHORTEST_M} and ${LONGEST_M} m long`);
  }
  if (!(thicknessM >= THINNEST_M && thicknessM <= THICKEST_M)) {
    throw new Error(`a stick is between ${THINNEST_M} and ${THICKEST_M} m thick`);
  }
  // A hair of slack: the page's thickest stick is its length over SLENDER,
  // which times SLENDER may come back an ulp over the length.
  if (thicknessM * SLENDER > lengthM * (1 + 1e-12)) {
    throw new Error(`a stick is at least ${SLENDER} times as long as thick`);
  }
}

/** `ℓ`: between a long stick's two end contacts. */
export function reachM(lengthM: number, thicknessM: number): number {
  checkStick(lengthM, thicknessM);
  return lengthM - 2 * OVERHANG * thicknessM;
}

/** `θ = 2·arctan(4·d/ℓ)`: the bend at every crossbar. */
export function kinkRad(lengthM: number, thicknessM: number): number {
  return 2 * Math.atan((4 * thicknessM) / reachM(lengthM, thicknessM));
}

/** The most crossbars before the arch passes a half circle. */
export function mostCrossbars(lengthM: number, thicknessM: number): number {
  return Math.min(MOST_CROSSBARS, Math.floor(Math.PI / kinkRad(lengthM, thicknessM)) - 1);
}

/** The engine's `Bridge`: the crossbars, the sticks, the wood, the walker. */
export interface Bridge {
  crossbars: number;
  length_m: number;
  thickness_m: number;
  wood_kg_m3: number;
  walker_kg: number;
  walker_at: number;
}

/** The engine's `Bridge(...)`: the same bounds, the same refusals. */
export function makeBridge(b: Bridge): Bridge {
  if (!Number.isInteger(b.crossbars)) throw new Error("the crossbars are a whole number");
  if (!(b.crossbars >= FEWEST_CROSSBARS && b.crossbars <= MOST_CROSSBARS)) {
    throw new Error(`a bridge has ${FEWEST_CROSSBARS} to ${MOST_CROSSBARS} crossbars`);
  }
  checkStick(b.length_m, b.thickness_m);
  if (b.crossbars > mostCrossbars(b.length_m, b.thickness_m)) {
    throw new Error("past a half circle the arch would curl in under its own feet");
  }
  if (!(b.wood_kg_m3 >= 0 && b.wood_kg_m3 <= DENSEST_KG_M3)) {
    throw new Error(`the wood weighs 0 to ${DENSEST_KG_M3} kg/m³`);
  }
  if (!(b.walker_kg >= 0 && b.walker_kg <= HEAVIEST_WALKER_KG)) {
    throw new Error(`the walker weighs 0 to ${HEAVIEST_WALKER_KG} kg`);
  }
  if (!(b.walker_at >= -1 && b.walker_at <= 1)) throw new Error("the walker stands between the two banks");
  return {
    crossbars: b.crossbars,
    length_m: b.length_m,
    thickness_m: b.thickness_m,
    wood_kg_m3: b.wood_kg_m3,
    walker_kg: b.walker_kg,
    walker_at: b.walker_at,
  };
}

/** One stick: `ρ·π·(d/2)²·L`. */
export function stickKg(b: Bridge): number {
  return b.wood_kg_m3 * Math.PI * (b.thickness_m / 2) ** 2 * b.length_m;
}

/** Where a crossbar (0 and `n + 1`: the banks' sticks) touches a pair (1 to `n`). */
export interface Contact {
  crossbar: number;
  stick: number;
  middle: boolean;
}

/** Every contact, pair by pair: its left end, its middle, its right end. */
export function contacts(crossbars: number): Contact[] {
  const out: Contact[] = [];
  for (let k = 1; k <= crossbars; k++) {
    for (const j of [k - 1, k, k + 1]) out.push({ crossbar: j, stick: k, middle: j === k });
  }
  return out;
}

/** The engine's `Geometry`. */
export interface Geometry {
  kink_rad: number;
  radius_m: number;
  reach_m: number;
  crossbars_x_m: number[];
  crossbars_y_m: number[];
  sticks_x_m: number[];
  sticks_y_m: number[];
  sticks_slope_rad: number[];
  contacts_x_m: number[];
  contacts_y_m: number[];
  span_m: number;
  height_m: number;
  walker_x_m: number;
  sticks: number;
  stick_kg: number;
}

/** A pair's way out from the circle's middle (`e`) and along it, rightwards (`t`). */
function units(phi: number): [[number, number], [number, number]] {
  return [
    [Math.sin(phi), Math.cos(phi)],
    [Math.cos(phi), -Math.sin(phi)],
  ];
}

const anglesOf = (n: number, theta: number) => Array.from({ length: n + 2 }, (_, j) => (j - (n + 1) / 2) * theta);

export function geometry(b: Bridge): Geometry {
  const n = b.crossbars;
  const d = b.thickness_m;
  const theta = kinkRad(b.length_m, d);
  const reach = reachM(b.length_m, d);
  const radius = reach / (2 * Math.sin(theta));
  const phis = anglesOf(n, theta);
  const y0 = d / 2 - radius * Math.cos(phis[0]);
  const cx = phis.map((p) => radius * Math.sin(p));
  const cy = phis.map((p) => y0 + radius * Math.cos(p));
  const sx: number[] = [];
  const sy: number[] = [];
  const slope: number[] = [];
  const tops: number[] = [];
  for (let j = 1; j <= n; j++) tops.push(cy[j] + d / 2);
  for (let k = 1; k <= n; k++) {
    const [[ex, ey], [, ty]] = units(phis[k]);
    const ox = cx[k] - d * ex;
    const oy = cy[k] - d * ey;
    sx.push(ox);
    sy.push(oy);
    slope.push(-phis[k]);
    for (const s of [-1, 1]) tops.push(oy + ((s * b.length_m) / 2) * ty + (d / 2) * ey);
  }
  const px: number[] = [];
  const py: number[] = [];
  for (const c of contacts(n)) {
    const [[ex, ey], [tx, ty]] = units(phis[c.stick]);
    const ox = sx[c.stick - 1];
    const oy = sy[c.stick - 1];
    const along = (cx[c.crossbar] - ox) * tx + (cy[c.crossbar] - oy) * ty;
    const up = c.middle ? d / 2 : -d / 2;
    px.push(ox + along * tx + up * ex);
    py.push(oy + along * ty + up * ey);
  }
  return {
    kink_rad: theta,
    radius_m: radius,
    reach_m: reach,
    crossbars_x_m: cx,
    crossbars_y_m: cy,
    sticks_x_m: sx,
    sticks_y_m: sy,
    sticks_slope_rad: slope,
    contacts_x_m: px,
    contacts_y_m: py,
    span_m: cx[cx.length - 1] - cx[0],
    height_m: Math.max(...tops),
    walker_x_m: b.walker_at * cx[cx.length - 1],
    sticks: 3 * n,
    stick_kg: stickKg(b),
  };
}

/** The walker's weight on each crossbar, 0 to `n + 1`, by the lever rule. */
export function walkerSharesN(b: Bridge, g: Geometry): number[] {
  const weight = b.walker_kg * G;
  const xs = g.crossbars_x_m;
  const shares = xs.map(() => 0);
  const x = Math.min(Math.max(g.walker_x_m, xs[0]), xs[xs.length - 1]);
  let j = 0;
  while (j < xs.length - 2 && x > xs[j + 1]) j++;
  const f = (x - xs[j]) / (xs[j + 1] - xs[j]);
  shares[j] += weight * (1 - f);
  shares[j + 1] += weight * f;
  return shares;
}

/** Gaussian elimination with partial pivoting, the first largest pivot. */
function solveLinear(matrix: number[][], rhs: number[]): number[] {
  const size = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < size; col++) {
    let best = col;
    for (let r = col + 1; r < size; r++) if (Math.abs(a[r][col]) > Math.abs(a[best][col])) best = r;
    if (a[best][col] === 0) throw new Error("the bridge's equations have no single answer");
    [a[col], a[best]] = [a[best], a[col]];
    const pivot = a[col];
    for (let r = col + 1; r < size; r++) {
      const factor = a[r][col] / pivot[col];
      if (factor !== 0) {
        const row = a[r];
        for (let q = col; q <= size; q++) row[q] -= factor * pivot[q];
      }
    }
  }
  const out = new Array<number>(size).fill(0);
  for (let r = size - 1; r >= 0; r--) {
    let total = a[r][size];
    for (let q = r + 1; q < size; q++) total -= a[r][q] * out[q];
    out[r] = total / a[r][r];
  }
  return out;
}

/** The engine's `Forces`. */
export interface Forces {
  normal_n: number[];
  friction_n: number[];
  seat_shift_m: number[];
  walker_n: number[];
  left_push_n: number;
  left_thrust_n: number;
  right_push_n: number;
  right_thrust_n: number;
  needed_grip: number;
  verdict: Verdict;
}

/** The `6·n` equations of balance over the `7·n` unknowns: every state that
 *  balances solves them, and they do not choose among those states. */
function balance(b: Bridge): [number[][], number[]] {
  const g = geometry(b);
  const n = b.crossbars;
  const d = b.thickness_m;
  const cs = contacts(n);
  const phis = anglesOf(n, g.kink_rad);
  const pairs = 2 * cs.length;
  const unknowns = pairs + n;
  const rows: number[][] = [];
  const rhs: number[] = [];
  const stickWeight = stickKg(b) * G;
  const walker = walkerSharesN(b, g);
  const zeros = () => new Array<number>(unknowns).fill(0);
  for (let k = 1; k <= n; k++) {
    const [[ex, ey], [tx, ty]] = units(phis[k]);
    const ox = g.sticks_x_m[k - 1];
    const oy = g.sticks_y_m[k - 1];
    const fx = zeros();
    const fy = zeros();
    const turn = zeros();
    cs.forEach((c, i) => {
      if (c.stick !== k) return;
      const s = c.middle ? -1.0 : 1.0;
      const along = (g.contacts_x_m[i] - ox) * tx + (g.contacts_y_m[i] - oy) * ty;
      const up = c.middle ? d / 2 : -d / 2;
      fx[2 * i] += s * ex;
      fy[2 * i] += s * ey;
      turn[2 * i] += along * s;
      fx[2 * i + 1] += tx;
      fy[2 * i + 1] += ty;
      turn[2 * i + 1] -= up;
    });
    turn[pairs + k - 1] += 1.0;
    rows.push(fx, fy, turn);
    rhs.push(0.0, 2 * stickWeight, 0.0);
  }
  for (let j = 1; j <= n; j++) {
    const fx = zeros();
    const fy = zeros();
    const turn = zeros();
    cs.forEach((c, i) => {
      if (c.crossbar !== j) return;
      const [[ex, ey], [tx, ty]] = units(phis[c.stick]);
      const s = c.middle ? -1.0 : 1.0;
      fx[2 * i] -= s * ex;
      fy[2 * i] -= s * ey;
      fx[2 * i + 1] -= tx;
      fy[2 * i + 1] -= ty;
      turn[2 * i + 1] += c.middle ? -d / 2 : d / 2;
    });
    turn[pairs + j - 1] -= 1.0;
    rows.push(fx, fy, turn);
    rhs.push(0.0, stickWeight + walker[j], 0.0);
  }
  return [rows, rhs];
}

/** The contact forces that balance every stick and need the least friction.
 *  The banks' pushes down follow from statics alone; the sideways share does
 *  not (it depends on this choice), so the page shows only the pushes down. */
export function forces(b: Bridge): Forces {
  const g = geometry(b);
  const n = b.crossbars;
  const cs = contacts(n);
  const phis = anglesOf(n, g.kink_rad);
  const pairs = 2 * cs.length;
  const unknowns = pairs + n;
  const walker = walkerSharesN(b, g);
  const [rows, rhs] = balance(b);
  const m = rows.length;
  const size = unknowns + m;
  const kkt = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  for (let q = 1; q < pairs; q += 2) kkt[q][q] = 1.0;
  rows.forEach((row, r) =>
    row.forEach((v, q) => {
      kkt[q][unknowns + r] = v;
      kkt[unknowns + r][q] = v;
    }),
  );
  const solution = solveLinear(kkt, [...new Array<number>(unknowns).fill(0), ...rhs]);
  const normal = cs.map((_, i) => solution[2 * i] / 2);
  const friction = cs.map((_, i) => solution[2 * i + 1] / 2);
  const middles = cs.flatMap((c, i) => (c.middle ? [i] : []));
  const shift = middles.map((i, j) => (solution[2 * i] !== 0 ? solution[pairs + j] / solution[2 * i] : 0.0));
  const bank = (i: number): [number, number] => {
    const c = cs[i];
    const [[ex, ey], [tx, ty]] = units(phis[c.stick]);
    const onX = 2 * (normal[i] * ex + friction[i] * tx);
    const onY = 2 * (normal[i] * ey + friction[i] * ty);
    return [onY, -onX];
  };
  const [leftDown, leftRight] = bank(0);
  const [rightDown, rightRight] = bank(cs.length - 1);
  const grip = neededGrip(normal, friction);
  return {
    normal_n: normal,
    friction_n: friction,
    seat_shift_m: shift,
    walker_n: walker,
    left_push_n: leftDown + walker[0],
    left_thrust_n: -leftRight,
    right_push_n: rightDown + walker[walker.length - 1],
    right_thrust_n: rightRight,
    needed_grip: grip,
    verdict: verdict(grip),
  };
}

/** The most `|F|/N` any contact needs: infinite where one would pull, nothing where none carries. */
export function neededGrip(normal: number[], friction: number[]): number {
  if (normal.every((v) => v === 0) && friction.every((f) => f === 0)) return 0.0;
  if (normal.some((v) => v <= 0)) return Infinity;
  return Math.max(...friction.map((f, i) => Math.abs(f) / normal[i]));
}

/** Held even by smooth dry wood, by rough dry wood only, slipping on any, or coming apart. */
export function verdict(grip: number): Verdict {
  if (grip === Infinity) return "apart";
  if (grip <= GRIP_DRY[0]) return "smooth";
  if (grip <= GRIP_DRY[1]) return "rough";
  return "slips";
}

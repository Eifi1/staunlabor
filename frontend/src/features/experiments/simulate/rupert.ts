/**
 * The cube through the cube, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/rupert.py` — the five regular solids'
 * corners, faces and edges, the views `M(θ, φ)`, the shadows on their grid and
 * their hulls, the largest copy at a turn and the best turn, the rim, the copy's
 * turn in space, the scene in the tunnel's frame, the published passages,
 * Wallis's and Nieuwland's tunnels and the cube's map — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns both solids with five sliders and the shadows,
 * the scene and every figure follow at once; the best turn tries every
 * crossing of two bounds, a few milliseconds even for the dodecahedron. Closed
 * forms, no time loop. A change to the model is made in Python first.
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Solid = "cube" | "tetrahedron" | "octahedron" | "dodecahedron" | "icosahedron";

export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;
export const PHI = (1 + Math.sqrt(5)) / 2;
export const SOLIDS: Solid[] = ["cube", "tetrahedron", "octahedron", "dodecahedron", "icosahedron"];
export const PASSES = 1 + 1e-9;
export const MOST_SHIFT = 0.5;
export const GRID = 2.0 ** 40;
export const TIE = 1e-12;
export const PUBLISHED: Record<Solid, number[]> = {
  tetrahedron: [0.1788244, -0.0976062, 1.0372426, 5.3278439, 1.5713832, 3.9444529, 0.9501339, 1.014473],
  cube: [0.0, 0.0, 2.4840821, 1.9060829, 3.1415929, 5.8188256, 2.3004443, 1.060659],
  octahedron: [0.0, 0.0, 3.1415873, 5.4977985, 1.9105975, 6.2808288, 1.5701448, 1.06064],
  dodecahedron: [0.0, 0.0, 1.0378047, 0.8553414, 2.108091, 4.918788, 2.0545287, 1.010818],
  icosahedron: [0.0, 0.0, 2.7276836, 2.7732324, 2.6181502, 2.3091726, 2.2712915, 1.010805],
};

/** The engine's `Passage`: the solid, the tunnel's view and the copy's, degrees, its turn and shift. */
export interface Passage {
  solid: Solid;
  theta_deg: number;
  phi_deg: number;
  copy_theta_deg: number;
  copy_phi_deg: number;
  turn_deg: number;
  shift_x: number;
  shift_y: number;
}

/** The engine's `RupertFigures`. */
export interface RupertFigures {
  outer: Vec2[];
  inner: Vec2[];
  scale: number;
  passes: boolean;
  clearance: number;
  best_turn_deg: number;
  best_scale: number;
  turn_angle_deg: number;
}

/** The engine's `Scene`: both solids in the tunnel's frame, their faces' normals, the tunnel's edges. */
export interface Scene {
  solid: Vec3[];
  copy: Vec3[];
  solid_normals: Vec3[];
  copy_normals: Vec3[];
  tunnel: ([number, number] | null)[];
}

type Side = [number, number, number];

const finite = (x: number) => Number.isFinite(x);

/** The engine's `Passage.__post_init__`: the same bounds, the same refusals. */
export function checkPassage(p: Passage): void {
  if (!SOLIDS.includes(p.solid)) throw new Error(`the solids are ${SOLIDS.join(", ")}`);
  for (const value of [p.theta_deg, p.phi_deg, p.copy_theta_deg, p.copy_phi_deg, p.turn_deg]) {
    if (!(finite(value) && value >= -360 && value <= 360)) throw new Error("an angle is −360° to 360°");
  }
  for (const value of [p.shift_x, p.shift_y]) {
    if (!(finite(value) && Math.abs(value) <= MOST_SHIFT)) {
      throw new Error(`the copy is shifted at most ${MOST_SHIFT} across`);
    }
  }
}

function signs(p: Vec3): Vec3[] {
  const out: Vec3[] = [];
  for (const sx of [1, -1]) {
    for (const sy of [1, -1]) {
      for (const sz of [1, -1]) {
        const q: Vec3 = [sx * p[0], sy * p[1], sz * p[2]];
        if (!out.some((r) => r[0] === q[0] && r[1] === q[1] && r[2] === q[2])) out.push(q);
      }
    }
  }
  return out;
}

const even = (p: Vec3): Vec3[] => [p, [p[1], p[2], p[0]], [p[2], p[0], p[1]]];

export function vertices(solid: Solid): Vec3[] {
  const cube = signs([1.0, 1.0, 1.0]);
  if (solid === "cube") return cube;
  if (solid === "tetrahedron") return cube.filter((p) => p.filter((x) => x < 0).length % 2 === 0);
  if (solid === "octahedron") return even([0.0, 0.0, 1.0]).flatMap(signs);
  if (solid === "dodecahedron") return [...cube, ...even([0.0, 1 / PHI, PHI]).flatMap(signs)];
  if (solid === "icosahedron") return even([0.0, PHI, 1.0]).flatMap(signs);
  throw new Error(`the solids are ${SOLIDS.join(", ")}`);
}

const DUAL: Record<Exclude<Solid, "tetrahedron">, Solid> = {
  cube: "octahedron",
  octahedron: "cube",
  dodecahedron: "icosahedron",
  icosahedron: "dodecahedron",
};

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function faces(solid: Solid): [Vec3, number][] {
  const corners = vertices(solid);
  const normals: Vec3[] =
    solid === "tetrahedron" ? corners.map((p): Vec3 => [-p[0], -p[1], -p[2]]) : vertices(DUAL[solid]);
  return normals.map((n): [Vec3, number] => [n, Math.max(...corners.map((p) => dot(n, p)))]);
}

function distance(a: Vec3, b: Vec3): number {
  const [dx, dy, dz] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function edgeLength(solid: Solid): number {
  const corners = vertices(solid);
  let least = Infinity;
  corners.forEach((a, i) => corners.slice(i + 1).forEach((b) => (least = Math.min(least, distance(a, b)))));
  return least;
}

export function edges(solid: Solid): [number, number][] {
  const corners = vertices(solid);
  const edge = edgeLength(solid);
  const out: [number, number][] = [];
  for (let i = 0; i < corners.length; i++) {
    for (let j = i + 1; j < corners.length; j++) {
      if (distance(corners[i], corners[j]) < edge * (1 + 1e-9)) out.push([i, j]);
    }
  }
  return out;
}

export function frame(thetaDeg: number, phiDeg: number): [Vec3, Vec3, Vec3] {
  const [th, ph] = [thetaDeg * RAD, phiDeg * RAD];
  const [st, ct, sp, cp] = [Math.sin(th), Math.cos(th), Math.sin(ph), Math.cos(ph)];
  return [
    [-st, ct, 0.0],
    [-ct * cp, -st * cp, sp],
    [ct * sp, st * sp, cp],
  ];
}

const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const snap = (x: number) => Math.floor(x * GRID + 0.5) / GRID;

export function hull(points: Vec2[]): Vec2[] {
  const ordered = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const chain = (seq: Vec2[]) => {
    const out: Vec2[] = [];
    for (const p of seq) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out;
  };
  const lower = chain(ordered);
  const upper = chain([...ordered].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function shadow(solid: Solid, thetaDeg: number, phiDeg: number): Vec2[] {
  const [e1, e2] = frame(thetaDeg, phiDeg);
  return hull(vertices(solid).map((p): Vec2 => [snap(dot(e1, p)), snap(dot(e2, p))]));
}

function turned(points: Vec2[], turnDeg: number, shift: Vec2): Vec2[] {
  const a = turnDeg * RAD;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return points.map(([x, y]): Vec2 => [c * x - s * y + shift[0], s * x + c * y + shift[1]]);
}

function sides(outer: Vec2[], shift: Vec2): Side[] {
  return outer.map((a, k): Side => {
    const b = outer[(k + 1) % outer.length];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const length = Math.sqrt(dx * dx + dy * dy);
    const [nx, ny] = [dy / length, -dx / length];
    return [nx, ny, nx * (a[0] - shift[0]) + ny * (a[1] - shift[1])];
  });
}

// Loops, not spreads and maps: the best turn calls this some thousand times a move.
function fitAt(bounds: Side[], inner: Vec2[], turnRad: number): number {
  for (const [, , h] of bounds) if (h <= 0) return 0.0;
  const c = Math.cos(turnRad);
  const s = Math.sin(turnRad);
  const n = inner.length;
  const wx = new Float64Array(n);
  const wy = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    const [x, y] = inner[j];
    wx[j] = c * x - s * y;
    wy[j] = s * x + c * y;
  }
  let least = Infinity;
  for (const [nx, ny, h] of bounds) {
    let reach = -Infinity;
    for (let j = 0; j < n; j++) {
      const v = nx * wx[j] + ny * wy[j];
      if (v > reach) reach = v;
    }
    const room = h / reach;
    if (room < least) least = room;
  }
  return least;
}

export function fit(outer: Vec2[], inner: Vec2[], turnDeg: number, shift: Vec2 = [0.0, 0.0]): number {
  return fitAt(sides(outer, shift), inner, turnDeg * RAD);
}

function degrees(turnRad: number): number {
  let r = turnRad % (2 * Math.PI);
  if (r < 0) r += 2 * Math.PI;
  const deg = r * DEG;
  return deg >= 360 - 1e-9 ? 0.0 : deg;
}

export function bestTurn(outer: Vec2[], inner: Vec2[], shift: Vec2 = [0.0, 0.0]): [number, number] {
  const bounds = sides(outer, shift);
  if (bounds.some(([, , h]) => h <= 0)) return [0.0, 0.0];
  // A point-symmetric solid's bounds come in equal pairs: each kept once, a quarter of the pairs.
  const seen = new Set<string>();
  const lines = bounds
    .flatMap(([nx, ny, h]) => inner.map(([x, y]): Side => [h, nx * x + ny * y, ny * x - nx * y]))
    .filter((line) => {
      const key = line.join();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  // Each crossing with what its first bound allows there: a crossing below the best so
  // far is never tried, and one whose bound leans away bounds nothing.
  const turns: number[] = [];
  const caps: number[] = [];
  lines.forEach(([ha, aa, ba], i) => {
    for (let j = i + 1; j < lines.length; j++) {
      const [hb, ab, bb] = lines[j];
      const [p, q] = [ha * ab - hb * aa, ha * bb - hb * ba];
      if (p === 0 && q === 0) continue;
      const a = Math.atan2(p, -q);
      for (const t of [a, a + Math.PI]) {
        const lean = aa * Math.cos(t) + ba * Math.sin(t);
        if (lean > 0) {
          turns.push(t);
          caps.push(ha / lean);
        }
      }
    }
  });
  let most = 0.0;
  turns.forEach((t, k) => {
    if (caps[k] >= most * (1 - TIE)) most = Math.max(most, fitAt(bounds, inner, t));
  });
  const near = most * (1 - TIE);
  let best = Infinity;
  turns.forEach((t, k) => {
    if (caps[k] >= near && fitAt(bounds, inner, t) >= near) best = Math.min(best, degrees(t));
  });
  return [best === Infinity ? 0.0 : best, most];
}

export function clearance(outer: Vec2[], inner: Vec2[]): number {
  return Math.min(
    ...sides(outer, [0.0, 0.0]).map(([nx, ny, h]) => h - Math.max(...inner.map(([x, y]) => nx * x + ny * y))),
  );
}

/** `G = E(θ, φ)ᵀ·R̃_α·E(θ′, φ′)`: the turn in space that takes the solid to its copy. */
export function rotation(p: Passage): number[][] {
  const tunnel = frame(p.theta_deg, p.phi_deg);
  const seen = frame(p.copy_theta_deg, p.copy_phi_deg);
  const a = p.turn_deg * RAD;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const turn = [
    [c, -s, 0.0],
    [s, c, 0.0],
    [0.0, 0.0, 1.0],
  ];
  const at = [0, 1, 2];
  const inner = at.map((i) =>
    at.map((j) => turn[i][0] * seen[0][j] + turn[i][1] * seen[1][j] + turn[i][2] * seen[2][j]),
  );
  return at.map((i) =>
    at.map((j) => tunnel[0][i] * inner[0][j] + tunnel[1][i] * inner[1][j] + tunnel[2][i] * inner[2][j]),
  );
}

export function turnAngleDeg(p: Passage): number {
  const g = rotation(p);
  return Math.acos(Math.max(-1.0, Math.min(1.0, (g[0][0] + g[1][1] + g[2][2] - 1) / 2))) * DEG;
}

const apply = (f: [Vec3, Vec3, Vec3], p: Vec3): Vec3 => [dot(f[0], p), dot(f[1], p), dot(f[2], p)];

function through(planes: [Vec3, number][], corner: Vec2): [number, number] | null {
  let [low, high] = [-Infinity, Infinity];
  for (const [n, h] of planes) {
    const rest = h - n[0] * corner[0] - n[1] * corner[1];
    if (n[2] > 0) high = Math.min(high, rest / n[2]);
    else if (n[2] < 0) low = Math.max(low, rest / n[2]);
    else if (rest < 0) return null;
  }
  return low < high ? [low, high] : null;
}

/** The solid and its copy in the tunnel's frame, and the tunnel's edges. */
export function scene(p: Passage): Scene {
  checkPassage(p);
  const tunnel = frame(p.theta_deg, p.phi_deg);
  const seen = frame(p.copy_theta_deg, p.copy_phi_deg);
  const a = p.turn_deg * RAD;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const placed = (q: Vec3, shift: Vec2): Vec3 => {
    const [x, y, z] = apply(seen, q);
    return [c * x - s * y + shift[0], s * x + c * y + shift[1], z];
  };
  const shift: Vec2 = [p.shift_x, p.shift_y];
  const planes = faces(p.solid).map(([n, h]): [Vec3, number] => [apply(tunnel, n), h]);
  const corners = turned(shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg), p.turn_deg, shift);
  return {
    solid: vertices(p.solid).map((q) => apply(tunnel, q)),
    copy: vertices(p.solid).map((q) => placed(q, shift)),
    solid_normals: planes.map(([n]) => n),
    copy_normals: faces(p.solid).map(([n]) => placed(n, [0.0, 0.0])),
    tunnel: corners.map((w) => through(planes, w)),
  };
}

/** The page's numbers for the passage `p`. */
export function figures(p: Passage): RupertFigures {
  checkPassage(p);
  const shift: Vec2 = [p.shift_x, p.shift_y];
  const outer = shadow(p.solid, p.theta_deg, p.phi_deg);
  const seen = shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg);
  const inner = turned(seen, p.turn_deg, shift);
  const scale = fit(outer, seen, p.turn_deg, shift);
  const [best, most] = bestTurn(outer, seen, shift);
  return {
    outer,
    inner,
    scale,
    passes: scale > PASSES,
    clearance: clearance(outer, inner) / edgeLength(p.solid),
    best_turn_deg: best,
    best_scale: most,
    turn_angle_deg: turnAngleDeg(p),
  };
}

/** Steininger and Yurkevich's passage for `solid`, in degrees. */
export function published(solid: Solid): Passage {
  const row = PUBLISHED[solid];
  if (!row) throw new Error(`the solids are ${SOLIDS.join(", ")}`);
  const [x, y, a, t1, p1, t2, p2] = row;
  const p: Passage = {
    solid,
    theta_deg: t2 * DEG,
    phi_deg: p2 * DEG,
    copy_theta_deg: t1 * DEG,
    copy_phi_deg: p1 * DEG,
    turn_deg: a * DEG,
    shift_x: x,
    shift_y: y,
  };
  checkPassage(p);
  return p;
}

/** `p` at its best turn. */
export function atBestTurn(p: Passage): Passage {
  checkPassage(p);
  const outer = shadow(p.solid, p.theta_deg, p.phi_deg);
  const seen = shadow(p.solid, p.copy_theta_deg, p.copy_phi_deg);
  const [best] = bestTurn(outer, seen, [p.shift_x, p.shift_y]);
  return { ...p, turn_deg: best };
}

const cube = (theta: number, phi: number): Passage => ({
  solid: "cube",
  theta_deg: theta,
  phi_deg: phi,
  copy_theta_deg: 0.0,
  copy_phi_deg: 0.0,
  turn_deg: 0.0,
  shift_x: 0.0,
  shift_y: 0.0,
});

/** Wallis's tunnel: the cube along its diagonal, the copy face first, at its best turn. */
export const wallis = (): Passage => atBestTurn(cube(45.0, Math.acos(1 / Math.sqrt(3)) * DEG));

/** Nieuwland's tunnel: the cube along `(2, 2, 1)/3`, the copy face first, at its best turn. */
export const nieuwland = (): Passage => atBestTurn(cube(45.0, Math.acos(1 / 3) * DEG));

/** The largest cube that passes face first at its best turn, a row for each tilt `φ`, a column for each `θ`, 0° to 90°. */
export function cubeMap(steps: number): number[][] {
  if (!Number.isInteger(steps) || steps < 2 || steps > 91) throw new Error("the map is 2 to 91 whole steps a side");
  const face = shadow("cube", 0.0, 0.0);
  const angles = Array.from({ length: steps }, (_, k) => (90 * k) / (steps - 1));
  // θ and 90° − θ are mirror images: the half up to 45° is computed, the rest mirrored.
  const half = Math.floor((steps + 1) / 2);
  return angles.map((ph) => {
    const left = angles.slice(0, half).map((th) => bestTurn(shadow("cube", th, ph), face)[1]);
    return [...left, ...left.slice(0, steps - half).reverse()];
  });
}

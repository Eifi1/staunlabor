/**
 * The pattern behind the crystal, in the browser: a port of
 * `backend/staunlabor/domain/experiments/crystal_diffraction.py` — where a grain's atoms
 * lie, the film their waves make, the top of a dot, the angles, and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the crystal turns at 60 frames a second, and every slider makes a new film. The
 * film is one flat array, direction by direction, and its waves are turned on from
 * step to step instead of reckoned anew, which is some ten times as fast and differs from the
 * engine in the twelfth digit. A change to the model is made in Python first.
 */

export const CELL_PM = 564.02;
export const BOND_PM = 142;
export const EDGE_PM = 400;
export const GLASS_PM = 220;
export const COPPER_PM = 154.05929;
export const GREEN_PM = 550_000;
export const LEAST_PM = 70;
export const MOST_PM = 600;
export const LEAST_NM = 1;
export const MOST_NM = 5;
export const SPOKES = 600;
export const RINGS = 240;

export type Arrangement = "salt" | "graphite" | "quasi" | "glass";

/** The engine's `Setup`: how the atoms lie, the rays' wavelength, the grain's width. */
export interface Setup {
  arrangement: Arrangement;
  wavelength_pm: number;
  width_nm: number;
}

/** The engine's `Spot`: a place on the film in 1/pm, its rows, its ray's turn, its brightness. */
export interface Spot {
  x: number;
  y: number;
  rows_pm: number;
  deflection_deg: number;
  brightness: number;
}

/** The engine's `CrystalFigures`. */
export interface CrystalFigures {
  count: number;
  longest_pm: number | null;
  first_deg: number | null;
  dot_deg: number | null;
}

export type Atom = readonly [number, number];

const REPEATS: Record<Arrangement, number> = { salt: 2, graphite: 3, quasi: 5, glass: 1 };
const GOLDEN = (1 + Math.sqrt(5)) / 2;
const SHIFT = 0.4;
const SEED = 1912;
const STEP = 0x6d2b79f5;
const ROUND = 1.029;
const RAD = Math.PI / 180;

function checkSetup({ wavelength_pm: wave, width_nm: width }: Setup): void {
  if (!((wave >= LEAST_PM && wave <= MOST_PM) || wave === GREEN_PM))
    throw new Error(`X-rays of ${LEAST_PM} to ${MOST_PM} pm, or green light`);
  if (!(width >= LEAST_NM && width <= MOST_NM)) throw new Error(`the grain is ${LEAST_NM} to ${MOST_NM} nm wide`);
}

/** How far apart the rows are that make the strongest dots, from the widest on, in pm. */
export function rows(arrangement: Arrangement): number[] {
  if (arrangement === "salt") return [4, 8, 16, 20].map((n) => CELL_PM / Math.sqrt(n));
  if (arrangement === "graphite") return [1, 3, 4, 7].map((n) => (1.5 * BOND_PM) / Math.sqrt(n));
  if (arrangement === "quasi") return [1, 0, -1].map((n) => (EDGE_PM / 2) * GOLDEN ** n);
  return [];
}

/** In which direction from the film's middle one of the dots of each of the `rows` lies, in degrees. */
export function ways(arrangement: Arrangement): number[] {
  if (arrangement === "salt") return [0, 45, 0, Math.atan2(1, 2) / RAD];
  if (arrangement === "graphite") return [30, 0, 30, 30 - Math.atan2(Math.sqrt(3), 5) / RAD];
  return arrangement === "quasi" ? [18, 18, 18] : [];
}

function saltAtoms(radius: number): Atom[] {
  const apart = CELL_PM / 2;
  const n = Math.floor(radius / apart);
  const found: Atom[] = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) found.push([i * apart, j * apart]);
  return found;
}

/** The honeycomb about the middle of one of its rings. */
function graphiteAtoms(radius: number): Atom[] {
  const side = BOND_PM * Math.sqrt(3);
  const n = Math.floor(radius / BOND_PM) + 2;
  const found: Atom[] = [];
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const [x, y] = [side * (i + j / 2), 1.5 * BOND_PM * j];
      found.push([x, y + BOND_PM], [x, y - BOND_PM]);
    }
  return found;
}

/** de Bruijn's way to a Penrose tiling: where two of its lines cross, one rhomb's four corners. */
function quasiAtoms(radius: number): Atom[] {
  const way = [0, 1, 2, 3, 4].map((j) => [Math.cos((2 * Math.PI * j) / 5), Math.sin((2 * Math.PI * j) / 5)]);
  const n = Math.floor((0.8 * radius) / EDGE_PM) + 3;
  const found = new Map<string, Atom>();
  /** The four corners of the rhomb at the crossing of line `a` of set `j` and line `b` of set `k`. */
  const corners = (j: number, k: number, a: number, b: number) => {
    const across = way[j][0] * way[k][1] - way[j][1] * way[k][0];
    const [p, q] = [a - SHIFT, b - SHIFT];
    const x = (p * way[k][1] - q * way[j][1]) / across;
    const y = (q * way[j][0] - p * way[k][0]) / across;
    const at = way.map((e) => Math.ceil(x * e[0] + y * e[1] + SHIFT));
    for (at[j] of [a, a + 1])
      for (at[k] of [b, b + 1])
        found.set(at.join(), [
          EDGE_PM * at.reduce((sum, c, m) => sum + c * way[m][0], 0),
          EDGE_PM * at.reduce((sum, c, m) => sum + c * way[m][1], 0),
        ]);
  };
  for (let j = 0; j < 5; j++)
    for (let k = j + 1; k < 5; k++) for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) corners(j, k, a, b);
  return [...found.values()];
}

/** Mulberry32's draw `index` (from 0), in [0, 1). */
function draw(index: number): number {
  const state = (SEED + Math.imul(index + 1, STEP)) >>> 0;
  let t = Math.imul(state ^ (state >>> 15), state | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** As many atoms as salt has columns on the same area, thrown again if too near to another. */
function glassAtoms(radius: number): Atom[] {
  const wanted = Math.round(Math.PI * ((2 * radius) / CELL_PM) ** 2);
  const found: Atom[] = [];
  for (let index = 0; found.length < wanted; index += 2) {
    const [x, y] = [radius * (2 * draw(index) - 1), radius * (2 * draw(index + 1) - 1)];
    const free = found.every(([u, v]) => (x - u) ** 2 + (y - v) ** 2 >= GLASS_PM * GLASS_PM);
    if (x * x + y * y <= radius * radius && free) found.push([x, y]);
  }
  return found;
}

const BUILD = { salt: saltAtoms, graphite: graphiteAtoms, quasi: quasiAtoms, glass: glassAtoms };

/** Where the grain's atoms (salt: its columns) lie, in pm from its middle. */
export function atoms(setup: Setup): Atom[] {
  checkSetup(setup);
  const radius = 500 * setup.width_nm;
  return BUILD[setup.arrangement](radius).filter(([x, y]) => Math.hypot(x, y) <= radius * (1 + 1e-9));
}

/** `|Σ exp(2πi·s·r)|²/N²` at a place `s` in 1/pm: 1 where all are in step. */
function intensity(grain: readonly Atom[], x: number, y: number): number {
  let [re, im] = [0, 0];
  for (const [u, v] of grain) {
    const phase = 2 * Math.PI * (x * u + y * v);
    re += Math.cos(phase);
    im += Math.sin(phase);
  }
  return (re * re + im * im) / (grain.length * grain.length);
}

/** One direction's brightness from the middle to the rim, written into `film` from `at` on. */
function spoke(film: Float64Array, at: number, grain: readonly Atom[], x: number, y: number): void {
  const re = new Float64Array(RINGS + 1);
  const im = new Float64Array(RINGS + 1);
  for (const [u, v] of grain) {
    const phase = 2 * Math.PI * (x * u + y * v);
    const [c, s] = [Math.cos(phase), Math.sin(phase)];
    let [a, b] = [1, 0];
    for (let r = 0; r <= RINGS; r++) {
      re[r] += a;
      im[r] += b;
      [a, b] = [a * c - b * s, a * s + b * c];
    }
  }
  const all = grain.length * grain.length;
  for (let r = 0; r <= RINGS; r++) film[at + r] = (re[r] * re[r] + im[r] * im[r]) / all;
}

/** The film: `SPOKES` directions of half a turn, `RINGS + 1` steps outwards each, direction by direction. */
export function pattern(setup: Setup): Float64Array {
  const grain = atoms(setup);
  const wide = RINGS + 1;
  const own = SPOKES / REPEATS[setup.arrangement];
  const step = 2 / setup.wavelength_pm / RINGS;
  const film = new Float64Array(SPOKES * wide);
  for (let k = 0; k < own; k++) {
    const turn = (Math.PI * k) / SPOKES;
    spoke(film, k * wide, grain, step * Math.cos(turn), step * Math.sin(turn));
  }
  for (let k = own; k < SPOKES; k += own) film.copyWithin(k * wide, 0, own * wide);
  return film;
}

/** The mean brightness round the film's middle, step by step outwards. */
export function meanProfile(film: Float64Array): number[] {
  return Array.from({ length: RINGS + 1 }, (_, r) => {
    let sum = 0;
    for (let k = 0; k < SPOKES; k++) sum += film[k * (RINGS + 1) + r];
    return sum / SPOKES;
  });
}

/** What a detector round the turned crystal sees: the brightness of the rays that leave by `2θ` to the
 *  left (`side` 1) or to the right (−1), at the film's steps of `sin θ`. */
export function detector(film: Float64Array, turnedDeg: number, side: 1 | -1): number[] {
  return Array.from({ length: RINGS + 1 }, (_, r) => {
    const way = 90 + (side * Math.asin(r / RINGS)) / RAD - turnedDeg;
    const k = Math.floor((way * SPOKES) / 180 + 0.5) % SPOKES;
    return film[(k < 0 ? k + SPOKES : k) * (RINGS + 1) + r];
  });
}

/** The top of the dot at which a place lies: always the way up, in steps halved when none leads higher. */
export function climb(grain: readonly Atom[], wavelengthPm: number, fromX: number, fromY: number): Spot {
  const rim = 2 / wavelengthPm;
  let [x, y] = [fromX, fromY];
  let best = intensity(grain, x, y);
  let step = rim / RINGS;
  while (step > 1e-6 * rim) {
    let top: [number, number, number] = [0, x, y];
    for (const [u, v] of [
      [x + step, y],
      [x - step, y],
      [x, y + step],
      [x, y - step],
    ]) {
      if (Math.hypot(u, v) > rim) continue;
      const found = intensity(grain, u, v);
      if (found > top[0]) top = [found, u, v];
    }
    if (top[0] > best) [best, x, y] = top;
    else step /= 2;
  }
  const s = Math.hypot(x, y);
  return {
    ...{ x, y, rows_pm: s > 0 ? 1 / s : Infinity, brightness: best },
    deflection_deg: (2 * Math.asin(Math.min(1, s / rim))) / RAD,
  };
}

/** `2θ` with `2d·sin θ = λ`; none if the wave is longer than 2d. */
export function deflectionDeg(rowsPm: number, wavelengthPm: number): number | null {
  const sine = wavelengthPm / (2 * rowsPm);
  return sine <= 1 ? (2 * Math.asin(sine)) / RAD : null;
}

/** How wide a round grain's dot is at half its height, as an angle. */
function dotDeg(rowsPm: number, wavelengthPm: number, widthNm: number): number | null {
  const turned = deflectionDeg(rowsPm, wavelengthPm);
  if (turned === null || turned > 179) return null;
  return (ROUND * wavelengthPm) / (1000 * widthNm * Math.cos((turned / 2) * RAD)) / RAD;
}

/** How far the crystal has to be turned for a place of its film to be met: `90° + θ − ψ`. */
export function turnDeg(x: number, y: number, wavelengthPm: number): number {
  const sine = Math.min(1, (Math.hypot(x, y) * wavelengthPm) / 2);
  const turn = 90 + (Math.asin(sine) - Math.atan2(y, x)) / RAD;
  return ((turn % 360) + 360) % 360;
}

/** The place of the crystal's film met by the ray that leaves at an angle, the crystal turned: on
 *  Ewald's circle, in 1/pm. */
export function ray(turnedDeg: number, leavesDeg: number, wavelengthPm: number): [number, number] {
  const s = (2 * Math.sin((leavesDeg / 2) * RAD)) / wavelengthPm;
  const way = (90 + leavesDeg / 2 - turnedDeg) * RAD;
  return [s * Math.cos(way), s * Math.sin(way)];
}

/** So many rows one behind the other, each `phase` waves later than the last. */
export function stack(count: number, phase: number): number {
  const below = count * Math.sin(Math.PI * phase);
  return Math.abs(below) < 1e-12 ? 1 : (Math.sin(Math.PI * count * phase) / below) ** 2;
}

export function figures(setup: Setup): CrystalFigures {
  const found = rows(setup.arrangement);
  const first = found.length > 0 ? deflectionDeg(found[0], setup.wavelength_pm) : null;
  return {
    count: atoms(setup).length,
    longest_pm: ["salt", "graphite"].includes(setup.arrangement) ? 2 * found[0] : null,
    first_deg: first,
    dot_deg: first === null ? null : dotDeg(found[0], setup.wavelength_pm, setup.width_nm),
  };
}

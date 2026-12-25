/**
 * The insulated wall with a strip through it, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/wall_insulation.py` — the wall's layers, the grid with its steady
 * temperatures, the usual sum strip by strip, what more wool and what a closed gap save, and the room's
 * humidity at the coldest place — held to it by `simulate.test.ts`.
 *
 * Why here: the wool grows under the reader's hand and the picture follows. One elimination takes a few
 * thousandths of a second. A change to the model is made in Python first.
 */

export type Bridge = "none" | "wood" | "concrete" | "steel";
type Row = number[];

const BRICK_W_MK = 0.77;
const WOOL_W_MK = 0.04;
const BLOCK_W_MK = 1.13;
const BRIDGE_W_MK = { wood: 0.12, concrete: 2.5, steel: 50.0 };
const INNER_R = 0.13;
const OUTER_R = 0.04;
export const LEAF_M = 0.1;
const STOREY_M = 2.5;
export const MORE_CM = 10.0;
const MOULD_PERCENT = 80.0;
export const WOOL_CM = [0.0, 40.0] as const;
export const WIDTH_CM = [0.3, 30.0] as const;
export const OUTSIDE_C = [-20.0, 15.0] as const;
export const INSIDE_C = [16.0, 24.0] as const;
export const HUMIDITY = [20.0, 80.0] as const;

const MAGNUS_B = 17.625;
const MAGNUS_C = 243.04;
const LEAF_CELLS = 6;
const WOOL_CELLS = 14;
const STRIP_CELLS = 5;
const BESIDE_CELLS = 27;
const WOOL_FIRST_M = 0.004;
const HALVINGS = 60;

/** The engine's `Wall`: the wool, cm, what runs through and how thick it is, cm, both airs, °C, the humidity, %. */
export interface Wall {
  wool_cm: number;
  bridge: Bridge;
  width_cm: number;
  outside_c: number;
  inside_c: number;
  humidity: number;
}

/** The engine's `Field`: the cells' sizes, m, their temperatures and the inner face's, °C, the storey's heat, W. */
export interface Field {
  across: Row;
  along: Row;
  celsius: Row[];
  face_c: Row;
  heat_w: number;
}

/** The engine's `WallFigures`. */
export interface WallFigures {
  heat_w: number;
  closed_w: number;
  thicker_w: number;
  closing_saves_w: number;
  wool_saves_w: number;
  strips_w: number;
  face_share: number;
  heat_share: number;
  plain_u: number;
  mean_u: number;
  psi: number;
  coldest_c: number;
  plain_face_c: number;
  face_humidity: number;
  mould_c: number;
  dew_c: number;
}

const total = (values: Row) => values.reduce((sum, value) => sum + value, 0);

function check(wall: Wall) {
  if (wall.bridge !== "none" && !Object.hasOwn(BRIDGE_W_MK, wall.bridge)) {
    throw new Error("the strip is none, wood, concrete or steel");
  }
  const bounds: [string, number, readonly [number, number]][] = [
    ["the wool, cm, is", wall.wool_cm, WOOL_CM],
    ["the strip, cm, is", wall.width_cm, WIDTH_CM],
    ["the air outside, °C, is", wall.outside_c, OUTSIDE_C],
    ["the room, °C, is", wall.inside_c, INSIDE_C],
    ["the humidity, %, is", wall.humidity, HUMIDITY],
  ];
  for (const [name, value, [low, high]] of bounds) {
    if (!(low <= value && value <= high)) throw new Error(`${name} ${low} to ${high}`);
  }
}

function powers(factor: number, count: number): Row {
  const out: Row = [];
  let power = 1;
  for (let k = 0; k < count; k++) {
    out.push(power);
    power *= factor;
  }
  return out;
}

/** `cells` widths that fill `whole`, each larger than the one before by the same factor, the first about `first`. */
function growing(whole: number, first: number, cells: number): Row {
  if (first * cells >= whole) return Array.from({ length: cells }, () => whole / cells);
  let [low, high] = [1, 8];
  for (let k = 0; k < HALVINGS; k++) {
    const factor = (low + high) / 2;
    if (first * total(powers(factor, cells)) < whole) low = factor;
    else high = factor;
  }
  const sizes = powers(low, cells);
  const sum = total(sizes);
  return sizes.map((size) => (whole * size) / sum);
}

/** A layer's cells, fine at both its faces. */
function layer(whole: number, first: number, cells: number): Row {
  const half = growing(whole / 2, first, Math.floor(cells / 2));
  return [...half, ...[...half].reverse()];
}

function join(band: Row[], cell: number, step: number, joint: number) {
  band[cell][0] += joint;
  band[cell + step][0] += joint;
  band[cell][step] -= joint;
}

/** The solution of the symmetric banded system, by Gauss's elimination; `band` and `heat` are used up. */
function eliminate(band: Row[], heat: Row): Row {
  const [size, wide] = [band.length, band[0].length - 1];
  for (let p = 0; p < size; p++) {
    const line = band[p];
    for (let q = 1; q <= Math.min(wide, size - 1 - p); q++) {
      const factor = line[q] / line[0];
      const below = band[p + q];
      for (let r = q; r <= wide; r++) below[r - q] -= factor * line[r];
      heat[p + q] -= factor * heat[p];
    }
  }
  const out = Array.from({ length: size }, () => 0);
  for (let p = size - 1; p >= 0; p--) {
    let rest = heat[p];
    for (let q = 1; q <= Math.min(wide, size - 1 - p); q++) rest -= band[p][q] * out[p + q];
    out[p] = rest / band[p][0];
  }
  return out;
}

/** The steady temperature of every cell, one row for each step along the wall, the air `[°C, m²·K/W]` on both faces. */
function temperatures(
  across: Row,
  along: Row,
  conductivity: Row[],
  inner: readonly [number, number],
  outer: readonly [number, number],
): Row[] {
  const [n, rows] = [across.length, along.length];
  const band = Array.from({ length: n * rows }, () => Array.from({ length: n + 1 }, () => 0));
  const heat = Array.from({ length: n * rows }, () => 0);
  along.forEach((tall, j) => {
    const line = conductivity[j];
    const first = j * n;
    const last = first + n - 1;
    const halves = across.map((size, i) => size / 2 / line[i]);
    for (let i = 0; i + 1 < n; i++) join(band, first + i, 1, tall / (halves[i] + halves[i + 1]));
    const ends = [
      [first, inner, halves[0]],
      [last, outer, halves[n - 1]],
    ] as const;
    for (const [cell, [air, resistance], half] of ends) {
      const joint = tall / (resistance + half);
      band[cell][0] += joint;
      heat[cell] += joint * air;
    }
    if (j + 1 < rows) {
      across.forEach((wide, i) => {
        join(band, first + i, n, wide / (tall / 2 / line[i] + along[j + 1] / 2 / conductivity[j + 1][i]));
      });
    }
  });
  const solved = eliminate(band, heat);
  return along.map((_, j) => solved.slice(j * n, (j + 1) * n));
}

/** The wall from the room outwards: each layer's cells, m, and its conductivity. */
function layers(wool_cm: number): [Row, number][] {
  const leaf = layer(LEAF_M, LEAF_M / LEAF_CELLS / 2, LEAF_CELLS);
  const wool = wool_cm / 100;
  const middle: [Row, number][] =
    wool > 0 ? [[layer(wool, Math.min(WOOL_FIRST_M, wool / WOOL_CELLS), WOOL_CELLS), WOOL_W_MK]] : [];
  return [[leaf, BLOCK_W_MK], ...middle, [leaf, BRICK_W_MK]];
}

/** The temperatures in the wall, with `more_cm` of wool added. */
export function field(wall: Wall, more_cm = 0): Field {
  check(wall);
  const built = layers(wall.wool_cm + more_cm);
  const across = built.flatMap(([sizes]) => sizes);
  const plain = built.flatMap(([sizes, k]) => sizes.map(() => k));
  const half = wall.width_cm / 200;
  const first = half / STRIP_CELLS / 2;
  const along = [...growing(half, first, STRIP_CELLS).reverse(), ...growing(STOREY_M / 2 - half, first, BESIDE_CELLS)];
  const { bridge } = wall;
  const through = bridge === "none" ? plain : across.map(() => BRIDGE_W_MK[bridge]);
  const conductivity = along.map((_, j) => (j < STRIP_CELLS ? through : plain));
  const celsius = temperatures(across, along, conductivity, [wall.inside_c, INNER_R], [wall.outside_c, OUTER_R]);
  const flux = celsius.map((row, j) => (wall.inside_c - row[0]) / (INNER_R + across[0] / 2 / conductivity[j][0]));
  return {
    across,
    along,
    celsius,
    face_c: flux.map((q) => wall.inside_c - q * INNER_R),
    heat_w: 2 * total(flux.map((q, j) => q * along[j])),
  };
}

/** The thermal transmittance of the wall without a gap, W/(m²·K): the resistances add up. */
function plainU(wool_cm: number): number {
  return 1 / (INNER_R + LEAF_M / BLOCK_W_MK + wool_cm / 100 / WOOL_W_MK + LEAF_M / BRICK_W_MK + OUTER_R);
}

/** The same through the strip alone, as if no heat went sideways. */
function stripU({ wool_cm, bridge }: Wall): number {
  if (bridge === "none") return plainU(wool_cm);
  return 1 / (INNER_R + (2 * LEAF_M + wool_cm / 100) / BRIDGE_W_MK[bridge] + OUTER_R);
}

const vapour = (celsius: number) => Math.exp((MAGNUS_B * celsius) / (MAGNUS_C + celsius));

/** The temperature at which the room's air, cooled, has a humidity of `percent`, °C. */
function reaches(inside_c: number, humidity: number, percent: number): number {
  const level = Math.log((vapour(inside_c) * humidity) / percent);
  return (MAGNUS_C * level) / (MAGNUS_B - level);
}

/** The page's figures for `wall` and its temperatures `shown` (`field`). */
export function figures(wall: Wall, shown: Field): WallFigures {
  const warmer = wall.inside_c - wall.outside_c;
  const u = plainU(wall.wool_cm);
  const closed = u * STOREY_M * warmer;
  const bridged = wall.bridge !== "none";
  const heat = bridged ? shown.heat_w : closed;
  const thicker = bridged ? field(wall, MORE_CM).heat_w : plainU(wall.wool_cm + MORE_CM) * STOREY_M * warmer;
  const width = wall.width_cm / 100;
  const plain_face_c = wall.inside_c - u * INNER_R * warmer;
  const coldest_c = bridged ? Math.min(...shown.face_c) : plain_face_c;
  return {
    heat_w: heat,
    closed_w: closed,
    thicker_w: thicker,
    closing_saves_w: heat - closed,
    wool_saves_w: heat - thicker,
    strips_w: (stripU(wall) * width + u * (STOREY_M - width)) * warmer,
    face_share: bridged ? (100 * width) / STOREY_M : 0,
    heat_share: (100 * (heat - closed)) / heat,
    plain_u: u,
    mean_u: heat / STOREY_M / warmer,
    psi: (heat - closed) / warmer,
    coldest_c,
    plain_face_c,
    face_humidity: Math.min(100, (vapour(wall.inside_c) * wall.humidity) / vapour(coldest_c)),
    mould_c: reaches(wall.inside_c, wall.humidity, MOULD_PERCENT),
    dew_c: reaches(wall.inside_c, wall.humidity, 100),
  };
}

/** For the page's chart: the heat of a storey with the gap and with it closed, W, for each thickness of the wool. */
export function losses(wall: Wall, wools_cm: readonly number[]): [number, number][] {
  const warmer = wall.inside_c - wall.outside_c;
  return wools_cm.map((wool_cm) => [field({ ...wall, wool_cm }).heat_w, plainU(wool_cm) * STOREY_M * warmer]);
}

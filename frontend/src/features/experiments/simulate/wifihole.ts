/**
 * The dead spot in the room, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/wifi_dead_spot.py`
 * — the router's mirror images in the walls, the waves that meet at a place, the level they add up to, the patch's map and
 * line, and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the phone over the patch, and the level, the map and the arrows follow at once. Closed forms, no
 * time loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

export const LIGHT_M_S = 299_792_458.0;
export const BANDS_MHZ = { "2.4": 2437.0, "5": 5180.0 };
export const PERMITTIVITY = { concrete: 5.24, plasterboard: 2.73 };
export const SENT_DBM = 20.0;
export const HOLDS_DBM = -82.0;
export const LOWEST_DBM = -160.0;
export const ROOM_M: readonly [number, number] = [5.0, 4.0];
export const ROUTER_M: readonly [number, number] = [0.5, 1.8];
export const PATCH_M: readonly [number, number] = [3.8, 1.6];
export const PATCH_CM: readonly [number, number] = [60.0, 40.0];
export const MOST_BOUNCES = 2;
export const APART_CM: readonly [number, number] = [1.0, 15.0];
export const LOSS_DB: readonly [number, number] = [0.0, 70.0];
export const CELL_CM = 0.5;
export const STEP_CM = 0.1;

export type Band = "2.4" | "5";
export type Walls = "none" | "one" | "all";
export type Material = "concrete" | "plasterboard";

/** The engine's `Setup`: the band, the walls, the phone's antennas, the loss on the way and the phone's place on the patch. */
export interface Setup {
  band: Band;
  walls: Walls;
  material: Material;
  antennas: number;
  apart_cm: number;
  loss_db: number;
  x_cm: number;
  y_cm: number;
}

/** The engine's `Wave`: where it seems to come from, how often it was reflected, its way, its share and its turns. */
export interface Wave {
  x_m: number;
  y_m: number;
  bounces: number;
  way_m: number;
  share: number;
  turns: number;
}

/** The engine's `WifiholeFigures`. */
export interface WifiholeFigures {
  wavelength_cm: number;
  direct_m: number;
  alone_dbm: number;
  first_dbm: number;
  second_dbm: number | null;
  level_dbm: number;
  holds: boolean;
  wall_share: number;
  dips_cm: number | null;
  back_cm: number | null;
}

function within(what: string, value: number, [low, high]: readonly [number, number]): void {
  if (!(Number.isFinite(value) && value >= low && value <= high)) throw new Error(`${what} is ${low} to ${high}`);
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(s.band in BANDS_MHZ)) throw new Error("the band is 2.4 or 5");
  if (!["none", "one", "all"].includes(s.walls)) throw new Error("no wall reflects, one or all");
  if (!(s.material in PERMITTIVITY)) throw new Error("the walls are of concrete or plasterboard");
  if (s.antennas !== 1 && s.antennas !== 2) throw new Error("the phone has one antenna or two");
  within("the antennas' distance", s.apart_cm, APART_CM);
  within("the loss", s.loss_db, LOSS_DB);
  within("the phone's place across", s.x_cm, [0, PATCH_CM[0]]);
  within("the phone's place up", s.y_cm, [0, PATCH_CM[1]]);
}

function wavelengthM(band: Band): number {
  return LIGHT_M_S / (BANDS_MHZ[band] * 1e6);
}

function reflection(cosAngle: number, permittivity: number): number {
  const root = Math.sqrt(permittivity - 1 + cosAngle * cosAngle);
  return (cosAngle - root) / (cosAngle + root);
}

function images(place: number, size: number): [number, number][] {
  return [
    [place, 0],
    [-place, 1],
    [2 * size - place, 1],
    [place + 2 * size, 2],
    [place - 2 * size, 2],
  ];
}

function sources(walls: Walls): [number, number, number, number][] {
  const [x, y] = ROUTER_M;
  const [wide, deep] = ROOM_M;
  if (walls === "none") return [[x, y, 0, 0]];
  if (walls === "one") {
    return [
      [x, y, 0, 0],
      [2 * wide - x, y, 1, 0],
    ];
  }
  return images(x, wide).flatMap(([atX, offX]) =>
    images(y, deep)
      .filter(([, offY]) => offX + offY <= MOST_BOUNCES)
      .map(([atY, offY]): [number, number, number, number] => [atX, atY, offX, offY]),
  );
}

/** The images stay where they are while the phone moves: worked out once for each choice of walls. */
const SOURCES = { none: sources("none"), one: sources("one"), all: sources("all") };

const placeM = (xCm: number, yCm: number) => [PATCH_M[0] + xCm / 100, PATCH_M[1] + yCm / 100] as const;

export function waves(s: Setup, xCm: number, yCm: number): Wave[] {
  const [px, py] = placeM(xCm, yCm);
  const permittivity = PERMITTIVITY[s.material];
  const length = wavelengthM(s.band);
  const direct = Math.hypot(px - ROUTER_M[0], py - ROUTER_M[1]);
  return SOURCES[s.walls].map(([x, y, across, along]) => {
    const way = Math.hypot(px - x, py - y);
    const left =
      reflection(Math.abs(px - x) / way, permittivity) ** across *
      reflection(Math.abs(py - y) / way, permittivity) ** along;
    return { x_m: x, y_m: y, bounces: across + along, way_m: way, share: (left * direct) / way, turns: way / length };
  });
}

function aloneDbm(s: Setup, xCm: number, yCm: number): number {
  const [px, py] = placeM(xCm, yCm);
  const way = Math.hypot(px - ROUTER_M[0], py - ROUTER_M[1]);
  return SENT_DBM - 20 * Math.log10((4 * Math.PI * way) / wavelengthM(s.band)) - s.loss_db;
}

function oneDbm(s: Setup, xCm: number, yCm: number): number {
  let right = 0;
  let up = 0;
  for (const wave of waves(s, xCm, yCm)) {
    right += wave.share * Math.cos(2 * Math.PI * wave.turns);
    up += wave.share * Math.sin(2 * Math.PI * wave.turns);
  }
  const ratio = Math.hypot(right, up);
  if (ratio === 0) return LOWEST_DBM;
  return Math.max(LOWEST_DBM, aloneDbm(s, xCm, yCm) + 20 * Math.log10(ratio));
}

function levelDbm(s: Setup, xCm: number, yCm: number): number {
  const here = oneDbm(s, xCm, yCm);
  return s.antennas === 1 ? here : Math.max(here, oneDbm(s, xCm + s.apart_cm, yCm));
}

export function levelMap(s: Setup): number[][] {
  const columns = Math.round(PATCH_CM[0] / CELL_CM);
  const rows = Math.round(PATCH_CM[1] / CELL_CM);
  return Array.from({ length: rows }, (_r, row) =>
    Array.from({ length: columns }, (_c, column) => levelDbm(s, (column + 0.5) * CELL_CM, (row + 0.5) * CELL_CM)),
  );
}

export function deadShare(levels: number[][]): number {
  const cells = levels.flat();
  return cells.filter((level) => level < HOLDS_DBM).length / cells.length;
}

export function levelLine(s: Setup): number[] {
  return Array.from({ length: Math.round(PATCH_CM[0] / STEP_CM) + 1 }, (_, step) =>
    levelDbm(s, step * STEP_CM, s.y_cm),
  );
}

function dipsCm(line: number[]): number | null {
  const dips = line.flatMap((level, k) =>
    k > 0 && k < line.length - 1 && level < line[k - 1] && level <= line[k + 1] ? [k] : [],
  );
  return dips.length > 1 ? ((dips[dips.length - 1] - dips[0]) * STEP_CM) / (dips.length - 1) : null;
}

function backCm(s: Setup, line: number[]): number | null {
  if (levelDbm(s, s.x_cm, s.y_cm) >= HOLDS_DBM) return 0;
  let nearest: number | null = null;
  line.forEach((level, k) => {
    const way = k * STEP_CM - s.x_cm;
    if (level >= HOLDS_DBM && (nearest === null || Math.abs(way) < Math.abs(nearest))) nearest = way;
  });
  return nearest;
}

export function figures(s: Setup): WifiholeFigures {
  checkSetup(s);
  const line = levelLine(s);
  const level = levelDbm(s, s.x_cm, s.y_cm);
  const [px, py] = placeM(s.x_cm, s.y_cm);
  const across = 2 * ROOM_M[0] - ROUTER_M[0] - px;
  const along = py - ROUTER_M[1];
  const steep = across / Math.hypot(across, along);
  return {
    wavelength_cm: 100 * wavelengthM(s.band),
    direct_m: waves(s, s.x_cm, s.y_cm)[0].way_m,
    alone_dbm: aloneDbm(s, s.x_cm, s.y_cm),
    first_dbm: oneDbm(s, s.x_cm, s.y_cm),
    second_dbm: s.antennas === 2 ? oneDbm(s, s.x_cm + s.apart_cm, s.y_cm) : null,
    level_dbm: level,
    holds: level >= HOLDS_DBM,
    wall_share: s.walls === "none" ? 0 : Math.abs(reflection(steep, PERMITTIVITY[s.material])),
    dips_cm: dipsCm(line),
    back_cm: backCm(s, line),
  };
}

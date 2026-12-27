/**
 * The lines of a drawn finger as one SVG path: where the cosine of the port's phase is positive, inside the print's oval.
 *
 * A path rather than a canvas: it turns with the finger, takes the theme's ink and stands in a test's document. The field is
 * read on a grid, its zero line followed from edge to edge of the squares (marching squares); outside the oval the field is
 * negative, so every outline closes and `evenodd` fills the lines.
 */

import { HALF_HEIGHT_MM, HALF_WIDTH_MM, phase, type Finger } from "./simulate/fingerprint";

/** The grid's step, mm: six to a line and its groove. */
const STEP_MM = 0.077;
const COLUMNS = Math.ceil((2 * HALF_WIDTH_MM) / STEP_MM) + 5;
const ROWS = Math.ceil((2 * HALF_HEIGHT_MM) / STEP_MM) + 5;
/** How steeply the field falls at the oval's edge, which rounds the lines' ends there. */
const EDGE = 12;

const xOf = (column: number) => (column - (COLUMNS - 1) / 2) * STEP_MM;
const yOf = (row: number) => (row - (ROWS - 1) / 2) * STEP_MM;

/** The field at every grid point, row by row. */
function fieldOf(finger: Finger): Float64Array {
  const psi = phase(finger);
  const field = new Float64Array(COLUMNS * ROWS);
  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const [x, y] = [xOf(column), yOf(row)];
      const inside = EDGE * (1 - Math.hypot(x / HALF_WIDTH_MM, y / HALF_HEIGHT_MM));
      field[row * COLUMNS + column] = inside <= 0 ? inside - 1e-9 : Math.min(inside, Math.cos(psi(x, y)));
    }
  }
  return field;
}

/** Which crossed edges of the grid the zero line joins: an edge is twice its first point's number, plus one if it goes down. */
function links(field: Float64Array): Map<number, number[]> {
  const joined = new Map<number, number[]>();
  const add = (from: number, to: number) => {
    const known = joined.get(from);
    if (known) known.push(to);
    else joined.set(from, [to]);
  };
  for (let row = 0; row < ROWS - 1; row += 1) {
    for (let column = 0; column < COLUMNS - 1; column += 1) {
      const at = row * COLUMNS + column;
      const corners = [field[at], field[at + 1], field[at + 1 + COLUMNS], field[at + COLUMNS]];
      const edges = [2 * at, 2 * (at + 1) + 1, 2 * (at + COLUMNS), 2 * at + 1];
      const crossed = edges.filter((_, k) => corners[k] > 0 !== corners[(k + 1) % 4] > 0);
      if (crossed.length === 0) continue;
      // Four crossings: the middle says whether the first corner's side reaches across.
      const across = corners[0] + corners[1] + corners[2] + corners[3] > 0 === corners[0] > 0;
      const order = crossed.length === 4 && !across ? [crossed[3], crossed[0], crossed[1], crossed[2]] : crossed;
      for (let k = 0; k < order.length; k += 2) {
        add(order[k], order[k + 1]);
        add(order[k + 1], order[k]);
      }
    }
  }
  return joined;
}

/** Where the zero line crosses an edge, mm, as a path writes it. */
function crossing(field: Float64Array, edge: number): string {
  const at = edge >> 1;
  const down = (edge & 1) === 1;
  const [here, next] = [field[at], field[at + (down ? COLUMNS : 1)]];
  const share = here / (here - next);
  const x = xOf((at % COLUMNS) + (down ? 0 : share));
  const y = yOf(Math.floor(at / COLUMNS) + (down ? share : 0));
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

/** The finger's lines as a path in millimetres from its middle, for `fillRule="evenodd"`. */
export function ridgePath(finger: Finger): string {
  const field = fieldOf(finger);
  const joined = links(field);
  const seen = new Set<number>();
  const parts: string[] = [];
  for (const start of joined.keys()) {
    if (seen.has(start)) continue;
    const loop: number[] = [];
    let edge: number | undefined = start;
    while (edge !== undefined) {
      seen.add(edge);
      loop.push(edge);
      edge = joined.get(edge)?.find((to) => !seen.has(to));
    }
    // Every other crossing is enough: the outline stays smooth and the path half as long.
    const kept = loop.length > 12 ? loop.filter((_, k) => k % 2 === 0) : loop;
    parts.push(`M${kept.map((crossed) => crossing(field, crossed)).join("L")}Z`);
  }
  return parts.join("");
}

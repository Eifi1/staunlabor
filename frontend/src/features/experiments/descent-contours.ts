/**
 * The contour lines of the walk down in fog: for a height, the closed outlines
 * of everything that lies lower, as one SVG path (marching squares, the cells'
 * edges followed round). Apart from `descent-views.tsx`, which draws them.
 */

import { FLAT, WINDOWS, bottoms, height, type Land } from "./simulate/descent";

/** Cells across and up; the heights are taken at their corners. */
const CELLS = { across: 80, up: 50 } as const;
/** The contours drawn, more on the hills, where the shallow hollow lies between two of few. */
const LINES: Record<Land, number> = { valley: 14, hills: 26, line: 14 };

export interface Contour {
  level: number;
  /** The region below the level, in the drawing's units. */
  d: string;
}

/** The heights of the contours, between the deepest place and the map's highest corner: evenly spaced on the
 *  hills, on a bowl by the square of their number, so that the lines stand evenly on the map. */
function levelsOf(land: Land, low: number, top: number): number[] {
  return Array.from({ length: LINES[land] - 1 }, (_, k) => {
    const share = (k + 1) / LINES[land];
    return low + (top - low) * (land === "hills" ? share : share * share);
  });
}

type Heights = (i: number, j: number) => number;

/** The outlines of the region at most `level` high. Beyond the grid everything counts as higher, so each closes. */
function outline(at: Heights, level: number, scale: number): string {
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ] as const;
  const wide = CELLS.across + 4;
  const place = new Map<number, string>();
  const next = new Map<number, number>();
  for (let j = -1; j <= CELLS.up; j++) {
    for (let i = -1; i <= CELLS.across; i++) {
      const values = corners.map(([a, b]) => at(i + a, j + b));
      const low = values.map((v) => v <= level);
      if (low.every((v) => v === low[0])) continue;
      const crossing = (k: number): number => {
        const m = (k + 1) % 4;
        const [ax, ay] = [i + corners[k][0], j + corners[k][1]];
        const [bx, by] = [i + corners[m][0], j + corners[m][1]];
        // The edge's name: its lower corner, and whether it lies or stands.
        const name = 2 * ((Math.min(ay, by) + 1) * wide + Math.min(ax, bx) + 1) + (ay === by ? 0 : 1);
        if (!place.has(name)) {
          const [from, to] = [values[k], values[m]];
          const share = !Number.isFinite(from) ? 1 : !Number.isFinite(to) ? 0 : (level - from) / (to - from);
          const [x, y] = [ax + share * (bx - ax), ay + share * (by - ay)];
          place.set(name, `${(x * scale).toFixed(1)} ${((CELLS.up - y) * scale).toFixed(1)}`);
        }
        return name;
      };
      // From where the cell's rim leaves the low region to where it next enters it.
      for (let k = 0; k < 4; k++) {
        if (!low[k] || low[(k + 1) % 4]) continue;
        let m = (k + 1) % 4;
        while (!low[(m + 1) % 4]) m = (m + 1) % 4;
        next.set(crossing(k), crossing(m));
      }
    }
  }
  const loops: string[] = [];
  while (next.size > 0) {
    const [first] = next.keys();
    const points: string[] = [];
    for (let edge: number | undefined = first; edge !== undefined;) {
      points.push(place.get(edge) ?? "");
      const after: number | undefined = next.get(edge);
      next.delete(edge);
      edge = after !== undefined && next.has(after) ? after : undefined;
    }
    loops.push(`M${points.join("L")}Z`);
  }
  return loops.join("");
}

/** A land's contours, the lowest first, on a drawing `width` wide. */
export function contours(land: Land, stretch: number, width: number): Contour[] {
  const [cx, cy, half] = WINDOWS[land];
  const heights = Array.from({ length: CELLS.up + 1 }, (_, j) =>
    Array.from({ length: CELLS.across + 1 }, (_, i) =>
      height(land, stretch, cx + half * ((2 * i) / CELLS.across - 1), cy + FLAT * half * ((2 * j) / CELLS.up - 1)),
    ),
  );
  const at: Heights = (i, j) => heights[j]?.[i] ?? Number.POSITIVE_INFINITY;
  const low = height(land, stretch, ...bottoms(land)[0]);
  const top = Math.max(...heights.map((row) => Math.max(...row)));
  return levelsOf(land, low, top).map((level) => ({
    level,
    d: outline(at, level, width / CELLS.across),
  }));
}

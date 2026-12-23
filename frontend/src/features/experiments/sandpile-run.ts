/**
 * The grid of grains as the page keeps it: one `Grid` of the port, poured on by the buttons
 * and the clock, and what is shown of it after each pour (`useGridRun`).
 *
 * Apart from `sandpile-page.tsx` since the grid lives on while the reader looks at the heap.
 * The grid itself is changed in place, thousands of cells a press, so it stays in a ref and
 * the drawings get a copy.
 */

import { useRef, useState } from "react";
import { EXAMPLE, EXAMPLE_AT, FILL, Grid, type Slide } from "./simulate/sandpile";

/** The grid after its latest pour. */
export interface GridShown {
  side: number;
  cells: readonly number[];
  slide: Slide | null;
  grains: number;
  level: number;
  /** Since the grid was full: the grains, their topplings, the largest slide, the grains that moved
   *  nothing, the mean level and the slides by doublings of their size. */
  counted: number;
  topplings: number;
  largest: number;
  still: number;
  settled: number | null;
  bins: readonly number[];
  /** Grains fallen and the level then, some twenty-five times a grain a cell. */
  trace: readonly (readonly [number, number])[];
  /** Dhar's worked grid, as it is set up. */
  example: boolean;
}

interface Run {
  grid: Grid;
  trace: [number, number][];
}

function shownOf({ grid, trace }: Run, slide: Slide | null, example = false): GridShown {
  const { side, grains, counted, topplings, largest, still } = grid;
  return {
    side,
    cells: [...grid.cells],
    slide,
    grains,
    level: grid.level(),
    counted,
    topplings,
    largest,
    still,
    settled: counted > 0 ? grid.level_sum / counted / (side * side) : null,
    bins: [...grid.bins],
    trace: [...trace],
    example,
  };
}

const started = (side: number, seed: number): Run => ({ grid: new Grid(side, seed), trace: [[0, 0]] });

/** So many grains, the level noted on the way. */
function pourInto(run: Run, grains: number): Slide {
  const { grid, trace } = run;
  const every = Math.max(1, Math.round((grid.side * grid.side) / 25));
  let left = grains;
  for (;;) {
    const step = Math.min(left, every - (grid.grains % every));
    const slide = grid.pour(step);
    left -= step;
    if (grid.grains % every === 0) trace.push([grid.grains, grid.level()]);
    if (left <= 0) return slide;
  }
}

export interface GridRun {
  shown: GridShown;
  /** Whether three grains a cell have fallen. */
  full: boolean;
  pour: (grains: number) => void;
  /** Up to three grains a cell. */
  fill: () => void;
  /** An empty grid of this side, with so many grains poured at once. */
  begin: (side: number, grains?: number) => void;
  /** Dhar's worked grid, and his grain. */
  example: () => void;
}

export function useGridRun(side: number, seed: number): GridRun {
  const run = useRef<Run | null>(null);
  const [shown, setShown] = useState(() => shownOf(started(side, seed), null));
  const needed = FILL * shown.side * shown.side;
  const pour = (grains: number) => {
    run.current ??= started(shown.side, seed);
    setShown(shownOf(run.current, pourInto(run.current, grains)));
  };
  return {
    shown,
    full: shown.grains >= needed,
    pour,
    fill: () => {
      if (shown.grains < needed) pour(needed - shown.grains);
    },
    begin: (next, grains = 0) => {
      const fresh = started(next, seed);
      run.current = fresh;
      setShown(shownOf(fresh, grains > 0 ? pourInto(fresh, grains) : null));
    },
    example: () => {
      const grid = new Grid(4, seed, EXAMPLE);
      const slide = grid.drop(4 * EXAMPLE_AT[0] + EXAMPLE_AT[1]);
      run.current = { grid, trace: [[1, grid.level()]] };
      setShown(shownOf(run.current, slide, true));
    },
  };
}

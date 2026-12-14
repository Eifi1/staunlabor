/**
 * The drawings of the forest fire's page: `ForestView`.
 *
 * Apart from `forest-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `forest-sections.tsx` the
 * text below it, and this file the drawing.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import type { Lattice } from "./simulate/forest";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: a tree green, a burning one red; ash is the ink, faint. */
export const TREE_HUE = 0;
export const FIRE_HUE = 4;
/** A triangular grid's rows: each half a place to the right of the one above,
 *  √3/2 apart, so the six neighbours stand at the same distance. */
const ROW_RISE = Math.sqrt(3) / 2;
/** Room at the left for the line the fire is lit along. */
const MARGIN = 1.2;

/** Each place's state at a moment: 0 empty, 1 a tree, 2 burning, 3 ash. */
function stateOf(tree: boolean, time: number, step: number | null): number {
  if (!tree) return 0;
  if (step === null || time < 0 || time > step) return 1;
  return time === step ? 2 : 3;
}

/** The places of each state as one path: a row's neighbouring places of one
 *  state as one bar, so a forest of 10 000 places is a few thousand bars. */
function paths(
  size: number,
  lattice: Lattice,
  trees: readonly boolean[],
  times: readonly number[],
  step: number | null,
) {
  const rise = lattice === "square" ? 1 : ROW_RISE;
  const out = ["", "", "", ""];
  for (let r = 0; r < size; r++) {
    const shift = MARGIN + (lattice === "square" ? 0 : r / 2);
    const y = (r * rise).toFixed(3);
    let c = 0;
    while (c < size) {
      const state = stateOf(trees[r * size + c], times[r * size + c], step);
      let end = c + 1;
      while (end < size && stateOf(trees[r * size + end], times[r * size + end], step) === state) end += 1;
      if (state > 0) out[state] += `M${(shift + c).toFixed(2)} ${y}h${end - c}v${rise.toFixed(3)}h${c - end}z`;
      c = end;
    }
  }
  return out;
}

/**
 * The forest from above: each place with a tree a green cell, a burning one red,
 * a burnt one ash; the empty places the frame's ground. The square grid as
 * squares, the triangular one as rows each shifted half a cell, a rhombus, so
 * a cell touches the six it shares an edge with. Once lit (`step` not null),
 * the left edge carries the fire's line until the fire is out.
 */
export function ForestView({
  size,
  lattice,
  trees,
  times,
  step,
  burning,
}: {
  size: number;
  lattice: Lattice;
  trees: readonly boolean[];
  times: readonly number[];
  /** The fire's step on show; null before it is lit. */
  step: number | null;
  burning: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rise = lattice === "square" ? 1 : ROW_RISE;
  const width = MARGIN + size + (lattice === "square" ? 0 : (size - 1) / 2) + 0.2;
  const height = size * rise;
  const [, green, red, ash] = paths(size, lattice, trees, times, step);
  const pad = size / 40;
  // The left edge's line: up the rhombus's slanted side on the triangular grid.
  const edge = lattice === "square" ? `M 0.6 0 V ${height}` : `M 0.6 0 L ${0.6 + size / 2} ${height}`;
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${width + 2 * pad} ${height + 2 * pad}`}
      role="img"
      aria-label={t("experiments.forest.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      shapeRendering="crispEdges"
    >
      <path d={green} fill={hue(TREE_HUE)} />
      <path d={ash} fill="currentColor" fillOpacity={0.45} />
      <path d={red} fill={hue(FIRE_HUE)} />
      <path
        d={edge}
        fill="none"
        stroke={burning ? hue(FIRE_HUE) : "currentColor"}
        strokeOpacity={burning ? 1 : 0.35}
        strokeWidth={Math.max(0.4, size / 60)}
        strokeLinecap="round"
      />
    </svg>
  );
}

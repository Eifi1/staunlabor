/**
 * The drawings of the decay exhibit's page: `BoxView`.
 *
 * Apart from `decay-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `decay-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { type Run } from "./simulate/decay";
import { VIEW_FRAME } from "./stage";

/** The drawing: its width and margin, the widest a box is for its height,
 *  and the largest cell a die takes. */
const VIEW = { width: 320, margin: 8, aspect: 1.6, cell: 30 } as const;
/** From this cell size on, a die shows its face: pips on a six-sided one,
 *  the number on the others. */
const FACE_FROM = 14;

const OUT_HUE = 1;

/** The box's grid: as many columns as keep it about `VIEW.aspect` times as
 *  wide as tall, each die a cell, the cell at most `VIEW.cell`. */
function layout(dice: number) {
  const columns = Math.ceil(Math.sqrt(dice * VIEW.aspect));
  const rows = Math.ceil(dice / columns);
  const cell = Math.min(VIEW.cell, (VIEW.width - 2 * VIEW.margin) / columns);
  const left = (VIEW.width - columns * cell) / 2;
  return { columns, rows, cell, left, height: rows * cell + 2 * VIEW.margin };
}

/** A die's outline, centred on the origin, `r` its half size: the shape its
 *  faces have (a triangle for four, a square for six, a diamond for eight, a
 *  kite for ten, a pentagon for twelve, a hexagon for twenty), schematic. */
function outline(sides: number, r: number): string {
  const polygon = (corners: [number, number][]) =>
    corners.map(([x, y]) => `${(x * r).toFixed(2)},${(y * r).toFixed(2)}`).join(" ");
  const regular = (n: number, turn: number) =>
    polygon(
      Array.from({ length: n }, (_, i) => {
        const a = turn + (2 * Math.PI * i) / n;
        return [Math.sin(a), -Math.cos(a)] as [number, number];
      }),
    );
  switch (sides) {
    case 4:
      return polygon([
        [0, -1],
        [1, 0.75],
        [-1, 0.75],
      ]);
    case 8:
      return regular(4, 0);
    case 10:
      return polygon([
        [0, -1],
        [0.85, 0.05],
        [0, 1],
        [-0.85, 0.05],
      ]);
    case 12:
      return regular(5, 0);
    case 20:
      return regular(6, Math.PI / 6);
    default:
      return regular(4, Math.PI / 4);
  }
}

/** Where a six-sided die's pips sit for each face, in its half size. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};

/** The box from above: every die still in at its place, showing the face the
 *  latest throw gave it, those the throw takes out in colour; the places of
 *  the dice already out stay empty. */
export function BoxView({ sides, run, thrown }: { sides: number; run: Run; thrown: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const dice = run.lifetimes.length;
  const { columns, cell, left, height } = layout(dice);
  const r = cell * (sides === 6 ? 0.4 : 0.46);
  const showFace = cell >= FACE_FROM;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={t("experiments.decay.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {run.lifetimes.map((life, i) => {
        if (thrown > 0 && life < thrown) return null;
        const out = thrown > 0 && life === thrown;
        const face = thrown > 0 ? run.faces[i][thrown - 1] : 0;
        // The face of a die going out in the surface's colour on its own,
        // which the muted ink would not stand out from.
        const ink = out ? { fill: "var(--bg-surface)" } : { className: "fill-current" };
        // A die lands a little askew, differently on every throw: drawn, not computed.
        const wobble = ((i * 37 + thrown * 11) % 13) - 6;
        const x = left + ((i % columns) + 0.5) * cell + wobble * cell * 0.012;
        const y = VIEW.margin + (Math.floor(i / columns) + 0.5) * cell - wobble * cell * 0.008;
        return (
          <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${thrown > 0 ? wobble * 2 : 0})`}>
            <polygon
              points={outline(sides, r)}
              fill={out ? hue(OUT_HUE) : "var(--bg-surface)"}
              stroke="currentColor"
              strokeWidth={1}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {showFace &&
              face > 0 &&
              (sides === 6 ? (
                PIPS[face].map(([px, py], k) => (
                  <circle key={k} cx={px * r * 0.55} cy={py * r * 0.55} r={r * 0.17} {...ink} />
                ))
              ) : (
                <text
                  y={sides === 4 ? r * 0.35 : 0}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={r * (face >= 10 ? 0.8 : 0.95)}
                  {...ink}
                >
                  {face}
                </text>
              ))}
          </g>
        );
      })}
    </svg>
  );
}

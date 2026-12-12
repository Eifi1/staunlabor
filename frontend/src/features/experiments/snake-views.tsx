/**
 * The drawings of the snake exhibit's page: `SnakeView`.
 *
 * Apart from `snake-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `snake-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { meeting, path } from "./simulate/snake";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing: dice in a row of the snake, the width, the margin, a die's cell
 *  and its size, the rows' pitch (room for the hops' arcs above each row). */
const PER_ROW = 12;
const VIEW = { width: 320, margin: 4, cell: 26, die: 20, pitch: 40, top: 22 } as const;

/** The paths' colours, start by start, and the colour where they all meet. */
export const FIRST_HUE = 1;
export const MEET_HUE = 0;

/** Where a six-sided die's pips sit, in its half size. */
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

/** Where die `die` (from 1) lies: the snake runs left to right, then back. */
function place(die: number) {
  const row = Math.floor((die - 1) / PER_ROW);
  const column = (die - 1) % PER_ROW;
  const across = row % 2 === 0 ? column : PER_ROW - 1 - column;
  return {
    x: VIEW.margin + (across + 0.5) * VIEW.cell,
    y: VIEW.top + row * VIEW.pitch + VIEW.die / 2,
  };
}

/** A hop's arc, from the top of one die to the top of the next, lifted by
 *  more the farther it goes; a hop round the snake's bend bulges out past it. */
function arc(from: number, to: number): string {
  const a = place(from);
  const b = place(to);
  const top = VIEW.die / 2;
  const row = Math.floor((from - 1) / PER_ROW);
  const turns = row !== Math.floor((to - 1) / PER_ROW);
  const mx = turns ? (row % 2 === 0 ? VIEW.width : 0) : (a.x + b.x) / 2;
  const my = turns ? (a.y + b.y) / 2 - top : a.y - top - (6 + 2.2 * (to - from));
  return `M ${a.x.toFixed(1)} ${(a.y - top).toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${(b.y - top).toFixed(1)}`;
}

/**
 * The row as a snake from above: every die with its eyes (pips on a six-sided
 * die, the number on the others, schematic), the starts ringed in their
 * colours, each path's hops as arcs up to `hops` of them, each path's last die
 * ringed once its path is drawn to the end, and the die where all of them meet
 * lit once the hops reach it. A start die takes a click (`onToggle`).
 */
export function SnakeView({
  faces,
  sides,
  starts,
  hops,
  onToggle,
}: {
  faces: number[];
  sides: number;
  starts: number[];
  hops: number;
  onToggle?: (die: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const paths = starts.map((s) => path(faces, s));
  const meet = starts.length > 1 ? meeting(faces, starts) : null;
  // The meeting shows once every path has reached it.
  const meetShown = meet !== null && paths.every((p) => p.indexOf(meet) <= hops);
  const rows = Math.ceil(faces.length / PER_ROW);
  const height = VIEW.top + (rows - 1) * VIEW.pitch + VIEW.die + VIEW.margin + 4;
  const colour = (k: number) => hue(FIRST_HUE + starts[k] - 1);
  const body = faces.map((_, i) => place(i + 1));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={t("experiments.snake.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The snake's body under the dice. */}
      <polyline
        points={body.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.12}
        strokeWidth={VIEW.die + 6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {faces.map((face, i) => {
        const die = i + 1;
        const { x, y } = place(die);
        const startIndex = starts.indexOf(die);
        const lit = meetShown && die === meet;
        const lastOf = paths.findIndex((p) => p[p.length - 1] === die && p.length - 1 <= hops);
        // Where all the paths end on one die, its ring is the meeting's colour.
        const ring = lastOf >= 0 && meet !== null ? hue(MEET_HUE) : lastOf >= 0 ? colour(lastOf) : null;
        const choosable = onToggle !== undefined && die <= sides;
        const r = VIEW.die / 2;
        return (
          <g
            key={die}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            onClick={choosable ? () => onToggle(die) : undefined}
            className={choosable ? "cursor-pointer" : undefined}
          >
            <rect
              x={-r}
              y={-r}
              width={VIEW.die}
              height={VIEW.die}
              rx={4}
              fill={lit ? hue(MEET_HUE) : "var(--bg-surface)"}
              fillOpacity={lit ? 0.45 : 1}
              stroke={startIndex >= 0 ? colour(startIndex) : (ring ?? "currentColor")}
              strokeWidth={startIndex >= 0 || ring !== null ? 2.5 : 1}
              vectorEffect="non-scaling-stroke"
            />
            {sides === 6 ? (
              PIPS[face].map(([px, py], k) => (
                <circle key={k} cx={px * r * 0.5} cy={py * r * 0.5} r={r * 0.17} className="fill-current" />
              ))
            ) : (
              <text textAnchor="middle" dominantBaseline="central" fontSize={r * 1.05} className="fill-current">
                {face}
              </text>
            )}
            {ring !== null && (
              <circle r={r + 4} fill="none" stroke={ring} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            )}
          </g>
        );
      })}
      {paths.map((p, k) =>
        p
          .slice(1, hops + 1)
          .map((to, j) => (
            <path
              key={`${k} ${j}`}
              d={arc(p[j], to)}
              fill="none"
              stroke={meet !== null && p[j] >= meet ? hue(MEET_HUE) : colour(k)}
              strokeWidth={meet !== null && p[j] >= meet ? 2.5 : 1.75}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          )),
      )}
    </svg>
  );
}

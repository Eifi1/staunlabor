/**
 * The drawings beside each other in the play of the queens: `BoardView` (the
 * board, its queens, the squares they threaten and who threatens whom) and
 * `TreeView` (every board the search can come through, row below row, what it
 * has seen and where it stands).
 *
 * Apart from `queens-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `queens-views.tsx` the
 * trick's drawings. Boards and clashes are the port's (`simulate/queens.ts`);
 * where a board stands in the tree is this drawing's.
 */

import { useMemo, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { boards, clashes, free, type Queens } from "./simulate/queens";
import { STAGE, VIEW_FRAME } from "./stage";

const BOARD = { side: 304, left: 26, top: 8, width: 356, height: 320 } as const;
const SEEN_HUE = 1;
const SOLVED_HUE = 0;

/** A queen in a box of 24, its middle at the origin: a crown on a foot. */
function Queen({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size / 24}) translate(-12 -12)`}
      fill="var(--text-primary)"
      stroke="var(--bg-surface)"
      strokeWidth={1.1}
      strokeLinejoin="round"
      pointerEvents="none"
    >
      <path d="M4.6 17.4 2.6 7.6 8 12.2 12 4.6 16 12.2 21.4 7.6 19.4 17.4z" />
      <path d="M4.4 18.6h15.2v2.8H4.4z" />
      {[
        [2.6, 6.2],
        [12, 3.4],
        [21.4, 6.2],
      ].map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r={1.9} />
      ))}
    </g>
  );
}

export function BoardView({
  n,
  squares,
  row,
  onTap,
}: {
  n: number;
  /** The queens, `row·n + column`. */
  squares: readonly number[];
  /** The row the search is at, or -1. */
  row: number;
  onTap?: (square: number) => void;
}) {
  const { t } = useTranslation();
  const cell = BOARD.side / n;
  const open = new Set(free(n, squares));
  const middle = (square: number) =>
    [BOARD.left + ((square % n) + 0.5) * cell, BOARD.top + (Math.floor(square / n) + 0.5) * cell] as const;
  const stateOf = (square: number) => (squares.includes(square) ? "queen" : open.has(square) ? "free" : "threatened");
  const press = (square: number) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onTap?.(square);
  };
  return (
    <svg
      viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
      role={onTap ? "group" : "img"}
      aria-label={t("experiments.queens.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {Array.from({ length: n * n }, (_, square) => {
        const [x, y] = middle(square);
        const [r, c] = [Math.floor(square / n), square % n];
        const state = stateOf(square);
        const box = { x: x - cell / 2, y: y - cell / 2, width: cell, height: cell };
        return (
          <g key={square}>
            <rect {...box} fill="var(--bg-surface)" />
            {(r + c) % 2 === 1 && <rect {...box} fill="currentColor" opacity={0.3} />}
            {state === "threatened" && <circle cx={x} cy={y} r={cell * 0.11} className="fill-current text-danger" />}
            <rect
              {...box}
              fill="transparent"
              {...(onTap && {
                role: "button",
                tabIndex: 0,
                "aria-label": t(`experiments.queens.square.${state}`, { row: String(r + 1), column: String(c + 1) }),
                "aria-pressed": state === "queen",
                className: "cursor-pointer outline-none focus-visible:stroke-primary focus-visible:[stroke-width:4]",
                onClick: () => onTap(square),
                onKeyDown: press(square),
              })}
            />
          </g>
        );
      })}
      <rect
        x={BOARD.left}
        y={BOARD.top}
        width={BOARD.side}
        height={BOARD.side}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {Array.from({ length: n }, (_, r) => (
        <text
          key={r}
          x={BOARD.left - 8}
          y={BOARD.top + (r + 0.5) * cell + 4.5}
          fontSize={13}
          textAnchor="end"
          fontWeight={r === row ? 700 : 400}
          fill={r === row ? "var(--text-primary)" : "currentColor"}
        >
          {r + 1}
        </text>
      ))}
      <g className="stroke-current text-danger" strokeWidth={5} strokeLinecap="round" pointerEvents="none">
        {clashes(n, squares).map(([a, b]) => {
          const [[x1, y1], [x2, y2]] = [middle(a), middle(b)];
          return <line key={`${a} ${b}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      {squares.map((square) => {
        const [x, y] = middle(square);
        return <Queen key={square} x={x} y={y} size={cell * 0.78} />;
      })}
    </svg>
  );
}

const TREE = { width: 480, height: 236, left: 30, right: 470, top: 14, foot: 222 } as const;

interface Tree {
  /** The line down to each board from the one above it, in the search's order; lines that would
   *  lie on one another are kept once. */
  lines: { at: number; d: string }[];
  /** The solutions: which board, and where it stands. */
  solved: { at: number; x: number }[];
  /** Where each board stands, by its queens. */
  place: Map<string, readonly [x: number, y: number]>;
}

/** Boards without one below them stand evenly side by side, each other over the middle of its own. */
function treeOf(n: number): Tree {
  const all = boards(n);
  const up: number[] = [];
  const last: number[] = [];
  const children = all.map((): number[] => []);
  all.forEach((queens, at) => {
    last[queens.length] = at;
    up[at] = queens.length ? last[queens.length - 1] : -1;
    if (at) children[up[at]].push(at);
  });
  const ends = children.filter((below) => below.length === 0).length;
  const x: number[] = [];
  let end = ends;
  // From the last board back, so that a board's own come before it.
  for (let at = all.length - 1; at >= 0; at--) {
    const below = children[at];
    x[at] = below.length
      ? (x[below[0]] + x[below[below.length - 1]]) / 2
      : TREE.left + ((--end + 0.5) / ends) * (TREE.right - TREE.left);
  }
  const yOf = (level: number) => TREE.top + (level / n) * (TREE.foot - TREE.top);
  const half = (value: number) => Math.round(value * 2) / 2;
  const seen = new Set<string>();
  const lines: Tree["lines"] = [];
  all.forEach((queens, at) => {
    const level = queens.length;
    if (!level) return;
    const d = `M${half(x[up[at]])} ${yOf(level - 1).toFixed(1)}L${half(x[at])} ${yOf(level).toFixed(1)}`;
    if (!seen.has(d)) lines.push({ at, d });
    seen.add(d);
  });
  return {
    lines,
    solved: all.flatMap((queens, at) => (queens.length === n ? [{ at, x: x[at] }] : [])),
    place: new Map(all.map((queens, at) => [queens.join(), [x[at], yOf(queens.length)]])),
  };
}

export function TreeView({ n, queens, seen }: { n: number; queens: Queens; seen: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { lines, solved, place } = useMemo(() => treeOf(n), [n]);
  const whole = useMemo(() => lines.map(({ d }) => d).join(""), [lines]);
  const come = useMemo(
    () =>
      lines
        .filter(({ at }) => at < seen)
        .map(({ d }) => d)
        .join(""),
    [lines, seen],
  );
  const path = Array.from({ length: queens.length + 1 }, (_, k) => place.get(queens.slice(0, k).join())!);
  const [hereX, hereY] = path[path.length - 1];
  const yOf = (level: number) => TREE.top + (level / n) * (TREE.foot - TREE.top);
  return (
    <svg
      viewBox={`0 0 ${TREE.width} ${TREE.height}`}
      role="img"
      aria-label={t("experiments.queens.view_tree")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: n }, (_, r) => (
        <text key={r} x={TREE.left - 12} y={yOf(r + 1) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {r + 1}
        </text>
      ))}
      <g fill="none" strokeLinejoin="round">
        <path d={whole} stroke="currentColor" strokeWidth={0.8} opacity={0.4} />
        <path d={come} stroke={hue(SEEN_HUE)} strokeWidth={1.1} />
      </g>
      {solved.map(({ at, x }) => (
        <circle
          key={at}
          cx={x}
          cy={TREE.foot}
          r={at < seen ? 3.4 : 2}
          fill={at < seen ? hue(SOLVED_HUE) : "currentColor"}
        />
      ))}
      <polyline
        points={path.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <circle cx={hereX} cy={hereY} r={4.5} fill="var(--text-primary)" stroke="var(--bg-surface)" strokeWidth={1.2} />
    </svg>
  );
}

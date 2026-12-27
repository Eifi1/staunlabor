/**
 * The drawings of the opponent who never loses (`experiments.tictactoe`): `BoardView`, the nine squares, with what the one to
 * move can make of each written on it when asked; `ChancesChart`, how a visitor who only guesses fares the more the page draws
 * its moves by lot; and `TreeView`, three empty squares and every game that is left, two branches cut.
 *
 * Apart from `tictactoe-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the game. Every
 * number drawn is the port's (`simulate/tictactoe.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { after, empty, LINES, SQUARES, value, winner, type Chances } from "./simulate/tictactoe";
import { STAGE, VIEW_FRAME } from "./stage";

const CROSS_HUE = 2;
const NOUGHT_HUE = 3;
const WIN_HUE = 0;
const LOSS_HUE = 4;

/** What the one to move can make of an empty square: its value, and the games that are left behind it. */
export interface Thought {
  value: number;
  games: number;
}

/** A value as it is written on a square: a win with its plus. */
function signed(worth: number, locale: string): string {
  return `${worth > 0 ? "+" : ""}${formatNumber(worth, 0, locale)}`;
}

/** A cross or a nought in a square of the side `size` whose corner is at (x, y). */
function MarkShape({ mark, x, y, size }: { mark: string; x: number; y: number; size: number }) {
  const hue = useChartHue();
  const inset = size * 0.25;
  const [left, right, top, bottom] = [x + inset, x + size - inset, y + inset, y + size - inset];
  if (mark === "x") {
    return (
      <path
        d={`M${left},${top}L${right},${bottom}M${right},${top}L${left},${bottom}`}
        stroke={hue(CROSS_HUE)}
        strokeWidth={size * 0.09}
        strokeLinecap="round"
      />
    );
  }
  if (mark !== "o") return null;
  return (
    <circle
      cx={x + size / 2}
      cy={y + size / 2}
      r={size * 0.27}
      fill="none"
      stroke={hue(NOUGHT_HUE)}
      strokeWidth={size * 0.09}
    />
  );
}

/** The two lines across and the two down. */
function Grid({ x, y, cell, thick }: { x: number; y: number; cell: number; thick: number }) {
  const side = 3 * cell;
  const lines = [1, 2].map((k) => `M${x + k * cell},${y}V${y + side}M${x},${y + k * cell}H${x + side}`);
  return <path d={lines.join("")} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={thick} />;
}

/** The line that won, drawn through its three squares. */
function WonLine({ board, x, y, cell }: { board: string; x: number; y: number; cell: number }) {
  if (winner(board) === null) return null;
  const line = LINES.find(([a, b, c]) => board[a] !== "." && board[a] === board[b] && board[b] === board[c]);
  if (!line) return null;
  const at = (k: number) => [x + ((k % 3) + 0.5) * cell, y + (Math.floor(k / 3) + 0.5) * cell];
  const [x1, y1] = at(line[0]);
  const [x2, y2] = at(line[2]);
  // Beyond the outer squares' middles, so the line is seen past the marks.
  const over = 0.18;
  return (
    <line
      x1={x1 - (x2 - x1) * over}
      y1={y1 - (y2 - y1) * over}
      x2={x2 + (x2 - x1) * over}
      y2={y2 + (y2 - y1) * over}
      stroke="var(--text-primary)"
      strokeWidth={cell * 0.05}
      strokeLinecap="round"
    />
  );
}

/** The board in its own units. */
const BOARD = { size: 330, edge: 15, cell: 100 };

interface BoardProps {
  board: string;
  label: string;
  /** What the one to move can make of each empty square, by its number from 0; none: nothing is written. */
  thoughts: ReadonlyMap<number, Thought> | null;
  /** The square the page is about to mark. */
  chosen?: number | null;
  /** The reader marks a square; none: not the reader's turn. */
  onMark?: (square: number) => void;
}

/** The nine squares. With `onMark` a tap, Enter or the space bar marks an empty one. */
export function BoardView({ board, label, thoughts, chosen = null, onMark }: BoardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [focused, setFocused] = useState<number | null>(null);
  const { size, edge, cell } = BOARD;

  const nameOf = (square: number) => {
    const n = String(square + 1);
    const thought = thoughts?.get(square);
    if (thought) return t("experiments.tictactoe.scene.worth", { n, value: signed(thought.value, locale) });
    const kind = board[square] === "x" ? "cross" : board[square] === "o" ? "nought" : "empty";
    return t(`experiments.tictactoe.scene.${kind}`, { n });
  };
  const hands = (square: number) =>
    onMark &&
    board[square] === "." && {
      role: "button",
      tabIndex: 0,
      className: "cursor-pointer outline-none",
      onClick: () => onMark(square),
      onFocus: () => setFocused(square),
      onBlur: () => setFocused(null),
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        onMark(square);
      },
    };

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="group"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {Array.from({ length: SQUARES }, (_, square) => {
        const x = edge + (square % 3) * cell;
        const y = edge + Math.floor(square / 3) * cell;
        const thought = thoughts?.get(square);
        return (
          <g key={square} role="img" aria-label={nameOf(square)} {...hands(square)}>
            <rect x={x} y={y} width={cell} height={cell} fill="transparent" />
            {thought && thought.value !== 0 && (
              <rect
                x={x + 3}
                y={y + 3}
                width={cell - 6}
                height={cell - 6}
                rx={6}
                fill={hue(thought.value > 0 ? WIN_HUE : LOSS_HUE)}
                fillOpacity={0.2}
              />
            )}
            {(square === chosen || (onMark && board[square] === "." && square === focused)) && (
              <rect
                x={x + 5}
                y={y + 5}
                width={cell - 10}
                height={cell - 10}
                rx={6}
                fill="none"
                stroke="var(--text-primary)"
                strokeWidth={square === chosen ? 3.5 : 1.5}
                strokeDasharray={square === chosen ? undefined : "5 4"}
              />
            )}
            {board[square] === "." && (
              <text x={x + 12} y={y + 23} fontSize={13} className="fill-current">
                {square + 1}
              </text>
            )}
            {thought && (
              <g textAnchor="middle" fill="var(--text-primary)">
                <text x={x + cell / 2} y={y + 60} fontSize={30} fontWeight={700}>
                  {signed(thought.value, locale)}
                </text>
                <text x={x + cell / 2} y={y + 82} fontSize={14}>
                  {formatNumber(thought.games, 0, locale)}
                </text>
              </g>
            )}
            <MarkShape mark={board[square]} x={x} y={y} size={cell} />
          </g>
        );
      })}
      <Grid x={edge} y={edge} cell={cell} thick={2.5} />
      <WonLine board={board} x={edge} y={edge} cell={cell} />
    </svg>
  );
}

/** The chart in its own units: the share of moves by lot along, the chances up, three lines of legend over it. */
const CHART = { width: 330, height: 250, left: 42, right: 316, top: 66, base: 212 };
const TICKS = [0, 25, 50, 75, 100];

/** How a visitor who only guesses fares, over the share of the page's moves that are drawn by lot. */
export function ChancesChart({ rows, share }: { rows: readonly Chances[]; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tictactoe.chart.${key}`);
  const across = (part: number) => CHART.left + part * (CHART.right - CHART.left);
  const up = (part: number) => CHART.base - part * (CHART.base - CHART.top);
  const lines = [
    { key: "wins", colour: hue(WIN_HUE), dash: undefined },
    { key: "draws", colour: "var(--text-primary)", dash: "2 4" },
    { key: "losses", colour: hue(LOSS_HUE), dash: "8 4" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tictactoe.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {TICKS.map((percent) => (
          <g key={percent}>
            <text x={across(percent / 100)} y={CHART.base + 15} textAnchor="middle">
              {percent}
            </text>
            <text x={CHART.left - 6} y={up(percent / 100) + 4} textAnchor="end">
              {formatNumber(percent, 0, locale)}
            </text>
          </g>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 31} textAnchor="middle">
          {c("share")}
        </text>
        <text transform={`translate(12,${(CHART.top + CHART.base) / 2}) rotate(-90)`} textAnchor="middle">
          {c("chance")}
        </text>
      </g>
      <line
        x1={across(share)}
        y1={CHART.top - 4}
        x2={across(share)}
        y2={CHART.base}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {lines.map(({ key, colour, dash }, i) => (
        <g key={key}>
          <polyline
            points={rows.map((row, k) => `${across(k / (rows.length - 1))},${up(row[i])}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2.2}
            strokeDasharray={dash}
          />
          <line
            x1={CHART.left}
            y1={13 + 15 * i}
            x2={CHART.left + 26}
            y2={13 + 15 * i}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          <text x={CHART.left + 33} y={17 + 15 * i} fontSize={11} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's board: the noughts have two in the top row, the cross moves, three squares are empty. */
const THREE_LEFT = "o.o.x.xox";
const TREE = {
  width: 360,
  height: 272,
  rows: [
    { y: 8, side: 60 },
    { y: 104, side: 51 },
    { y: 200, side: 45 },
  ],
};

interface Branch {
  board: string;
  worth: number;
  replies: { board: string; worth: number; cut: boolean }[];
}

/** The cross's three moves and the nought's answers, read from left to right: an answer is cut once one before it has made the
 *  move no better for the cross than one already looked at. */
function branches(): Branch[] {
  let sure = -Infinity;
  return empty(THREE_LEFT).map((square) => {
    const board = after(THREE_LEFT, square);
    let least = Infinity;
    const replies = empty(board).map((answer) => {
      const cut = least <= sure;
      const next = after(board, answer);
      const worth = value(next);
      if (!cut) least = Math.min(least, worth);
      return { board: next, worth, cut };
    });
    sure = Math.max(sure, least);
    return { board, worth: value(board), replies };
  });
}

const BRANCHES = branches();

/** A small board, its top edge's middle at (x, y). */
function SmallBoard({ board, x, y, side }: { board: string; x: number; y: number; side: number }) {
  const left = x - side / 2;
  const cell = side / 3;
  return (
    <g>
      <rect x={left} y={y} width={side} height={side} rx={3} fill="var(--bg-surface)" stroke="currentColor" />
      <Grid x={left} y={y} cell={cell} thick={1} />
      {Array.from({ length: SQUARES }, (_, k) => (
        <MarkShape key={k} mark={board[k]} x={left + (k % 3) * cell} y={y + Math.floor(k / 3) * cell} size={cell} />
      ))}
      <WonLine board={board} x={left} y={y} cell={cell} />
    </g>
  );
}

/** Three empty squares, the cross to move: every game that is left, the values carried up, two branches cut. */
export function TreeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [root, moves, answers] = TREE.rows;
  const middle = TREE.width / 2;
  const colourOf = (worth: number) => (worth < 0 ? hue(LOSS_HUE) : "var(--text-primary)");
  return (
    <svg
      viewBox={`0 0 ${TREE.width} ${TREE.height}`}
      role="img"
      aria-label={t("experiments.tictactoe.view_tree")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {BRANCHES.map(({ board, worth, replies }, i) => {
        const x = 60 + 120 * i;
        const taken = worth === value(THREE_LEFT);
        return (
          <g key={board}>
            <line
              x1={middle}
              y1={root.y + root.side}
              x2={x}
              y2={moves.y}
              stroke={taken ? "var(--text-primary)" : "currentColor"}
              strokeWidth={taken ? 3 : 1.2}
            />
            {replies.map((reply, k) => {
              const at = x - 30 + 60 * k;
              return (
                <g key={reply.board} data-testid={reply.cut ? "cut" : "met"}>
                  <line
                    x1={x}
                    y1={moves.y + moves.side}
                    x2={at}
                    y2={answers.y}
                    stroke="currentColor"
                    strokeWidth={1.2}
                    strokeDasharray={reply.cut ? "4 4" : undefined}
                  />
                  <g opacity={reply.cut ? 0.35 : 1}>
                    <SmallBoard board={reply.board} x={at} y={answers.y} side={answers.side} />
                  </g>
                  <text
                    x={at}
                    y={answers.y + answers.side + 18}
                    fontSize={15}
                    fontWeight={700}
                    textAnchor="middle"
                    fill={reply.cut ? "currentColor" : colourOf(reply.worth)}
                  >
                    {reply.cut ? "?" : signed(reply.worth, locale)}
                  </text>
                </g>
              );
            })}
            <SmallBoard board={board} x={x} y={moves.y} side={moves.side} />
            <text
              x={x + moves.side / 2 + 6}
              y={moves.y + moves.side / 2 + 5}
              fontSize={15}
              fontWeight={700}
              fill={colourOf(worth)}
            >
              {signed(worth, locale)}
            </text>
          </g>
        );
      })}
      <SmallBoard board={THREE_LEFT} x={middle} y={root.y} side={root.side} />
      <text x={middle + root.side / 2 + 8} y={root.y + 24} fontSize={16} fontWeight={700} fill="var(--text-primary)">
        {signed(value(THREE_LEFT), locale)}
      </text>
    </svg>
  );
}

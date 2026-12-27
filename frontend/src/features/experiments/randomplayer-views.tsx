/**
 * The drawings of the computer that plays by dice (`experiments.randomplayer`): `GridView`, the grid with its stones, over every
 * open column the share of its games that were won, under it how many there were; and `RightChart`, how often a search takes the
 * right column in the trap, over the games it may play.
 *
 * Apart from `randomplayer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the game. Every number
 * drawn is the port's (`simulate/randomplayer.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BUDGETS,
  COLUMNS,
  gameOf,
  RIGHT,
  ROWS,
  TRAP,
  WAYS,
  type Column,
  type Side,
  type Way,
} from "./simulate/randomplayer";
import { STAGE, VIEW_FRAME } from "./stage";

const FIRST_HUE = 2;
const SECOND_HUE = 3;
const BAR_HUE = 0;
const WAY_HUES: Record<Way, number> = { even: 4, tree: 0 };

/** The grid in its own units: the shares' words, their bars, the squares, the columns' numbers and their games. */
const GRID = {
  width: 350,
  height: 376,
  edge: 14,
  cell: 46,
  words: 16,
  bar: 24,
  bars: 36,
  top: 68,
  numbers: 357,
  games: 371,
};
const middle = (column: number) => GRID.edge + (column - 0.5) * GRID.cell;
const height = (row: number) => GRID.top + (ROWS - row - 0.5) * GRID.cell;

/** A stone: the first player's a full disc, the second's a ring, so they differ without their colours too. */
function Stone({ side, x, y, faint = false }: { side: Side; x: number; y: number; faint?: boolean }) {
  const hue = useChartHue();
  const full = side === "first";
  return (
    <circle
      cx={x}
      cy={y}
      r={full ? 18 : 14}
      fill={full ? hue(FIRST_HUE) : "none"}
      stroke={full ? "none" : hue(SECOND_HUE)}
      strokeWidth={8}
      opacity={faint ? 0.3 : 1}
    />
  );
}

/** What the games by lot say about a column: the share won, as words and as a bar, and how many there were. */
function Shares({ says }: { says: Column }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { column, games, share } = says;
  const x = middle(column);
  return (
    <g textAnchor="middle" fontSize={12} fill="var(--text-primary)">
      {share !== null && (
        <>
          <text x={x} y={GRID.words}>
            {formatNumber(100 * share, 0, locale)} %
          </text>
          <rect x={x - 11} y={GRID.bar} width={22} height={GRID.bars} fill="var(--bg-surface)" stroke="currentColor" />
          <rect
            data-testid="share"
            x={x - 11}
            y={GRID.bar + (1 - share) * GRID.bars}
            width={22}
            height={share * GRID.bars}
            fill={hue(BAR_HUE)}
          />
        </>
      )}
      {games > 0 && (
        <text x={x} y={GRID.games}>
          {formatNumber(games, 0, locale)}
        </text>
      )}
    </g>
  );
}

/** A game by lot, on from the stones that lie: faint, each with the number of its move. */
function Ghosts({ moves, sample }: { moves: string; sample: string }) {
  if (sample === "") return null;
  const ghosts = gameOf(moves + sample).stones.slice(moves.length);
  return (
    <g data-testid="ghosts">
      {ghosts.map(({ column, row, side }, n) => (
        <g key={n}>
          <Stone side={side} x={middle(column)} y={height(row)} faint />
          <text
            x={middle(column)}
            y={height(row) + 4}
            fontSize={12}
            fontWeight={700}
            textAnchor="middle"
            fill="var(--text-primary)"
          >
            {n + 1}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The line that won, through its squares' middles. */
function WonLine({ line }: { line: readonly { column: number; row: number }[] }) {
  if (line.length === 0) return null;
  const from = line[0];
  const to = line[line.length - 1];
  return (
    <line
      data-testid="won"
      x1={middle(from.column)}
      y1={height(from.row)}
      x2={middle(to.column)}
      y2={height(to.row)}
      stroke="var(--text-primary)"
      strokeWidth={4}
      strokeLinecap="round"
    />
  );
}

interface GridProps {
  moves: string;
  label: string;
  /** What the games by lot say about the open columns; none: nothing is written. */
  says?: readonly Column[] | null;
  /** The column that is about to be taken. */
  chosen?: number | null;
  /** A game by lot to show, on from the stones. */
  sample?: string;
  /** The reader drops a stone; none: not the reader's turn. */
  onDrop?: (column: number) => void;
}

/** The grid. With `onDrop` a tap, Enter or the space bar drops a stone into an open column. */
export function GridView({ moves, label, says = null, chosen = null, sample = "", onDrop }: GridProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [focused, setFocused] = useState<number | null>(null);
  const game = gameOf(moves);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.randomplayer.scene.${key}`, o);

  const nameOf = (column: number) => {
    const stones = game.stones.filter((stone) => stone.column === column).map(({ side }) => s(side));
    const name = s("column", { n: String(column), stones: stones.join(", ") || s("empty") });
    const share = says?.find((one) => one.column === column)?.share ?? null;
    return share === null ? name : `${name}; ${s("share", { share: formatNumber(100 * share, 0, locale) })}`;
  };
  const hands = (column: number) =>
    onDrop &&
    game.open.includes(column) && {
      role: "button",
      tabIndex: 0,
      className: "cursor-pointer outline-none",
      onClick: () => onDrop(column),
      onFocus: () => setFocused(column),
      onBlur: () => setFocused(null),
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        onDrop(column);
      },
    };

  return (
    <svg
      viewBox={`0 0 ${GRID.width} ${GRID.height}`}
      role="group"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {Array.from({ length: COLUMNS }, (_, k) => {
        const column = k + 1;
        const x = GRID.edge + k * GRID.cell;
        const tall = ROWS * GRID.cell;
        const taken = column === chosen;
        const seen = taken || (onDrop && column === focused && game.open.includes(column));
        return (
          <g key={column} role="img" aria-label={nameOf(column)} {...hands(column)}>
            <rect x={x} y={0} width={GRID.cell} height={GRID.height} fill="transparent" />
            <rect x={x} y={GRID.top} width={GRID.cell} height={tall} fill="var(--bg-surface)" />
            {Array.from({ length: ROWS }, (_unused, row) => (
              <circle
                key={row}
                cx={middle(column)}
                cy={height(row)}
                r={19}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.35}
              />
            ))}
            {game.stones
              .filter((stone) => stone.column === column)
              .map(({ row, side }) => (
                <Stone key={row} side={side} x={middle(column)} y={height(row)} />
              ))}
            <text
              x={middle(column)}
              y={GRID.numbers}
              fontSize={12}
              fontWeight={700}
              textAnchor="middle"
              className="fill-current"
            >
              {column}
            </text>
            {seen && (
              <rect
                data-testid={taken ? "chosen" : undefined}
                x={x + 2}
                y={GRID.top + 2}
                width={GRID.cell - 4}
                height={tall - 4}
                rx={8}
                fill="none"
                stroke="var(--text-primary)"
                strokeWidth={taken ? 3.5 : 1.5}
                strokeDasharray={taken ? undefined : "5 4"}
              />
            )}
          </g>
        );
      })}
      <g pointerEvents="none">
        {says?.map((one) => (
          <Shares key={one.column} says={one} />
        ))}
        <Ghosts moves={moves} sample={sample} />
        <WonLine line={game.line} />
      </g>
    </svg>
  );
}

/** The trap with the shares endless even games would tend to. */
export function TrapView({ says }: { says: readonly Column[] }) {
  const { t } = useTranslation();
  return <GridView moves={TRAP} says={says} label={t("experiments.randomplayer.view_trap")} />;
}

/** The chart in its own units: the games along, ten times as many a step, the right choices of a hundred up, the legend over it. */
const CHART = { width: 330, height: 252, left: 42, right: 312, top: 52, base: 208 };
const TICKS = [0, 25, 50, 75, 100];

/** How often a hundred searches took the right column in the trap, over the games each had. */
export function RightChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.randomplayer.chart.${key}`);
  const [least, most] = [BUDGETS[0], BUDGETS[BUDGETS.length - 1]];
  const across = (games: number) =>
    CHART.left + (Math.log(games / least) / Math.log(most / least)) * (CHART.right - CHART.left);
  const up = (count: number) => CHART.base - (count / 100) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.randomplayer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {TICKS.map((count) => (
          <text key={count} x={CHART.left - 6} y={up(count) + 4} textAnchor="end">
            {formatNumber(count, 0, locale)}
          </text>
        ))}
        {BUDGETS.map((games) => (
          <text key={games} x={across(games)} y={CHART.base + 17} textAnchor="middle">
            {formatNumber(games, 0, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 35} textAnchor="middle">
          {c("games")}
        </text>
        <text transform={`translate(12,${(CHART.top + CHART.base) / 2}) rotate(-90)`} textAnchor="middle">
          {c("right")}
        </text>
      </g>
      {WAYS.map((way, i) => {
        const dash = way === "even" ? "7 4" : undefined;
        const spots = BUDGETS.map((games, k) => [across(games), up(RIGHT[way][k])] as const);
        return (
          <g key={way} stroke={hue(WAY_HUES[way])}>
            <polyline points={spots.join(" ")} fill="none" strokeWidth={2.2} strokeDasharray={dash} />
            {spots.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r={3.5} fill={hue(WAY_HUES[way])} stroke="none" />
            ))}
            <line
              x1={CHART.left}
              x2={CHART.left + 26}
              y1={14 + 16 * i}
              y2={14 + 16 * i}
              strokeWidth={2.5}
              strokeDasharray={dash}
            />
            <text x={CHART.left + 33} y={18 + 16 * i} fontSize={11} stroke="none" className="fill-current">
              {c(way)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * The drawings of the Sudoku that a search fills in: `BoardView` (the square with its clues, what the search has set, where it guessed and
 * where it is stuck), `TrailView` (how full the square was after each of the last steps) and `WaysView` (how many digits the three ways need).
 *
 * Apart from `sudoku-page.tsx`, which holds the state and the play, for the size limits. Every number drawn is the port's
 * (`simulate/sudoku.ts`).
 */

import { useEffect, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CELLS,
  LEAP,
  leap,
  newSearch,
  PEERS,
  PUZZLES,
  TRAIL,
  UNITS,
  WAYS,
  type Puzzle,
  type Search,
  type Way,
} from "./simulate/sudoku";
import { STAGE, VIEW_FRAME } from "./stage";

const FOUND_HUE = 0;
const GUESS_HUE = 1;

const BOARD = { cell: 36, edge: 8, size: 340 } as const;
const leftOf = (cell: number) => BOARD.edge + (cell % 9) * BOARD.cell;
const topOf = (cell: number) => BOARD.edge + Math.floor(cell / 9) * BOARD.cell;

/** The frame around a whole row, column or box. */
function frameOf(unit: number) {
  const cells = UNITS[unit];
  const [first, last] = [cells[0], cells[cells.length - 1]];
  return {
    x: leftOf(first),
    y: topOf(first),
    width: leftOf(last) - leftOf(first) + BOARD.cell,
    height: topOf(last) - topOf(first) + BOARD.cell,
  };
}

/** What lies behind a cell's digit: the last step, the chosen cell and the twenty it sees. */
function Ground({ cell, search, chosen }: { cell: number; search: Search | null; chosen: number }) {
  const hue = useChartHue();
  const box = { x: leftOf(cell), y: topOf(cell), width: BOARD.cell, height: BOARD.cell };
  const last = search?.event;
  const now = last?.cell === cell && last.kind !== "stuck";
  return (
    <>
      <rect {...box} fill="var(--bg-surface)" />
      {chosen >= 0 && PEERS[chosen].includes(cell) && <rect {...box} fill="currentColor" opacity={0.16} />}
      {now && <rect {...box} fill={hue(FOUND_HUE)} opacity={0.22} />}
    </>
  );
}

export function BoardView({
  clues,
  search,
  chosen = -1,
  marks = true,
  onChoose,
  onType,
}: {
  clues: readonly number[];
  search: Search | null;
  /** The cell the reader has chosen, or -1. */
  chosen?: number;
  /** Whether a dead end is marked red: not while many come in a second, or it would flash. */
  marks?: boolean;
  onChoose?: (cell: number) => void;
  /** A digit typed into a cell, 0 to empty it. */
  onType?: (cell: number, digit: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const grid = search?.grid ?? clues;
  const guessed = new Set(search?.frames.filter((frame) => frame.choice).map((frame) => frame.cell));
  const last = search?.event;
  const stuck = marks && last?.kind === "stuck" ? last : null;
  const press = (cell: number) => (e: KeyboardEvent) => {
    const typed = /^[1-9]$/.test(e.key) ? Number(e.key) : -1;
    if (typed > 0 || e.key === "Backspace" || e.key === "Delete") onType?.(cell, Math.max(typed, 0));
    else if (e.key === "Enter" || e.key === " ") onChoose?.(cell);
    else return;
    e.preventDefault();
  };
  const name = (cell: number) => {
    const at = { row: String(Math.floor(cell / 9) + 1), column: String((cell % 9) + 1) };
    if (!grid[cell]) return t("experiments.sudoku.cell.empty", at);
    return t(`experiments.sudoku.cell.${clues[cell] ? "clue" : "found"}`, { ...at, digit: String(grid[cell]) });
  };
  return (
    <svg
      viewBox={`0 0 ${BOARD.size} ${BOARD.size}`}
      role={onChoose ? "group" : "img"}
      aria-label={t("experiments.sudoku.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {grid.map((digit, cell) => (
        <g key={cell}>
          <Ground cell={cell} search={search} chosen={chosen} />
          {guessed.has(cell) && (
            <rect
              x={leftOf(cell) + 4}
              y={topOf(cell) + 4}
              width={BOARD.cell - 8}
              height={BOARD.cell - 8}
              rx={5}
              fill="none"
              stroke={hue(GUESS_HUE)}
              strokeWidth={2}
            />
          )}
          {digit > 0 && (
            <text
              x={leftOf(cell) + BOARD.cell / 2}
              y={topOf(cell) + BOARD.cell / 2 + 7}
              fontSize={20}
              textAnchor="middle"
              fontWeight={clues[cell] ? 800 : 500}
              fill={clues[cell] ? "var(--text-primary)" : hue(FOUND_HUE)}
            >
              {digit}
            </text>
          )}
        </g>
      ))}
      <g stroke="currentColor" pointerEvents="none">
        {Array.from({ length: 10 }, (_, k) => (
          <path
            key={k}
            d={`M${BOARD.edge + k * BOARD.cell} ${BOARD.edge}v${9 * BOARD.cell}M${BOARD.edge} ${BOARD.edge + k * BOARD.cell}h${9 * BOARD.cell}`}
            strokeWidth={k % 3 ? 0.7 : 2.4}
            strokeLinecap="square"
          />
        ))}
      </g>
      {stuck && (
        <rect
          {...(stuck.unit >= 0
            ? frameOf(stuck.unit)
            : { x: leftOf(stuck.cell), y: topOf(stuck.cell), width: BOARD.cell, height: BOARD.cell })}
          fill="none"
          strokeWidth={4}
          className="stroke-current text-danger"
          data-testid="dead-end"
        />
      )}
      {chosen >= 0 && (
        <rect
          x={leftOf(chosen) + 1}
          y={topOf(chosen) + 1}
          width={BOARD.cell - 2}
          height={BOARD.cell - 2}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth={2.4}
        />
      )}
      {onChoose &&
        grid.map((_, cell) => (
          <rect
            key={cell}
            x={leftOf(cell)}
            y={topOf(cell)}
            width={BOARD.cell}
            height={BOARD.cell}
            fill="transparent"
            role="button"
            tabIndex={0}
            aria-label={name(cell)}
            aria-pressed={cell === chosen}
            className="cursor-pointer outline-none focus-visible:stroke-primary focus-visible:[stroke-width:4]"
            onClick={() => onChoose(cell)}
            onKeyDown={press(cell)}
          />
        ))}
    </svg>
  );
}

const COURSE = { width: 480, height: 168, left: 40, right: 468, top: 16, foot: 126 } as const;

/** How many cells were filled after each of the last steps; the newest stands furthest right. */
export function TrailView({ trail, clues }: { trail: readonly number[]; clues: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, foot } = COURSE;
  const xOf = (step: number) => left + (step / (TRAIL - 1)) * (right - left);
  const yOf = (filled: number) => foot - ((filled - clues) / Math.max(1, CELLS - clues)) * (foot - top);
  const points = trail.map((filled, step) => `${xOf(step).toFixed(1)},${yOf(filled).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${COURSE.width} ${COURSE.height}`}
      role="img"
      aria-label={t("experiments.sudoku.view_trail")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[...new Set([clues, CELLS])].map((filled) => (
        <g key={filled}>
          <path d={`M${left} ${yOf(filled)}H${right}`} stroke="currentColor" opacity={0.5} />
          <text x={left - 7} y={yOf(filled) + 4.5} fontSize={13} textAnchor="end" className="fill-current">
            {filled}
          </text>
        </g>
      ))}
      <polyline points={points.join(" ")} fill="none" stroke={hue(FOUND_HUE)} strokeWidth={2} strokeLinejoin="round" />
      <circle
        cx={xOf(trail.length - 1)}
        cy={yOf(trail[trail.length - 1])}
        r={4.5}
        fill="var(--text-primary)"
        stroke="var(--bg-surface)"
        strokeWidth={1.2}
      />
      <text x={(left + right) / 2} y={foot + 28} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.sudoku.trail_axis")}
      </text>
    </svg>
  );
}

const NAMES = Object.keys(PUZZLES) as Puzzle[];
const BARS = { width: 480, left: 150, right: 390, group: 92, head: 18, row: 22, bar: 15, decades: 5 } as const;

interface Run {
  sets: number;
  solved: boolean;
}

/** Every puzzle of the page searched in every way, once the page stands: the longest takes a phone the better part of a second. */
function useRuns(): Record<Puzzle, Record<Way, Run>> | null {
  const [runs, setRuns] = useState<Record<Puzzle, Record<Way, Run>> | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      const run = (puzzle: Puzzle, way: Way): Run => {
        const { sets, found } = leap(newSearch({ clues: PUZZLES[puzzle], way }));
        return { sets, solved: found > 0 };
      };
      const ways = (puzzle: Puzzle) => WAYS.map((way) => [way, run(puzzle, way)]);
      setRuns(
        Object.fromEntries(NAMES.map((puzzle) => [puzzle, Object.fromEntries(ways(puzzle))])) as Record<
          Puzzle,
          Record<Way, Run>
        >,
      );
    }, 50);
    return () => clearTimeout(timer);
  }, []);
  return runs;
}

/** For each puzzle a bar for each way: how many digits it sets up to the solution, or that it was stopped before. */
export function WaysView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = useRuns();
  const widthOf = (sets: number) => (Math.log10(sets) / BARS.decades) * (BARS.right - BARS.left);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${NAMES.length * BARS.group + 6}`}
      role="img"
      aria-label={t("experiments.sudoku.view_ways")}
      aria-busy={runs === null}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {NAMES.map((puzzle, group) => (
        <g key={puzzle} transform={`translate(0 ${group * BARS.group})`}>
          <text x={12} y={BARS.head} fontSize={13.5} fontWeight={700} fill="var(--text-primary)">
            {t(`experiments.sudoku.puzzles.${puzzle}`)}
          </text>
          {WAYS.map((way, k) => {
            const y = BARS.head + 6 + k * BARS.row;
            const run = runs?.[puzzle][way];
            const count = run && formatNumber(run.solved ? run.sets : LEAP, 0, locale);
            return (
              <g key={way}>
                <text x={BARS.left - 8} y={y + 12.5} fontSize={13} textAnchor="end" className="fill-current">
                  {t(`experiments.sudoku.ways.${way}`)}
                </text>
                {run && (
                  <>
                    <rect
                      x={BARS.left}
                      y={y}
                      width={widthOf(run.sets)}
                      height={BARS.bar}
                      fill={run.solved ? hue(FOUND_HUE) : "currentColor"}
                      opacity={run.solved ? 1 : 0.45}
                    />
                    <text
                      x={BARS.left + widthOf(run.sets) + 6}
                      y={y + 12.5}
                      fontSize={13}
                      fontWeight={600}
                      fill="var(--text-primary)"
                    >
                      {run.solved ? count : `> ${count}`}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

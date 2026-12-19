/**
 * The drawings of the prisoner's dilemma's page: `GameStrip`, `TableView`, `WinsView`.
 *
 * Apart from `dilemma-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `dilemma-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/dilemma.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Move, Round, Strategy, Tournament } from "./simulate/dilemma";
import { STAGE, VIEW_FRAME } from "./stage";

/** The chart hues: green for a cooperation, red for a defection, and each strategy's own. */
const COOPERATE_HUE = 0;
const DEFECT_HUE = 4;
export const STRATEGY_HUE: Record<Strategy, number> = {
  allc: 0,
  alld: 4,
  tft: 2,
  gtft: 5,
  wsls: 1,
  grim: 6,
  random: 3,
};
/** The table's shading: blue, as strong as a round's points over the temptation. */
const TABLE_HUE = 2;

/** The strip in its own units: the names' column, a round's column, a row's height. */
const STRIP = { width: 400, left: 78, column: 20, square: 15, row: 34, top: 8 };
/** The rounds a strip shows: the last sixteen. */
const SHOWN_ROUNDS = 16;

function Square({ x, y, move, slip, hue }: { x: number; y: number; move: Move; slip: boolean; hue: string }) {
  const { t } = useTranslation();
  const s = STRIP.square;
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={3} fill={hue} />
      <text x={x + s / 2} y={y + s / 2 + 3.5} fontSize={10} textAnchor="middle" fill="#ffffff" fontWeight={600}>
        {t(`experiments.dilemma.short.${move}`)}
      </text>
      {slip && (
        <circle cx={x + s / 2} cy={y + s / 2} r={s / 2 + 3} fill="none" stroke="currentColor" strokeWidth={1.6} />
      )}
    </g>
  );
}

/**
 * Rounds side by side, the last sixteen: the first player's moves on top, the
 * other's under them, each a square green for a cooperation and red for a
 * defection with its letter, ringed where the move went wrong; under each the
 * round's points, and the rounds' numbers at the foot.
 */
export function GameStrip({
  rounds,
  names,
  label,
  empty,
}: {
  rounds: readonly Round[];
  names: readonly [string, string];
  label: string;
  empty?: string;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const first = Math.max(0, rounds.length - SHOWN_ROUNDS);
  const shown = rounds.slice(first);
  const height = STRIP.top + 2 * STRIP.row + 18;
  const rowY = (k: number) => STRIP.top + k * STRIP.row;
  const colour = (m: Move) => hue(m === "C" ? COOPERATE_HUE : DEFECT_HUE);
  return (
    <svg
      viewBox={`0 0 ${STRIP.width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {names.map((name, k) => (
        <text key={k} x={8} y={rowY(k) + 12} fontSize={11} className="fill-current">
          {name}
        </text>
      ))}
      {shown.length === 0 && empty && (
        <text x={STRIP.left} y={rowY(1) + 4} fontSize={11} className="fill-current">
          {empty}
        </text>
      )}
      {shown.map((r, i) => {
        const x = STRIP.left + i * STRIP.column;
        return (
          <g key={first + i}>
            <Square x={x} y={rowY(0)} move={r.mine} slip={r.meant !== r.mine} hue={colour(r.mine)} />
            <text x={x + STRIP.square / 2} y={rowY(0) + 26} fontSize={8} textAnchor="middle" className="fill-current">
              {formatNumber(r.my_points, 0, locale)}
            </text>
            <Square x={x} y={rowY(1)} move={r.theirs} slip={r.their_meant !== r.theirs} hue={colour(r.theirs)} />
            <text x={x + STRIP.square / 2} y={rowY(1) + 26} fontSize={8} textAnchor="middle" className="fill-current">
              {formatNumber(r.their_points, 0, locale)}
            </text>
            {(first + i + 1) % 4 === 0 && (
              <text x={x + STRIP.square / 2} y={height - 3} fontSize={8} textAnchor="middle" className="fill-current">
                {formatNumber(first + i + 1, 0, locale)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The table in its own units: the names' column, a cell, the header's height. */
const TABLE = { left: 44, cell: 38, top: 22, row: 26, tail: 84 };

/**
 * The round robin: what the row's strategy gets a round against the column's,
 * shaded as strong as the points; a small triangle where the row got more
 * than the column did against it, a match it won; at the right the row's mean
 * over all partners and its place.
 */
export function TableView({ tournament, codes, top }: { tournament: Tournament; codes: string[]; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { table, scores, ranks } = tournament;
  const k = codes.length;
  const width = TABLE.left + k * TABLE.cell + TABLE.tail;
  const height = TABLE.top + k * TABLE.row + 6;
  const x = (j: number) => TABLE.left + j * TABLE.cell;
  const y = (i: number) => TABLE.top + i * TABLE.row;
  const tail = x(k) + 6;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.dilemma.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      // A table, not a picture: on a phone it stays in the column, never docked
      // beside the stuck strip, where it shrank to a stamp.
      data-no-dock
    >
      {codes.map((code, j) => (
        <text key={code} x={x(j) + TABLE.cell / 2} y={14} fontSize={9} textAnchor="middle" className="fill-current">
          {code}
        </text>
      ))}
      <text x={tail + 16} y={14} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.dilemma.tour.mean")}
      </text>
      <text x={tail + 56} y={14} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.dilemma.tour.place")}
      </text>
      {codes.map((code, i) => (
        <g key={code}>
          <text x={6} y={y(i) + 16} fontSize={9} className="fill-current">
            {code}
          </text>
          {table[i].map((v, j) => (
            <g key={j}>
              <rect
                x={x(j) + 1}
                y={y(i) + 1}
                width={TABLE.cell - 2}
                height={TABLE.row - 2}
                rx={2}
                fill={hue(TABLE_HUE)}
                fillOpacity={0.08 + 0.5 * Math.min(1, v / top)}
              />
              <text x={x(j) + TABLE.cell / 2} y={y(i) + 16} fontSize={9} textAnchor="middle" className="fill-current">
                {formatNumber(v, 2, locale)}
              </text>
              {v > table[j][i] + 1e-12 && (
                <path d={`M${x(j) + TABLE.cell - 9},${y(i) + 8} h6 l-3,-5 Z`} className="fill-current" />
              )}
            </g>
          ))}
          <text x={tail + 16} y={y(i) + 16} fontSize={9} textAnchor="middle" fontWeight={600} className="fill-current">
            {formatNumber(scores[i], 2, locale)}
          </text>
          <text x={tail + 56} y={y(i) + 16} fontSize={9} textAnchor="middle" className="fill-current">
            {t("experiments.dilemma.tour.rank", { rank: formatNumber(ranks[i], 0, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The scatter in its own units. */
const WINS = { width: 320, height: 190, left: 40, right: 300, base: 160, top: 16 };

/**
 * Winning against scoring: each strategy of the page's round robin at the
 * matches it won (got more than its partner) and its mean a round, labelled by
 * its code; always defect at the right, tit for tat at the left, higher.
 */
export function WinsView({ tournament, codes }: { tournament: Tournament; codes: string[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { table, scores, names } = tournament;
  const k = names.length;
  const wins = names.map((_, i) => table[i].filter((v, j) => v > table[j][i] + 1e-12).length);
  const low = Math.floor(Math.min(...scores) * 4) / 4;
  const high = Math.ceil(Math.max(...scores) * 4) / 4;
  const px = (n: number) => WINS.left + (n / Math.max(1, k - 1)) * (WINS.right - WINS.left);
  const py = (s: number) => WINS.base - ((s - low) / Math.max(1e-9, high - low)) * (WINS.base - WINS.top);
  return (
    <svg
      viewBox={`0 0 ${WINS.width} ${WINS.height}`}
      role="img"
      aria-label={t("experiments.dilemma.view_wins")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={WINS.left} y1={WINS.base} x2={WINS.right} y2={WINS.base} stroke="currentColor" />
      <line x1={WINS.left} y1={WINS.top} x2={WINS.left} y2={WINS.base} stroke="currentColor" />
      {Array.from({ length: k }, (_, n) => (
        <text key={n} x={px(n)} y={WINS.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <text x={WINS.left - 4} y={WINS.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(high, 2, locale)}
      </text>
      <text x={WINS.left - 4} y={WINS.base} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(low, 2, locale)}
      </text>
      <text x={WINS.right} y={WINS.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.dilemma.trick.wins_axis")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.dilemma.trick.score_axis")}
      </text>
      {names.map((name, i) => {
        const [cx, cy] = [px(wins[i]), py(scores[i])];
        // Two strategies a few points apart at the same wins: the lower one's code under
        // its dot; at the right edge the code to the left of the dot.
        const crowded = names.some(
          (_, j) => j !== i && wins[j] === wins[i] && Math.abs(py(scores[j]) - cy) < 11 && scores[j] > scores[i],
        );
        const left = cx > WINS.right - 30;
        return (
          <g key={name}>
            <circle cx={cx} cy={cy} r={5} fill={hue(STRATEGY_HUE[name])} />
            <text
              x={cx + (left ? -8 : 8)}
              y={cy + (crowded ? 13 : 3)}
              fontSize={9}
              textAnchor={left ? "end" : "start"}
              className="fill-current"
            >
              {codes[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

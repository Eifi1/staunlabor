/**
 * The drawings of the trick behind the eight queens: `WaysView` (how many
 * boards four ways of looking go through) and `LevelsView` (row by row, how
 * many boards there are and how many of them are without a clash).
 *
 * Apart from `queens-board.tsx`, the board and the tree of the play, for the
 * size limits (Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/queens.ts`), for eight queens whatever the play shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { levels, placements } from "./simulate/queens";
import { STAGE, VIEW_FRAME } from "./stage";

const ALL_HUE = 0;
const SEEN_HUE = 1;
const N = 8;
const PER_ROW = levels(N);
const WAYS = (() => {
  const { anywhere, one_a_row, one_a_row_and_column } = placements(N);
  return [
    { key: "anywhere", count: anywhere },
    { key: "row", count: one_a_row },
    { key: "column", count: one_a_row_and_column },
    { key: "back", count: PER_ROW.reduce((sum, count) => sum + count, 0) },
  ] as const;
})();

const BARS = { width: 480, left: 12, right: 468, row: 52, top: 6, bar: 17, decades: 13 } as const;

/** A bar for each way of looking, ten times the boards one step longer, with the time at a board a second. */
export function WaysView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (count: number) => BARS.left + (Math.log10(count) / BARS.decades) * (BARS.right - BARS.left);
  const height = BARS.top + WAYS.length * BARS.row + 6;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${height}`}
      role="img"
      aria-label={t("experiments.queens.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {WAYS.map(({ key, count }, k) => {
        const y = BARS.top + k * BARS.row;
        return (
          <g key={key}>
            <text x={BARS.left} y={y + 16} fontSize={13} fontWeight={600} fill="var(--text-primary)">
              {t(`experiments.queens.ways.${key}`)}
            </text>
            <text x={BARS.right} y={y + 16} fontSize={13} textAnchor="end" className="fill-current">
              {t(`experiments.queens.ways.time_${key}`)}
            </text>
            <rect
              x={BARS.left}
              y={y + 23}
              width={xOf(count) - BARS.left}
              height={BARS.bar}
              fill={hue(key === "back" ? SEEN_HUE : ALL_HUE)}
            />
            {Array.from({ length: Math.floor(Math.log10(count)) }, (_, d) => (
              <path
                key={d}
                d={`M${xOf(10 ** (d + 1))} ${y + 23}v${BARS.bar}`}
                stroke="var(--bg-surface-2)"
                strokeWidth={1.4}
              />
            ))}
            <text x={xOf(count) + 6} y={y + 36.5} fontSize={13} fontWeight={600} fill="var(--text-primary)">
              {formatNumber(count, 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const ROWS = { width: 480, height: 238, left: 74, right: 472, top: 22, foot: 200, decades: 7.5 } as const;

/** For each row two bars: every board with a queen in each row so far, and those without a clash. */
export function LevelsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const slot = (ROWS.right - ROWS.left) / N;
  const yOf = (count: number) => ROWS.foot - (Math.log10(count) / ROWS.decades) * (ROWS.foot - ROWS.top);
  const bar = (x: number, count: number, fill: string, opacity = 1) => (
    <rect x={x} y={yOf(count)} width={slot * 0.38} height={ROWS.foot - yOf(count)} fill={fill} opacity={opacity} />
  );
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.queens.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 1e3, 1e6].map((count) => (
        <g key={count}>
          <path d={`M${ROWS.left} ${yOf(count)}H${ROWS.right}`} stroke="currentColor" opacity={count > 1 ? 0.35 : 1} />
          <text x={ROWS.left - 6} y={yOf(count) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(count, 0, locale)}
          </text>
        </g>
      ))}
      {PER_ROW.slice(1).map((count, k) => {
        const x = ROWS.left + k * slot;
        return (
          <g key={k}>
            {bar(x + slot * 0.1, N ** (k + 1), hue(ALL_HUE), 0.75)}
            {bar(x + slot * 0.52, count, hue(SEEN_HUE))}
            <text
              x={x + slot * 0.71}
              y={yOf(count) - 5}
              fontSize={12.5}
              fontWeight={600}
              textAnchor="middle"
              fill="var(--text-primary)"
              stroke="var(--bg-surface-2)"
              strokeWidth={3}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {count}
            </text>
            <text x={x + slot / 2} y={ROWS.foot + 16} fontSize={12.5} textAnchor="middle" className="fill-current">
              {k + 1}
            </text>
          </g>
        );
      })}
      <text
        x={(ROWS.left + ROWS.right) / 2}
        y={ROWS.height - 6}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.queens.levels_axis")}
      </text>
    </svg>
  );
}

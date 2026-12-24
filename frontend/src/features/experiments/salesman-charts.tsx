/**
 * The charts of the shortest round trip: `LengthsView` (the strings side by
 * side), `TriedView` (the lengths of the trips tried so far), `CrossingView`
 * (why the shortest never crosses itself) and `GrowthView` (how many trips and
 * how many additions, over the number of pins).
 *
 * Apart from `salesman-views.tsx`, the board itself, for the size limits
 * (Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/salesman.ts`); the crossing's four pins are the drawing's own.
 */

import { useTranslation } from "react-i18next";
import { superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEST_HUE, CROSS_HUE, STRING_HUE, TRIED_HUE, pathOf } from "./salesman-views";
import { BINS, steps, tours, type Search } from "./simulate/salesman";
import { STAGE, VIEW_FRAME } from "./stage";

/** One string of the comparison; `null` where there is none yet. */
export interface LengthRow {
  key: "yours" | "nearest" | "untangled" | "tried" | "shortest" | "bound";
  km: number | null;
}

const ROW_HUES: Record<LengthRow["key"], number> = {
  yours: STRING_HUE,
  nearest: CROSS_HUE,
  untangled: CROSS_HUE,
  tried: TRIED_HUE,
  shortest: BEST_HUE,
  bound: BEST_HUE,
};
const ROWS = { width: 440, row: 38, top: 8, left: 12, right: 372 } as const;

/** The strings as bars from nought, each with its name above and its length beside it. */
export function LengthsView({ rows }: { rows: readonly LengthRow[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const height = ROWS.top + rows.length * ROWS.row + 6;
  const most = Math.max(...rows.map((row) => row.km ?? 0));
  const least = rows[rows.length - 1].km ?? 0;
  const xOf = (km: number) => ROWS.left + (km / most) * (ROWS.right - ROWS.left);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${height}`}
      role="img"
      aria-label={t("experiments.salesman.view_lengths")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, km }, k) => {
        const y = ROWS.top + k * ROWS.row;
        return (
          <g key={key}>
            <text x={ROWS.left} y={y + 11} fontSize={11.5} fill="var(--text-primary)">
              {t(`experiments.salesman.lengths.${key}`)}
            </text>
            {km !== null && (
              <rect x={ROWS.left} y={y + 16} width={xOf(km) - ROWS.left} height={13} rx={2} fill={hue(ROW_HUES[key])} />
            )}
            <text x={(km === null ? ROWS.left : xOf(km)) + 5} y={y + 27} fontSize={11.5} className="fill-current">
              {km === null ? "—" : `${formatNumber(km, 0, locale)} km`}
            </text>
          </g>
        );
      })}
      <line
        x1={xOf(least)}
        y1={ROWS.top + 14}
        x2={xOf(least)}
        y2={height - 6}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
    </svg>
  );
}

const TRIED = { width: 440, height: 200, left: 14, right: 426, top: 30, foot: 162 } as const;

/** How many of the trips tried so far were how long; the shortest of the board, or the bound, dashed. */
export function TriedView({ search, mean, least }: { search: Search; mean: number; least: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = (2 * mean) / BINS;
  // From just short of the shortest to one and a half times the average; the few beyond are none.
  const from = Math.max(0, Math.floor(least / width) - 1);
  const to = Math.round(0.75 * BINS);
  const most = Math.max(1, ...search.bins);
  const slot = (TRIED.right - TRIED.left) / (to - from);
  const xOf = (km: number) => TRIED.left + (km / width - from) * slot;
  const say = (key: string, km: number) => t(`experiments.salesman.tried.${key}`, { km: formatNumber(km, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${TRIED.width} ${TRIED.height}`}
      role="img"
      aria-label={t("experiments.salesman.view_tried")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {search.bins.slice(from, to).map((count, k) => {
        // A bar with one trip in it is still seen beside one with ten thousand.
        const tall = count ? Math.max(1.5, (count / most) * (TRIED.foot - TRIED.top)) : 0;
        return (
          <rect
            key={k}
            x={TRIED.left + k * slot + 0.6}
            y={TRIED.foot - tall}
            width={slot - 1.2}
            height={tall}
            fill={hue(TRIED_HUE)}
          />
        );
      })}
      <line x1={TRIED.left} y1={TRIED.foot} x2={TRIED.right} y2={TRIED.foot} stroke="currentColor" />
      <g strokeWidth={1.6} strokeDasharray="4 3">
        <line x1={xOf(least)} y1={TRIED.top - 8} x2={xOf(least)} y2={TRIED.foot} stroke={hue(BEST_HUE)} />
        <line x1={xOf(mean)} y1={TRIED.top - 8} x2={xOf(mean)} y2={TRIED.foot} stroke="currentColor" />
      </g>
      <g fontSize={11}>
        <text x={xOf(least) - 2} y={TRIED.top - 14} fill={hue(BEST_HUE)} fontWeight={600}>
          {say("least", least)}
        </text>
        <text x={xOf(mean)} y={TRIED.foot + 15} textAnchor="middle" className="fill-current">
          {say("mean", mean)}
        </text>
        <text x={TRIED.right} y={TRIED.height - 7} textAnchor="end" className="fill-current">
          {t("experiments.salesman.tried.axis")}
        </text>
      </g>
    </svg>
  );
}

const CROSSED = { width: 440, height: 190 } as const;
const FOUR = [
  [30, 40],
  [170, 60],
  [150, 140],
  [45, 130],
] as const;

/** Four pins, the string crossed on the left and put right on the right. */
export function CrossingView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.salesman.crossing.${key}`);
  const panel = (shift: number, legs: readonly (readonly [number, number])[], colour: string, words: string) => (
    <g transform={`translate(${shift} 0)`}>
      {legs.map(([a, b]) => (
        <line
          key={a}
          x1={FOUR[a][0]}
          y1={FOUR[a][1]}
          x2={FOUR[b][0]}
          y2={FOUR[b][1]}
          stroke={colour}
          strokeWidth={2.8}
        />
      ))}
      {/* The rest of the trip, wherever it leads, is the same on both sides. */}
      <g fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="3 4">
        <path d={`M ${FOUR[0][0]} ${FOUR[0][1]} C -5 60 5 120 ${FOUR[3][0]} ${FOUR[3][1]}`} />
        <path d={`M ${FOUR[1][0]} ${FOUR[1][1]} C 205 80 195 130 ${FOUR[2][0]} ${FOUR[2][1]}`} />
      </g>
      {FOUR.map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={5} fill={colour} stroke="var(--bg-surface)" />
          <text x={x} y={k < 2 ? y - 10 : y + 19} fontSize={12} textAnchor="middle" fill="var(--text-primary)">
            {"ABCD"[k]}
          </text>
        </g>
      ))}
      <text x={100} y={CROSSED.height - 10} fontSize={11.5} textAnchor="middle" className="fill-current">
        {words}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${CROSSED.width} ${CROSSED.height}`}
      role="img"
      aria-label={t("experiments.salesman.view_crossing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panel(
        8,
        [
          [0, 2],
          [1, 3],
        ],
        hue(CROSS_HUE),
        s("before"),
      )}
      {panel(
        228,
        [
          [0, 1],
          [2, 3],
        ],
        hue(STRING_HUE),
        s("after"),
      )}
    </svg>
  );
}

const GROWTH = { width: 440, height: 270, left: 46, right: 424, top: 16, foot: 224, first: 4, last: 30, decades: 32 };
/** How many a computer tries in a second here, and what a second, a day, a year and the universe's age then make. */
export const A_SECOND = 1e6;
const YEAR_S = 365.25 * 86_400;
const SPANS = [
  ["second", 1],
  ["day", 86_400],
  ["year", YEAR_S],
  ["universe", 13.8e9 * YEAR_S],
] as const;

/** The trips and the exact method's additions over the pins, in powers of ten; the board's pins marked. */
export function GrowthView({ pins }: { pins: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const g = (key: string) => t(`experiments.salesman.growth.${key}`);
  const xOf = (n: number) =>
    GROWTH.left + ((n - GROWTH.first) / (GROWTH.last - GROWTH.first)) * (GROWTH.right - GROWTH.left);
  const yOf = (v: number) => GROWTH.foot - (Math.log10(v) / GROWTH.decades) * (GROWTH.foot - GROWTH.top);
  const all = Array.from({ length: GROWTH.last - GROWTH.first + 1 }, (_, k) => GROWTH.first + k);
  const curve = (of: (n: number) => number) => pathOf(all.map((n) => [xOf(n), yOf(of(n))]));
  return (
    <svg
      viewBox={`0 0 ${GROWTH.width} ${GROWTH.height}`}
      role="img"
      aria-label={t("experiments.salesman.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={GROWTH.left} y1={GROWTH.foot} x2={GROWTH.right} y2={GROWTH.foot} />
        <line x1={GROWTH.left} y1={GROWTH.top} x2={GROWTH.left} y2={GROWTH.foot} />
        {SPANS.map(([key, seconds]) => (
          <line
            key={key}
            x1={GROWTH.left}
            y1={yOf(A_SECOND * seconds)}
            x2={GROWTH.right}
            y2={yOf(A_SECOND * seconds)}
            strokeDasharray="4 4"
            strokeOpacity={0.6}
          />
        ))}
        {pins <= GROWTH.last && (
          <line x1={xOf(pins)} y1={GROWTH.top} x2={xOf(pins)} y2={GROWTH.foot} strokeOpacity={0.6} />
        )}
      </g>
      <g fontSize={10} className="fill-current">
        {[0, 10, 20, 30].map((power) => (
          <text key={power} x={GROWTH.left - 4} y={yOf(10 ** power) + 4} textAnchor="end">
            {power ? `10${superscriptNumber(power)}` : "1"}
          </text>
        ))}
        {[5, 10, 15, 20, 25, 30].map((n) => (
          <text key={n} x={xOf(n)} y={GROWTH.foot + 14} textAnchor="middle">
            {n}
          </text>
        ))}
        {SPANS.map(([key, seconds]) => (
          <text key={key} x={GROWTH.left + 5} y={yOf(A_SECOND * seconds) - 3}>
            {g(key)}
          </text>
        ))}
        <text x={GROWTH.right} y={GROWTH.height - 12} textAnchor="end">
          {g("axis")}
        </text>
      </g>
      <polyline points={curve(tours)} fill="none" stroke={hue(CROSS_HUE)} strokeWidth={2.4} />
      <polyline points={curve(steps)} fill="none" stroke={hue(BEST_HUE)} strokeWidth={2.4} />
      <g fontSize={11.5} fontWeight={600} textAnchor="end">
        <text x={xOf(26) - 6} y={yOf(tours(26)) - 4} fill={hue(CROSS_HUE)}>
          {g("tours")}
        </text>
        <text x={GROWTH.right} y={yOf(steps(30)) + 48} fill={hue(BEST_HUE)}>
          {g("steps")}
        </text>
      </g>
    </svg>
  );
}

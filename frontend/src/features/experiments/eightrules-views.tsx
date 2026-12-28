/**
 * The drawings of the page of the eight rules: `RuleButtons` (the eight cases, each a button that flips its answer),
 * `PatternView` (the rows, one below the other) and `SurplusChart` (the middle column against a tossed coin).
 *
 * Apart from `eightrules-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `eightrules-sections.tsx` the text below it. Every cell drawn is the port's (`simulate/eightrules.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COLUMN } from "./simulate/eightrules";
import { STAGE, VIEW_FRAME } from "./stage";

/** Black cells are black and white ones white in the dark appearance too, as the texts call them. */
const INK = "#1a1a1a";
const PAPER = "#ffffff";
const HUE = { middle: 0, coin: 1 } as const;

/** The eight cases, from three black cells down to three white ones. */
const CASES = [7, 6, 5, 4, 3, 2, 1, 0];

/** One case as a drawing: the cell and its two neighbours above, its answer below. */
function CaseView({ cells, below }: { cells: readonly number[]; below: number }) {
  return (
    <svg viewBox="0 0 50 34" aria-hidden className="mx-auto w-full max-w-14">
      {[...cells, below].map((cell, i) => (
        <rect
          key={i}
          x={i < 3 ? 1 + i * 16 : 17}
          y={i < 3 ? 1 : 17}
          width={16}
          height={16}
          fill={cell ? INK : PAPER}
          stroke="#808080"
        />
      ))}
    </svg>
  );
}

/** The eight small rules, each a button that turns its answer over; under each what it adds to the number. */
export function RuleButtons({ rule, onChange }: { rule: number; onChange: (rule: number) => void }) {
  const { t } = useTranslation();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.eightrules.rules.${key}`, o);
  const word = (cell: number) => w(cell ? "black" : "white");
  return (
    <div role="group" aria-label={w("title")} className="grid grid-cols-4 gap-2">
      {CASES.map((k) => {
        const cells = [(k >> 2) & 1, (k >> 1) & 1, k & 1];
        const below = (rule >> k) & 1;
        return (
          <button
            key={k}
            type="button"
            aria-label={w("case", {
              left: word(cells[0]),
              here: word(cells[1]),
              right: word(cells[2]),
              below: word(below),
            })}
            onClick={() => onChange(rule ^ (1 << k))}
            className="rounded-md border border-subtle bg-surface-2 px-1 py-2 text-center text-caption text-muted"
          >
            <CaseView cells={cells} below={below} />
            <span aria-hidden className={below ? "font-semibold text-primary" : ""}>
              {below ? `+${2 ** k}` : "0"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const PATTERN = { width: 340, height: 196, left: 4, top: 10, mark: 6 };

/** The rows from the start down, the first `shown` of them; two marks and a tint show the middle column. */
export function PatternView({ drawn, shown }: { drawn: readonly string[]; shown: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, left, top, mark } = PATTERN;
  const wide = 2 * drawn.length - 1;
  const cell = (width - 2 * left) / wide;
  const middle = width / 2;
  const end = top + drawn.length * cell;
  // Each row's black cells as runs, in whole cells.
  const paths = useMemo(
    () =>
      drawn.map((row, y) =>
        [...row.matchAll(/1+/g)].map((run) => `M${run.index} ${y}h${run[0].length}v1H${run.index}z`).join(""),
      ),
    [drawn],
  );
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.eightrules.view_pattern")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={width - 2 * left} height={end - top} fill={PAPER} />
      <rect x={middle - cell / 2} y={top} width={cell} height={end - top} fill={hue(HUE.middle)} fillOpacity={0.45} />
      <path
        d={paths.slice(0, shown).join("")}
        transform={`translate(${left} ${top}) scale(${cell})`}
        fill={INK}
        shapeRendering="crispEdges"
      />
      {[
        [top - 1, -mark],
        [end + 1, mark],
      ].map(([tip, away]) => (
        <path key={away} d={`M${middle} ${tip}l${-mark / 1.5} ${away}h${(2 * mark) / 1.5}z`} fill={hue(HUE.middle)} />
      ))}
    </svg>
  );
}

/** The chart of the surplus: as many cells across as the column has, up to `most` more black or white ones. */
const CHART = { width: 340, height: 212, left: 40, right: 328, top: 44, base: 176, most: 100 };
/** Where the cell `n` and a surplus stand, within the chart's own frame. */
const across = (n: number) => (n / COLUMN) * (CHART.right - CHART.left);
const down = (surplus: number) => ((CHART.most - surplus) / (2 * CHART.most)) * (CHART.base - CHART.top);

/** The middle column's surplus of black cells, cell by cell, over the band a tossed coin mostly keeps to. */
export function SurplusChart({ column }: { column: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, most } = CHART;
  const c = (key: string) => t(`experiments.eightrules.surplus.${key}`);
  const curve = useMemo(() => {
    let surplus = 0;
    const points = [...column].map((cell, i) => {
      surplus += cell === "1" ? 1 : -1;
      return `${across(i + 1).toFixed(1)},${down(surplus).toFixed(1)}`;
    });
    return [`0,${down(0)}`, ...points].join(" ");
  }, [column]);
  const along = Array.from({ length: 51 }, (_, i) => (i / 50) ** 2 * COLUMN);
  const band = [...along.map((n) => [n, 1]), ...along.reverse().map((n) => [n, -1])]
    .map(([n, side]) => `${across(n).toFixed(1)},${down(side * 2 * Math.sqrt(n)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eightrules.view_surplus")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} x2={24} y1={12} y2={12} stroke={hue(HUE.middle)} strokeWidth={2.4} />
      <text x={30} y={15.5} fontSize={10.5} className="fill-current">
        {c("column")}
      </text>
      <rect x={10} y={22} width={14} height={9} fill={hue(HUE.coin)} fillOpacity={0.3} />
      <text x={30} y={30.5} fontSize={10.5} className="fill-current">
        {c("coin")}
      </text>
      {/* A drawing of its own cuts off a curve that leaves the chart. */}
      <svg x={left} y={top} width={right - left} height={base - top} overflow="hidden">
        <polygon points={band} fill={hue(HUE.coin)} fillOpacity={0.3} />
        <line x1={0} x2={right - left} y1={down(0)} y2={down(0)} stroke="currentColor" strokeOpacity={0.5} />
        <polyline points={curve} fill="none" stroke={hue(HUE.middle)} strokeWidth={1.6} />
      </svg>
      <path d={`M${left} ${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      {[-most, 0, most].map((tick) => (
        <text
          key={tick}
          x={left - 5}
          y={top + down(tick) + 3.5}
          fontSize={10.5}
          textAnchor="end"
          className="fill-current"
        >
          {formatNumber(tick, 0, locale)}
        </text>
      ))}
      {[0, COLUMN / 2, COLUMN].map((tick) => (
        <text
          key={tick}
          x={left + across(tick)}
          y={base + 14}
          fontSize={10.5}
          textAnchor={tick === COLUMN ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(tick, 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={base + 29} fontSize={10.5} textAnchor="middle" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}

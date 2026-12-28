/**
 * The drawings of the page of the many tests: `StudyView`, `LotView`, `RiskChart`, and the colours' names (`useColourName`).
 *
 * Apart from `twentytests-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `twentytests-sections.tsx` the text below it. Every number drawn is the port's (`simulate/twentytests.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, LOT, TESTS, type Lot, type Study } from "./simulate/twentytests";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { strict: 0, hit: 2 } as const;

/** The sweets, the same in light and dark, each with its name's key; from the twenty-first on the colours come round again. */
const SWEETS = [
  ["red", "#dc2626"],
  ["orange", "#f97316"],
  ["yellow", "#facc15"],
  ["green", "#16a34a"],
  ["turquoise", "#14b8a6"],
  ["blue", "#2563eb"],
  ["purple", "#7e22ce"],
  ["pink", "#f472b6"],
  ["brown", "#78350f"],
  ["black", "#171717"],
  ["white", "#fafafa"],
  ["grey", "#9ca3af"],
  ["beige", "#e7d3b1"],
  ["gold", "#ca8a04"],
  ["silver", "#cbd5e1"],
  ["olive", "#65711f"],
  ["wine", "#7f1d1d"],
  ["sky", "#7dd3fc"],
  ["peach", "#fdba74"],
  ["mint", "#a7f3d0"],
] as const;

/** What a colour is called: by its name, or by its number once the names have run out. */
export function useColourName(): (index: number) => string {
  const { t } = useTranslation();
  return (index) =>
    index < SWEETS.length
      ? t(`experiments.twentytests.colours.${SWEETS[index][0]}`)
      : t("experiments.twentytests.play.number", { number: String(index + 1) });
}

/** The view, the colours' stretch in it, the height of naught, and a millisecond's. The engine's test holds ±40 ms to be enough. */
const VIEW = { width: 340, height: 240, left: 46, right: 332, zero: 118, ms: 2.28, most: 40 };
/** A sweet's size at the most and the least, a hit's at the least, and its ring's distance. */
const SIZE = { most: 6, least: 1.6, hit: 3.5, ring: 3 };

const yOf = (difference_ms: number) => VIEW.zero - difference_ms * VIEW.ms;

/** Chance's stretch between the lines, and the scale beside it. */
function Field({ line_ms }: { line_ms: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string) => t(`experiments.twentytests.view.${key}`);
  const marks = [VIEW.most, line_ms, 0, -line_ms, -VIEW.most];
  return (
    <g>
      <rect
        x={VIEW.left}
        y={yOf(line_ms)}
        width={VIEW.right - VIEW.left}
        height={2 * line_ms * VIEW.ms}
        fill="currentColor"
        fillOpacity={0.1}
      />
      {[line_ms, -line_ms].map((ms) => (
        <line
          key={ms}
          x1={VIEW.left}
          x2={VIEW.right}
          y1={yOf(ms)}
          y2={yOf(ms)}
          stroke="currentColor"
          strokeWidth={1.4}
          strokeDasharray="5 3"
        />
      ))}
      <line x1={VIEW.left} x2={VIEW.right} y1={VIEW.zero} y2={VIEW.zero} stroke="currentColor" />
      <g fontSize={10.5} className="fill-current">
        {marks.map((ms) => (
          <text key={ms} x={VIEW.left - 5} y={yOf(ms) + 4} textAnchor="end">
            {`${ms > 0 ? "+" : ""}${formatNumber(ms, Math.abs(ms) === line_ms ? 1 : 0, locale)}`}
          </text>
        ))}
        <text x={VIEW.left} y={11}>
          {v("faster")}
        </text>
        <text x={VIEW.left} y={VIEW.height - 6}>
          {v("slower")}
        </text>
      </g>
    </g>
  );
}

/** One colour: its sweet on a stick from naught; ringed if it is a hit, and then with its second test, once made. */
function Sweet({ index, x, r, found, again }: { index: number; x: number; r: number; found: Study; again: boolean }) {
  const hue = useChartHue();
  const hit = found.hits.includes(index);
  const colour = SWEETS[index % SWEETS.length][1];
  const [first, second] = [yOf(found.first_ms[index]), yOf(found.second_ms[index])];
  const size = hit ? Math.max(r, SIZE.hit) : r;
  return (
    <g>
      <line x1={x} x2={x} y1={VIEW.zero} y2={first} stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.6} />
      {hit && again && (
        <g stroke={hue(HUE.hit)} strokeWidth={1.8}>
          <line x1={x} x2={x} y1={first} y2={second} strokeDasharray="2 2" />
          <path
            d={`M${x},${second - size - 2}l${size + 2},${size + 2}l${-size - 2},${size + 2}l${-size - 2},${-size - 2}z`}
            fill={colour}
          />
        </g>
      )}
      {hit && (
        <circle
          cx={x}
          cy={first}
          r={size + SIZE.ring}
          fill="var(--bg-surface-2)"
          stroke={hue(HUE.hit)}
          strokeWidth={2.2}
        />
      )}
      <circle cx={x} cy={first} r={size} fill={colour} stroke="currentColor" strokeWidth={0.7} />
    </g>
  );
}

interface StudyViewProps {
  found: Study;
  line_ms: number;
  /** So many colours have been tested by now. */
  tested: number;
  /** Whether the hits have been tested a second time. */
  again: boolean;
}

/** Every colour's difference against the lines of chance. */
export function StudyView({ found, line_ms, tested, again }: StudyViewProps) {
  const { t } = useTranslation();
  const step = (VIEW.right - VIEW.left) / found.first_ms.length;
  const r = Math.min(SIZE.most, Math.max(SIZE.least, step * 0.4));
  // The hits last, so that no neighbour covers a ring.
  const order = found.first_ms
    .map((_, i) => i)
    .slice(0, tested)
    .sort((a, b) => Number(found.hits.includes(a)) - Number(found.hits.includes(b)));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.twentytests.view_study")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Field line_ms={line_ms} />
      {order.map((i) => (
        <Sweet key={i} index={i} x={VIEW.left + (i + 0.5) * step} r={r} found={found} again={again} />
      ))}
    </svg>
  );
}

const GRID = { columns: 20, cell: 16, pad: 10, square: 11 };

/** The hundred studies: a filled square has at least one hit; the study above is framed. */
export function LotView({ all, current }: { all: Lot; current: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const width = 2 * GRID.pad + GRID.columns * GRID.cell;
  const height = 2 * GRID.pad + (LOT / GRID.columns) * GRID.cell;
  const inset = (GRID.cell - GRID.square) / 2;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.twentytests.view_lot")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {all.alarmed.map((alarmed, i) => {
        const x = GRID.pad + (i % GRID.columns) * GRID.cell;
        const y = GRID.pad + Math.floor(i / GRID.columns) * GRID.cell;
        return (
          <g key={i}>
            <rect
              x={x + inset}
              y={y + inset}
              width={GRID.square}
              height={GRID.square}
              fill={alarmed ? hue(HUE.hit) : "none"}
              stroke={alarmed ? hue(HUE.hit) : "currentColor"}
              strokeOpacity={alarmed ? 1 : 0.6}
            />
            {i === current && (
              <rect
                x={x + 0.5}
                y={y + 0.5}
                width={GRID.cell - 1}
                height={GRID.cell - 1}
                fill="none"
                stroke="var(--text-primary)"
                strokeWidth={2}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

const CHART = { width: 340, height: 214, left: 46, right: 326, top: 14, base: 166 };
const X_TICKS = [1, 20, 50, 100] as const;
/** The points with their figures: twenty tests, and a hundred, where the figure stands below the curve's end. */
const NOTED = [
  { tests: 20, dx: 9, dy: 13, anchor: "start" },
  { tests: 100, dx: 4, dy: 18, anchor: "end" },
] as const;

/** The risk of at least one false alarm against the number of colours, each test at 5 %, and with Bonferroni's line. */
export function RiskChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.twentytests.chart.${key}`);
  const curves = useMemo(() => {
    const risk = (corrected: boolean) =>
      Array.from({ length: TESTS[1] }, (_, i) => figures({ tests: i + 1, level_pct: 5, corrected, seed: 0 }).any_pct);
    return { plain: risk(false), strict: risk(true) };
  }, []);
  const x = (tests: number) => CHART.left + ((tests - 1) / (TESTS[1] - 1)) * (CHART.right - CHART.left);
  const y = (percent: number) => CHART.base - (percent / 100) * (CHART.base - CHART.top);
  const points = (risk: number[]) => risk.map((p, i) => `${x(i + 1).toFixed(2)},${y(p).toFixed(2)}`).join(" ");
  const percent = (value: number) => `${formatNumber(value, 0, locale)}\u00a0%`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.twentytests.view_risk")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} x2={CHART.right} y1={CHART.base} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} x2={CHART.left} y1={CHART.top} y2={CHART.base} stroke="currentColor" />
      <polyline points={points(curves.plain)} fill="none" stroke={hue(HUE.hit)} strokeWidth={2.4} />
      <polyline points={points(curves.strict)} fill="none" stroke={hue(HUE.strict)} strokeWidth={2.4} />
      <g fontSize={10.5} className="fill-current">
        {[0, 50, 100].map((value) => (
          <text key={value} x={CHART.left - 6} y={y(value) + 4} textAnchor="end">
            {percent(value)}
          </text>
        ))}
        {X_TICKS.map((tests) => (
          <text key={tests} x={x(tests)} y={CHART.base + 16} textAnchor="middle">
            {String(tests)}
          </text>
        ))}
        {NOTED.map(({ tests, dx, dy, anchor }) => (
          <g key={tests}>
            <circle cx={x(tests)} cy={y(curves.plain[tests - 1])} r={4} fill={hue(HUE.hit)} />
            <text
              x={x(tests) + dx}
              y={y(curves.plain[tests - 1]) + dy}
              textAnchor={anchor}
              fontSize={12}
              fontWeight={600}
            >
              {percent(curves.plain[tests - 1])}
            </text>
          </g>
        ))}
        <text x={x(60)} y={y(5) - 8} textAnchor="middle">
          {c("strict")}
        </text>
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle">
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}

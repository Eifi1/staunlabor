/**
 * The drawings of the page of chance's clumps: `YearView`, `TallyChart`, `FieldsView`, `LondonChart`.
 *
 * Apart from `poissonrain-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `poissonrain-sections.tsx` the text below it. Every number drawn is the port's (`simulate/poissonrain.ts`).
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CLASSES,
  FIELD_SIDE,
  field,
  LONDON_SQUARES,
  london,
  TRIPLE,
  WEEKS,
  type YearFigures,
} from "./simulate/poissonrain";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { one: 0, full: 2 } as const;

/** The year: four rows of 13 weeks, a box each. */
const YEAR = { width: 340, height: 216, left: 38, top: 8, column: 23, box: 21, row: 51, tall: 46, perRow: 13 };
/** An accident is a dot; three stand side by side in a box, up to eighteen in all. */
const DOT = { abreast: 3, apart: 6.6, radius: 2.7, foot: 6 };

/** The year's weeks as boxes, an accident a dot; weeks with three and more in another colour, weeks to come empty and faint. */
export function YearView({ weeks, passed }: { weeks: readonly number[]; passed: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, top, column, box, row, tall, perRow } = YEAR;
  return (
    <svg
      viewBox={`0 0 ${YEAR.width} ${YEAR.height}`}
      role="img"
      aria-label={t("experiments.poissonrain.view_year")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: WEEKS / perRow }, (_, r) => (
        <text
          key={r}
          x={left - 5}
          y={top + r * row + tall / 2 + 4}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {`${r * perRow + 1}–${(r + 1) * perRow}`}
        </text>
      ))}
      {weeks.map((many, week) => {
        const x = left + (week % perRow) * column;
        const y = top + Math.floor(week / perRow) * row;
        const gone = week < passed;
        const colour = hue(many >= TRIPLE ? HUE.full : HUE.one);
        return (
          <g key={week}>
            <rect
              x={x}
              y={y}
              width={box}
              height={tall}
              rx={2}
              fill={gone && many >= TRIPLE ? colour : "none"}
              fillOpacity={0.22}
              stroke="currentColor"
              strokeOpacity={gone ? 0.6 : 0.2}
            />
            {gone &&
              Array.from({ length: many }, (_, i) => (
                <circle
                  key={i}
                  cx={x + box / 2 + ((i % DOT.abreast) - 1) * DOT.apart}
                  cy={y + tall - DOT.foot - Math.floor(i / DOT.abreast) * DOT.apart}
                  r={DOT.radius}
                  fill={colour}
                />
              ))}
          </g>
        );
      })}
    </svg>
  );
}

const BARS = { width: 340, height: 212, left: 10, right: 330, top: 56, base: 172 };

interface BarsProps {
  name: string;
  /** What stands under each bar, and under them all. */
  labels: readonly string[];
  axis: string;
  /** What the bars and the lines across them are. */
  legend: { seen: string; expected: string };
  seen: readonly number[];
  expected: readonly number[];
  /** What the chart's height stands for. */
  most: number;
}

/** What was counted as bars, what Poisson's law expects as a line across each. */
function LawBars({ name, labels, axis, legend, seen, expected, most }: BarsProps) {
  const hue = useChartHue();
  const { left, right, top, base } = BARS;
  const step = (right - left) / labels.length;
  const y = (many: number) => base - (many / most) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={name}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={7} width={14} height={9} fill={hue(HUE.one)} fillOpacity={0.75} />
      <text x={left + 20} y={15.5} fontSize={10.5} className="fill-current">
        {legend.seen}
      </text>
      <line x1={left} y1={27} x2={left + 14} y2={27} stroke="currentColor" strokeWidth={2.2} />
      <text x={left + 20} y={30.5} fontSize={10.5} className="fill-current">
        {legend.expected}
      </text>
      {labels.map((label, k) => {
        const x = left + k * step;
        return (
          <g key={label}>
            <rect
              x={x + step * 0.18}
              y={y(seen[k])}
              width={step * 0.64}
              height={base - y(seen[k])}
              fill={hue(HUE.one)}
              fillOpacity={0.75}
            />
            <line
              x1={x + step * 0.06}
              x2={x + step * 0.94}
              y1={y(expected[k])}
              y2={y(expected[k])}
              stroke="currentColor"
              strokeWidth={2.2}
            />
            <text
              x={x + step / 2}
              y={y(Math.max(seen[k], expected[k])) - 5}
              fontSize={10.5}
              textAnchor="middle"
              className="fill-current"
            >
              {seen[k]}
            </text>
            <text x={x + step / 2} y={base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
              {label}
            </text>
          </g>
        );
      })}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <text x={(left + right) / 2} y={base + 31} fontSize={10.5} textAnchor="middle" className="fill-current">
        {axis}
      </text>
    </svg>
  );
}

/** 0, 1, … and, for the last class, "and more". */
const classLabels = (classes: number) =>
  Array.from({ length: classes }, (_, k) => (k === classes - 1 ? `${k}+` : String(k)));
const TALLY_LABELS = classLabels(CLASSES);
const LONDON_LABELS = classLabels(LONDON_SQUARES.length);

/** How many weeks had none, one, two … accidents, beside what chance gives on average; `whole` keeps the year's scale. */
export function TallyChart({ shown, whole }: { shown: YearFigures; whole: YearFigures }) {
  const { t } = useTranslation();
  return (
    <LawBars
      name={t("experiments.poissonrain.view_tally")}
      labels={TALLY_LABELS}
      axis={t("experiments.poissonrain.tally.axis")}
      legend={{ seen: t("experiments.poissonrain.tally.seen"), expected: t("experiments.poissonrain.tally.expected") }}
      seen={shown.seen}
      expected={shown.expected}
      most={Math.max(...whole.seen, ...whole.expected)}
    />
  );
}

/** Clarke's squares of London by their hits, beside what chance gives on average. */
export function LondonChart() {
  const { t } = useTranslation();
  const { expected } = london();
  return (
    <LawBars
      name={t("experiments.poissonrain.view_london")}
      labels={LONDON_LABELS}
      axis={t("experiments.poissonrain.london.axis")}
      legend={{
        seen: t("experiments.poissonrain.london.seen"),
        expected: t("experiments.poissonrain.tally.expected"),
      }}
      seen={LONDON_SQUARES}
      expected={expected}
      most={Math.max(...LONDON_SQUARES, ...expected)}
    />
  );
}

const FIELDS = { width: 340, height: 188, top: 24, side: 158 };
const PANELS = [
  { way: "chance", x: 6 },
  { way: "spread", x: 176 },
] as const;

/** Two fields with as many dots: anywhere by chance, and one in each small square. */
export function FieldsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { top, side } = FIELDS;
  const unit = side / FIELD_SIDE;
  const lines = Array.from({ length: FIELD_SIDE - 1 }, (_, i) => (i + 1) * unit);
  return (
    <svg
      viewBox={`0 0 ${FIELDS.width} ${FIELDS.height}`}
      role="img"
      aria-label={t("experiments.poissonrain.view_fields")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PANELS.map(({ way, x }) => (
        <g key={way}>
          <text x={x + side / 2} y={top - 9} fontSize={10.5} textAnchor="middle" className="fill-current">
            {t(`experiments.poissonrain.fields.${way}`)}
          </text>
          <path
            d={lines.map((at) => `M${x + at},${top} v${side} M${x},${top + at} h${side}`).join(" ")}
            stroke="currentColor"
            strokeOpacity={0.15}
            strokeWidth={0.6}
          />
          <rect x={x} y={top} width={side} height={side} fill="none" stroke="currentColor" strokeOpacity={0.6} />
          {field(way).map(([across, down], i) => (
            <circle key={i} cx={x + across * unit} cy={top + down * unit} r={1.9} fill={hue(HUE.one)} />
          ))}
        </g>
      ))}
    </svg>
  );
}

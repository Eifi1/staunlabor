/**
 * The drawings of the page of the milked atoms: `CowView`, `WeekView`, `GrowthView`.
 *
 * Apart from `atommilk-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `atommilk-sections.tsx` the text below it. Every number drawn is the port's (`simulate/atommilk.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { KIND, START_GBQ, WEEK_H, bestWait, born, regrown, type Moment } from "./simulate/atommilk";
import { STAGE, VIEW_FRAME } from "./stage";

const MOTHER_HUE = 0;
const FRESH_HUE = 3;

/** A path of round dots: each a line of no length with round ends, so four hundred of them are one element. */
const dots = (places: readonly (readonly [number, number])[]) => places.map(([x, y]) => `M${x} ${y}h0`).join("");

const COW = { width: 500, height: 374, heading: 22, legend: 361 };
/** The column's atoms in rows of sixteen, the flask's in rows of seventeen: there is room for all four hundred in it. */
const COLUMN = { left: 20, right: 206, top: 34, bottom: 318, x: 30.5, y: 44, step: 11, across: 16 };
const FLASK = { left: 304, right: 488, top: 68, bottom: 318, x: 316, y: 308, step: 10, across: 17 };
const TUBE = "M113 318V334H255V56H396V84";

/** How one sort of atom is drawn, and where its word stands under the drawing. */
interface Look {
  key: string;
  kinds: readonly number[];
  colour: string;
  size: number;
  opacity: number;
  legend: number;
}

/** Each atom's place: in the column its own for good, in the flask one after the other from the bottom. */
function placesOf(atoms: readonly number[]): Record<number, [number, number][]> {
  const places: Record<number, [number, number][]> = Object.fromEntries(Object.values(KIND).map((kind) => [kind, []]));
  let poured = 0;
  atoms.forEach((kind, i) => {
    if (kind === KIND.gone) return;
    if (kind === KIND.flaskFresh || kind === KIND.flaskSpent) {
      const row = Math.floor(poured / FLASK.across);
      places[kind].push([FLASK.x + (poured % FLASK.across) * FLASK.step, FLASK.y - row * FLASK.step]);
      poured += 1;
    } else {
      const row = Math.floor(i / COLUMN.across);
      places[kind].push([COLUMN.x + (i % COLUMN.across) * COLUMN.step, COLUMN.y + row * COLUMN.step]);
    }
  });
  return places;
}

/** The column and the last flask, four hundred atoms followed one by one. */
export function CowView({ atoms }: { atoms: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.atommilk.chart.${key}`);
  const places = placesOf(atoms);
  const looks: readonly Look[] = [
    { key: "mother", kinds: [KIND.mother], colour: hue(MOTHER_HUE), size: 6, opacity: 0.85, legend: 20 },
    { key: "spent", kinds: [KIND.spent, KIND.flaskSpent], colour: "currentColor", size: 5, opacity: 0.4, legend: 350 },
    { key: "fresh", kinds: [KIND.fresh, KIND.flaskFresh], colour: hue(FRESH_HUE), size: 9, opacity: 1, legend: 180 },
  ];
  return (
    <svg
      viewBox={`0 0 ${COW.width} ${COW.height}`}
      role="img"
      aria-label={t("experiments.atommilk.view_cow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        <text x={(COLUMN.left + COLUMN.right) / 2} y={COW.heading}>
          {c("column")}
        </text>
        <text x={(FLASK.left + FLASK.right) / 2} y={COW.heading}>
          {c("flask")}
        </text>
      </g>
      <g fill="none" stroke="currentColor" strokeWidth={2}>
        <rect
          x={COLUMN.left}
          y={COLUMN.top}
          width={COLUMN.right - COLUMN.left}
          height={COLUMN.bottom - COLUMN.top}
          rx={8}
        />
        <path d={TUBE} strokeWidth={5} opacity={0.35} strokeLinejoin="round" />
        <path
          d={`M${FLASK.left} ${FLASK.top}V${FLASK.bottom - 8}q0 8 8 8H${FLASK.right - 8}q8 0 8 -8V${FLASK.top}`}
          strokeLinejoin="round"
        />
      </g>
      {looks.map(({ key, kinds, colour, size, opacity }) => (
        <path
          key={key}
          d={dots(kinds.flatMap((kind) => places[kind]))}
          stroke={colour}
          strokeWidth={size}
          strokeLinecap="round"
          opacity={opacity}
        />
      ))}
      {looks.map(({ key, colour, size, opacity, legend }) => (
        <g key={key}>
          <circle cx={legend + 5} cy={COW.legend - 5} r={size / 2} fill={colour} opacity={opacity} />
          <text x={legend + 16} y={COW.legend} fontSize={14} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

interface Plot {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  hours: number;
}

const WEEK: Plot = { width: 500, height: 236, left: 46, right: 474, top: 40, bottom: 204, hours: WEEK_H };
const GROWTH: Plot = { width: 460, height: 246, left: 46, right: 434, top: 40, bottom: 212, hours: 72 };

const plotX = (plot: Plot, hours: number) => plot.left + (hours / plot.hours) * (plot.right - plot.left);
const plotY = (plot: Plot, gbq: number) => plot.bottom - (gbq / START_GBQ) * (plot.bottom - plot.top);
const line = (plot: Plot, points: readonly (readonly [number, number])[]) =>
  points.map(([hours, gbq]) => `${plotX(plot, hours).toFixed(1)},${plotY(plot, gbq).toFixed(1)}`).join(" ");

/** The hours along the bottom, the GBq up the side, and the two lines' names on top. */
function Axes({ plot, every, names }: { plot: Plot; every: number; names: readonly { text: string; hue: number }[] }) {
  const locale = useLocale();
  const hue = useChartHue();
  const ticks = Array.from({ length: plot.hours / every + 1 }, (_, k) => k * every);
  return (
    <>
      <g fontSize={14} className="fill-current">
        <text x={8} y={20}>
          GBq
        </text>
        {[0, 50, 100].map((gbq) => (
          <text key={gbq} x={plot.left - 7} y={plotY(plot, gbq) + 4} textAnchor="end">
            {gbq}
          </text>
        ))}
        {ticks.map((hours) => (
          <text key={hours} x={plotX(plot, hours)} y={plot.bottom + 20} textAnchor="middle">
            {hours === plot.hours ? `${formatNumber(hours, 0, locale)}\u00a0h` : hours}
          </text>
        ))}
        {names.map(({ text, hue: index }, i) => (
          <g key={text}>
            <line
              x1={plot.left + 12 + i * 170}
              y1={16}
              x2={plot.left + 32 + i * 170}
              y2={16}
              stroke={hue(index)}
              strokeWidth={4}
            />
            <text x={plot.left + 38 + i * 170} y={20}>
              {text}
            </text>
          </g>
        ))}
      </g>
      <g stroke="currentColor" strokeWidth={1} opacity={0.4}>
        <line x1={plot.left} y1={plot.bottom} x2={plot.right} y2={plot.bottom} />
        {ticks.map((hours) => (
          <line key={hours} x1={plotX(plot, hours)} y1={plot.bottom} x2={plotX(plot, hours)} y2={plot.bottom + 5} />
        ))}
      </g>
    </>
  );
}

/** The whole week: the mother's decays, the column's teeth, faint what is still to come, a dot for every portion taken. */
export function WeekView({
  moments,
  hours,
  mother,
  column,
}: {
  moments: readonly Moment[];
  hours: number;
  mother: number;
  column: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.atommilk.chart.${key}`);
  const past = [...moments.filter((moment) => moment.hours <= hours), { hours, mother, column }];
  // At a milking the course has two points of the same hour: the first is the portion.
  const portions = moments.filter((moment, i) => moment.hours <= hours && moments[i + 1]?.hours === moment.hours);
  const now = plotX(WEEK, hours);
  const lines = [
    { key: "mother", colour: hue(MOTHER_HUE), of: (moment: Moment) => moment.mother },
    { key: "column", colour: hue(FRESH_HUE), of: (moment: Moment) => moment.column },
  ];
  return (
    <svg
      viewBox={`0 0 ${WEEK.width} ${WEEK.height}`}
      role="img"
      aria-label={t("experiments.atommilk.view_week")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        plot={WEEK}
        every={24}
        names={[
          { text: c("mother"), hue: MOTHER_HUE },
          { text: c("in_column"), hue: FRESH_HUE },
        ]}
      />
      {lines.map(({ key, colour, of }) => (
        <g key={key} fill="none" stroke={colour} strokeWidth={2.5} strokeLinejoin="round">
          <polyline
            points={line(
              WEEK,
              moments.map((moment) => [moment.hours, of(moment)] as const),
            )}
            opacity={0.3}
          />
          <polyline
            points={line(
              WEEK,
              past.map((moment) => [moment.hours, of(moment)] as const),
            )}
          />
        </g>
      ))}
      {portions.map((moment) => (
        <circle
          key={moment.hours}
          cx={plotX(WEEK, moment.hours)}
          cy={plotY(WEEK, moment.column)}
          r={4}
          fill={hue(FRESH_HUE)}
        />
      ))}
      <line x1={now} y1={WEEK.top - 8} x2={now} y2={WEEK.bottom} stroke="currentColor" strokeWidth={2} />
    </svg>
  );
}

/** Three days without a milking, an hour a point. */
const HOURS = Array.from({ length: GROWTH.hours + 1 }, (_, hours) => hours);
/** From here to here the column holds 99 per cent of its most, h. */
const FLAT = [20, 27] as const;

/** The trick's drawing: how many are born and how many die, hour by hour after a milking; they cross where the column is fullest. */
export function GrowthView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.atommilk.chart.${key}`);
  const best = bestWait();
  const at = plotX(GROWTH, best);
  return (
    <svg
      viewBox={`0 0 ${GROWTH.width} ${GROWTH.height}`}
      role="img"
      aria-label={t("experiments.atommilk.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={plotX(GROWTH, FLAT[0])}
        y={GROWTH.top}
        width={plotX(GROWTH, FLAT[1]) - plotX(GROWTH, FLAT[0])}
        height={GROWTH.bottom - GROWTH.top}
        fill="currentColor"
        opacity={0.12}
      />
      <Axes
        plot={GROWTH}
        every={12}
        names={[
          { text: c("born"), hue: MOTHER_HUE },
          { text: c("die"), hue: FRESH_HUE },
        ]}
      />
      <g fill="none" strokeWidth={3} strokeLinejoin="round">
        <polyline
          points={line(
            GROWTH,
            HOURS.map((h) => [h, born(h)] as const),
          )}
          stroke={hue(MOTHER_HUE)}
        />
        <polyline
          points={line(
            GROWTH,
            HOURS.map((h) => [h, regrown(0, h)] as const),
          )}
          stroke={hue(FRESH_HUE)}
        />
      </g>
      <line x1={at} y1={plotY(GROWTH, born(best))} x2={at} y2={GROWTH.bottom} stroke="currentColor" strokeWidth={2} />
      <circle cx={at} cy={plotY(GROWTH, born(best))} r={5} fill={hue(FRESH_HUE)} />
      <text x={plotX(GROWTH, FLAT[1]) + 8} y={GROWTH.bottom - 14} fontSize={14} className="fill-current">
        {`${formatNumber(best, 1, locale)}\u00a0h`}
      </text>
    </svg>
  );
}

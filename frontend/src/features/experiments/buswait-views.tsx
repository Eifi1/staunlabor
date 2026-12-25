/**
 * The drawings of the bus stop: `StopView` (the last buses and everybody's wait as a bar), `SharesView` (how many gaps are
 * long, and how many people come during one) and `SpreadChart`. The page (`buswait-page.tsx`) holds the state and the play,
 * `buswait-sections.tsx` the text below it. Every number drawn is the port's (`simulate/buswait.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { longRun, SPREAD, WINDOW, type BusFigures, type Setup, type Stop, type Trip } from "./simulate/buswait";
import { STAGE, VIEW_FRAME } from "./stage";

const SHORT_HUE = 0;
const LONG_HUE = 2;

/** The strip: the last eight mean gaps, now at its right edge; the people's bars stand on the ground, the buses under it. */
const SCENE = { width: 560, height: 256, left: 24, right: 544, top: 44, ground: 204, row: 10, lane: 40, bus: 18 };
const GAP_WIDTH = (SCENE.right - SCENE.left) / WINDOW;

/** Longer than the mean gap; a clock's gaps are 1 up to the last digit and are not. */
const isLong = (gap: number) => gap > 1 + 1e-9;

/** Everybody's wait at one bus: a bar from the moment they came to the bus, the visitor's lowest and in the text's colour. */
function Waits({
  people,
  mine,
  until,
  long,
  row,
  sceneX,
}: {
  people: readonly number[];
  mine: number | null;
  until: number;
  long: boolean;
  row: number;
  sceneX: (time: number) => number;
}) {
  const hue = useChartHue();
  const bars = mine === null ? people : [mine, ...people];
  return (
    <g fill={hue(long ? LONG_HUE : SHORT_HUE)}>
      {bars.map((came, i) => (
        <rect
          key={i}
          x={sceneX(came)}
          y={SCENE.ground - (i + 1) * row + 0.15 * row}
          width={Math.max(1, sceneX(until) - sceneX(came))}
          height={0.7 * row}
          fill={mine !== null && i === 0 ? "currentColor" : undefined}
        />
      ))}
    </g>
  );
}

/** A bus from the side; `y` its top. */
function Bus({ x, y, height }: { x: number; y: number; height: number }) {
  return (
    <g className="fill-current">
      <rect x={x - SCENE.bus} y={y} width={SCENE.bus} height={height * 0.7} rx={1.5} />
      <circle cx={x - SCENE.bus + 4} cy={y + height * 0.72} r={height * 0.2} />
      <circle cx={x - 4} cy={y + height * 0.72} r={height * 0.2} />
    </g>
  );
}

/** The buses under the ground, those that came at the same moment one below the other. */
function Buses({ trips, sceneX }: { trips: readonly Trip[]; sceneX: (time: number) => number }) {
  const together = new Map<number, number>();
  for (const { bus } of trips) together.set(bus, (together.get(bus) ?? 0) + 1);
  return [...together].map(([time, count]) => {
    const height = Math.min(13, SCENE.lane / count);
    return (
      <g key={time}>
        <line
          x1={sceneX(time)}
          y1={SCENE.ground - 6}
          x2={sceneX(time)}
          y2={SCENE.ground + 6}
          stroke="currentColor"
          strokeWidth={2}
        />
        {Array.from({ length: count }, (_, i) => (
          <Bus key={i} x={sceneX(time)} y={SCENE.ground + 5 + i * height} height={height} />
        ))}
      </g>
    );
  });
}

/** The last eight mean gaps at the stop: each bus, and how long everybody waited for it. */
export function StopView({ stop, setup }: { stop: Stop; setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sceneX = (time: number) => Math.max(SCENE.left, SCENE.right - GAP_WIDTH * (stop.time - time));
  const sizes = [...stop.trips, { people: stop.waiting, mine: stop.mine }].map(
    ({ people, mine }) => people.length + (mine === null ? 0 : 1),
  );
  const row = Math.min(SCENE.row, (SCENE.ground - SCENE.top) / Math.max(...sizes));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.buswait.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={17} className="fill-current" stroke="none">
        <path
          d={`M${SCENE.left},11 V23 M${SCENE.left},17 h${GAP_WIDTH} M${SCENE.left + GAP_WIDTH},11 V23`}
          stroke="currentColor"
          strokeWidth={2}
        />
        <text x={SCENE.left + GAP_WIDTH + 9} y={23}>
          {t("experiments.buswait.scene.every", { m: formatNumber(setup.every_min, 1, locale) })}
        </text>
        <text x={SCENE.right} y={23} textAnchor="end">
          {t("experiments.buswait.scene.now")}
        </text>
      </g>
      <line
        x1={SCENE.right}
        y1={30}
        x2={SCENE.right}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeDasharray="3 4"
        strokeOpacity={0.6}
      />
      {stop.trips.map(({ bus, gap, people, mine }, i) => (
        <Waits
          key={`${bus}-${i}`}
          people={people}
          mine={mine}
          until={bus}
          long={isLong(gap)}
          row={row}
          sceneX={sceneX}
        />
      ))}
      <Waits
        people={stop.waiting}
        mine={stop.mine}
        until={stop.time}
        long={isLong(stop.time - stop.last_bus)}
        row={row}
        sceneX={sceneX}
      />
      <line
        x1={SCENE.left}
        y1={SCENE.ground}
        x2={SCENE.right}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <Buses trips={stop.trips} sceneX={sceneX} />
    </svg>
  );
}

const BARS = { width: 560, height: 124, left: 20, right: 540, thick: 18 };

/** Two bars, each a hundred per cent long: of the gaps the long ones, and of the people those who come during one. */
export function SharesView({ now }: { now: BusFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = BARS.right - BARS.left;
  const rows = [
    { key: "gaps", value: now.long_gaps_percent, y: 24 },
    { key: "people", value: now.long_people_percent, y: 80 },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.buswait.view_shares")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, value, y }) => (
        <g key={key}>
          <text x={BARS.left} y={y} fontSize={17} className="fill-current">
            {t(`experiments.buswait.shares.${key}`, { p: formatNumber(value, 0, locale) })}
          </text>
          <rect x={BARS.left} y={y + 8} width={(width * value) / 100} height={BARS.thick} fill={hue(LONG_HUE)} />
          <rect x={BARS.left} y={y + 8} width={width} height={BARS.thick} fill="none" stroke="currentColor" />
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart, in its own units: the mean wait over the gaps' spread. */
const CHART = { width: 320, height: 206, left: 34, right: 300, top: 24, base: 166, most: 1.75 };
/** Tokyo's trams of 1922 as Masuda and Hiraoka reckon them (2020, table 2): the spread, and the mean wait over the mean gap;
 *  the check cases `north` and `south` hold both. */
const TRAMS = [
  { key: "north", spread: 0.69, wait: 108.4 / 146.9 },
  { key: "south", spread: 1.14, wait: 149.4 / 130.1 },
] as const;
const CURVE = Array.from({ length: 61 }, (_, i) => (SPREAD[1] * i) / 60);

const chartX = (spread: number) => CHART.left + (spread / SPREAD[1]) * (CHART.right - CHART.left);
const chartY = (wait: number) => CHART.base - (wait / CHART.most) * (CHART.base - CHART.top);

/** From half the mean gap at the clock to the whole one at chance, and above it beyond. */
export function SpreadChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.buswait.chart.${key}`);
  const points = CURVE.map((s) => `${chartX(s).toFixed(1)},${chartY(longRun(s).wait).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.buswait.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={9} className="fill-current">
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        {[0, 0.5, 1, 1.5].map((wait) => (
          <g key={wait}>
            <line x1={CHART.left - 4} y1={chartY(wait)} x2={CHART.left} y2={chartY(wait)} stroke="currentColor" />
            <text x={CHART.left - 7} y={chartY(wait) + 3} textAnchor="end">
              {formatNumber(wait, 1, locale)}
            </text>
          </g>
        ))}
        {[0, 50, 100, 150].map((percent) => (
          <g key={percent}>
            <line
              x1={chartX(percent / 100)}
              y1={CHART.base}
              x2={chartX(percent / 100)}
              y2={CHART.base + 4}
              stroke="currentColor"
            />
            <text x={chartX(percent / 100)} y={CHART.base + 15} textAnchor="middle">
              {percent}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {c("wait")}
        </text>
        <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
          {c("spread")}
        </text>
        <line
          x1={CHART.left}
          y1={chartY(0.5)}
          x2={CHART.right}
          y2={chartY(0.5)}
          stroke="currentColor"
          strokeDasharray="4 4"
          strokeOpacity={0.6}
        />
        <text x={CHART.right} y={chartY(0.5) + 12} textAnchor="end">
          {c("half")}
        </text>
      </g>
      <polyline points={points} fill="none" stroke={hue(SHORT_HUE)} strokeWidth={2} />
      {TRAMS.map(({ key, spread, wait }) => (
        <g key={key}>
          <circle cx={chartX(spread)} cy={chartY(wait)} r={4} fill={hue(LONG_HUE)} />
          <text x={chartX(spread) - 8} y={chartY(wait) - 6} fontSize={9} textAnchor="end" className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

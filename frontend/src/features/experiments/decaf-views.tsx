/**
 * The drawings of coffee without caffeine: `PlantView` (the tank with the beans, the wash tower and the gas going round),
 * `TimeChart` (what is left in the beans), `PressureChart` (the gas's density and what it carries), `DissolveChart` (the
 * readings behind it) and `WashView` (what the water takes).
 *
 * Apart from `decaf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `decaf-sections.tsx` the text below it. Every number drawn is the port's (`simulate/decaf.ts`).
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  carry,
  CRITICAL_BAR,
  densityKgM3,
  dissolvedGKg,
  LEFT,
  leftPct,
  MOST_H,
  PRESSURE_BAR,
  READINGS,
  TEMP_C,
  washedPct,
  type DecafFigures,
  type Tank,
} from "./simulate/decaf";
import { STAGE, VIEW_FRAME } from "./stage";

/** Green beans, water and caffeine as they are drawn, the same by day and night; caffeine is white in truth. */
const BEAN = "#8ba465";
const WATER = "#5b9fcf";
const CAFFEINE = "#e8730c";
const INK = "#222022";

type Point = readonly [number, number];

/** The plant in its own units. */
const SCENE = { width: 360, height: 310 } as const;
const TANK = { x: 24, y: 54, width: 126, height: 192 } as const;
const TOWER = { x: 232, y: 54, width: 84, height: 192 } as const;
const POOL = { x: 232, y: 206, width: 84, height: 40 } as const;
/** The gas's way with caffeine from the tank's top to the tower's foot, and washed from its top back under the beans. */
const LADEN: readonly Point[] = [
  [87, 54],
  [87, 36],
  [336, 36],
  [336, 196],
  [316, 196],
];
const WASHED: readonly Point[] = [
  [232, 70],
  [191, 70],
  [191, 262],
  [87, 262],
  [87, 246],
];
const COLUMNS = 5;
const BEANS = Array.from({ length: 40 }, (_, k): Point => [
  40 + (k % COLUMNS) * 23.5,
  72 + Math.floor(k / COLUMNS) * 22.5,
]);
/** Dots of caffeine, two in every bean, which leave in a scattered order, and their places in the water. */
const CAFFEINES = 80;
const LEAVES_AT = Array.from({ length: CAFFEINES }, (_, k) => (k * 37) % CAFFEINES);
const POOL_COLUMNS = 16;
/** Dots of gas in tank and tower at the greatest pressure, and of caffeine in the pipe when the gas is as full as it gets. */
const GAS_DOTS = 90;
const PIPE_DOTS = 12;
/** Rounds a dot makes in an hour of the tank's clock: half a round a second as the film runs. */
const ROUNDS_AN_HOUR = 0.25;
const DENSEST = densityKgM3(PRESSURE_BAR[1]);

const part = (v: number) => v - Math.floor(v);

/** The place a share of the way along a bent pipe. */
function along(way: readonly Point[], share: number): Point {
  const lengths = way.slice(1).map(([x, y], i) => Math.abs(x - way[i][0]) + Math.abs(y - way[i][1]));
  let rest = share * lengths.reduce((sum, length) => sum + length, 0);
  for (const [i, length] of lengths.entries()) {
    if (rest <= length) {
      const f = rest / length;
      return [way[i][0] + f * (way[i + 1][0] - way[i][0]), way[i][1] + f * (way[i + 1][1] - way[i][1])];
    }
    rest -= length;
  }
  return way[way.length - 1];
}

const pathOf = (way: readonly Point[]) => `M${way.map(([x, y]) => `${x},${y}`).join("L")}`;

/** The gas in a vessel: the denser, the more dots; it rises slowly. */
function Gas({ box, count, hours }: { box: typeof TANK | typeof TOWER; count: number; hours: number }) {
  return (
    <g className="fill-current" opacity={0.6}>
      {Array.from({ length: count }, (_, k) => (
        <circle
          key={k}
          cx={box.x + 6 + part(k * 0.6180339887) * (box.width - 12)}
          cy={box.y + 6 + part(k * 0.7548776662 - hours * ROUNDS_AN_HOUR) * (box.height - 12)}
          r={1.3}
        />
      ))}
    </g>
  );
}

/** The beans in the tank and the caffeine still in them. */
function Beans({ left }: { left: number }) {
  return (
    <g>
      {BEANS.map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={9.5} ry={6.5} fill={BEAN} stroke={INK} strokeWidth={0.8} />
          {[-3.6, 3.6].map((shift, side) =>
            LEAVES_AT[2 * k + side] < left ? (
              <circle key={side} cx={x + shift} cy={y} r={2.3} fill={CAFFEINE} stroke={INK} strokeWidth={0.5} />
            ) : null,
          )}
        </g>
      ))}
    </g>
  );
}

/** The wash tower: drops that fall, and the water at its foot with the caffeine washed out so far. */
function Tower({ washed, hours }: { washed: number; hours: number }) {
  return (
    <g>
      {Array.from({ length: 14 }, (_, k) => (
        <ellipse
          key={k}
          cx={TOWER.x + 8 + part(k * 0.6180339887 + 0.3) * (TOWER.width - 16)}
          cy={TOWER.y + 8 + part(k * 0.7548776662 + hours * ROUNDS_AN_HOUR) * 138}
          rx={1.8}
          ry={3.2}
          fill={WATER}
        />
      ))}
      <rect {...POOL} fill={WATER} fillOpacity={0.55} />
      {Array.from({ length: washed }, (_, k) => (
        <circle
          key={k}
          cx={POOL.x + 4.5 + (k % POOL_COLUMNS) * 5}
          cy={POOL.y + POOL.height - 5 - Math.floor(k / POOL_COLUMNS) * 7}
          r={2.1}
          fill={CAFFEINE}
          stroke={INK}
          strokeWidth={0.5}
        />
      ))}
    </g>
  );
}

/** The plant after so many hours: caffeine in the beans, on its way, and in the water. */
export function PlantView({ tank, shown, hours }: { tank: Tank; shown: DecafFigures; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.decaf.drawn.${key}`, o);
  const left = leftPct(tank, hours);
  const inBeans = Math.round((left / 100) * CAFFEINES);
  const gas = Math.round((GAS_DOTS * shown.density_kg_m3) / DENSEST);
  const fullness = (carry(shown.density_kg_m3) / carry(DENSEST)) * (left / 100);
  const share = (percent: number) => d("share", { share: formatNumber(percent, 1, locale) });
  const state = [
    `${formatNumber(TEMP_C, 0, locale)}\u00a0°C`,
    `${formatNumber(tank.pressure_bar, 0, locale)}\u00a0bar`,
    `${formatNumber(shown.density_kg_m3, 0, locale)}\u00a0kg/m³`,
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.decaf.view_plant")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[LADEN, WASHED].map((way, i) => (
        <g key={i} fill="none" strokeLinejoin="round">
          <path d={pathOf(way)} stroke="currentColor" strokeWidth={11} />
          <path d={pathOf(way)} stroke="var(--bg-surface-2)" strokeWidth={8} />
        </g>
      ))}
      <path d="M206,31l8,5l-8,5M146,257l-8,5l8,5" fill="none" stroke="currentColor" strokeWidth={1.6} />
      {Array.from({ length: Math.round(PIPE_DOTS * fullness) }, (_, k) => {
        const [x, y] = along(LADEN, part(k * 0.6180339887 + hours * ROUNDS_AN_HOUR));
        return <circle key={k} cx={x} cy={y} r={2.3} fill={CAFFEINE} stroke={INK} strokeWidth={0.5} />;
      })}
      {[TANK, TOWER].map((box) => (
        <rect key={box.x} {...box} rx={4} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={3} />
      ))}
      <Gas box={TANK} count={gas} hours={hours} />
      <Gas box={TOWER} count={Math.round((gas * TOWER.width) / TANK.width)} hours={hours} />
      <Beans left={inBeans} />
      <Tower washed={CAFFEINES - inBeans} hours={hours} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={SCENE.width / 2} y={18}>
          {state.join(" · ")}
        </text>
        <text x={87} y={284}>
          {d("beans")}
        </text>
        <text x={87} y={301} fontWeight={600}>
          {share(left)}
        </text>
        <text x={274} y={284}>
          {d("water")}
        </text>
        <text x={274} y={301} fontWeight={600}>
          {share(100 - left)}
        </text>
        <text x={181} y={284} fontWeight={600}>
          {`${formatNumber(hours, 1, locale)}\u00a0h`}
        </text>
      </g>
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn, or a dot, and its name. */
function Key({ children, stroke, dash, dot }: { children: ReactNode; stroke: string; dash?: string; dot?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        {dot ? (
          <circle cx={10} cy={4} r={3.6} fill={stroke} />
        ) : (
          <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
        )}
      </svg>
      {children}
    </span>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";
/** A chart's frame in its own units. */
const FRAME = { width: 340, height: 214, left: 36, right: 324, top: 26, base: 170 } as const;

/** What a chart spans, with its ticks and the digits they take. */
interface Span {
  across: readonly number[];
  up: readonly number[];
  digits: number;
}

const last = (ticks: readonly number[]) => ticks[ticks.length - 1];
const xOf = ({ across }: Span, v: number) =>
  FRAME.left + ((v - across[0]) / (last(across) - across[0])) * (FRAME.right - FRAME.left);
const yOf = ({ up }: Span, v: number) => FRAME.base - ((v - up[0]) / (last(up) - up[0])) * (FRAME.base - FRAME.top);
const line = (span: Span, points: readonly Point[]) =>
  points.map(([x, y]) => `${xOf(span, x).toFixed(1)},${yOf(span, y).toFixed(1)}`).join(" ");
/** So many equal steps from one number to another. */
const steps = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, k) => from + ((to - from) * k) / count);

/** A chart with its axes and their names. */
function Chart({
  span,
  label,
  names,
  children,
}: {
  span: Span;
  label: string;
  names: readonly [string, string];
  children: ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base, width, height } = FRAME;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
        {span.up.map((v) => (
          <text key={v} x={left - 5} y={yOf(span, v) + 4} textAnchor="end">
            {formatNumber(v, span.digits, locale)}
          </text>
        ))}
        {span.across.map((v) => (
          <g key={v}>
            <path d={`M${xOf(span, v)},${base}v4`} stroke="currentColor" />
            <text x={xOf(span, v)} y={base + 16} textAnchor="middle">
              {formatNumber(v, 0, locale)}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {names[1]}
        </text>
        <text x={right} y={height - 8} textAnchor="end">
          {names[0]}
        </text>
      </g>
      {children}
    </svg>
  );
}

const TIME: Span = { across: [0, 6, 12, 18, 24], up: [0, 25, 50, 75, 100], digits: 0 };

/** What is left in the beans over the hours, the aim, and the moment the clock shows. */
export function TimeChart({ tank, hours }: { tank: Tank; hours: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.decaf.chart.${key}`);
  const aim = 100 * LEFT;
  return (
    <>
      <Chart span={TIME} label={t("experiments.decaf.view_time")} names={[c("hours"), c("left")]}>
        <polyline
          points={line(TIME, [
            [0, aim],
            [MOST_H, aim],
          ])}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
        <polyline
          points={line(
            TIME,
            steps(0, MOST_H, 120).map((h) => [h, leftPct(tank, h)]),
          )}
          fill="none"
          stroke={hue(0)}
          strokeWidth={2.4}
        />
        <circle cx={xOf(TIME, hours)} cy={yOf(TIME, leftPct(tank, hours))} r={5} fill={hue(0)} />
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(0)}>{c("beans")}</Key>
        <Key stroke="currentColor" dash="5 4">
          {c("aim")}
        </Key>
      </p>
    </>
  );
}

const PRESSURE: Span = { across: [0, 50, 100, 150, 200, 250, 300, 350], up: [0, 25, 50, 75, 100], digits: 0 };

/** The gas's density and the caffeine it carries over the pressure, each against its own value at 350 bar. */
export const PressureChart = memo(function PressureChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.decaf.chart.${key}`);
  const dense = steps(1, PRESSURE_BAR[1], 140).map((bar) => [bar, densityKgM3(bar)] as const);
  return (
    <>
      <Chart span={PRESSURE} label={t("experiments.decaf.view_pressure")} names={[c("pressure"), c("compared")]}>
        <path
          d={`M${xOf(PRESSURE, CRITICAL_BAR)},${FRAME.top}V${FRAME.base}`}
          stroke="currentColor"
          strokeDasharray="2 4"
        />
        <polyline
          points={line(
            PRESSURE,
            dense.map(([bar, density]) => [bar, (100 * density) / DENSEST]),
          )}
          fill="none"
          stroke={hue(1)}
          strokeWidth={2.2}
          strokeDasharray="9 3"
        />
        <polyline
          points={line(
            PRESSURE,
            dense.map(([bar, density]) => [bar, (100 * carry(density)) / carry(DENSEST)]),
          )}
          fill="none"
          stroke={hue(0)}
          strokeWidth={2.4}
        />
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(1)} dash="9 3">
          {c("density")}
        </Key>
        <Key stroke={hue(0)}>{c("carried")}</Key>
        <Key stroke="currentColor" dash="2 4">
          {c("critical")}
        </Key>
      </p>
    </>
  );
});

const DISSOLVE: Span = { across: [600, 700, 800, 900, 1000], up: [0, 0.5, 1, 1.5], digits: 1 };
/** The line ends a little beyond the last reading. */
const DISSOLVE_TO = 915;

/** Pure caffeine in carbon dioxide at 40 °C as measured, and the line through the readings. */
export const DissolveChart = memo(function DissolveChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.decaf.chart.${key}`);
  return (
    <>
      <Chart span={DISSOLVE} label={t("experiments.decaf.view_dissolve")} names={[c("density_axis"), c("grams")]}>
        <polyline
          points={line(
            DISSOLVE,
            steps(600, DISSOLVE_TO, 60).map((density) => [density, dissolvedGKg(density)]),
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
        {READINGS.map(([density, grams]) => (
          <circle key={density} cx={xOf(DISSOLVE, density)} cy={yOf(DISSOLVE, grams)} r={4.5} fill={hue(0)} />
        ))}
      </Chart>
      <p className={LEGEND}>
        <Key stroke={hue(0)} dot>
          {c("measured")}
        </Key>
        <Key stroke="currentColor">{c("fitted")}</Key>
      </p>
    </>
  );
});

/** The wash in its own units: a bar of 260 is all there was in the gas. */
const BARS = { width: 340, height: 124, left: 16, full: 260, ys: [28, 82] } as const;

/** What the water took out of the gas in the patent's tower: nearly all the caffeine, hardly anything else. */
export const WashView = memo(function WashView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [caffeine, other] = washedPct();
  const bars = [
    { key: "caffeine", percent: caffeine, fill: CAFFEINE },
    { key: "other", percent: other, fill: BEAN },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.decaf.view_wash")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {bars.map(({ key, percent, fill }, i) => (
        <g key={key} fontSize={12} className="fill-current">
          <text x={BARS.left} y={BARS.ys[i] - 8}>
            {t(`experiments.decaf.drawn.${key}`)}
          </text>
          <rect
            x={BARS.left}
            y={BARS.ys[i]}
            width={BARS.full}
            height={20}
            fill="none"
            stroke="currentColor"
            strokeDasharray="3 3"
          />
          <rect x={BARS.left} y={BARS.ys[i]} width={(BARS.full * percent) / 100} height={20} fill={fill} stroke={INK} />
          <text x={BARS.left + BARS.full + 8} y={BARS.ys[i] + 15} fontWeight={600}>
            {`${formatNumber(percent, 0, locale)}\u00a0%`}
          </text>
        </g>
      ))}
    </svg>
  );
});

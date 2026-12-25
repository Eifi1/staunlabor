/**
 * The drawings of the page of the lake that rocks: `LakeView`, `ShoresChart`, `TimesView`.
 *
 * Apart from `seiche-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `seiche-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/seiche.ts`), but the measured time.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BASINS,
  DEEPEST_M,
  SHALLOWEST_M,
  WILDEST_M_S,
  figures,
  levelM,
  thereAndBackMin,
  type Lake,
  type LakeFigures,
  type Swing,
} from "./simulate/seiche";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const OTHER_HUE = 4;
/** Lake Geneva's seiche as recorded at both ends in 1879, minutes (Fischer 2012: "73 minutes environ"). */
const MEASURED_MIN = 73;
/** The places along the lake the water's line is drawn through. */
const PLACES = 60;
const SHARES = Array.from({ length: PLACES + 1 }, (_, k) => k / PLACES);

/** Heights are told in centimetres where the wind's tilt is under a metre, in metres above. */
export const heightUnit = (tiltMetres: number) =>
  tiltMetres < 1 ? ({ unit: "cm", per: 100, digits: 1 } as const) : ({ unit: "m", per: 1, digits: 2 } as const);

/** The section in its own units: the two shores, the mean level, the widest swing, the floors and the foot. */
const SCENE = {
  width: 560,
  height: 262,
  left: 60,
  right: 500,
  mean: 110,
  swing: 42,
  shallow: 170,
  fall: 48,
  foot: 232,
  cliff: 58,
} as const;

/** Where the water keeps its height, as shares of the lake. */
const NODES: Record<Swing, readonly number[]> = { wind: [0.5], one: [0.5], two: [0.25, 0.75] };

/** The wind over the lake, as long as it blows: its speed and three arrows. */
function WindArrows({ words, colour }: { words: string; colour: string }) {
  return (
    <g>
      <text x={280} y={18} fontSize={15} textAnchor="middle" className="fill-current">
        {words}
      </text>
      {[180, 260, 340].map((x) => (
        <path key={x} d={`M${x},32 h40 m-7,-5 l7,5 l-7,5`} stroke={colour} strokeWidth={2} fill="none" />
      ))}
    </g>
  );
}

/**
 * The lake cut along its length, `hours` after it was let go (before that `held`, and tilted by the wind as long as it
 * blows): the water now, dashed the water at the start, the nodes, and the level at both shores. The heights are drawn
 * to a scale of their own for every lake, higher for more wind; the depth to another, logarithmic.
 */
export function LakeView({
  lake,
  shown,
  hours,
  held,
}: {
  lake: Lake;
  shown: LakeFigures;
  hours: number;
  held: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.seiche.scene.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { left, right, mean, foot, cliff } = SCENE;
  const floor =
    SCENE.shallow + (SCENE.fall * Math.log(lake.depth_m / SHALLOWEST_M)) / Math.log(DEEPEST_M / SHALLOWEST_M);
  const perMetre = (SCENE.swing * Math.sqrt(lake.wind_m_s / WILDEST_M_S)) / (shown.tilt_m / 2);
  const x = (share: number) => left + share * (right - left);
  const line = (at: number) =>
    SHARES.map((share) => `${x(share).toFixed(1)},${(mean - perMetre * levelM(lake, share, at)).toFixed(1)}`).join(" ");
  const now = line(hours);
  const { unit, per, digits } = heightUnit(shown.tilt_m);
  // Rounded here, or a level just under naught would read "-0.0".
  const level = (share: number) => {
    const rounded = Math.round(levelM(lake, share, hours) * per * 10 ** digits) / 10 ** digits;
    return `${n(rounded === 0 ? 0 : rounded, digits)}\u00a0${unit}`;
  };
  const waiting = lake.swing === "wind" ? p("held") : p("held_still");
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.seiche.view_lake")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${left},${floor} ${now} ${right},${floor}`} fill={hue(WATER_HUE)} fillOpacity={0.3} />
      {NODES[lake.swing].map((share) => (
        <g key={share}>
          <line
            x1={x(share)}
            y1={66}
            x2={x(share)}
            y2={floor}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="2 4"
          />
          <text x={x(share)} y={60} fontSize={15} textAnchor="middle" className="fill-current">
            {p("node")}
          </text>
        </g>
      ))}
      <polyline points={line(0)} fill="none" stroke={hue(OTHER_HUE)} strokeWidth={1.2} strokeDasharray="4 3" />
      <polyline points={now} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <path
        d={`M0,${foot} V${cliff} H${left} V${floor} H${right} V${cliff} H${SCENE.width} V${foot} Z`}
        className="fill-current"
        fillOpacity={0.18}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {held && lake.swing === "wind" && (
        <WindArrows words={p("wind", { speed: n(lake.wind_m_s, 0) })} colour={hue(OTHER_HUE)} />
      )}
      <g fontSize={15} className="fill-current">
        <text x={8} y={18}>
          {held ? waiting : p("clock", { hours: n(hours, 1) })}
        </text>
        <text x={8} y={48} fontWeight={700}>
          {level(0)}
        </text>
        <text x={SCENE.width - 8} y={48} textAnchor="end" fontWeight={700}>
          {level(1)}
        </text>
        <text x={left + 10} y={floor - 5}>
          {`${n(lake.depth_m, 0)}\u00a0m`}
        </text>
        <text x={(left + right) / 2} y={foot + 25} textAnchor="middle">
          {`${n(lake.length_km, 0)}\u00a0km`}
        </text>
      </g>
      <path
        d={`M${left},${foot + 5} V${foot + 13} M${left},${foot + 9} H${right} M${right},${foot + 5} V${foot + 13}`}
        stroke="currentColor"
        fill="none"
      />
    </svg>
  );
}

/** The chart's frame, in its own units, and how finely its curves are drawn. */
const CHART = { width: 360, height: 200, left: 46, right: 346, top: 44, base: 160 } as const;
const STEPS = 240;

/** The water level at both shores over `most` times there and back; the upright line stands at `swings`, now. */
export function ShoresChart({
  lake,
  shown,
  swings,
  most,
}: {
  lake: Lake;
  shown: LakeFigures;
  swings: number;
  most: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.seiche.chart.${key}`, o);
  const middle = (CHART.top + CHART.base) / 2;
  const half = shown.tilt_m / 2;
  const x = (count: number) => CHART.left + (count / most) * (CHART.right - CHART.left);
  // Two curves of 240 points, forty swings each: not again at every frame.
  const curves = useMemo(() => {
    const period = figures(lake).period_min / 60;
    const reach = figures(lake).tilt_m / 2;
    return [0, 1].map((share) =>
      Array.from({ length: STEPS + 1 }, (_, k) => {
        const count = (k / STEPS) * most;
        const high = levelM(lake, share, count * period) / reach;
        const px = CHART.left + (count / most) * (CHART.right - CHART.left);
        return `${px.toFixed(1)},${((CHART.top + CHART.base) / 2 - (high * (CHART.base - CHART.top)) / 2).toFixed(1)}`;
      }).join(" "),
    );
  }, [lake, most]);
  const { unit, per, digits } = heightUnit(shown.tilt_m);
  const shores = [
    { key: "left", colour: hue(WATER_HUE), dash: undefined, legend: CHART.left },
    { key: "right", colour: hue(OTHER_HUE), dash: "6 3", legend: 200 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.seiche.view_shores")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" strokeOpacity={0.4} />
      {shores.map(({ key, colour, dash, legend }, i) => (
        <g key={key}>
          <polyline points={curves[i]} fill="none" stroke={colour} strokeWidth={1.8} strokeDasharray={dash} />
          <line x1={legend} y1={28} x2={legend + 18} y2={28} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
          <text x={legend + 23} y={31.5} fontSize={10} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <line x1={x(swings)} y1={CHART.top - 4} x2={x(swings)} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={10} className="fill-current">
        <text x={4} y={13}>
          {c("axis_level", { unit })}
        </text>
        {[1, 0, -1].map((side) => (
          <text key={side} x={CHART.left - 5} y={middle - (side * (CHART.base - CHART.top)) / 2 + 3} textAnchor="end">
            {formatNumber(side * half * per, side === 0 ? 0 : digits, locale)}
          </text>
        ))}
        {[0, 2, 4, 6, 8].map((count) => (
          <text key={count} x={x(count)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(count, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 29} textAnchor="end">
          {c("axis_swings")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units: where the bars begin, a minute's length, the rows. */
const TIMES = { width: 360, height: 162, left: 12, perMinute: 3.4, bar: 18, row: 48 } as const;
/** Lake Geneva as one even basin, by the table its two basins come from. */
const WHOLE = [72.3, 152.7] as const;

/** Lake Geneva's time for once there and back: as one even lake, as measured, and as two basins, a part for each. */
export function TimesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.seiche.trick.${key}`);
  const rows = [
    { key: "even", parts: [{ name: "", minutes: thereAndBackMin([WHOLE]) }], colour: hue(WATER_HUE) },
    { key: "measured", parts: [{ name: "", minutes: MEASURED_MIN }], colour: "currentColor" },
    {
      key: "basins",
      parts: [
        { name: "Petit-Lac", minutes: thereAndBackMin([BASINS.petit]) },
        { name: "Grand-Lac", minutes: thereAndBackMin([BASINS.grand]) },
      ],
      colour: hue(WATER_HUE),
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${TIMES.width} ${TIMES.height}`}
      role="img"
      aria-label={t("experiments.seiche.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, parts, colour }, row) => {
        const top = 22 + row * TIMES.row;
        const total = parts.reduce((sum, { minutes }) => sum + minutes, 0);
        return (
          <g key={key} fontSize={11}>
            <text x={TIMES.left} y={top - 6} className="fill-current">
              {c(key)}
            </text>
            {parts.map(({ name, minutes }, i) => {
              const from = TIMES.left + (i === 0 ? 0 : parts[0].minutes * TIMES.perMinute);
              return (
                <g key={i}>
                  <rect
                    x={from}
                    y={top}
                    width={minutes * TIMES.perMinute}
                    height={TIMES.bar}
                    fill={colour}
                    fillOpacity={i === 0 && parts.length > 1 ? 0.75 : 0.4}
                    stroke={colour}
                  />
                  <text x={from} y={top + TIMES.bar + 14} className="fill-current">
                    {name && `${name}: ${formatNumber(minutes, 0, locale)}\u00a0min`}
                  </text>
                </g>
              );
            })}
            <text
              x={TIMES.left + total * TIMES.perMinute + 7}
              y={top + 13}
              fontSize={12}
              fontWeight={700}
              className="fill-current"
            >
              {`${formatNumber(total, 0, locale)}\u00a0min`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

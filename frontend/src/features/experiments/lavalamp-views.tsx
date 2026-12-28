/**
 * The drawings of the lamp in which wax rises and sinks: `LampView` and `DensityChart`.
 *
 * Apart from `lavalamp-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `lavalamp-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/lavalamp.ts`); the
 * lamp's foot, cap and glass are drawn freely.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  RADII_M,
  WAY_M,
  waterAtC,
  waterKgM3,
  waxKgM3,
  type Ball,
  type LampFigures,
  type Setup,
} from "./simulate/lavalamp";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const LIGHTER_HUE = 1;
const HEAVIER_HUE = 2;

const VIEW = { width: 360, height: 364 } as const;
const GLASS = { left: 26, right: 166, top: 40, foot: 270 } as const;
/** Pixels a metre, for the balls; and the three lanes they keep to. */
const SCALE = 1100;
const LANES = [54, 91, 136] as const;
const LABEL_X = 180;

const share = (part: number) => Math.min(1, Math.max(0, part));

/** A ball of wax in its lane; the arrowhead in it points to where its weight and the water's push it. */
function WaxBall({ setup, ball, index }: { setup: Setup; ball: Ball; index: number }) {
  const hue = useChartHue();
  const r = SCALE * RADII_M[index];
  const y = GLASS.foot - r - share(ball.z_m / WAY_M) * (GLASS.foot - GLASS.top - 2 * r);
  const lighter = waxKgM3(setup.heavy_pct, ball.wax_c) < waterKgM3(waterAtC(setup, ball.z_m));
  const a = 0.5 * r * (lighter ? -1 : 1);
  return (
    <g transform={`translate(${LANES[index]} ${y.toFixed(2)})`}>
      <circle r={r} fill={hue(lighter ? LIGHTER_HUE : HEAVIER_HUE)} stroke="currentColor" />
      <path d={`M${-0.55 * r},${-0.6 * a} L0,${a} L${0.55 * r},${-0.6 * a} Z`} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** The glass with its water, the bulb in the foot and the cap. */
function Lamp() {
  const hue = useChartHue();
  const { left, right, top, foot } = GLASS;
  const middle = (left + right) / 2;
  return (
    <g>
      <rect x={left} y={top} width={right - left} height={foot - top} fill={hue(WATER_HUE)} fillOpacity={0.16} />
      <path d={`M${left + 14},${top} L${left + 26},14 H${right - 26} L${right - 14},${top} Z`} fill="currentColor" />
      <path
        d={`M${left},${foot} L${left + 18},${foot + 38} H${right - 18} L${right},${foot} Z`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <circle cx={middle} cy={foot + 22} r={9} fill="none" stroke="currentColor" strokeWidth={2} />
      {[-32, -18, 18, 32].map((x) => (
        <line
          key={x}
          x1={middle + 0.7 * x}
          y1={foot + 16 - Math.abs(x) / 8}
          x2={middle + x}
          y2={foot + 7}
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      <rect
        x={left}
        y={top}
        width={right - left}
        height={foot - top}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/** The lamp with its three balls; dashed, the height where the water is as warm as wax must be to weigh the same. */
export function LampView({ setup, shown, balls }: { setup: Setup; shown: LampFigures; balls: readonly Ball[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, temp?: number) =>
    t(`experiments.lavalamp.scene.${key}`, temp === undefined ? {} : { t: formatNumber(temp, 1, locale) });
  const evenY = GLASS.foot - share((setup.foot_c - shown.even_c) / (setup.drop_k || 1)) * (GLASS.foot - GLASS.top);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.lavalamp.view_lamp")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lamp />
      {shown.state === "goes" && (
        <>
          <line
            x1={GLASS.left - 8}
            y1={evenY}
            x2={GLASS.right + 8}
            y2={evenY}
            stroke="currentColor"
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <text x={LABEL_X} y={Math.min(244, Math.max(76, evenY + 4))} fontSize={13} className="fill-current">
            {s("even", shown.even_c)}
          </text>
        </>
      )}
      {balls.map((ball, i) => (
        <WaxBall key={RADII_M[i]} setup={setup} ball={ball} index={i} />
      ))}
      <text x={LABEL_X} y={52} fontSize={13} className="fill-current">
        {s("top", setup.foot_c - setup.drop_k)}
      </text>
      <text x={LABEL_X} y={268} fontSize={13} className="fill-current">
        {s("foot", setup.foot_c)}
      </text>
      {(["lighter", "heavier"] as const).map((key, i) => (
        <g key={key} transform={`translate(20 ${330 + 20 * i})`}>
          <circle r={7.5} fill={hue(i === 0 ? LIGHTER_HUE : HEAVIER_HUE)} stroke="currentColor" />
          <path d={i === 0 ? "M-4,2.3 L0,-3.8 L4,2.3 Z" : "M-4,-2.3 L0,3.8 L4,-2.3 Z"} fill="var(--bg-surface-2)" />
          <text x={16} y={4.5} fontSize={13} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 276, left: 52, right: 344, top: 62, foot: 226 } as const;
const TEMPS = { from: 28, to: 68, ticks: [30, 40, 50, 60] } as const;
const DENSITIES = { from: 970, to: 1010, ticks: [970, 980, 990, 1000, 1010] } as const;
const chartX = (tempC: number) =>
  CHART.left + ((CHART.right - CHART.left) * (tempC - TEMPS.from)) / (TEMPS.to - TEMPS.from);
const chartY = (density: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * (density - DENSITIES.from)) / (DENSITIES.to - DENSITIES.from);
const inside = (density: number) => density >= DENSITIES.from && density <= DENSITIES.to;
const CURVE_C = Array.from({ length: 161 }, (_, i) => TEMPS.from + ((TEMPS.to - TEMPS.from) * i) / 160);

/** The two densities by temperature; shaded, the temperatures in this lamp; the dots, the middle ball and the water beside it. */
export function DensityChart({ setup, ball }: { setup: Setup; ball: Ball }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.lavalamp.chart.${key}`);
  const lines = [
    { key: "wax", stroke: hue(LIGHTER_HUE), dash: undefined, of: (c: number) => waxKgM3(setup.heavy_pct, c) },
    { key: "water", stroke: hue(WATER_HUE), dash: "7 4", of: waterKgM3 },
  ];
  const around = waterAtC(setup, ball.z_m);
  const wax = waxKgM3(setup.heavy_pct, ball.wax_c);
  const topX = chartX(setup.foot_c - setup.drop_k);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lavalamp.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={topX}
        y={CHART.top}
        width={Math.max(1, chartX(setup.foot_c) - topX)}
        height={CHART.foot - CHART.top}
        fill="currentColor"
        fillOpacity={0.12}
      />
      {lines.map(({ key, stroke, dash }, i) => (
        <g key={key}>
          <line
            x1={12}
            y1={16 + 20 * i}
            x2={42}
            y2={16 + 20 * i}
            stroke={stroke}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={50} y={20 + 20 * i} fontSize={13} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
      {DENSITIES.ticks.map((density) => (
        <g key={density}>
          <line
            x1={CHART.left}
            y1={chartY(density)}
            x2={CHART.right}
            y2={chartY(density)}
            stroke="currentColor"
            strokeOpacity={density === DENSITIES.from ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(density) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(density, 0, locale)}
          </text>
        </g>
      ))}
      {lines.map(({ key, stroke, dash, of }) => (
        <polyline
          key={key}
          points={CURVE_C.filter((c) => inside(of(c)))
            .map((c) => `${chartX(c).toFixed(1)},${chartY(of(c)).toFixed(1)}`)
            .join(" ")}
          fill="none"
          stroke={stroke}
          strokeWidth={3}
          strokeDasharray={dash}
        />
      ))}
      <circle
        cx={chartX(around)}
        cy={chartY(waterKgM3(around))}
        r={5}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {inside(wax) && <circle cx={chartX(ball.wax_c)} cy={chartY(wax)} r={5} fill="currentColor" />}
      {TEMPS.ticks.map((temp) => (
        <text
          key={temp}
          x={chartX(temp)}
          y={CHART.foot + 18}
          fontSize={13}
          textAnchor="middle"
          className="fill-current"
        >
          {temp}
        </text>
      ))}
      <text x={CHART.width / 2} y={CHART.height - 12} fontSize={13} textAnchor="middle" className="fill-current">
        {w("axis")}
      </text>
    </svg>
  );
}

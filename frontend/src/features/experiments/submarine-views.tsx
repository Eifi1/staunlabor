/**
 * The drawings of the page of the submarine that does not hold its depth: `SeaView` and `BalanceChart`.
 *
 * Apart from `submarine-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `submarine-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/submarine.ts`); the boat's outline is this site's own, as long and as high as the depths beside it.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOTTOM_M, excessKg, LAYER_KG_M3, LAYER_M, TOP_M, TRIM_M, type Setup, type State } from "./simulate/submarine";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const WATER_HUE = 0;
const BOAT_HUE = 1;

/** The sea from the side: 80 m of depth over 205 units, and the boat to the same scale, 95 m long and 8.3 m high. */
const SEA = { width: 360, height: 280, top: 50, base: 255, boat: 222, long: 243, high: 21 } as const;
const seaY = (depth_m: number) => SEA.top + ((depth_m - TOP_M) / (BOTTOM_M - TOP_M)) * (SEA.base - SEA.top);

/** The boat from the side, its middle at the origin, its bow to the right. */
function Hull() {
  const hue = useChartHue();
  const [half, up] = [SEA.long / 2, SEA.high / 2];
  const outline =
    `M${-half},-2 Q${-half + 30},${-up} ${-half + 75},${-up} H${half - 45} Q${half - 8},${-up} ${half},-1 ` +
    `Q${half - 8},${up} ${half - 45},${up} H${-half + 75} Q${-half + 30},${up} ${-half},3 Z`;
  const tower = `M-14,${-up} L-10,${-up - 13} H18 L22,${-up} Z`;
  return (
    <g stroke={hue(BOAT_HUE)} strokeWidth={2} strokeLinejoin="round">
      <path d={tower} fill="var(--bg-surface-2)" />
      <path d={tower} fill={hue(BOAT_HUE)} fillOpacity={0.45} />
      <path d={outline} fill="var(--bg-surface-2)" />
      <path d={outline} fill={hue(BOAT_HUE)} fillOpacity={0.45} />
    </g>
  );
}

/** The water is three views wide: on a low window the view is narrower than its frame, and the sea must still fill it.
 *  The boat in the sea at its depth, the line it should keep, the denser water below; above, the time and the speed. */
export function SeaView({ setup, state, at_s }: { setup: Setup; state: State; at_s: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [layerTop, layerBase] = LAYER_M.map(seaY);
  const dark = (0.45 * setup.layer_kg_m3) / LAYER_KG_M3[1];
  const strips = 10;
  const strip = (layerBase - layerTop) / strips;
  const speed = formatNumber(100 * Math.abs(state.speed_m_s), 1, locale);
  return (
    <svg
      viewBox={`0 0 ${SEA.width} ${SEA.height}`}
      role="img"
      aria-label={t("experiments.submarine.view_sea")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={-SEA.width} width={3 * SEA.width} height={SEA.height} fill={hue(WATER_HUE)} fillOpacity={0.16} />
      {setup.layer_kg_m3 > 0 && (
        <g fill={hue(WATER_HUE)} data-testid="layer">
          {Array.from({ length: strips }, (_, k) => (
            <rect
              key={k}
              x={-SEA.width}
              y={layerTop + k * strip}
              width={3 * SEA.width}
              height={strip}
              fillOpacity={((k + 0.5) / strips) * dark}
            />
          ))}
          <rect x={-SEA.width} y={layerBase} width={3 * SEA.width} height={SEA.height - layerBase} fillOpacity={dark} />
        </g>
      )}
      <line
        x1={58}
        x2={2 * SEA.width}
        y1={seaY(TRIM_M)}
        y2={seaY(TRIM_M)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      <g transform={`translate(${SEA.boat} ${seaY(state.depth_m).toFixed(1)})`} data-testid="boat">
        <Hull />
      </g>
      <g fontSize={13} className="fill-current">
        {[TOP_M, 30, TRIM_M, 70, BOTTOM_M].map((depth) => (
          <text key={depth} x={10} y={seaY(depth) + 4.5}>
            {`${formatNumber(depth, 0, locale)}${NBSP}m`}
          </text>
        ))}
        <text x={10} y={19}>{`${formatNumber(at_s / 60, 1, locale)}${NBSP}min`}</text>
        <text x={SEA.width - 10} y={19} textAnchor="end">{`${speed}${NBSP}cm/s`}</text>
      </g>
    </svg>
  );
}

/** A line of the balance chart: a boat with the water in its tank, its colour, and its words in the legend if it has any. */
export interface Curve {
  key: string;
  setup: Setup;
  ballast_kg: number;
  hue: number;
  label?: string;
}

const CHART = { width: 360, height: 222, left: 46, right: 344, top: 32, base: 176, line: 19 } as const;
/** What the chart's half may span, kg: the first that holds every line. */
const SPANS = [500, 1000, 1500, 2000, 5000, 10_000, 20_000] as const;
/** The lines bend only at the layer's edges. */
const BENDS = [TOP_M, ...LAYER_M, BOTTOM_M];

/** What the boat is too light (left) or too heavy (right) by at every depth, the depth downward; the dot is the boat now. */
export function BalanceChart({ curves, now }: { curves: readonly Curve[]; now?: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.submarine.chart.${key}`);
  const most = Math.max(
    ...curves.flatMap(({ setup, ballast_kg }) => BENDS.map((z) => Math.abs(excessKg(setup, z, ballast_kg)))),
  );
  const span = SPANS.find((s) => s >= most) ?? SPANS[SPANS.length - 1];
  const middle = (CHART.left + CHART.right) / 2;
  const x = (kg: number) => middle + (kg / span) * (middle - CHART.left);
  const y = (depth_m: number) => CHART.top + ((depth_m - TOP_M) / (BOTTOM_M - TOP_M)) * (CHART.base - CHART.top);
  const labelled = curves.filter(({ label }) => label !== undefined);
  const height = CHART.height + labelled.length * CHART.line;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${height}`}
      role="img"
      aria-label={c("view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" fill="none" strokeWidth={1.2}>
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} />
        <line x1={middle} x2={middle} y1={CHART.top} y2={CHART.base} />
        <line x1={CHART.left} x2={CHART.right} y1={y(TRIM_M)} y2={y(TRIM_M)} strokeDasharray="4 4" />
      </g>
      {curves.map(({ key, setup, ballast_kg, hue: colour }) => (
        <polyline
          key={key}
          points={BENDS.map((z) => `${x(excessKg(setup, z, ballast_kg)).toFixed(1)},${y(z).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(colour)}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
      {now && (
        <circle
          cx={x(excessKg(curves[0].setup, now.depth_m, now.ballast_kg))}
          cy={y(now.depth_m)}
          r={6}
          fill={hue(curves[0].hue)}
          stroke="currentColor"
          strokeWidth={1.5}
          data-testid="now"
        />
      )}
      <g fontSize={12.5} className="fill-current">
        <text x={CHART.left} y={18}>
          {c("light")}
        </text>
        <text x={CHART.right} y={18} textAnchor="end">
          {c("heavy")}
        </text>
        {[TOP_M, TRIM_M, BOTTOM_M].map((depth) => (
          <text key={depth} x={CHART.left - 6} y={y(depth) + 4} textAnchor="end">
            {`${formatNumber(depth, 0, locale)}${NBSP}m`}
          </text>
        ))}
        {[-span, 0, span].map((kg) => (
          <text key={kg} x={x(kg)} y={CHART.base + 17} textAnchor={kg > 0 ? "end" : kg < 0 ? "start" : "middle"}>
            {formatNumber(kg, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 35} textAnchor="end">
          {c("kg")}
        </text>
        {labelled.map(({ key, label }, k) => (
          <text key={key} x={CHART.left + 4} y={CHART.height + 4 + k * CHART.line}>
            {label}
          </text>
        ))}
      </g>
      {labelled.map(({ key, hue: colour }, k) => (
        <line
          key={key}
          x1={14}
          x2={CHART.left - 6}
          y1={CHART.height + k * CHART.line}
          y2={CHART.height + k * CHART.line}
          stroke={hue(colour)}
          strokeWidth={3}
        />
      ))}
    </svg>
  );
}

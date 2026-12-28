/**
 * The drawings of the page of the water in the layer: `LayerView` with its `LayerKey`, `SharesChart`.
 *
 * Apart from `percolate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `percolate-sections.tsx` the text below it. Every number drawn is the port's (`simulate/percolate.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  average,
  CHART_LAYERS,
  CHART_SHARES,
  CHART_SIDE,
  THRESHOLD,
  type Soak,
  type Stream,
} from "./simulate/percolate";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's brown for the grains, its light blue for water that stands, its dark blue for water that flows. */
const HUE = { grain: 3, wet: 5, flow: 2, through: 0 } as const;

/** What a cell is drawn as, by its place in the list: a dry pore is the frame's ground and is not drawn. */
const LOOKS = [
  { hue: HUE.grain, opacity: 0.8 },
  { hue: HUE.wet, opacity: 0.45 },
  { hue: HUE.flow, opacity: 0.55 },
  { hue: HUE.flow, opacity: 0.78 },
  { hue: HUE.flow, opacity: 1 },
] as const;
/** From these shares of the strongest pore's flow on, a pore is drawn in the middle and in the strongest blue. */
const STRENGTH = [0.1, 0.4] as const;

/** The layer's square with the water above it and, once it leaks, below it. */
const LAYER = { width: 340, height: 348, left: 14, top: 18, size: 312, water: 12 } as const;

/** One path a look: a row's neighbouring cells of one look as one bar, so that 3600 cells are some hundred bars. */
function bars(side: number, look: (cell: number) => number): string[] {
  const unit = LAYER.size / side;
  const out = LOOKS.map(() => "");
  for (let row = 0; row < side; row++) {
    let from = 0;
    while (from < side) {
      const here = look(row * side + from);
      let to = from + 1;
      while (to < side && look(row * side + to) === here) to += 1;
      if (here >= 0) {
        const x = (LAYER.left + from * unit).toFixed(2);
        const y = (LAYER.top + row * unit).toFixed(2);
        const long = ((to - from) * unit).toFixed(2);
        out[here] += `M${x} ${y}h${long}v${unit.toFixed(2)}h-${long}z`;
      }
      from = to;
    }
  }
  return out;
}

/** The layer cut open: `steps` steps of the water's way in are shown, and the flow (`flow` not null) once it is steady. */
export function LayerView({
  side,
  cells,
  wet,
  steps,
  flow,
}: {
  side: number;
  cells: readonly boolean[];
  wet: Soak;
  steps: number;
  flow: Stream | null;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { width, height, left, top, size, water } = LAYER;
  const most = flow ? Math.max(...flow.through) : 0;
  const paths = bars(side, (cell) => {
    if (!cells[cell]) return 0;
    if (wet.times[cell] < 0 || wet.times[cell] >= steps) return -1;
    const share = flow && most > 0 ? flow.through[cell] / most : 0;
    if (share === 0) return 1;
    return share < STRENGTH[0] ? 2 : share < STRENGTH[1] ? 3 : 4;
  });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.percolate.view_layer")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      shapeRendering="crispEdges"
    >
      <rect x={left} y={top - water} width={size} height={water} fill={hue(HUE.flow)} />
      {LOOKS.map((look, i) => (
        <path key={i} d={paths[i]} fill={hue(look.hue)} fillOpacity={look.opacity} />
      ))}
      {flow && flow.outflow > 0 && <rect x={left} y={top + size} width={size} height={water} fill={hue(HUE.flow)} />}
      <rect x={left} y={top} width={size} height={size} fill="none" stroke="currentColor" />
    </svg>
  );
}

/** A colour and what it stands for. */
function Swatch({ hue, opacity, label }: { hue: string | null; opacity: number; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden>
        <rect x={0.5} y={0.5} width={11} height={11} fill={hue ?? "none"} fillOpacity={opacity} stroke="currentColor" />
      </svg>
      {label}
    </li>
  );
}

const KEY = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";

/** What the layer's colours stand for. */
export function LayerKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.percolate.key.${key}`);
  return (
    <ul className={KEY}>
      <Swatch hue={hue(HUE.grain)} opacity={LOOKS[0].opacity} label={k("grain")} />
      <Swatch hue={null} opacity={1} label={k("dry")} />
      <Swatch hue={hue(HUE.wet)} opacity={LOOKS[1].opacity} label={k("still")} />
      <Swatch hue={hue(HUE.flow)} opacity={1} label={k("flow")} />
    </ul>
  );
}

const CHART = { width: 340, height: 226, left: 40, right: 322, top: 14, base: 182 } as const;
const CURVES = [
  { key: "through", hue: HUE.through, dash: "2 4" },
  { key: "wet", hue: HUE.wet, dash: "8 4" },
  { key: "outflow", hue: HUE.flow, dash: undefined },
] as const;

/** Layers let through, pores wet and the outflow against the pores' share, each the average of the same drawn layers. */
export function SharesChart({ seed }: { seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = useMemo(
    () => CHART_SHARES.map((share) => ({ share, ...average(share, CHART_SIDE, CHART_LAYERS, seed) })),
    [seed],
  );
  const { left, right, top, base } = CHART;
  const least = CHART_SHARES[0];
  const x = (share: number) => left + ((share - least) / (1 - least)) * (right - left);
  const y = (part: number) => base - part * (base - top);
  const c = (key: string) => t(`experiments.percolate.chart.${key}`);
  const percent = (part: number) =>
    t("experiments.percolate.chart.percent", { value: formatNumber(100 * part, 0, locale) });
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.percolate.view_chart")}
        data-no-dock
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        {[0, 0.5, 1].map((part) => (
          <g key={part}>
            <line x1={left} x2={right} y1={y(part)} y2={y(part)} stroke="currentColor" strokeOpacity={part ? 0.2 : 1} />
            <text x={left - 5} y={y(part) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
              {percent(part)}
            </text>
          </g>
        ))}
        {[0.4, 0.6, 0.8, 1].map((share) => (
          <g key={share}>
            <line x1={x(share)} x2={x(share)} y1={base} y2={base + 4} stroke="currentColor" />
            <text x={x(share)} y={base + 16} fontSize={10.5} textAnchor="middle" className="fill-current">
              {percent(share)}
            </text>
          </g>
        ))}
        <text x={(left + right) / 2} y={base + 34} fontSize={10.5} textAnchor="middle" className="fill-current">
          {c("axis")}
        </text>
        <line x1={x(THRESHOLD)} x2={x(THRESHOLD)} y1={top} y2={base} stroke="currentColor" strokeWidth={1.2} />
        {CURVES.map((curve) => (
          <polyline
            key={curve.key}
            points={points.map((point) => `${x(point.share).toFixed(2)},${y(point[curve.key]).toFixed(2)}`).join(" ")}
            fill="none"
            stroke={hue(curve.hue)}
            strokeWidth={2.4}
            strokeDasharray={curve.dash}
          />
        ))}
      </svg>
      <ul className={KEY}>
        {CURVES.map((curve) => (
          <li key={curve.key} className="flex items-center gap-1.5">
            <svg viewBox="0 0 28 6" className="h-1.5 w-7 shrink-0" aria-hidden>
              <line
                x1={0}
                x2={28}
                y1={3}
                y2={3}
                stroke={hue(curve.hue)}
                strokeWidth={2.4}
                strokeDasharray={curve.dash}
              />
            </svg>
            {c(curve.key)}
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * The drawings of the page on the gas that turns liquid: `BoxView`, `SqueezeChart`, `VdwChart`.
 *
 * Apart from `condensing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `condensing-sections.tsx` the text below it, and this file the drawings. Every place, volume and pressure
 * drawn is the port's (`simulate/condensing.ts`).
 */

import { memo, useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COOL,
  CROWD,
  elapsedNs,
  SIGMA_NM,
  vdwBar,
  vdwCritical,
  vdwSaturation,
  WARM,
  WIDTH_NM,
  type Row,
  type Run,
} from "./simulate/condensing";
import { STAGE, VIEW_FRAME } from "./stage";

/** A crowded atom, and any other; the visitor's own run in the chart. */
const CROWDED_HUE = 0;
const LOOSE_HUE = 1;

/** The picture in its own units: the box's middle, units a nanometre, the foot's line. */
const VIEW = { width: 360, height: 324, x: 180, y: 148, scale: 36, foot: 312 } as const;

/** Where an atom is drawn: at its place, and again across the box where it reaches over a side. */
function copies(at: number, period: number, radius: number): number[] {
  if (at < radius) return [at, at + period];
  return at > period - radius ? [at, at - period] : [at];
}

/** The box from the front: crowded atoms full, the others as rings, the nearer ones larger and drawn over the farther. */
export function BoxView({ run }: { run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const scale = VIEW.scale * SIGMA_NM;
  const wide = run.box * scale;
  const [left, top] = [VIEW.x - wide / 2, VIEW.y - wide / 2];
  const widest = WIDTH_NM[1] * VIEW.scale;
  const [crowded, loose] = [hue(CROWDED_HUE), hue(LOOSE_HUE)];
  const place = (c: number) => (c - run.box * Math.floor(c / run.box)) * scale;
  const atoms = run.reading.neighbours
    .map((near, i) => ({
      i,
      near,
      x: place(run.x[3 * i]),
      y: place(run.x[3 * i + 1]),
      depth: place(run.x[3 * i + 2]) / wide,
    }))
    .sort((a, b) => a.depth - b.depth);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.condensing.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={left} y={top} width={wide} height={wide} />
      </clipPath>
      <rect
        x={VIEW.x - widest / 2}
        y={VIEW.y - widest / 2}
        width={widest}
        height={widest}
        fill="none"
        stroke="currentColor"
        strokeDasharray="2 6"
        opacity={0.5}
      />
      <g clipPath={`url(#${clip})`}>
        {atoms.flatMap(({ i, near, x, y, depth }) => {
          const full = near >= CROWD;
          const radius = (0.4 + 0.15 * depth) * scale;
          return copies(x, wide, radius).flatMap((cx, a) =>
            copies(y, wide, radius).map((cy, b) => (
              <circle
                key={`${i}-${a}-${b}`}
                cx={left + cx}
                cy={top + cy}
                r={full ? radius : radius - 0.8}
                fill={full ? crowded : "var(--bg-surface-2)"}
                stroke={full ? "var(--bg-surface-2)" : loose}
                strokeWidth={full ? 0.8 : 1.6}
                opacity={0.55 + 0.45 * depth}
              />
            )),
          );
        })}
      </g>
      <rect x={left} y={top} width={wide} height={wide} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <g fontSize={13} className="fill-current">
        <path d={`M14,${VIEW.foot - 4}h${VIEW.scale}`} stroke="currentColor" strokeWidth={2} />
        <text x={20 + VIEW.scale} y={VIEW.foot}>
          {`${formatNumber(1, 0, locale)}\u00a0nm`}
        </text>
        <text x={VIEW.x} y={VIEW.foot} fontWeight={600} textAnchor="middle">
          {`${formatNumber(run.reading.kelvin, 0, locale)}\u00a0K`}
        </text>
        <text x={VIEW.width - 14} y={VIEW.foot} textAnchor="end">
          {`${formatNumber(elapsedNs(run), 2, locale)}\u00a0ns`}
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
const FRAME = { width: 340, height: 220, left: 36, right: 326, top: 26, base: 176 } as const;

/** What a chart spans: volume across, L/mol, pressure up, bar. */
interface Span {
  across: readonly [number, number];
  up: readonly [number, number];
}
const SQUEEZE: Span = { across: [0, 1.2], up: [-20, 120] };
const VDW: Span = { across: [0, 0.5], up: [0, 120] };

const xOf = ({ across: [a, b] }: Span, v: number) => FRAME.left + ((v - a) / (b - a)) * (FRAME.right - FRAME.left);
/** A pressure's height; what lies outside the chart is drawn at its edge. */
const yOf = ({ up: [a, b] }: Span, bar: number) =>
  FRAME.base - ((Math.min(b, Math.max(a, bar)) - a) / (b - a)) * (FRAME.base - FRAME.top);
const line = (span: Span, points: readonly (readonly [number, number])[]) =>
  points.map(([v, bar]) => `${xOf(span, v).toFixed(1)},${yOf(span, bar).toFixed(1)}`).join(" ");

/** The axes: volume across, pressure up, and both axes' names. */
function Axes({ span, across, up }: { span: Span; across: readonly number[]; up: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base, height } = FRAME;
  return (
    <g fontSize={11} className="fill-current">
      <path d={`M${left},${top}V${base}M${left},${yOf(span, 0)}H${right}`} fill="none" stroke="currentColor" />
      {up.map((bar) => (
        <text key={bar} x={left - 5} y={yOf(span, bar) + 4} textAnchor="end">
          {formatNumber(bar, 0, locale)}
        </text>
      ))}
      {across.map((v) => (
        <g key={v}>
          <path d={`M${xOf(span, v)},${base}v4`} stroke="currentColor" />
          <text x={xOf(span, v)} y={base + 16} textAnchor="middle">
            {formatNumber(v, 1, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={13}>
        {t("experiments.condensing.chart.bar")}
      </text>
      <text x={right} y={height - 8} textAnchor="end">
        {t("experiments.condensing.chart.volume")}
      </text>
    </g>
  );
}

const pairs = (rows: readonly Row[]) => rows.map(([, volume, bar]) => [volume, bar] as const);

/** The pressure over the volume: the visitor's readings, and the two recorded squeezes behind them. */
export function SqueezeChart({ trace }: { trace: readonly (readonly [number, number])[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.condensing.chart.${key}`);
  const last = trace.length - 1;
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.condensing.view_chart")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes span={SQUEEZE} across={[0, 0.4, 0.8, 1.2]} up={[0, 40, 80, 120]} />
        <polyline points={line(SQUEEZE, pairs(WARM))} fill="none" stroke="currentColor" strokeWidth={2} />
        <polyline
          points={line(SQUEEZE, pairs(COOL))}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="5 4"
        />
        {trace.map(([volume, bar], k) => (
          <circle
            // The trail only grows at its end and loses its first: its place is its name.
            key={k}
            cx={xOf(SQUEEZE, volume)}
            cy={yOf(SQUEEZE, bar)}
            r={k === last ? 5 : 2.2}
            fill={hue(LOOSE_HUE)}
            opacity={k === last ? 1 : 0.5}
          />
        ))}
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(LOOSE_HUE)} dot>
          {c("yours")}
        </Key>
        <Key stroke="currentColor">{c("warm")}</Key>
        <Key stroke="currentColor" dash="5 4">
          {c("cool")}
        </Key>
      </p>
    </>
  );
}

const ZERO_K = 273.15;
const WARMER_K = ZERO_K + 50;
/** The curves begin a little above the molecules' own volume, L/mol, and are drawn from so many points. */
const FIRST_L = 0.05;
const POINTS = 180;

/** Van der Waals' curve at one temperature between two volumes. */
const curve = (kelvin: number, from: number, to: number) =>
  Array.from({ length: POINTS + 1 }, (_, k) => {
    const volume = from + ((to - from) * k) / POINTS;
    return [volume, vdwBar(kelvin, volume)] as const;
  });

/** Van der Waals' curves for carbon dioxide: at 0 °C with the loop and Maxwell's line, at the critical temperature, at 50 °C. */
export const VdwChart = memo(function VdwChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.condensing.vdw.${key}`);
  const [bar, liquid, gas] = vdwSaturation(ZERO_K);
  const [criticalK, criticalBar] = vdwCritical();
  const [cold, warm] = [hue(CROWDED_HUE), hue(LOOSE_HUE)];
  const loop = curve(ZERO_K, liquid, gas);
  // The critical volume is where the critical pressure stands on the critical curve: read off it, no second formula.
  const middle = curve(criticalK, liquid, gas).reduce((best, point) =>
    Math.abs(point[1] - criticalBar) < Math.abs(best[1] - criticalBar) ? point : best,
  );
  const beyond = (points: ReturnType<typeof curve>) => points.filter(([, p]) => p <= VDW.up[1]);
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.condensing.view_vdw")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes span={VDW} across={[0, 0.1, 0.2, 0.3, 0.4, 0.5]} up={[0, 40, 80, 120]} />
        <polygon points={line(VDW, loop)} fill={cold} opacity={0.2} />
        <polyline
          points={line(VDW, beyond(curve(WARMER_K, FIRST_L, 0.5)))}
          fill="none"
          stroke={warm}
          strokeWidth={2.2}
          strokeDasharray="9 3"
        />
        <polyline
          points={line(VDW, beyond(curve(criticalK, FIRST_L, 0.5)))}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
        <polyline points={line(VDW, loop)} fill="none" stroke={cold} strokeWidth={1.8} strokeDasharray="2 3" />
        <polyline
          points={line(VDW, [...beyond(curve(ZERO_K, FIRST_L, liquid)), [gas, bar], ...curve(ZERO_K, gas, 0.5)])}
          fill="none"
          stroke={cold}
          strokeWidth={2.4}
        />
        <circle cx={xOf(VDW, middle[0])} cy={yOf(VDW, criticalBar)} r={4} fill="currentColor" />
      </svg>
      <p className={LEGEND}>
        <Key stroke={warm} dash="9 3">
          {c("warm")}
        </Key>
        <Key stroke="currentColor">{c("critical")}</Key>
        <Key stroke={cold}>{c("cold")}</Key>
        <Key stroke={cold} dash="2 3">
          {c("loop")}
        </Key>
      </p>
    </>
  );
});

/**
 * The drawings of the melting sheet's page: `SheetView`, `HeatChart`, `ShareChart`.
 *
 * Apart from `melting-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `melting-sections.tsx` the text below it, and this file the drawings. Every place, temperature and energy
 * drawn is the port's (`simulate/melting.ts`).
 */

import { memo, useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { elapsedNs, RATIO, SIGMA_NM, WHOLE, type Row, type Run } from "./simulate/melting";
import { STAGE, VIEW_FRAME } from "./stage";

/** An atom with six neighbours, and any other; the visitor's own run in the chart. */
const SIX_HUE = 0;
const OTHER_HUE = 1;

/** The picture in its own units: the sheet's middle, the widest it may be drawn, units a σ, and an atom's radius. */
const VIEW = { width: 360, height: 300, middle: [146, 140], widest: 260, scale: 13.4, radius: 0.47 } as const;
/** The thermometer beside it, 0 to 60 K. */
const GLASS = { x: 326, top: 30, base: 226, most: 60, wide: 10, bulb: 11 } as const;

const wrapped = (v: number, period: number) => v - period * Math.floor(v / period);

/** Where an atom is drawn: at its place, and again across the box where it reaches over a side. */
function copies(at: number, period: number, radius: number): number[] {
  if (at < radius) return [at, at + period];
  return at > period - radius ? [at, at - period] : [at];
}

function Thermometer({ kelvin }: { kelvin: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { x, top, base, most, wide, bulb } = GLASS;
  const y = (k: number) => base - (Math.min(most, Math.max(0, k)) / most) * (base - top);
  return (
    <g fontSize={12} className="fill-current">
      <path d={`M${x},${y(kelvin)}V${base + bulb}`} stroke={hue(OTHER_HUE)} strokeWidth={wide - 3} />
      <circle cx={x} cy={base + bulb} r={bulb - 2} fill={hue(OTHER_HUE)} />
      <rect
        x={x - wide / 2}
        y={top - 6}
        width={wide}
        height={base - top + 8}
        rx={wide / 2}
        fill="none"
        stroke="currentColor"
      />
      {[0, 20, 40, 60].map((k) => (
        <g key={k}>
          <path d={`M${x - wide / 2 - 5},${y(k)}h5`} stroke="currentColor" />
          <text x={x - wide / 2 - 8} y={y(k) + 4} textAnchor="end">
            {formatNumber(k, 0, locale)}
          </text>
        </g>
      ))}
      <text x={x} y={base + 42} fontSize={14} fontWeight={600} textAnchor="middle">
        {`${formatNumber(kelvin, 0, locale)} K`}
      </text>
    </g>
  );
}

/** The sheet as it lies: atoms with six neighbours full, the others as rings; what leaves on one side comes in on the other. */
export function SheetView({ run }: { run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const scale = Math.min(VIEW.scale, VIEW.widest / run.box);
  const [wide, high] = [run.box * scale, run.box * RATIO * scale];
  const [left, top] = [VIEW.middle[0] - wide / 2, VIEW.middle[1] - high / 2];
  const radius = VIEW.radius * scale;
  const [six, other] = [hue(SIX_HUE), hue(OTHER_HUE)];
  const foot = VIEW.height - 10;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.melting.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={left} y={top} width={wide} height={high} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {run.x.flatMap((x, i) => {
          const ordered = run.reading.neighbours[i] === 6;
          return copies(wrapped(x, run.box) * scale, wide, radius).flatMap((cx, a) =>
            copies(wrapped(run.y[i], run.box * RATIO) * scale, high, radius).map((cy, b) => (
              <circle
                key={`${i}-${a}-${b}`}
                cx={left + cx}
                cy={top + cy}
                r={ordered ? radius : radius - 1}
                fill={ordered ? six : "none"}
                stroke={ordered ? "none" : other}
                strokeWidth={2}
              />
            )),
          );
        })}
      </g>
      <rect
        x={left}
        y={top}
        width={wide}
        height={high}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity={0.7}
      />
      <path d={`M16,${foot - 4}h${scale / SIGMA_NM}`} stroke="currentColor" strokeWidth={2} />
      <text x={22 + scale / SIGMA_NM} y={foot} fontSize={12} className="fill-current">
        {`${formatNumber(1, 0, locale)} nm`}
      </text>
      <text x={276} y={foot} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(elapsedNs(run), 2, locale)} ns`}
      </text>
      <Thermometer kelvin={run.reading.kelvin} />
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn, and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";
/** A chart's frame in its own units, and the heat across it, kJ/mol. */
const FRAME = { width: 340, height: 200, left: 34, right: 326, top: 26, base: 156, low: -0.2, high: 1.5 } as const;

const across = (heat: number) =>
  FRAME.left + ((heat - FRAME.low) / (FRAME.high - FRAME.low)) * (FRAME.right - FRAME.left);
const line = (points: readonly (readonly [number, number])[], y: (v: number) => number) =>
  points.map(([heat, v]) => `${across(heat).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

/** The axes: the heat put in across, `ticks` up, and both axes' names. */
function Axes({ ticks, digits, up, y }: { ticks: number[]; digits: number; up: string; y: (v: number) => number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base, height } = FRAME;
  return (
    <g fontSize={11} className="fill-current">
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      {ticks.map((v) => (
        <text key={v} x={left - 5} y={y(v) + 4} textAnchor="end">
          {formatNumber(v, digits, locale)}
        </text>
      ))}
      {[0, 0.5, 1, 1.5].map((heat) => (
        <g key={heat}>
          <path d={`M${across(heat)},${base}v4`} stroke="currentColor" />
          <text x={across(heat)} y={base + 16} textAnchor="middle">
            {formatNumber(heat, 1, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={13}>
        {up}
      </text>
      <text x={right} y={height - 7} textAnchor="end">
        {t("experiments.melting.chart.heat")}
      </text>
    </g>
  );
}

const kelvinUp = (k: number) => FRAME.base - (Math.min(60, k) / 60) * (FRAME.base - FRAME.top);

/** The temperature over the heat put in: the visitor's run, and the recorded one behind it. */
export function HeatChart({ trace, rows }: { trace: readonly (readonly [number, number])[]; rows: readonly Row[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.melting.chart.${key}`);
  const [heat, kelvin] = trace[trace.length - 1];
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.melting.view_chart")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes ticks={[0, 20, 40, 60]} digits={0} up={c("kelvin")} y={kelvinUp} />
        <polyline
          points={line(
            rows.map((row) => [row[0], row[1]] as const),
            kelvinUp,
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="5 4"
          opacity={0.7}
        />
        <polyline
          points={line(trace, kelvinUp)}
          fill="none"
          stroke={hue(OTHER_HUE)}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        <circle cx={across(heat)} cy={kelvinUp(kelvin)} r={4} fill={hue(OTHER_HUE)} />
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(OTHER_HUE)}>{c("yours")}</Key>
        <Key stroke="currentColor" dash="5 4">
          {c("recorded")}
        </Key>
      </p>
    </>
  );
}

const MOST_STORED = 1.2;
const energyUp = (v: number) => FRAME.base - (v / MOST_STORED) * (FRAME.base - FRAME.top);

/** Where the heat of the recorded run went: into motion, which the thermometer shows, or between the atoms. */
export const ShareChart = memo(function ShareChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.melting.share.${key}`);
  const stored = WHOLE.map(([heat, , , kept]) => [heat, kept] as const);
  const motion = WHOLE.map(([heat, , , kept]) => [heat, heat - kept] as const);
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.melting.view_share")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes ticks={[0, 0.4, 0.8, 1.2]} digits={1} up={c("energy")} y={energyUp} />
        <polyline points={line(motion, energyUp)} fill="none" stroke={hue(OTHER_HUE)} strokeWidth={2.4} />
        <polyline
          points={line(stored, energyUp)}
          fill="none"
          stroke={hue(SIX_HUE)}
          strokeWidth={2.4}
          strokeDasharray="8 3"
        />
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(OTHER_HUE)}>{c("motion")}</Key>
        <Key stroke={hue(SIX_HUE)} dash="8 3">
          {c("stored")}
        </Key>
      </p>
    </>
  );
});

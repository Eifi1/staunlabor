/**
 * The drawings of the pipe that beats copper: `PipeView` (the pipe cut open between chip and fins,
 * the water going round in it), `DropView` (the difference in temperature along the way, pipe
 * against copper rod), `LimitChart` (the most heat over the tilt) and `MeasuredChart` (the model's
 * limits against the measured ones).
 *
 * Apart from `heatpipe-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `heatpipe-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/heatpipe.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, MEASURED, PIPES, type PipeFigures, type Setup } from "./simulate/heatpipe";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 1;
const HOT_HUE = 2;
const VAPOUR_HUE = 3;
/** Letters over a line: a rim in the frame's own colour. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

// ── the pipe cut open ────────────────────────────────────────────────────────

/** The scene in its own units: the pipe turns about (x, y); 940 units a metre along it, its thickness drawn four times
 *  as large, or nothing could be seen in it. */
const SCENE = { width: 480, height: 330, x: 300, y: 165, perM: 940, thickPerM: 3800, wick: 7 };
/** Dots in each row of the wick and of the vapour. */
const ROW = 14;
const DOT = 5;

/** The dots of a row from `from` to `to`, moved on by the share `phase` of a dot's distance. */
function row(from: number, to: number, count: number, phase: number): number[] {
  const gap = (to - from) / count;
  const on = phase - Math.floor(phase);
  return Array.from({ length: count }, (_, k) => from + (k + on) * gap);
}

const path = (xs: number[], y: number) => xs.map((x) => `M${x.toFixed(1)},${y.toFixed(1)}h0`).join("");

/** The water going round: back in the wick from the cold end on the right, over the middle as vapour. A dry wick is
 *  empty along the heated part. */
function Water({ half, thick, heated, dry, clock }: PipeParts & { dry: boolean; clock: number }) {
  const hue = useChartHue();
  const inner = thick / 2 - 3;
  const start = dry ? -half + heated : -half + 4;
  const wick = row(half - 4, start, ROW, clock * 0.6);
  const vapour = [-1, 0, 1].map((k) =>
    path(row(-half + 8, half - 8, ROW - 4, clock * 1.8 + k * 0.37), k * (inner - SCENE.wick) * 0.5),
  );
  return (
    <g fill="none" strokeWidth={DOT} strokeLinecap="round">
      {[-1, 1].map((side) => (
        <path key={side} d={path(wick, side * (inner - SCENE.wick / 2))} stroke={hue(WATER_HUE)} />
      ))}
      <path d={vapour.join("")} stroke={hue(VAPOUR_HUE)} strokeOpacity={0.75} />
    </g>
  );
}

interface PipeParts {
  /** Half the pipe's length, its thickness and its heated length, in the scene's units. */
  half: number;
  thick: number;
  heated: number;
}

/** The copper wall cut open, the wick on its inside, the chip on the left and the fins on the right. */
function Body({ half, thick, heated, cooled }: PipeParts & { cooled: number }) {
  const hue = useChartHue();
  const inner = thick / 2 - 3;
  const fins = Array.from({ length: 7 }, (_, k) => half - cooled + ((k + 0.5) * cooled) / 7);
  return (
    <g>
      <rect x={-half - 6} y={thick / 2 + 2} width={heated + 6} height={12} rx={2} fill={hue(HOT_HUE)} />
      <g stroke="currentColor" strokeWidth={3} strokeOpacity={0.45}>
        {fins.map((x) => (
          <g key={x}>
            <line x1={x} x2={x} y1={thick / 2 + 2} y2={thick / 2 + 18} />
            <line x1={x} x2={x} y1={-thick / 2 - 2} y2={-thick / 2 - 18} />
          </g>
        ))}
      </g>
      {[-1, 1].map((side) => (
        <rect
          key={side}
          x={-half + 3}
          y={side < 0 ? -inner : inner - SCENE.wick}
          width={2 * half - 6}
          height={SCENE.wick}
          className="fill-current"
          fillOpacity={0.18}
        />
      ))}
      <rect
        x={-half}
        y={-thick / 2}
        width={2 * half}
        height={thick}
        rx={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={3.5}
      />
    </g>
  );
}

/**
 * The pipe between chip (left at the start) and fins, turned as far as the hot end is raised: water
 * creeps back in the wick, vapour streams through the middle. `clock` is the picture's own time.
 */
export function PipeView({ setup, shown, clock }: { setup: Setup; shown: PipeFigures; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const pipe = PIPES[setup.pipe];
  const parts = {
    half: (pipe.length_m * SCENE.perM) / 2,
    thick: pipe.outer_m * SCENE.thickPerM + 8,
    heated: pipe.heated_m * SCENE.perM,
  };
  const legend = [
    { key: "chip", mark: <rect x={-5} y={-5} width={10} height={10} fill={hue(HOT_HUE)} /> },
    { key: "vapour", mark: <circle r={DOT / 2 + 0.5} fill={hue(VAPOUR_HUE)} /> },
    { key: "water", mark: <circle r={DOT / 2 + 0.5} fill={hue(WATER_HUE)} /> },
    { key: "fins", mark: <path d="M-4,-5V5M0,-5V5M4,-5V5" stroke="currentColor" strokeWidth={2} /> },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.heatpipe.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${SCENE.x} ${SCENE.y}) rotate(${setup.tilt_deg})`}>
        <Body {...parts} cooled={pipe.cooled_m * SCENE.perM} />
        <Water {...parts} dry={!shown.wet} clock={clock} />
      </g>
      {legend.map(({ key, mark }, k) => (
        <g key={key} transform={`translate(14 ${16 + 17 * k})`}>
          {mark}
          <text x={12} y={4} fontSize={12} className="fill-current" {...RIM}>
            {t(`experiments.heatpipe.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── the two differences ──────────────────────────────────────────────────────

const BAR = { width: 480, height: 104, left: 12, right: 468, high: 16 };

/** The pipe's difference with one digit, or two where it is less than a tenth of a kelvin. */
export const dropDigits = (kelvin: number | null) => (kelvin !== null && kelvin < 0.095 ? 2 : 1);

/** The difference in temperature along the way as two bars on one scale: the pipe's, hardly to be seen, and the rod's. */
export function DropView({ shown }: { shown: PipeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.heatpipe.drop.${key}`, o);
  const { left, right, high } = BAR;
  const rows = [
    {
      key: "pipe",
      fill: hue(WATER_HUE),
      kelvin: shown.pipe_k,
      text:
        shown.pipe_k === null
          ? w("dry")
          : w("pipe", { k: formatNumber(shown.pipe_k, dropDigits(shown.pipe_k), locale) }),
    },
    {
      key: "rod",
      fill: hue(HOT_HUE),
      kelvin: shown.rod_k,
      text: w("rod", { k: formatNumber(shown.rod_k, 0, locale) }),
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${BAR.height}`}
      role="img"
      aria-label={t("experiments.heatpipe.view_drop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, fill, kelvin, text }, k) => (
        <g key={key}>
          <text x={left} y={18 + 48 * k} fontSize={13} className="fill-current">
            {text}
          </text>
          {kelvin !== null && (
            <rect
              x={left}
              y={25 + 48 * k}
              width={Math.max(1.5, (kelvin / shown.rod_k) * (right - left))}
              height={high}
              fill={fill}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

// ── the charts ───────────────────────────────────────────────────────────────

const CHART = { width: 440, height: 250, left: 44, right: 424, top: 26, base: 204 };

/** A chart's frame: the grid, the axes with their numbers and words. */
function Axes({
  words,
  xs,
  ys,
  x,
  y,
}: {
  words: string;
  xs: number[];
  ys: number[];
  x: (v: number) => number;
  y: (v: number) => number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  return (
    <g>
      {ys.map((v) => (
        <line key={v} x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={6} y={14}>
          {t(`experiments.heatpipe.${words}.up`)}
        </text>
        <text x={right} y={base + 34} textAnchor="end">
          {t(`experiments.heatpipe.${words}.along`)}
        </text>
        {ys.map((v) => (
          <text key={v} x={left - 5} y={y(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {xs.map((v) => (
          <text key={v} x={x(v)} y={base + 15} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
      </g>
    </g>
  );
}

/** A chart's legend: a mark and its words in each line, from (x, y) down. */
function Legend({
  words,
  x,
  y,
  rows,
}: {
  words: string;
  x: number;
  y: number;
  rows: { key: string; mark: ReactNode }[];
}) {
  const { t } = useTranslation();
  return (
    <>
      {rows.map(({ key, mark }, k) => (
        <g key={key} transform={`translate(${x} ${y + 16 * k})`}>
          {mark}
          <text x={15} y={4} fontSize={11} className="fill-current" {...RIM}>
            {t(`experiments.heatpipe.${words}.${key}`)}
          </text>
        </g>
      ))}
    </>
  );
}

/** The most heat the pipe carries over the tilt, at the temperature set, and where the setup stands. */
export function LimitChart({ setup, shown }: { setup: Setup; shown: PipeFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (tilt: number) => left + ((tilt + 90) / 180) * (right - left);
  const y = (watts: number) => base - (watts / 180) * (base - top);
  const line = Array.from({ length: 61 }, (_, k) => {
    const tilt = -90 + 3 * k;
    return `${x(tilt).toFixed(1)},${y(figures({ ...setup, tilt_deg: tilt }).limit_w).toFixed(1)}`;
  }).join(" ");
  const point = hue(shown.wet ? VAPOUR_HUE : HOT_HUE);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.heatpipe.view_limit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${left},${base} ${line} ${right},${base}`} fill={hue(WATER_HUE)} fillOpacity={0.15} />
      <Axes words="limit" xs={[-90, -45, 0, 45, 90]} ys={[0, 40, 80, 120, 160]} x={x} y={y} />
      <polyline points={line} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.6} />
      <circle cx={x(setup.tilt_deg)} cy={y(setup.heat_w)} r={6} fill={point} {...RIM} strokeWidth={2} />
      <Legend
        words="limit"
        x={272}
        y={38}
        rows={[
          { key: "most", mark: <line x1={-9} x2={9} stroke={hue(WATER_HUE)} strokeWidth={3} /> },
          { key: "now", mark: <circle r={5} fill={point} /> },
        ]}
      />
    </svg>
  );
}

/** The model's limits over the six measured ones: on the line they agree; two are fitted. */
export function MeasuredChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (watts: number) => left + (watts / 160) * (right - left);
  const y = (watts: number) => base - (watts / 160) * (base - top);
  const fitted = { fill: hue(VAPOUR_HUE) };
  const tested = { fill: "none", stroke: hue(HOT_HUE), strokeWidth: 2.4 };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.heatpipe.view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes words="measured" xs={[0, 40, 80, 120, 160]} ys={[0, 40, 80, 120, 160]} x={x} y={y} />
      <line x1={left} y1={base} x2={right} y2={top} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="5 4" />
      {MEASURED.map(([pipe, tilt_deg, temp_c, heat_w], k) => (
        <circle
          key={`${pipe}${tilt_deg}`}
          cx={x(heat_w)}
          cy={y(figures({ pipe, tilt_deg, temp_c, heat_w }).limit_w)}
          r={5}
          {...(k < 2 ? fitted : tested)}
        />
      ))}
      <Legend
        words="measured"
        x={64}
        y={38}
        rows={[
          { key: "equal", mark: <line x1={-9} x2={9} stroke="currentColor" strokeDasharray="5 4" /> },
          { key: "fitted", mark: <circle r={5} {...fitted} /> },
          { key: "tested", mark: <circle r={5} {...tested} /> },
        ]}
      />
    </svg>
  );
}

/**
 * The drawings of the tent peg's page: `PitchView`, `LineChart`, `ForcesView`, `LeanChart`, and how a force is written.
 *
 * Apart from `tentpeg-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `tentpeg-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/tentpeg.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LINE_DEG, MEASURED_LEAN, WIND_N, holdN, pullN, type Pitch, type TentpegFigures } from "./simulate/tentpeg";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A force as the page writes it: tenths below 10 N, whole newtons from there. */
export function forceText(newtons: number, locale: string): string {
  return `${formatNumber(newtons, newtons < 9.95 ? 1 : 0, locale)}${NBSP}N`;
}

/** Whether the peg is drawn, and said, to give way: it must also show in the rounded figures. */
export function givesWay(shown: TentpegFigures, locale: string): boolean {
  return !shown.holds && forceText(shown.pull_n, locale) !== forceText(shown.hold_n, locale);
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
type Point = readonly [number, number];
const at = ([x, y]: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;
/** From `from`, `long` along the direction `[x, y]` of length 1. */
const along = ([x, y]: Point, [dx, dy]: Point, long: number): Point => [x + long * dx, y + long * dy];

/** An arrow from `from` to `to`, its head part of its length; nothing where it would be shorter than its line is thick. */
function Arrow({ from, to, colour, id }: { from: Point; to: Point; colour: string; id?: string }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (long < 3) return null;
  const way: Point = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const head = Math.min(11, 0.6 * long);
  const neck = along(to, way, -head);
  const side: Point = [-way[1], way[0]];
  return (
    <g data-testid={id} stroke={colour} fill={colour}>
      <path d={`M${at(from)} L${at(neck)}`} strokeWidth={3} />
      <path d={`M${at(to)} L${at(along(neck, side, 0.45 * head))} L${at(along(neck, side, -0.45 * head))} Z`} />
    </g>
  );
}

/**
 * The scene in its own units: where the peg goes in, the most room for pole and line, how far a peg given way stands out, the
 * strongest wind's arrow (it blows at the pole's top from the free side, where the steepest line still leaves it room).
 */
const SCENE = { width: 520, height: 300, left: 150, ground: 180, high: 132, wide: 270, out: 34, wind: 180 } as const;
const PEG = { long: 100, short: 67, head: 13 } as const;

/** The tent's edge with its pole, the line, the peg in the ground and the wind; the peg half drawn out when it gives way. */
export function PitchView({ pitch, shown }: { pitch: Pitch; shown: TentpegFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.tentpeg.scene.${key}`, values);
  const degrees = (value: number) => `${formatNumber(value, 0, locale)}°`;
  const out = givesWay(shown, locale);
  const high = Math.min(SCENE.high, SCENE.wide / shown.reach_m);
  const top: Point = [SCENE.left + high * shown.reach_m, SCENE.ground - high];
  const lean = radians(pitch.lean_deg);
  const up: Point = [-Math.sin(lean), -Math.cos(lean)];
  const hole: Point = [SCENE.left, SCENE.ground];
  const entry = out ? along(hole, up, SCENE.out) : hole;
  const long = pitch.peg.endsWith("long") ? PEG.long : PEG.short;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tentpeg.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.width / 2} y={24} fontSize={15} textAnchor="middle" className="fill-current">
        {s("forces", { pull: forceText(shown.pull_n, locale), hold: forceText(shown.hold_n, locale) })}
      </text>
      <rect
        x={0}
        y={SCENE.ground}
        width={SCENE.width}
        height={SCENE.height - SCENE.ground}
        fill={hue(3)}
        fillOpacity={0.16}
      />
      <path d={`M0,${SCENE.ground} H${SCENE.width}`} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M${at(top)} L${top[0] + 70},${SCENE.ground} H${top[0]} Z`}
        fill={hue(2)}
        fillOpacity={0.25}
        stroke={hue(2)}
      />
      <path d={`M${top[0]},${SCENE.ground} V${top[1] - 4}`} stroke="currentColor" strokeWidth={5} />
      <Arrow from={[top[0] - (SCENE.wind * pitch.wind_n) / WIND_N[1], top[1]]} to={top} colour={hue(1)} id="wind" />
      {out && (
        <path
          d={`M${at(hole)} L${at(along(hole, up, -long))}`}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="3 4"
        />
      )}
      <path
        data-testid={out ? "peg-out" : "peg"}
        d={`M${at(along(entry, up, PEG.head))} L${at(along(entry, up, -long))}`}
        stroke="currentColor"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path d={`M${at(entry)} L${at(top)}`} stroke={hue(0)} strokeWidth={2.5} />
      <g fontSize={15} className="fill-current">
        <text x={12} y={SCENE.ground - 50}>
          {s("line", { angle: degrees(pitch.line_deg) })}
        </text>
        <text x={12} y={SCENE.ground + 24}>
          {s("peg", { angle: degrees(pitch.lean_deg) })}
        </text>
      </g>
    </svg>
  );
}

/** A chart in its own units; its legend stands above it. */
const CHART = { width: 340, height: 250, left: 46, right: 326, top: 58, base: 202 } as const;
const SAMPLES = 55;

/** The next round number up. */
function roundUp(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 3, 4, 6, 8].find((m) => m * ten >= value) ?? 10) * ten;
}

const curveOf = (points: Point[]) => points.map((point, k) => `${k ? "L" : "M"}${at(point)}`).join(" ");

/** The legend's two rows, the frame and the axes' numbers, the same for both charts. */
function ChartFrame({
  rows,
  ticks,
  levels,
  x,
  y,
  axis,
}: {
  rows: readonly { text: string; colour: string; dash?: string }[];
  ticks: readonly number[];
  levels: readonly { value: number; text: string }[];
  x: (value: number) => number;
  y: (value: number) => number;
  axis: string;
}) {
  const locale = useLocale();
  return (
    <g fontSize={12} className="fill-current">
      {rows.map(({ text, colour, dash }, k) => (
        <g key={text}>
          <path d={`M10,${14 + 18 * k} h22`} stroke={colour} strokeWidth={3} strokeDasharray={dash} />
          <text x={38} y={18 + 18 * k}>
            {text}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {levels.map(({ value, text }) => (
        <text key={value} x={CHART.left - 6} y={y(value) + 4} textAnchor="end">
          {text}
        </text>
      ))}
      {ticks.map((tick) => (
        <text key={tick} x={x(tick)} y={CHART.base + 17} textAnchor="middle">
          {formatNumber(tick, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 37} textAnchor="end">
        {axis}
      </text>
    </g>
  );
}

/** What the line pulls with and what the peg holds, over the line's slope; the dots are the reader's line. */
export function LineChart({ pitch, shown }: { pitch: Pitch; shown: TentpegFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tentpeg.chart.${key}`);
  const [from, to] = LINE_DEG;
  const slopes = Array.from({ length: SAMPLES + 1 }, (_, k) => from + ((to - from) * k) / SAMPLES);
  const holds = slopes.map((slope) => holdN(pitch.peg, slope, pitch.lean_deg));
  const most = roundUp(Math.max(...holds, shown.pull_n));
  const x = (slope: number) => CHART.left + ((slope - from) / (to - from)) * (CHART.right - CHART.left);
  const y = (newtons: number) => CHART.base - (newtons / most) * (CHART.base - CHART.top);
  const pulls = slopes.map((slope): Point => [slope, pullN(pitch.wind_n, slope)]).filter(([, pull]) => pull <= most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tentpeg.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame
        rows={[
          { text: c("hold"), colour: hue(2) },
          { text: c("pull"), colour: hue(0), dash: "7 4" },
        ]}
        ticks={[15, 30, 45, 60]}
        levels={[0, most / 2, most].map((value) => ({
          value,
          text: formatNumber(value, Number.isInteger(value) ? 0 : 1, locale),
        }))}
        x={x}
        y={y}
        axis={c("slope")}
      />
      <path
        d={curveOf(holds.map((hold, k): Point => [x(slopes[k]), y(hold)]))}
        fill="none"
        stroke={hue(2)}
        strokeWidth={2.5}
      />
      <path
        d={curveOf(pulls.map(([slope, pull]): Point => [x(slope), y(pull)]))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
        strokeDasharray="7 4"
      />
      <circle cx={x(pitch.line_deg)} cy={y(shown.hold_n)} r={5} fill={hue(2)} stroke="currentColor" />
      <circle cx={x(pitch.line_deg)} cy={y(shown.pull_n)} r={5} fill={hue(0)} stroke="currentColor" />
    </svg>
  );
}

/** The forces in their own units: where the line grips the peg, how long the whole pull is drawn. */
const FORCES = { width: 340, height: 262, grip: [120, 118] as Point, pull: 100, peg: 80 } as const;

/** The pull taken apart at the peg: along it and square to it, each as its share of the whole. */
export function ForcesView({ pitch, shown }: { pitch: Pitch; shown: TentpegFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, newtons: number) =>
    t(`experiments.tentpeg.scene.${key}`, { force: forceText(Math.abs(newtons), locale) });
  const { grip, pull } = FORCES;
  const [line, lean] = [radians(pitch.line_deg), radians(pitch.lean_deg)];
  const up: Point = [-Math.sin(lean), -Math.cos(lean)];
  const side: Point = [Math.cos(lean), -Math.sin(lean)];
  const whole = along(grip, [Math.cos(line), -Math.sin(line)], pull);
  const out = along(grip, up, pull * Math.sin(line - lean));
  const across = along(grip, side, pull * Math.cos(line - lean));
  const rows = [
    { key: "whole", text: s("whole", shown.pull_n), colour: hue(0) },
    { key: "across", text: s("across", shown.across_n), colour: hue(2) },
    { key: "along", text: s(shown.along_n < 0 ? "in" : "out", shown.along_n), colour: hue(1) },
  ];
  return (
    <svg
      viewBox={`0 0 ${FORCES.width} ${FORCES.height}`}
      role="img"
      aria-label={t("experiments.tentpeg.view_forces")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M8,${grip[1]} H${FORCES.width - 8}`} stroke="currentColor" />
      <path
        d={`M${at(along(grip, up, 9))} L${at(along(grip, up, -FORCES.peg))}`}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path
        d={`M${at(out)} L${at(whole)} L${at(across)}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 4"
      />
      <Arrow from={grip} to={across} colour={hue(2)} />
      <Arrow from={grip} to={out} colour={hue(1)} />
      <Arrow from={grip} to={whole} colour={hue(0)} />
      {rows.map(({ key, text, colour }, k) => (
        <g key={key}>
          <path d={`M12,${215 + 18 * k} h22`} stroke={colour} strokeWidth={3} />
          <text x={42} y={219 + 18 * k} fontSize={12} className="fill-current">
            {text}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The lean's chart: degrees along, the hold against the upright peg's up. */
const LEANS = { to: 60, most: 2.5, line: 45 } as const;

/** What a lean brings against the upright peg, the line at 45 degrees: the model's curve and the guide's three points. */
export function LeanChart({ peg }: { peg: Pitch["peg"] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tentpeg.chart.${key}`);
  const x = (lean: number) => CHART.left + (lean / LEANS.to) * (CHART.right - CHART.left);
  const y = (times: number) => CHART.base - (times / LEANS.most) * (CHART.base - CHART.top);
  const upright = holdN(peg, LEANS.line, 0);
  const curve = Array.from({ length: SAMPLES + 1 }, (_, k): Point => {
    const lean = (LEANS.to * k) / SAMPLES;
    return [x(lean), y(holdN(peg, LEANS.line, lean) / upright)];
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tentpeg.view_lean")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame
        rows={[
          { text: c("model"), colour: hue(2) },
          { text: c("measured"), colour: hue(1), dash: "3 3" },
        ]}
        ticks={[0, 15, 30, 45, 60]}
        levels={[0, 1, 2].map((value) => ({ value, text: formatNumber(value, 0, locale) }))}
        x={x}
        y={y}
        axis={c("lean")}
      />
      <path d={curveOf(curve)} fill="none" stroke={hue(2)} strokeWidth={2.5} />
      <path
        d={curveOf(MEASURED_LEAN.map(([lean, times]): Point => [x(lean), y(times)]))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2}
        strokeDasharray="3 3"
      />
      {MEASURED_LEAN.map(([lean, times]) => (
        <circle key={lean} cx={x(lean)} cy={y(times)} r={5} fill={hue(1)} stroke="currentColor" />
      ))}
    </svg>
  );
}

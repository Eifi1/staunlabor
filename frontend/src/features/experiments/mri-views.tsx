/**
 * The drawings of the page of the echo out of the water: `SceneView` (the arrows and the signal),
 * `PictureView` (the row through a head), `AheadChart` (who runs ahead, and is behind).
 *
 * Apart from `mri-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `mri-sections.tsx` the text below it, and this file the
 * drawings. Every arrow, height and brightness drawn is the port's (`simulate/mri.ts`).
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  aheadTurns,
  arrow,
  picture,
  pitchHzMm,
  signal,
  SPAN_MM,
  T2_MS,
  WINDOW_MS,
  type MriFigures,
  type Scan,
} from "./simulate/mri";
import { STAGE, VIEW_FRAME } from "./stage";

const FAST_HUE = 0;
const SLOW_HUE = 4;
const SIGNAL_HUE = 1;

/** The scene in its own units: the arrows' circle on the left, the signal's chart on the right. */
const SCENE = { width: 560, height: 280, cx: 124, cy: 154, r: 100, left: 286, right: 540, top: 62, base: 236 };
/** The arrows drawn, spread by the golden ratio: evenly spaced ones would all meet again by
 *  themselves after a while, which the many of the model do not. */
const PLACES = Array.from({ length: 25 }, (_, i) => 2 * (((i + 0.5) * 0.6180339887498949) % 1) - 1);
/** The signal's curve, a point every half millisecond. */
const TIMES = Array.from({ length: 2 * WINDOW_MS + 1 }, (_, i) => i / 2);

const timeX = (ms: number) => SCENE.left + (ms / WINDOW_MS) * (SCENE.right - SCENE.left);
const heightY = (share: number) => SCENE.base - share * (SCENE.base - SCENE.top);
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The arrows from above, the start's direction up, those who run ahead turning clockwise; the
 *  thick one is their mean, which the coil hears. */
function Arrows({ scan, tMs }: { scan: Scan; tMs: number }) {
  const hue = useChartHue();
  const { cx, cy, r } = SCENE;
  const at = ([x, y]: readonly [number, number]) => [cx + r * y, cy - r * x] as const;
  const tips = PLACES.map((place) => at(arrow(scan, place, tMs)));
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <line x1={cx} y1={cy - r} x2={cx} y2={cy - r - 8} stroke="currentColor" strokeOpacity={0.6} />
      {tips.map(([x, y], i) => (
        <g key={i} stroke={hue(PLACES[i] > 0 ? FAST_HUE : SLOW_HUE)} fill={hue(PLACES[i] > 0 ? FAST_HUE : SLOW_HUE)}>
          <line x1={cx} y1={cy} x2={x} y2={y} strokeWidth={2} strokeOpacity={0.75} />
          <circle cx={x} cy={y} r={3.5} stroke="none" />
        </g>
      ))}
      <circle cx={cx} cy={cy} r={3} fill="currentColor" />
    </>
  );
}

/** The signal over the time: the way so far strong, the way to come faint, dashed the most the
 *  tissue allows, the two pulses and the echo marked. */
const SignalCurve = memo(function SignalCurve({ scan, echoMs, step }: { scan: Scan; echoMs: number; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = useMemo(() => TIMES.map((ms) => [timeX(ms), heightY(signal(scan, ms))] as const), [scan]);
  const most = TIMES.filter((ms) => ms % 5 === 0).map(
    (ms) => [timeX(ms), heightY(Math.exp(-ms / T2_MS[scan.tissue]))] as const,
  );
  const turned = scan.flip_deg > 0;
  return (
    <>
      <line x1={SCENE.left} y1={SCENE.base} x2={SCENE.right} y2={SCENE.base} stroke="currentColor" />
      <polyline points={points(most)} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 4" />
      <polyline points={points(curve)} fill="none" stroke={hue(SIGNAL_HUE)} strokeWidth={2} strokeOpacity={0.35} />
      <polyline points={points(curve.slice(0, step + 1))} fill="none" stroke={hue(SIGNAL_HUE)} strokeWidth={3.5} />
      {[0, ...(turned ? [scan.tau_ms] : [])].map((ms, i) => (
        <g key={i}>
          <line x1={timeX(ms)} y1={SCENE.top - 14} x2={timeX(ms)} y2={SCENE.base} stroke="currentColor" />
          {/* Side by side, not on each other, when the second pulse follows at once. */}
          <text
            x={timeX(ms) + (scan.tau_ms < 12 && turned ? 12 * i - 4 : 0)}
            y={SCENE.top - 20}
            fontSize={16}
            textAnchor="middle"
            className="fill-current"
          >
            {`${i + 1}`}
          </text>
        </g>
      ))}
      {turned && <path d={`M${timeX(echoMs)},${SCENE.base + 2} l-6,10 h12 Z`} fill={hue(SIGNAL_HUE)} />}
      {[0, 100, 200].map((ms) => (
        <text key={ms} x={timeX(ms)} y={SCENE.base + 30} fontSize={15} textAnchor="middle" className="fill-current">
          {formatNumber(ms, 0, locale)}
        </text>
      ))}
      <text x={timeX(150)} y={SCENE.base + 30} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.mri.scene.ms")}
      </text>
    </>
  );
});

/** The crowd of arrows seen along the field, and the signal they make together. */
export function SceneView({ scan, shown, tMs }: { scan: Scan; shown: MriFigures; tMs: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.mri.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mri.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={24} fontSize={17} className="fill-current">
        {w("arrows")}
      </text>
      <text x={SCENE.left - 6} y={24} fontSize={17} className="fill-current">
        {w("signal")}
      </text>
      <Arrows scan={scan} tMs={tMs} />
      <SignalCurve scan={scan} echoMs={shown.echo_ms} step={Math.floor(2 * tMs)} />
      <circle cx={timeX(tMs)} cy={heightY(signal(scan, tMs))} r={5.5} fill="currentColor" />
    </svg>
  );
}

/** The row's drawing: the picture as a scanner prints it above, its brightness as a curve below. */
const LINE = { width: 560, height: 282, left: 24, right: 536, strip: 40, tall: 60, base: 226, top: 126 };
const lineX = (mm: number) => LINE.left + ((mm + SPAN_MM / 2) / SPAN_MM) * (LINE.right - LINE.left);
const lineY = (share: number) => LINE.base - share * (LINE.base - LINE.top);
/** Where the tissues' names stand over the strip, mm. */
const NAMES = [
  ["grey", -71],
  ["white", -38],
  ["fluid", 0],
  ["white", 38],
  ["grey", 71],
] as const;

/** The row through a head as the echo gives it back: as grey tones, the brightest white, and as
 *  a curve; below it the place and the pitch the gradient gives it. */
export const PictureView = memo(function PictureView({ scan }: { scan: Scan }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const row = useMemo(() => picture(scan), [scan]);
  const most = Math.max(...row);
  const step = SPAN_MM / (row.length - 1);
  const place = (i: number) => i * step - SPAN_MM / 2;
  const tone = (v: number) => (most > 0 ? Math.round((255 * Math.max(0, v)) / most) : 0);
  const n = (v: number) => formatNumber(v, 0, locale);
  const wide = (LINE.right - LINE.left) / (row.length - 1);
  return (
    <svg
      viewBox={`0 0 ${LINE.width} ${LINE.height}`}
      role="img"
      aria-label={t("experiments.mri.view_picture")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {NAMES.map(([name, mm]) => (
        <text key={mm} x={lineX(mm)} y={26} fontSize={16} textAnchor="middle" className="fill-current">
          {t(`experiments.mri.tissues.${name}`)}
        </text>
      ))}
      <rect x={LINE.left} y={LINE.strip} width={LINE.right - LINE.left} height={LINE.tall} fill="black" />
      {row.slice(1, -1).map((v, i) => (
        <rect
          key={i}
          x={lineX(place(i + 1)) - wide / 2}
          y={LINE.strip}
          width={wide + 0.4}
          height={LINE.tall}
          fill={`rgb(${tone(v)},${tone(v)},${tone(v)})`}
          shapeRendering="crispEdges"
        />
      ))}
      <line x1={LINE.left} y1={LINE.base} x2={LINE.right} y2={LINE.base} stroke="currentColor" />
      <polyline
        points={points(row.map((v, i) => [lineX(place(i)), lineY(v)] as const))}
        fill="none"
        stroke={hue(SIGNAL_HUE)}
        strokeWidth={2.5}
      />
      {[-80, -40, 0, 40, 80].map((mm) => (
        <g key={mm} fontSize={15} textAnchor="middle" className="fill-current">
          <text x={lineX(mm)} y={LINE.base + 22}>
            {mm === 80 ? `${n(mm)} mm` : n(mm)}
          </text>
          <text x={lineX(mm)} y={LINE.base + 44}>
            {mm === 80 ? `+${n((mm * pitchHzMm()) / 1000)} kHz` : n((mm * pitchHzMm()) / 1000)}
          </text>
        </g>
      ))}
    </svg>
  );
});

/** The chart of the trick: turns ahead of the mean arrow over the time. */
const AHEAD = { width: 360, height: 220, left: 44, right: 346, top: 30, base: 188, end: 130, most: 2 };
const aheadX = (ms: number) => AHEAD.left + (ms / AHEAD.end) * (AHEAD.right - AHEAD.left);
const aheadY = (turns: number) => (AHEAD.top + AHEAD.base) / 2 - (turns / AHEAD.most) * ((AHEAD.base - AHEAD.top) / 2);

/** Five arrows, from the fastest to the slowest: apart up to the second pulse, which makes the
 *  first the last, and together again when the same time has passed once more. */
export function AheadChart({ scan }: { scan: Scan }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.mri.ahead.${key}`);
  const tau = scan.tau_ms;
  return (
    <svg
      viewBox={`0 0 ${AHEAD.width} ${AHEAD.height}`}
      role="img"
      aria-label={t("experiments.mri.view_ahead")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={AHEAD.left} y1={aheadY(0)} x2={AHEAD.right} y2={aheadY(0)} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={AHEAD.left} y1={AHEAD.top} x2={AHEAD.left} y2={AHEAD.base} stroke="currentColor" />
      <line x1={AHEAD.left} y1={AHEAD.base} x2={AHEAD.right} y2={AHEAD.base} stroke="currentColor" />
      {[tau, 2 * tau].map((ms, i) => (
        <g key={ms}>
          <line
            x1={aheadX(ms)}
            y1={AHEAD.top - 6}
            x2={aheadX(ms)}
            y2={AHEAD.base}
            stroke="currentColor"
            strokeDasharray="3 3"
          />
          <text x={aheadX(ms)} y={AHEAD.top - 12} fontSize={12} textAnchor="middle" className="fill-current">
            {w(i === 0 ? "pulse" : "echo")}
          </text>
        </g>
      ))}
      {[1, 0.5, 0, -0.5, -1].map((place) => {
        const way = [0, tau - 1e-9, tau, AHEAD.end].map(
          (ms) => [aheadX(ms), aheadY(aheadTurns(scan, place, ms))] as const,
        );
        const colour = place === 0 ? "currentColor" : hue(place > 0 ? FAST_HUE : SLOW_HUE);
        return (
          <g key={place} fill="none" stroke={colour} strokeWidth={Math.abs(place) === 1 ? 3 : 2}>
            <polyline points={points(way.slice(0, 2))} />
            <polyline points={points(way.slice(2))} />
          </g>
        );
      })}
      {[-1, 0, 1].map((turns) => (
        <text
          key={turns}
          x={AHEAD.left - 6}
          y={aheadY(turns) + 4}
          fontSize={12}
          textAnchor="end"
          className="fill-current"
        >
          {turns > 0 ? `+${formatNumber(turns, 0, locale)}` : formatNumber(turns, 0, locale)}
        </text>
      ))}
      {[0, 50, 100].map((ms) => (
        <text key={ms} x={aheadX(ms)} y={AHEAD.base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {ms === 100 ? `${formatNumber(ms, 0, locale)} ms` : formatNumber(ms, 0, locale)}
        </text>
      ))}
    </svg>
  );
}

/**
 * The drawings of the echo tube's page: `TubeView`, `TraceChart`,
 * `SpectrumChart`, `ArrivalChart`.
 *
 * Apart from `echo-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `echo-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/echo.ts`); the tube's
 * drawing only folds a distance run into a place in the tube.
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CALL_AT_S,
  HIGHEST_HZ,
  crossArrivalS,
  cutoffHz,
  delayS,
  soundMS,
  type Level,
  type Part,
  type Trace,
  type Tube,
} from "./simulate/echo";
import { STAGE, VIEW_FRAME } from "./stage";

/** The time runs this many times slower in the drawing than in the tube. */
export const SLOW = 6;
/** The drawing's clock: from a little before the call to the end of the trace's window, s after the call. */
export const FROM_S = -0.15;
export const UNTIL_S = 1.85;
/** The charts' floor, dB: quieter is drawn there. */
const FLOOR_DB = -80;
const CALL_HUE = 0;
const PLANE_HUE = 2;
const CROSS_HUE = 4;
/** The tube's drawing, in its own units. */
const VIEW = { width: 320, height: 112, left: 34, right: 306, top: 30, bottom: 66, ruler: 88 };
/** A tone's swell is drawn as this many slices, over ±2σ. */
const SLICES = 13;

const toDb = (x: number) => (x > 0 ? Math.max(FLOOR_DB, 20 * Math.log10(x)) : FLOOR_DB);

/** Where in the tube a part is after running `run_m`, out and back; `null` before it is sent and after it is back. */
function folded(runM: number, lengthM: number): number | null {
  if (runM < 0 || runM > 2 * lengthM) return null;
  return runM <= lengthM ? runM : 2 * lengthM - runM;
}

/** The tube from the side: the opening one calls into at the left, the open
 *  far end at the right; the plane wave as a band, drawn over its swell, and
 *  the cross mode's parts as dots, each at its own speed, the stronger the
 *  louder it comes back; a ruler in metres under it. */
export function TubeView({
  tube,
  tS,
  swellS,
  parts,
}: {
  tube: Tube;
  tS: number;
  swellS: number;
  parts: readonly Part[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (m: number) => VIEW.left + (m / tube.length_m) * (VIEW.right - VIEW.left);
  const c = soundMS(tube.air_c);
  const strongest = Math.max(...parts.map((p) => p.level), 0);
  const slices = Array.from({ length: SLICES }, (_, i) => (swellS * 4 * (i - (SLICES - 1) / 2)) / (SLICES - 1));
  const middle = (VIEW.top + VIEW.bottom) / 2;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.echo.view_tube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={VIEW.left}
        y={VIEW.top}
        width={VIEW.right - VIEW.left}
        height={VIEW.bottom - VIEW.top}
        className="fill-current"
        fillOpacity={0.05}
      />
      {slices.map((offset, i) => {
        const at = folded(c * (tS - offset), tube.length_m);
        if (at === null) return null;
        const weight = swellS > 0 ? Math.exp(-(offset * offset) / (2 * swellS * swellS)) : 1;
        return (
          <rect
            key={i}
            x={xOf(at) - 2}
            y={VIEW.top + 1}
            width={4}
            height={VIEW.bottom - VIEW.top - 2}
            fill={hue(PLANE_HUE)}
            fillOpacity={0.85 * weight}
          />
        );
      })}
      {parts.map((p, i) => {
        const at = folded(p.speed_m_s * tS, tube.length_m);
        if (at === null || p.level <= 0) return null;
        const loud = Math.max(0.15, 1 + toDb(p.level / strongest) / 40);
        const y = middle + (i % 2 ? 1 : -1) * 0.3 * (VIEW.bottom - VIEW.top);
        return <circle key={p.hz} cx={xOf(at)} cy={y} r={3.2} fill={hue(CROSS_HUE)} fillOpacity={loud} />;
      })}
      <g stroke="currentColor" strokeWidth={2.5} fill="none">
        <line x1={VIEW.left} y1={VIEW.top} x2={VIEW.right} y2={VIEW.top} />
        <line x1={VIEW.left} y1={VIEW.bottom} x2={VIEW.right} y2={VIEW.bottom} />
        <line x1={VIEW.left} y1={VIEW.top - 7} x2={VIEW.left} y2={VIEW.top} strokeWidth={4} />
        <line x1={VIEW.left} y1={VIEW.bottom} x2={VIEW.left} y2={VIEW.bottom + 7} strokeWidth={4} />
      </g>
      <circle cx={14} cy={middle} r={8} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <text x={14} y={VIEW.top - 6} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.echo.view.you")}
      </text>
      <text x={VIEW.right} y={VIEW.top - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.echo.view.open")}
      </text>
      <line x1={VIEW.left} y1={VIEW.ruler} x2={VIEW.right} y2={VIEW.ruler} stroke="currentColor" strokeOpacity={0.6} />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={xOf(share * tube.length_m)}
          y={VIEW.ruler + 12}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(share * tube.length_m, 0, locale)} m`}
        </text>
      ))}
    </svg>
  );
}

/** The call and its echo against time after the call: the largest swing in
 *  each 3.9 ms, in dB under the call's largest, cut at −80 dB. */
export const TraceChart = memo(function TraceChart({ trace }: { trace: Trace }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.echo.trace.${key}`);
  const rows = trace.times_s.map((at, i) => ({
    s: at - CALL_AT_S,
    call: toDb(trace.call[i]),
    echo: toDb(trace.echo[i]),
  }));
  const series = [
    { key: "call", label: c("call"), color: hue(CALL_HUE), dashed: true, strokeWidth: 1.5 },
    { key: "echo", label: c("echo"), color: hue(PLANE_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        aria-label={t("experiments.echo.view_trace")}
        axes={[
          { id: "y", title: `${c("level")} (dB)`, domain: [FLOOR_DB, 0], format: (v) => formatNumber(v, 0, locale) },
        ]}
        x={{ key: "s", title: `${c("time")} (s)`, format: (v) => formatNumber(v, 1, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
});

/** The call's spectrum and the echo's, the plane wave's and the cross mode's,
 *  in dB under the call's strongest, against the frequency on a log scale; a
 *  tone's lines as dots. */
export const SpectrumChart = memo(function SpectrumChart({
  levels,
  lines,
}: {
  levels: readonly Level[];
  lines: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.echo.spectrum.${key}`);
  const rows = levels.map((l) => ({
    x: Math.log10(l.hz),
    call: toDb(l.call),
    plane: toDb(l.plane),
    cross: l.cross > 0 ? toDb(l.cross) : null,
  }));
  const shape = { dot: lines, curve: "linear" as const };
  const series = [
    { key: "call", label: c("call"), color: hue(CALL_HUE), dashed: true, ...shape },
    { key: "plane", label: c("plane"), color: hue(PLANE_HUE), ...shape },
    { key: "cross", label: c("cross"), color: hue(CROSS_HUE), ...shape },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        aria-label={t("experiments.echo.view_spectrum")}
        axes={[
          { id: "y", title: `${c("level")} (dB)`, domain: [FLOOR_DB, 0], format: (v) => formatNumber(v, 0, locale) },
        ]}
        x={logX({ key: "x", title: `${c("frequency")} (Hz)`, locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
});

/** The trick: when each frequency is back, the plane wave's and the cross
 *  mode's, from 300 Hz to 4 kHz on a log scale; the cross mode only above its
 *  cut-off and cut at 2 s. */
export function ArrivalChart({ tube }: { tube: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.echo.arrival.${key}`);
  const fC = cutoffHz(tube);
  const hzs = Array.from({ length: 161 }, (_, i) => 300 * (HIGHEST_HZ / 300) ** (i / 160));
  const rows = [...hzs, fC * 1.0005, fC * 1.002, fC * 1.01]
    .filter((hz) => hz <= HIGHEST_HZ)
    .sort((a, b) => a - b)
    .map((hz) => {
      const back = crossArrivalS(tube, hz);
      return { x: Math.log10(hz), plane: delayS(tube), cross: back !== null && back <= 2 ? back : null };
    });
  const series = [
    { key: "plane", label: c("plane"), color: hue(PLANE_HUE) },
    { key: "cross", label: c("cross"), color: hue(CROSS_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        aria-label={t("experiments.echo.view_arrival")}
        axes={[{ id: "y", title: `${c("back")} (s)`, domain: [0, 2], format: (v) => formatNumber(v, 1, locale) }]}
        x={logX({ key: "x", title: `${c("frequency")} (Hz)`, locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

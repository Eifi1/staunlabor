/**
 * The drawings of the sinking platform's page: `PlatformView`, and the chart
 * of the true and the felt speed, `SpeedChart`.
 *
 * Apart from `sinking-page.tsx` since the size limits (Marcel, 2026-12-11):
 * the page holds the state and the play, `sinking-sections.tsx` the text below
 * it, and this file the drawings. Each view's own comment says what it shows.
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { NOTICED_M_S, TIME_CONSTANT_S, state, type Platform, type State } from "./simulate/sinking";
import { VIEW_FRAME } from "./stage";

/** The view: its size, the margins, where the shaft runs across it, where the
 *  person and the felt figure stand. */
const VIEW = { width: 320, height: 240, top: 22, bottom: 10, shaft: [40, 260], person: 110, felt: 200 } as const;
/** The person, feet to the top of the head, m; the post's top above the platform. */
const PERSON_M = 1.75;
const POST_M = 1.05;
/** An arrow's length per m/s of speed, px, and its longest. */
const ARROW_PX_PER_M_S = 300;
const ARROW_MAX_PX = 56;

export const TRUE_HUE = 0;
export const FELT_HUE = 3;
const BAND_HUE = 7;

/** After the stop the run goes on this long, s: three time constants, for the felt rising to fade. */
export const TAIL_S = 3 * TIME_CONSTANT_S;
/** Points on the chart over the run. */
const CHART_POINTS = 240;
/** The chart's "now" moves in steps this long, s: redrawn a few times a
 *  second rather than every frame, which slowed the run's clock (its frames
 *  are capped at 50 ms) to a third of real time in a headless browser. */
export const CHART_NOW_STEP_S = 0.25;

/** A person standing on `floorY`, facing right, drawn in px: head, body, legs,
 *  the arm to the post; its eyes shut or open. */
function Person({
  x,
  floorY,
  k,
  eyesOpen,
  dashed,
}: {
  x: number;
  floorY: number;
  k: number;
  eyesOpen: boolean;
  dashed?: boolean;
}) {
  const y = (m: number) => floorY - m * k;
  const head = 0.11 * k;
  const hip = y(0.95);
  const shoulder = y(1.45);
  const headY = y(PERSON_M) + head;
  const dash = dashed ? "4 3" : undefined;
  return (
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={dash}>
      <circle cx={x} cy={headY} r={head} strokeWidth={2} />
      {eyesOpen ? (
        <circle cx={x + head * 0.45} cy={headY - head * 0.1} r={1.2} fill="currentColor" stroke="none" />
      ) : (
        <path
          d={`M${x + head * 0.2},${headY - head * 0.1} q${head * 0.25},${head * 0.25} ${head * 0.5},0`}
          strokeWidth={1.2}
        />
      )}
      <line x1={x} y1={headY + head} x2={x} y2={hip} strokeWidth={3} />
      <path d={`M${x - 0.12 * k},${floorY} L${x},${hip} L${x + 0.12 * k},${floorY}`} strokeWidth={3} />
      <path d={`M${x},${shoulder} L${x + 0.22 * k},${y(1.15)} L${x + 0.4 * k},${y(POST_M)}`} strokeWidth={2.5} />
    </g>
  );
}

/** A vertical arrow from `y0`, down for a negative speed, up for a positive one. */
function Arrow({
  x,
  y0,
  speed,
  color,
  dashed,
}: {
  x: number;
  y0: number;
  speed: number;
  color: string;
  dashed?: boolean;
}) {
  const length = Math.min(ARROW_MAX_PX, Math.abs(speed) * ARROW_PX_PER_M_S);
  if (length < 4) return null;
  const sign = speed < 0 ? 1 : -1;
  const tip = y0 + sign * length;
  return (
    <g stroke={color} fill="none" strokeWidth={2.5} strokeLinecap="round">
      <line x1={x} y1={y0} x2={x} y2={tip} strokeDasharray={dashed ? "4 3" : undefined} />
      <path d={`M${x - 5},${tip - sign * 7} L${x},${tip} L${x + 5},${tip - sign * 7}`} />
    </g>
  );
}

/** The platform from the side, to scale: the shaft it sinks into, the person
 *  on it with a hand on the post, and, dashed, where the person feels to be,
 *  with arrows for where it goes and where it feels to go. */
export function PlatformView({ p, s }: { p: Platform; s: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = p.drop_m + PERSON_M + 0.25;
  const k = (VIEW.height - VIEW.top - VIEW.bottom - 8) / span;
  const floorY = VIEW.top + (PERSON_M + 0.25) * k;
  const at = (z: number) => floorY - z * k;
  const platformY = at(s.z_m);
  const feltY = at(s.felt_z_m);
  const [left, right] = VIEW.shaft;
  const cm = (z: number) => formatNumber(Math.abs(z) * 100, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.sinking.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {/* The floor either side of the shaft, and the shaft's bottom under the lowest the platform goes. */}
      <g fill="currentColor" opacity={0.14}>
        <rect x={0} y={floorY} width={left} height={VIEW.height - floorY} />
        <rect x={right} y={floorY} width={VIEW.width - right} height={VIEW.height - floorY} />
        <rect x={left} y={at(-p.drop_m) + 6} width={right - left} height={VIEW.height} />
      </g>
      <path
        d={`M0,${floorY} H${left} V${at(-p.drop_m) + 6} H${right} V${floorY} H${VIEW.width}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <text x={VIEW.width - 6} y={floorY - 4} fontSize={10} fill="currentColor" textAnchor="end">
        {t("experiments.sinking.view_depth", { cm: cm(s.z_m) })}
      </text>
      {/* The platform and its post. */}
      <rect x={left + 4} y={platformY} width={right - left - 8} height={6} fill="currentColor" opacity={0.6} />
      <line
        x1={VIEW.person + 0.4 * k}
        y1={platformY}
        x2={VIEW.person + 0.4 * k}
        y2={at(s.z_m + POST_M)}
        stroke="currentColor"
        strokeWidth={3}
      />
      <g className="text-primary">
        <Person x={VIEW.person} floorY={platformY} k={k} eyesOpen={p.eyes_open} />
      </g>
      <Arrow x={VIEW.person - 0.35 * k} y0={at(s.z_m + 1.0)} speed={s.v_m_s} color={hue(TRUE_HUE)} />
      {/* Where the person feels to be, and its feet's level. */}
      <g style={{ color: hue(FELT_HUE) }}>
        <line
          x1={VIEW.felt - 0.3 * k}
          y1={feltY}
          x2={VIEW.felt + 0.3 * k}
          y2={feltY}
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
        <line
          x1={VIEW.felt + 0.4 * k}
          y1={feltY}
          x2={VIEW.felt + 0.4 * k}
          y2={at(s.felt_z_m + POST_M)}
          stroke="currentColor"
          strokeWidth={2}
          strokeDasharray="4 3"
        />
        <Person x={VIEW.felt} floorY={feltY} k={k} eyesOpen={p.eyes_open} dashed />
        <text x={VIEW.felt} y={at(s.felt_z_m + PERSON_M) - 5} fontSize={10} fill="currentColor" textAnchor="middle">
          {t("experiments.sinking.view_felt")}
        </text>
      </g>
      <Arrow x={VIEW.felt + 0.75 * k} y0={at(s.felt_z_m + 1.0)} speed={s.felt_v_m_s} color={hue(FELT_HUE)} dashed />
      <text x={VIEW.person} y={at(s.z_m + PERSON_M) - 5} fontSize={10} fill="currentColor" textAnchor="middle">
        {t("experiments.sinking.view_true")}
      </text>
    </svg>
  );
}

/** The true and the felt speed over the run, up positive, in cm/s; the band
 *  where the felt reads as nothing shaded, and the time now marked. */
export const SpeedChart = memo(function SpeedChart({ p, stopS, now }: { p: Platform; stopS: number; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.sinking.chart.${key}`);
  const end = stopS + TAIL_S;
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS + 1 }, (_, i) => {
        const s = state(p, (end * i) / CHART_POINTS);
        return {
          t: s.t_s,
          true: s.v_m_s * 100,
          felt: s.felt_v_m_s * 100,
          band_up: NOTICED_M_S * 100,
          band_down: -NOTICED_M_S * 100,
        };
      }),
    [p, end],
  );
  const band = { color: hue(BAND_HUE), type: "area" as const, fillOpacity: 0.18, strokeWidth: 0, activeDot: false };
  const series = [
    { key: "true", label: c("true"), color: hue(TRUE_HUE) },
    { key: "felt", label: c("felt"), color: hue(FELT_HUE), dash: 1 },
    { key: "band_up", label: c("band"), ...band },
    { key: "band_down", label: c("band"), ...band },
  ];
  return (
    <figure className="space-y-2">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: `${c("speed")} (cm/s)`, format: (v) => formatNumber(v, 0, locale) }]}
        x={{ key: "t", title: `${c("time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => `${formatNumber(v, 1, locale)} cm/s`}
        references={[{ axis: "x", value: Math.min(now, end), label: c("now") }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series.slice(0, 3))} />
    </figure>
  );
});

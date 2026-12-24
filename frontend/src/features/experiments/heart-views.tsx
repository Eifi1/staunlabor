/**
 * The drawings of the pulse in the artery: `HeartView` (the heart ejecting into
 * its elastic aorta, which swells with the pressure, and the small vessels the
 * blood flows on through), `PressureView` (the pressure over the last seconds,
 * with the steady beat's highest, lowest and mean) and `TrickView` (over one
 * steady beat, what the heart pumps in against what flows on).
 *
 * Apart from `heart-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `heart-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/heart.ts`); the heart's squeeze, the aorta's width and the dots'
 * pace are the drawing's own scales of the port's flows and pressure.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EJECTION_S,
  inflow,
  outflow,
  periodS,
  pressure,
  steadyStart,
  windkessel,
  type Heart,
  type HeartFigures,
} from "./simulate/heart";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the heart's inflow red, the outflow into the body blue. */
const IN_HUE = 4;
const OUT_HUE = 2;

/** One beat as the page ran it: the heart it beat with, the pressure it began
 *  at, whether it was skipped, and when it began on the page's clock. */
export interface Beat {
  heart: Heart;
  p0: number;
  skipped: boolean;
  start: number;
}

/** Where a beat stands `t` seconds in: pressures, flows, and how much of the
 *  stroke has left the heart (naught to one, back to naught as it refills). */
export function beatAt(beat: Beat, t: number) {
  const h = beat.heart;
  const at = Math.min(Math.max(t, 0), periodS(h));
  const out = beat.skipped
    ? 0
    : at < EJECTION_S
      ? (1 - Math.cos((Math.PI * at) / EJECTION_S)) / 2
      : 1 - (at - EJECTION_S) / (periodS(h) - EJECTION_S);
  return {
    p: pressure(h, beat.p0, at, beat.skipped),
    pc: windkessel(h, beat.p0, at, beat.skipped),
    q: inflow(h, at, beat.skipped),
    out: outflow(h, beat.p0, at, beat.skipped),
    emptied: out,
  };
}

/** The scene's frame and its pieces. */
const SCENE = { width: 360, height: 200 };
/** The small vessels' ends, where the blood leaves the picture. */
const VESSELS = [52, 86, 120, 154, 188].map((y) => ({ x1: 276, y1: 122, x2: 348, y2: y }));
/** The dots' spacing along a small vessel, as a share of it, and the mL that move them along one spacing. */
const DOT_SPACING = 0.25;
const ML_PER_SPACING = 6;

/**
 * The heart ejecting into the aorta: the ventricle squeezes as it ejects, the
 * valve opens while blood flows in, the aorta's wall swells with the pressure
 * in it, and dots run through the small vessels as fast as the outflow, also
 * while the valve is shut. `drained` is the mL that have flowed on so far.
 */
export function HeartView({ beat, t, drained }: { beat: Beat; t: number; drained: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = beatAt(beat, t);
  const open = now.q > 0;
  const squeeze = 1 - 0.22 * now.emptied;
  const wall = 6 + 18 * Math.min(1, now.pc / 200);
  const shift = (drained / ML_PER_SPACING) * DOT_SPACING;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={tr("experiments.heart.view_heart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={14} className="fill-current">
        {tr("experiments.heart.scene.pressure", { p: formatNumber(now.p, 0, locale) })}
      </text>
      <text x={10} y={36} fontSize={10} className="fill-current">
        {tr(open ? "experiments.heart.scene.open" : "experiments.heart.scene.shut")}
      </text>
      {/* The aorta: its wall as wide as the pressure in it. */}
      <path
        d="M 104 92 C 104 40, 170 28, 196 60 L 276 122"
        fill="none"
        stroke={hue(IN_HUE)}
        strokeOpacity={0.75}
        strokeWidth={wall}
        strokeLinecap="round"
      />
      <path d="M 104 92 C 104 40, 170 28, 196 60 L 276 122" fill="none" stroke="currentColor" strokeWidth={0.8} />
      {VESSELS.map((v, i) => (
        <g key={i}>
          <line {...v} stroke={hue(OUT_HUE)} strokeOpacity={0.6} strokeWidth={2} />
          {[0, 1, 2, 3].map((k) => {
            const along = (((shift + k * DOT_SPACING + i * 0.07) % 1) + 1) % 1;
            return (
              <circle
                key={k}
                cx={v.x1 + along * (v.x2 - v.x1)}
                cy={v.y1 + along * (v.y2 - v.y1)}
                r={2.2}
                fill={hue(OUT_HUE)}
              />
            );
          })}
        </g>
      ))}
      {/* The left ventricle, squeezing as it ejects. */}
      <g transform={`translate(70 128) scale(${squeeze.toFixed(3)}) translate(-70 -128)`}>
        <path
          d="M 96 96 C 120 110, 108 168, 70 182 C 32 168, 20 110, 44 96 C 58 86, 84 86, 96 96 Z"
          fill={hue(IN_HUE)}
          fillOpacity={0.55}
          stroke="currentColor"
        />
      </g>
      {/* The valve: two flaps, apart while blood flows. */}
      <line x1={92} y1={92} x2={open ? 96 : 104} y2={open ? 80 : 92} stroke="currentColor" strokeWidth={2.4} />
      <line x1={116} y1={92} x2={open ? 112 : 104} y2={open ? 80 : 92} stroke="currentColor" strokeWidth={2.4} />
      <text x={70} y={196} fontSize={10} textAnchor="middle" className="fill-current">
        {tr("experiments.heart.scene.heart")}
      </text>
      <text x={150} y={24} fontSize={10} textAnchor="middle" className="fill-current">
        {tr("experiments.heart.scene.aorta")}
      </text>
      <text x={354} y={196} fontSize={10} textAnchor="end" className="fill-current">
        {tr("experiments.heart.scene.vessels", { q: formatNumber(now.out, 0, locale) })}
      </text>
    </svg>
  );
}

/** The pressure chart's frame in its own units, and the seconds it shows: the
 *  curve from `plot` on, the band before it for the levels' names, which the
 *  curve crossed where they stood over it. */
const CHART = { width: 400, height: 220, left: 40, plot: 114, right: 388, top: 22, foot: 188 };
export const WINDOW_S = 4;

/** The top of the pressure axis: 150 mmHg, or the next 50 above the highest drawn. */
function axisTop(highest: number): number {
  return Math.max(150, Math.ceil(highest / 50) * 50);
}

/** The beats' pressure over the last `WINDOW_S` seconds to `clock`, as points
 *  `[seconds before now, mmHg]`. */
function traced(beats: Beat[], clock: number): [number, number][] {
  const from = clock - WINDOW_S;
  const points: [number, number][] = [];
  for (const beat of beats) {
    const end = Math.min(periodS(beat.heart), clock - beat.start);
    const begin = Math.max(0, from - beat.start);
    if (end <= begin) continue;
    const n = Math.max(2, Math.ceil(((end - begin) / WINDOW_S) * 240));
    for (let k = 0; k <= n; k++) {
      const t = begin + ((end - begin) * k) / n;
      points.push([beat.start + t - clock, beatAt(beat, t).p]);
    }
  }
  return points;
}

/**
 * The pressure over the last four seconds, now at the right: the steady beat's
 * systolic and diastolic dashed, its mean dotted, for the heart as it is set.
 */
export function PressureView({ beats, clock, shown }: { beats: Beat[]; clock: number; shown: HeartFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = traced(beats, clock);
  const top = axisTop(Math.max(shown.systolic, ...points.map(([, p]) => p)));
  const xOf = (s: number) => CHART.right + (s / WINDOW_S) * (CHART.right - CHART.plot);
  const yOf = (p: number) => CHART.foot - (p / top) * (CHART.foot - CHART.top);
  // The mean's name only where it does not stand on the others'.
  const meanNamed = Math.min(yOf(shown.mean) - yOf(shown.systolic), yOf(shown.diastolic) - yOf(shown.mean)) >= 10;
  const line = points.map(([s, p]) => `${xOf(s).toFixed(1)},${yOf(p).toFixed(1)}`).join(" ");
  const ticks = Array.from({ length: top / 50 + 1 }, (_, i) => i * 50);
  const level = (p: number, key: string, dash: string, named = true) => (
    <g>
      <line
        x1={CHART.left}
        y1={yOf(p)}
        x2={CHART.right}
        y2={yOf(p)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray={dash}
      />
      {named && (
        <text x={CHART.left + 3} y={yOf(p) - 3} fontSize={9} className="fill-current">
          {t(`experiments.heart.chart.${key}`, { p: formatNumber(p, 0, locale) })}
        </text>
      )}
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.heart.view_pressure")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.foot} stroke="currentColor" />
      {ticks.map((p) => (
        <text key={p} x={CHART.left - 4} y={yOf(p) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(p, 0, locale)}
        </text>
      ))}
      {[-4, -3, -2, -1, 0].map((s) => (
        <text key={s} x={xOf(s)} y={CHART.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.heart.chart.axis_s")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.heart.chart.axis_mmhg")}
      </text>
      {level(shown.systolic, "systolic", "5 3")}
      {level(shown.diastolic, "diastolic", "5 3")}
      {level(shown.mean, "mean", "1.5 3", meanNamed)}
      <polyline points={line} fill="none" stroke={hue(IN_HUE)} strokeWidth={2.2} />
      {points.length > 0 && <circle cx={xOf(0)} cy={yOf(points[points.length - 1][1])} r={3.5} fill={hue(IN_HUE)} />}
    </svg>
  );
}

/** The trick's frame in its own units, and its legend's two curves. */
const TRICK = { width: 340, height: 220, left: 44, right: 328, top: 16, foot: 186 };
const LEGEND = [
  { key: "in", hue: IN_HUE },
  { key: "on", hue: OUT_HUE },
] as const;

/**
 * The trick: over one steady beat, the heart's inflow (red) and the outflow
 * into the body (blue). Where red is above blue the aorta takes up the
 * difference; after the valve shuts it gives the same volume back, so the
 * outflow, and the pressure with it, never stop.
 */
export function TrickView({ heart, shown }: { heart: Heart; shown: HeartFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p0 = steadyStart(heart);
  const period = periodS(heart);
  const top = Math.ceil(shown.peak_flow / 100) * 100;
  const xOf = (s: number) => TRICK.left + (s / period) * (TRICK.right - TRICK.left);
  const yOf = (q: number) => TRICK.foot - (q / top) * (TRICK.foot - TRICK.top);
  const n = 160;
  const times = Array.from({ length: n + 1 }, (_, k) => (period * k) / n);
  const into = times.map((s) => [s, inflow(heart, s)] as const);
  const on = times.map((s) => [s, outflow(heart, p0, s)] as const);
  const path = (pts: readonly (readonly [number, number])[]) =>
    pts.map(([s, q]) => `${xOf(s).toFixed(1)},${yOf(q).toFixed(1)}`).join(" ");
  // Taken up: between the two while the heart pumps more than flows on.
  const up = times.filter((s) => inflow(heart, s) > outflow(heart, p0, s));
  const upArea =
    up.length > 1
      ? `${path(up.map((s) => [s, inflow(heart, s)] as const))} ${path(
          [...up].reverse().map((s) => [s, outflow(heart, p0, s)] as const),
        )}`
      : "";
  const back = times.filter((s) => s >= EJECTION_S);
  const backArea = `${path(back.map((s) => [s, outflow(heart, p0, s)] as const))} ${xOf(period).toFixed(1)},${yOf(0).toFixed(1)} ${xOf(EJECTION_S).toFixed(1)},${yOf(0).toFixed(1)}`;
  const ml = formatNumber(shown.stored_ml, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.heart.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      {[0, top / 2, top].map((q) => (
        <text key={q} x={TRICK.left - 4} y={yOf(q) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(q, 0, locale)}
        </text>
      ))}
      {[0, EJECTION_S, period].map((s) => (
        <text key={s} x={xOf(s)} y={TRICK.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.heart.trick.axis_s")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.heart.trick.axis_flow")}
      </text>
      {upArea && <polygon points={upArea} fill={hue(IN_HUE)} fillOpacity={0.2} />}
      <polygon points={backArea} fill={hue(OUT_HUE)} fillOpacity={0.2} />
      <line
        x1={xOf(EJECTION_S)}
        y1={TRICK.top}
        x2={xOf(EJECTION_S)}
        y2={TRICK.foot}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      <polyline points={path(into)} fill="none" stroke={hue(IN_HUE)} strokeWidth={2.2} />
      <polyline points={path(on)} fill="none" stroke={hue(OUT_HUE)} strokeWidth={2.2} />
      {/* The two curves named in a legend at the top right, where the outflow stays low. */}
      {LEGEND.map(({ key, hue: h }, i) => (
        <g key={key}>
          <line
            x1={TRICK.right - 112}
            y1={TRICK.top + 19 + 14 * i}
            x2={TRICK.right - 98}
            y2={TRICK.top + 19 + 14 * i}
            stroke={hue(h)}
            strokeWidth={2.2}
          />
          <text x={TRICK.right - 94} y={TRICK.top + 22 + 14 * i} fontSize={9} fill={hue(h)}>
            {t(`experiments.heart.trick.${key}`)}
          </text>
        </g>
      ))}
      <text x={xOf(EJECTION_S / 2)} y={yOf(shown.peak_flow / 3)} fontSize={8} textAnchor="middle" fill={hue(IN_HUE)}>
        {t("experiments.heart.trick.up", { ml })}
      </text>
      <text x={xOf(EJECTION_S) + 4} y={TRICK.top + 8} fontSize={9} className="fill-current">
        {t("experiments.heart.trick.shut")}
      </text>
      <text
        x={xOf((EJECTION_S + period) / 2)}
        y={yOf(shown.last_outflow / 2)}
        fontSize={9}
        textAnchor="middle"
        fill={hue(OUT_HUE)}
      >
        {t("experiments.heart.trick.back", { ml })}
      </text>
    </svg>
  );
}

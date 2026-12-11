/**
 * The drawings of the pipes exhibit's page: `PipeView`, `LadderView`.
 *
 * Apart from `pipes-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pipes-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MODES,
  cutUpM,
  modeHz,
  motionShare,
  mouthEndM,
  openEndM,
  pressureShare,
  speaking,
  windowPa,
  type Pipe,
} from "./simulate/pipes";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the drawing shows above the pipe: the pressure's swing or the air's. */
export type Shown = "pressure" | "motion";

/** The bellows' slider, Pa, logarithmic: from too little for any pipe here to
 *  past the third resonance of the page's wooden pipe. */
export const LEAST_PA = 5;
export const MOST_SLIDER_PA = 3000;
/** The pipe's drawing, in its own units: the sound's column from its end
 *  beyond the mouth (`left`) to its end beyond the top (`right`), the wave
 *  above the pipe, the pipe drawn wider than it is, the ruler under it. */
const VIEW = {
  width: 320,
  height: 176,
  left: 44,
  right: 306,
  waveY: 50,
  amp: 30,
  tubeTop: 102,
  tubeBottom: 126,
  rulerY: 146,
  foot: 30,
};
const WAVE_POINTS = 96;
/** The air in the pipe: dots this far apart, swinging at most this far. */
const DOT_SPACING = 9;
const DOT_SWING = 4;
/** The mouth drawn at least this wide, and the jet swinging this far at the lip. */
const MOUTH_DRAWN = 10;
const JET_SWING = 3.5;
/** The ladder's and the trick's drawings: a pressure axis, logarithmic, under a
 *  tone axis or a count of wavelengths, logarithmic too. */
export const CHART = { width: 320, height: 196, left: 44, right: 310, top: 12, base: 162 };
export const CHART_POINTS = 240;
const PRESSURE_HUE = 0;
const MOTION_HUE = 3;

/** Pressures spread evenly on the slider's logarithmic scale. */
export function logPressures(count: number): number[] {
  return Array.from({ length: count + 1 }, (_, j) => LEAST_PA * (MOST_SLIDER_PA / LEAST_PA) ** (j / count));
}

/** A path through `points`. */
const pathOf = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");

/** The pipe from the side, the mouth on the left, stretched to the drawing's
 *  width: above it the standing wave of the resonance that sounds, dashed
 *  beyond the pipe's ends to where the sound's column ends; in it the air,
 *  swinging to and fro; under it a ruler in centimetres. */
export function PipeView({
  pipe,
  mode,
  shown,
  phase,
}: {
  pipe: Pipe;
  mode: number | null;
  shown: Shown;
  phase: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const mouth = mouthEndM(pipe);
  const top = pipe.length_m + openEndM(pipe);
  const scale = (VIEW.right - VIEW.left) / (top + mouth);
  const px = (x: number) => VIEW.left + (x + mouth) * scale;
  const swing = Math.sin(phase);
  const share = shown === "pressure" ? pressureShare : motionShare;
  const colour = hue(shown === "pressure" ? PRESSURE_HUE : MOTION_HUE);
  const xs = Array.from({ length: WAVE_POINTS + 1 }, (_, j) => -mouth + ((top + mouth) * j) / WAVE_POINTS);
  const along = (x: number) => (mode === null ? 0 : share(pipe, mode, Math.min(top, Math.max(-mouth, x))));
  const curve = (from: number, to: number) =>
    pathOf(
      [from, ...xs.filter((x) => x > from && x < to), to].map((x) => [px(x), VIEW.waveY - VIEW.amp * along(x) * swing]),
    );
  const envelope = [
    ...xs.map((x): [number, number] => [px(x), VIEW.waveY - VIEW.amp * Math.abs(along(x))]),
    ...[...xs].reverse().map((x): [number, number] => [px(x), VIEW.waveY + VIEW.amp * Math.abs(along(x))]),
  ];
  // The mouth drawn at least this wide, as the pipe is drawn thicker than it is.
  const cut = Math.max(MOUTH_DRAWN, cutUpM(pipe) * scale);
  const mid = (VIEW.tubeTop + VIEW.tubeBottom) / 2;
  const dots = Math.max(2, Math.floor((px(pipe.length_m) - px(0) - 6) / DOT_SPACING));
  const ruler = pipe.length_m * 100 <= 30 ? 5 : pipe.length_m * 100 <= 70 ? 10 : 20;
  const jet = mode === null ? 0 : JET_SWING * swing;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.pipes.view_pipe", {
        state: t(pipe.stopped ? "experiments.pipes.state_stopped" : "experiments.pipes.state_open"),
      })}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The standing wave: its reach faint, its swing as a strobe shows it,
          dashed where the sound's column runs past the pipe's ends. */}
      <line x1={px(-mouth)} y1={VIEW.waveY} x2={px(top)} y2={VIEW.waveY} stroke="currentColor" strokeOpacity={0.4} />
      {mode !== null && (
        <>
          <path d={`${pathOf(envelope)} Z`} fill={colour} fillOpacity={0.15} />
          <path d={curve(-mouth, 0)} fill="none" stroke={colour} strokeWidth={1.5} strokeDasharray="3 2" />
          <path d={curve(0, pipe.length_m)} fill="none" stroke={colour} strokeWidth={2} />
          {!pipe.stopped && (
            <path d={curve(pipe.length_m, top)} fill="none" stroke={colour} strokeWidth={1.5} strokeDasharray="3 2" />
          )}
        </>
      )}
      <text
        x={(px(-mouth) + px(0)) / 2}
        y={VIEW.waveY + VIEW.amp + 12}
        fontSize={9}
        textAnchor="middle"
        className="fill-current"
      >
        M
      </text>
      {!pipe.stopped && (
        <text x={px(top) + 4} y={VIEW.waveY + VIEW.amp + 12} fontSize={9} textAnchor="end" className="fill-current">
          Δ
        </text>
      )}
      <line x1={px(-mouth)} y1={VIEW.waveY - 4} x2={px(-mouth)} y2={VIEW.waveY + 4} stroke="currentColor" />
      <line x1={px(top)} y1={VIEW.waveY - 4} x2={px(top)} y2={VIEW.waveY + 4} stroke="currentColor" />
      {/* The foot: wind from the bellows comes in at its toe. */}
      <path
        d={`M ${px(0)} ${VIEW.tubeTop + 4} L ${px(0) - VIEW.foot} ${mid - 3} L ${px(0) - VIEW.foot} ${mid + 3} L ${px(0)} ${VIEW.tubeBottom} Z`}
        className="fill-current"
        fillOpacity={0.15}
        stroke="currentColor"
      />
      <path
        d={`M ${px(0) - VIEW.foot - 12} ${mid} L ${px(0) - VIEW.foot - 2} ${mid} M ${px(0) - VIEW.foot - 6} ${mid - 3} L ${px(0) - VIEW.foot - 2} ${mid} L ${px(0) - VIEW.foot - 6} ${mid + 3}`}
        fill="none"
        stroke="currentColor"
      />
      {/* The body: its walls, the mouth a gap in the upper one, the upper lip's edge. */}
      <rect
        x={px(0)}
        y={VIEW.tubeTop}
        width={px(pipe.length_m) - px(0)}
        height={VIEW.tubeBottom - VIEW.tubeTop}
        className="fill-current"
        fillOpacity={0.06}
      />
      <line
        x1={px(0)}
        y1={VIEW.tubeBottom}
        x2={px(pipe.length_m)}
        y2={VIEW.tubeBottom}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line
        x1={px(0) + cut}
        y1={VIEW.tubeTop}
        x2={px(pipe.length_m)}
        y2={VIEW.tubeTop}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line x1={px(0)} y1={VIEW.tubeTop + 4} x2={px(0)} y2={VIEW.tubeBottom} stroke="currentColor" strokeWidth={1.5} />
      {/* The upper lip's sharp edge, and the jet from the flue swinging in
          and out across the mouth. */}
      <path
        d={`M ${px(0) + cut} ${VIEW.tubeTop} L ${px(0) + cut - 2} ${VIEW.tubeTop + 4} L ${px(0) + cut + 6} ${VIEW.tubeTop + 4} Z`}
        className="fill-current"
      />
      <path
        d={`M ${px(0)} ${VIEW.tubeTop + 2} Q ${px(0) + cut / 2} ${VIEW.tubeTop + 2 - jet / 2} ${px(0) + cut + 2} ${VIEW.tubeTop + 1 + jet}`}
        fill="none"
        stroke={hue(MOTION_HUE)}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {pipe.stopped && (
        <rect
          x={px(pipe.length_m)}
          y={VIEW.tubeTop - 3}
          width={4}
          height={VIEW.tubeBottom - VIEW.tubeTop + 6}
          className="fill-current"
        />
      )}
      {/* The air: its parcels swing to and fro, bunching where it is compressed. */}
      {[VIEW.tubeTop + 7, VIEW.tubeBottom - 7].map((y) =>
        Array.from({ length: dots }, (_, i) => {
          const x = ((i + 0.5) / dots) * pipe.length_m;
          const moved = mode === null ? 0 : DOT_SWING * motionShare(pipe, mode, x) * swing;
          return (
            <circle key={`${y}-${i}`} cx={px(x) + moved} cy={y} r={1.6} className="fill-current" fillOpacity={0.7} />
          );
        }),
      )}
      {/* The ruler, in centimetres from the mouth. */}
      <line x1={px(0)} y1={VIEW.rulerY} x2={px(pipe.length_m)} y2={VIEW.rulerY} stroke="currentColor" />
      {Array.from({ length: Math.floor((pipe.length_m * 100) / ruler + 1e-9) + 1 }, (_, i) => i * ruler).map((cm) => (
        <g key={cm}>
          <line x1={px(cm / 100)} y1={VIEW.rulerY} x2={px(cm / 100)} y2={VIEW.rulerY + 4} stroke="currentColor" />
          <text x={px(cm / 100)} y={VIEW.rulerY + 13} fontSize={8} textAnchor="middle" className="fill-current">
            {cm}
          </text>
        </g>
      ))}
      <text x={VIEW.left - 4} y={VIEW.rulerY + 13} fontSize={8} textAnchor="end" className="fill-current">
        cm
      </text>
    </svg>
  );
}

/** The tone over the bellows' pressure, both logarithmic: each resonance's
 *  window a pale band, what the pipe sounds thick, the bellows a dot. */
export function LadderView({ pipe, pressure }: { pipe: Pipe; pressure: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const plot = useId();
  const sampled = logPressures(CHART_POINTS).map((pa) => ({ pa, mode: speaking(pipe, pa) }));
  const highest = Math.max(3, ...sampled.map((s) => s.mode ?? 1));
  const lowHz = modeHz(pipe, 1) / 1.3;
  const highHz = modeHz(pipe, highest) * 1.3;
  const x = (pa: number) =>
    CHART.left + ((CHART.right - CHART.left) * Math.log(pa / LEAST_PA)) / Math.log(MOST_SLIDER_PA / LEAST_PA);
  const y = (hz: number) => CHART.base - ((CHART.base - CHART.top) * Math.log(hz / lowHz)) / Math.log(highHz / lowHz);
  const steps: string[] = [];
  let run: [number, number][] = [];
  for (const s of sampled) {
    if (s.mode === null) {
      if (run.length) steps.push(pathOf(run));
      run = [];
      continue;
    }
    const hz = modeHz(pipe, s.mode);
    if (run.length) run.push([x(s.pa), run[run.length - 1][1]]);
    run.push([x(s.pa), y(hz)]);
  }
  if (run.length) steps.push(pathOf(run));
  const now = speaking(pipe, pressure);
  const hzTicks = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].filter((hz) => hz >= lowHz && hz <= highHz);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pipes.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={plot}>
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
        </clipPath>
      </defs>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[10, 100, 1000].map((pa) => (
        <text key={pa} x={x(pa)} y={CHART.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {formatNumber(pa, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.pipes.ladder.pressure")}
      </text>
      {hzTicks.map((hz) => (
        <text key={hz} x={CHART.left - 4} y={y(hz) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={CHART.left + 4} y={CHART.top + 8} fontSize={8} className="fill-current">
        Hz
      </text>
      <g clipPath={`url(#${plot})`}>
        {Array.from({ length: Math.min(MODES, highest) }, (_, i) => i + 1).map((n) => {
          const [from, to] = windowPa(pipe, n);
          return (
            <line
              key={n}
              x1={x(Math.max(LEAST_PA / 2, from))}
              y1={y(modeHz(pipe, n))}
              x2={x(Math.min(MOST_SLIDER_PA * 2, to))}
              y2={y(modeHz(pipe, n))}
              stroke={hue(n - 1)}
              strokeOpacity={0.3}
              strokeWidth={7}
              strokeLinecap="round"
            />
          );
        })}
        {steps.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
        ))}
        <line
          x1={x(pressure)}
          y1={CHART.top}
          x2={x(pressure)}
          y2={CHART.base}
          stroke="currentColor"
          strokeDasharray="2 3"
        />
        {now !== null && <circle cx={x(pressure)} cy={y(modeHz(pipe, now))} r={4} fill={hue(now - 1)} />}
      </g>
    </svg>
  );
}

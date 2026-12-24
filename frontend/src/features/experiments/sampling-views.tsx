/**
 * The drawings of the sampling page: `SceneView`, `FoldChart`, `SameView`.
 *
 * Apart from `sampling-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `sampling-sections.tsx` the text below it.
 * Every number drawn is the port's (`simulate/sampling.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  code,
  PHONE_HZ,
  rebuilt,
  returnedHz,
  TONES_HZ,
  wave,
  type SamplingFigures,
  type Setup,
} from "./simulate/sampling";
import { STAGE, VIEW_FRAME } from "./stage";

const PLAYED_HUE = 0;
const BACK_HUE = 1;

/** The scene in its own units: 2 ms across, the played tone's axis above, the rebuilt one's below, a full swing `swing`.
 *  Written with one bit, a rebuilt tone can reach 1.8 of a full swing: the room about its axis is for that. */
const SCENE = {
  width: 560,
  height: 330,
  left: 14,
  right: 546,
  played: 68,
  numbers: 134,
  back: 236,
  swing: 36,
} as const;
const WINDOW_S = 0.002;
/** The points a curve is drawn with: some 16 for each cycle of the highest tone. */
const POINTS = 400;
/** How many of the numbers are written out. */
const WRITTEN = 6;
/** Up to this many steps are drawn as lines. */
const MOST_LINES = 16;

/** A curve over `span` seconds as an SVG polyline's points, between `left` and `right` about the height `axis`. */
function curve(value: (t: number) => number, span: number, left: number, right: number, axis: number, swing: number) {
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const x = left + (i / POINTS) * (right - left);
    return `${x.toFixed(1)},${(axis - swing * value((i / POINTS) * span)).toFixed(1)}`;
  }).join(" ");
}

/** The steps a value can have, as lines, where there are few enough to tell apart. */
function Steps({ levels }: { levels: number }) {
  if (levels > MOST_LINES) return null;
  return (
    <g stroke="currentColor" strokeOpacity={0.25}>
      {Array.from({ length: levels }, (_, k) => {
        const y = SCENE.back - SCENE.swing * ((2 * k + 1) / levels - 1);
        return <line key={k} x1={SCENE.left} y1={y} x2={SCENE.right} y2={y} />;
      })}
    </g>
  );
}

/** Above the tone as it is played and the moments it is listened to, below what is made of the numbers between them. */
export function SceneView({ setup, shown }: { setup: Setup; shown: SamplingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values: Record<string, string>) => t(`experiments.sampling.scene.${key}`, values);
  const hz = (v: number) => formatNumber(v, 0, locale);
  const { left, right, played, back, swing } = SCENE;
  const gone = shown.kind === "removed";
  const silent = gone || shown.kind === "still";
  const samples = Array.from({ length: Math.floor(WINDOW_S * setup.rate_hz + 1e-9) + 1 }, (_, n) => ({
    n,
    x: left + (n / setup.rate_hz / WINDOW_S) * (right - left),
    value: wave(setup, n),
    written: gone ? 0 : (code(setup, n) + 0.5) / (shown.levels / 2),
  }));
  const dot = samples.length > 45 ? 2.2 : 4;
  const written = samples.slice(0, WRITTEN).map(({ n }) => formatNumber(code(setup, n), 0, locale));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sampling.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[played, back].map((y) => (
        <line key={y} x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeOpacity={0.4} />
      ))}
      <Steps levels={shown.levels} />
      <polyline
        points={curve((time) => Math.cos(2 * Math.PI * setup.tone_hz * time), WINDOW_S, left, right, played, swing)}
        fill="none"
        stroke={hue(PLAYED_HUE)}
        strokeWidth={1.8}
        strokeOpacity={gone ? 0.35 : 1}
        strokeDasharray={gone ? "3 3" : undefined}
      />
      <polyline
        points={curve((time) => rebuilt(setup, time), WINDOW_S, left, right, back, swing)}
        fill="none"
        stroke={hue(BACK_HUE)}
        strokeWidth={2.4}
      />
      {samples.map(({ n, x, value, written: y }) => (
        <g key={n} className="fill-current">
          <circle cx={x} cy={played - swing * value} r={dot} />
          <circle cx={x} cy={back - swing * y} r={dot} />
        </g>
      ))}
      <g fontSize={15} className="fill-current">
        <text x={left} y={19} fontWeight={700}>
          {s(gone ? "filtered" : "played", { hz: hz(setup.tone_hz) })}
        </text>
        <text x={left} y={SCENE.numbers} fontSize={14}>
          {s("numbers", { list: `${written.join(" · ")} · …` })}
        </text>
        <text x={left} y={162} fontWeight={700}>
          {silent ? t("experiments.sampling.scene.silent") : s("back", { hz: hz(shown.returned_hz) })}
        </text>
        <text x={right} y={SCENE.height - 8} fontSize={14} textAnchor="end">
          {s("time", { ms: formatNumber(WINDOW_S * 1000, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The chart in its own units: the tone played across and the tone that comes back upwards, both from 0 to `most` Hz. */
const CHART = { width: 340, height: 200, left: 30, right: 328, top: 24, base: 164, most: TONES_HZ[1] } as const;

/** Which tone comes back for every tone played: up to half the sampling rate the same, beyond it folded down and up again. */
export function FoldChart({ setup, shown }: { setup: Setup; shown: SamplingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.sampling.chart.${key}`, values);
  const x = (hz: number) => CHART.left + (hz / CHART.most) * (CHART.right - CHART.left);
  const y = (hz: number) => CHART.base - (hz / CHART.most) * (CHART.base - CHART.top);
  const limit = shown.limit_hz;
  const folds = Array.from({ length: Math.floor(CHART.most / limit) }, (_, k) => (k + 1) * limit);
  const corners = setup.filtered
    ? [0, Math.min(limit, CHART.most)].map((hz) => [hz, hz])
    : [0, ...folds, CHART.most].map((hz) => [hz, returnedHz(hz, setup.rate_hz)]);
  // The limit's name stands clear of the dashed diagonal: at the right while the limit is low,
  // at the left once it is high, and there under its line, off the axis' name.
  const low = limit < CHART.most / 2;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sampling.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(CHART.most)}
        y2={y(CHART.most)}
        stroke={hue(PLAYED_HUE)}
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
      {[0, 4, 8, 12].map((khz) => (
        <g key={khz} fontSize={9} className="fill-current">
          <text x={x(khz * 1000)} y={CHART.base + 12} textAnchor="middle">
            {formatNumber(khz, 0, locale)}
          </text>
          <text x={CHART.left - 5} y={y(khz * 1000) + 3} textAnchor="end">
            {formatNumber(khz, 0, locale)}
          </text>
        </g>
      ))}
      {limit <= CHART.most && (
        <>
          <line
            x1={CHART.left}
            y1={y(limit)}
            x2={CHART.right}
            y2={y(limit)}
            stroke="currentColor"
            strokeOpacity={0.4}
          />
          <text
            x={low ? CHART.right - 8 : CHART.left + 5}
            y={y(limit) + (low ? -5 : 11)}
            fontSize={9}
            textAnchor={low ? "end" : "start"}
            className="fill-current"
          >
            {c("limit", { khz: formatNumber(limit / 1000, 1, locale) })}
          </text>
        </>
      )}
      <polyline
        points={corners.map(([f, back]) => `${x(f).toFixed(1)},${y(back).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(BACK_HUE)}
        strokeWidth={2.4}
      />
      <circle cx={x(setup.tone_hz)} cy={y(shown.returned_hz)} r={4.5} fill={hue(BACK_HUE)} stroke="currentColor" />
      <text x={6} y={12} fontSize={9} className="fill-current">
        {c("back")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("played")}
      </text>
    </svg>
  );
}

/** The trick in its own units: a row for each tone, one millisecond across, the samples on the same lines in all three. */
const ROWS = { width: 560, height: 252, left: 96, right: 540, top: 48, row: 78, swing: 28 } as const;
const ROWS_S = 0.001;
/** Three tones no one can tell apart who listens as often as the telephone does. */
const ALIKE_HZ = [1000, 7000, 9000] as const;

/** Three tones through the same dots: listened to 8000 times a second, they give the same numbers. */
export function SameView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, row, swing } = ROWS;
  const samples = Array.from({ length: Math.round(ROWS_S * PHONE_HZ) + 1 }, (_, n) => n);
  const x = (n: number) => left + (n / PHONE_HZ / ROWS_S) * (right - left);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.sampling.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {samples.map((n) => (
        <line
          key={n}
          x1={x(n)}
          y1={top - swing - 8}
          x2={x(n)}
          y2={top + 2 * row + swing + 8}
          stroke="currentColor"
          strokeOpacity={0.3}
        />
      ))}
      {ALIKE_HZ.map((hz, k) => {
        const axis = top + k * row;
        const tone: Setup = { tone_hz: hz, rate_hz: PHONE_HZ, bits: 16, filtered: false };
        return (
          <g key={hz}>
            <text x={12} y={axis + 5} fontSize={13} fontWeight={700} className="fill-current">
              {`${formatNumber(hz, 0, locale)} Hz`}
            </text>
            <polyline
              points={curve((time) => Math.cos(2 * Math.PI * hz * time), ROWS_S, left, right, axis, swing)}
              fill="none"
              stroke={hue(k === 0 ? BACK_HUE : PLAYED_HUE)}
              strokeWidth={2}
            />
            {samples.map((n) => (
              <circle key={n} cx={x(n)} cy={axis - swing * wave(tone, n)} r={4.5} className="fill-current" />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

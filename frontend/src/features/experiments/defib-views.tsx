/**
 * The drawings of the defibrillator's page: `TissueView` (the sheet, a pixel a cell), `ShareChart` (how much of it is
 * excited, over the last time units or after two jolts) and `PulseChart` (the current through the chest).
 *
 * Apart from `defib-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `defib-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/defib.ts`).
 */

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HEIGHT, PULSE_MS, WIDTH, current, figures, type Jolt, type Sheet } from "./simulate/defib";
import { STAGE, VIEW_FRAME } from "./stage";

type Rgb = readonly [number, number, number];

/** The tissue's three colours, the same in light and dark mode: at rest, excited, not yet recovered. */
const REST: Rgb = [250, 233, 226];
const HOT: Rgb = [200, 28, 52];
const TIRED: Rgb = [84, 108, 160];

const css = (c: Rgb) => `rgb(${c.join(",")})`;
const share01 = (v: number) => Math.min(1, Math.max(0, v));

/** The sheet's cells onto the canvas: from rest towards tired by `v`, from there towards excited by `u`. */
function paint(canvas: HTMLCanvasElement | null, { u, v }: Sheet) {
  const ctx = canvas?.getContext?.("2d");
  if (!ctx) return;
  const image = ctx.createImageData(WIDTH, HEIGHT);
  for (let k = 0; k < u.length; k++) {
    const hot = share01(u[k]);
    const tired = share01(v[k]);
    for (let c = 0; c < 3; c++) {
      const calm = REST[c] + (TIRED[c] - REST[c]) * tired;
      image.data[4 * k + c] = Math.round(calm + (HOT[c] - calm) * hot);
    }
    image.data[4 * k + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

/** The sheet from above, the pacemaker at its left edge. */
export function TissueView({ sheet }: { sheet: Sheet }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => paint(canvas.current, sheet), [sheet]);
  return (
    <div className={`${VIEW_FRAME} p-2`}>
      <canvas
        ref={canvas}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label={t("experiments.defib.view_tissue")}
        className={`block w-full object-contain ${STAGE.wide}`}
        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      />
    </div>
  );
}

/** What the sheet's colours mean. */
export function TissueKey() {
  const { t } = useTranslation();
  const colours = [
    ["rest", REST],
    ["hot", HOT],
    ["tired", TIRED],
  ] as const;
  return (
    <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      {colours.map(([key, colour]) => (
        <span key={key} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-3 w-3 rounded-sm border border-subtle"
            style={{ backgroundColor: css(colour) }}
          />
          {t(`experiments.defib.scene.${key}`)}
        </span>
      ))}
    </span>
  );
}

/** One course of the excited share: a value every `every` time units, the first at `from`. */
export interface Course {
  values: readonly number[];
  from: number;
  every: number;
  /** Its name under the chart; none where there is only one. */
  name?: string;
}

const SHARE = { width: 360, height: 150, left: 40, right: 350, top: 28, foot: 112 } as const;

/** The share of excited cells over time, from naught to all of them; a dashed line at each jolt. */
export function ShareChart({
  courses,
  span,
  jolts = [],
  words,
}: {
  courses: readonly Course[];
  /** How many time units the axis is long. */
  span: number;
  /** When the jolts were given, on the same axis. */
  jolts?: readonly number[];
  words: { label: string; left: string; right: string };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, foot } = SHARE;
  const x = (at: number) => left + ((right - left) * at) / span;
  const y = (share: number) => foot - (foot - top) * share;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={words.label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={15} fontSize={11} className="fill-current">
        {t("experiments.defib.chart.share")}
      </text>
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={left}
            y1={y(share)}
            x2={right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share ? 0.2 : 0.6}
          />
          <text x={left - 4} y={y(share) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      {jolts.map((at) => (
        <line
          key={at}
          x1={x(at)}
          y1={top - 6}
          x2={x(at)}
          y2={foot}
          stroke="currentColor"
          strokeWidth={1.4}
          strokeDasharray="3 3"
          data-testid="jolt"
        />
      ))}
      {courses.map(({ values, from, every }, i) => (
        <polyline
          key={i}
          points={values.map((v, k) => `${x(from + k * every).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(i)}
          strokeWidth={i ? 2 : 2.4}
          strokeDasharray={i ? "6 3" : undefined}
          strokeLinejoin="round"
        />
      ))}
      <text x={left} y={foot + 15} fontSize={10.5} className="fill-current">
        {words.left}
      </text>
      <text x={right} y={foot + 15} fontSize={10.5} textAnchor="end" className="fill-current">
        {words.right}
      </text>
      {courses.map(
        ({ name }, i) =>
          name && (
            <g key={name}>
              <line
                x1={i ? 196 : 40}
                y1={140}
                x2={i ? 216 : 60}
                y2={140}
                stroke={hue(i)}
                strokeWidth={2.4}
                strokeDasharray={i ? "6 3" : undefined}
              />
              <text x={i ? 221 : 65} y={144} fontSize={11} className="fill-current">
                {name}
              </text>
            </g>
          ),
      )}
    </svg>
  );
}

const PULSE = {
  width: 360,
  height: 190,
  left: 48,
  right: 350,
  top: 32,
  middle: 90,
  reach: 58,
  foot: 164,
  end_ms: 14,
} as const;
/** Under this share of the first peak the second one's figure would stand on the naught. */
const LEAST_APART = 0.2;

/** One half of the pulse as places, closer together at its start, where a small capacitor is empty at once. */
function half(jolt: Jolt, from: number): [number, number][] {
  const long = PULSE_MS / 2;
  return Array.from({ length: 61 }, (_, i) => {
    // Just short of the half's end, where the current has not turned round yet.
    const at = from + long * Math.min(0.9999, (i / 60) ** 2);
    return [at, current(jolt, at)];
  });
}

/** The current through the chest over the milliseconds: one way, then the other, then cut off. */
export function PulseChart({ jolt }: { jolt: Jolt }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, middle, reach, foot, end_ms } = PULSE;
  const { peak_a } = figures(jolt);
  const second = current(jolt, PULSE_MS / 2);
  const x = (ms: number) => left + ((right - left) * ms) / end_ms;
  const y = (amps: number) => middle - (reach * amps) / peak_a;
  const course: [number, number][] = [
    [0, 0],
    ...half(jolt, 0),
    ...half(jolt, PULSE_MS / 2),
    [PULSE_MS, 0],
    [end_ms, 0],
  ];
  const levels = [peak_a, 0, ...(second < -LEAST_APART * peak_a ? [second] : [])];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.defib.view_pulse")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11} className="fill-current">
        {t("experiments.defib.chart.current")}
      </text>
      {levels.map((amps) => (
        <g key={amps}>
          <line x1={left} y1={y(amps)} x2={right} y2={y(amps)} stroke="currentColor" strokeOpacity={amps ? 0.2 : 0.6} />
          <text x={left - 4} y={y(amps) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(amps, amps ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {[0, 6, 12].map((ms) => (
        <g key={ms}>
          <line x1={x(ms)} y1={top} x2={x(ms)} y2={foot - 12} stroke="currentColor" strokeOpacity={0.15} />
          <text x={x(ms)} y={foot} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(ms, 0, locale)}
          </text>
        </g>
      ))}
      <polyline
        points={course.map(([ms, amps]) => `${x(ms).toFixed(1)},${y(amps).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <text x={(left + right) / 2} y={182} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.defib.chart.ms")}
      </text>
    </svg>
  );
}

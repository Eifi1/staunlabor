/**
 * The drawings of the page of the gong that blooms: `SheetView`, `ShareView`, `BrightnessChart`.
 *
 * Apart from `gong-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `gong-sections.tsx` the text below it. Every number drawn is the port's (`simulate/gong.ts`); the deflection is
 * drawn fifteen times too large, as the caption says.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  brightnessHz,
  deflectionM,
  notesHz,
  RUN_S,
  STEPS_PER_S,
  WINDOW_STEPS,
  type Motion,
  type Stroke,
} from "./simulate/gong";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: the sheet's near left corner, its drawn length, its depth to the right and up, and pixels a metre of
 *  deflection (the sheet's 0.6 m are 400 px, so 15 times too large). */
const SCENE = { width: 640, height: 280, x: 60, y: 220, long: 400, right: 120, up: 110, swing: 10_000 };
/** The lines drawn across and along the sheet, and the points of each. */
const NET = { across: 19, along: 13, points: 24 };
/** The beater's drawn radius, how high it flies off and in how many seconds. */
const BEATER = { r: 16, lift: 100, seconds: 0.06 };

const share = (i: number, count: number) => i / (count - 1);

/** The struck sheet at an angle from above, with the beater. */
export function SheetView({ stroke, motion }: { stroke: Stroke; motion: Motion }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (x: number, y: number, deflection: number) => {
    const px = SCENE.x + x * SCENE.long + y * SCENE.right;
    return `${px.toFixed(1)},${(SCENE.y - y * SCENE.up + deflection * SCENE.swing).toFixed(1)}`;
  };
  const line = (place: (s: number) => readonly [number, number]) =>
    `M${Array.from({ length: NET.points + 1 }, (_, i) => {
      const [x, y] = place(i / NET.points);
      return at(x, y, deflectionM(motion, x, y));
    }).join(" L")}`;
  const net = [
    ...Array.from({ length: NET.across }, (_, i) => line((s) => [share(i, NET.across), s])),
    ...Array.from({ length: NET.along }, (_, i) => line((s) => [s, share(i, NET.along)])),
  ];
  const seconds = motion.steps / STEPS_PER_S;
  const gone = Math.min(1, Math.max(0, seconds - stroke.contact_s) / BEATER.seconds);
  const cx = SCENE.x + (SCENE.long + SCENE.right) / 2;
  // On the sheet as long as it touches it, then off and up.
  const touching = gone > 0 ? 0 : deflectionM(motion, 0.5, 0.5) * SCENE.swing;
  const cy = SCENE.y - SCENE.up / 2 - BEATER.r + touching - gone * BEATER.lift;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.gong.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={net.join(" ")} fill="none" stroke={hue(4)} strokeWidth={1.2} />
      <path
        d={`M${[at(0, 0, 0), at(1, 0, 0), at(1, 1, 0), at(0, 1, 0)].join(" L")} Z`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <line x1={cx} y1={cy} x2={cx + 82} y2={cy - 30} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={BEATER.r} fill={hue(2)} />
      <text x={16} y={32} fontSize={20} className="fill-current">
        {`${formatNumber(seconds, 2, locale)} s`}
      </text>
    </svg>
  );
}

/** The bars' frame. */
const BARS = { width: 340, height: 194, left: 40, right: 328, base: 152, top: 30, gap: 4 };

/** How the energy is spread over the modes, the lowest note on the left: the last reading filled, the first outlined. */
export function ShareView({ stroke, motion }: { stroke: Stroke; motion: Motion }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, gap } = BARS;
  const notes = notesHz(stroke.thickness_m)
    .map((hz, mode) => ({ hz, mode }))
    .sort((a, b) => a.hz - b.hz);
  const step = (right - left) / notes.length;
  const bars = (reading: readonly number[] | undefined) =>
    notes.map(({ mode }, i) => {
      const height = (reading?.[mode] ?? 0) * (base - top);
      return { key: mode, x: left + i * step + gap / 2, y: base - height, width: step - gap, height };
    });
  const hertz = (hz: number) => `${formatNumber(hz, 0, locale)} Hz`;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.gong.view_shares")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars(motion.readings.at(-1)).map(({ key, ...bar }) => (
        <rect key={key} {...bar} fill={hue(4)} />
      ))}
      {bars(motion.readings.at(0)).map(({ key, ...bar }) => (
        <rect key={key} {...bar} fill="none" stroke="currentColor" strokeWidth={1} />
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.gong.shares.up")}
      </text>
      <text x={left - 6} y={top + 4} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(100, 0, locale)}\u00a0%`}
      </text>
      <text x={left - 6} y={base + 3} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={left} y={base + 15} fontSize={10} className="fill-current">
        {hertz(notes[0].hz)}
      </text>
      <text x={right} y={base + 15} fontSize={10} textAnchor="end" className="fill-current">
        {hertz(notes[notes.length - 1].hz)}
      </text>
      <text x={right} y={BARS.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.gong.shares.along")}
      </text>
    </svg>
  );
}

/** The chart's frame; the room on the right is for the lines' names. */
const CHART = { width: 340, height: 194, left: 40, right: 296, base: 152, top: 30 };

/** Each stroke's mean frequency over the time since the beater touched the sheet, as far as it has been worked out. */
export function BrightnessChart({ strokes }: { strokes: readonly { stroke: Stroke; motion: Motion }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const lines = strokes.map(({ stroke, motion }) => ({
    force: stroke.force_n,
    points: motion.readings.map((reading, i) => ({
      seconds: stroke.contact_s + ((i + 0.5) * WINDOW_STEPS) / STEPS_PER_S,
      hz: brightnessHz(stroke, reading),
    })),
  }));
  // In whole hundreds, and never less than 200 Hz, so that a dull stroke is drawn as low as it is.
  const most = Math.max(2, Math.ceil(Math.max(0, ...lines.flatMap((l) => l.points.map((p) => p.hz))) / 100)) * 100;
  const x = (seconds: number) => left + (seconds / RUN_S) * (right - left);
  const y = (hz: number) => base - (hz / most) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t(strokes.length > 1 ? "experiments.gong.view_strokes" : "experiments.gong.view_brightness")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {lines.map(({ force, points }) => {
        const last = points.at(-1);
        return (
          last && (
            <g key={force}>
              <polyline
                points={points.map((p) => `${x(p.seconds).toFixed(1)},${y(p.hz).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={hue(4)}
                strokeWidth={2}
              />
              <circle cx={x(last.seconds)} cy={y(last.hz)} r={3} fill={hue(4)} />
              <text x={x(last.seconds) + 6} y={y(last.hz) + 3} fontSize={10} className="fill-current">
                {`${formatNumber(force, 0, locale)} N`}
              </text>
            </g>
          )
        );
      })}
      <text x={6} y={14} fontSize={10} className="fill-current">
        {t("experiments.gong.brightness.up")}
      </text>
      <text x={left - 6} y={top + 4} fontSize={10} textAnchor="end" className="fill-current">
        {formatNumber(most, 0, locale)}
      </text>
      <text x={left - 6} y={base + 3} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      {[0, 1, 2].map((second) => (
        <text key={second} x={x(second)} y={base + 15} fontSize={10} textAnchor="middle" className="fill-current">
          {`${second} s`}
        </text>
      ))}
      <text x={right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.gong.brightness.along")}
      </text>
    </svg>
  );
}

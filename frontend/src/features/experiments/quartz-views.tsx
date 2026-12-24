/**
 * The drawings of the tuning fork in the watch: `SceneView` (the quartz fork in its can,
 * the chain of switches, the watch's hand), `RateChart` (what the temperature costs in a
 * month) and the trick's `SteelView` (a quartz and a steel fork side by side).
 *
 * Apart from `quartz-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `quartz-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/quartz.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DAY_S,
  figures,
  level,
  MONTH_DAYS,
  shiftPpm,
  STEEL_PPM_K,
  steps,
  swings,
  TURNOVER_C,
  type Watch,
} from "./simulate/quartz";
import { STAGE, VIEW_FRAME } from "./stage";

const FORK_HUE = 0;
const LAMP_HUE = 2;
const HAND_HUE = 3;
const STEEL_HUE = 3;

/** The scene in its own units; the fork is to scale, `perMm` units to a millimetre. */
const SCENE = { width: 480, height: 270 } as const;
const FORK = { cx: 66, foot: 183, perMm: 30, gap: 16, swing: 5 } as const;
/** The switches: six in a row, each a box with its lamp and its number. */
const CELL = { x: 134, y: 34, across: 33, down: 62, w: 25, h: 40, row: 6 } as const;
const FACE = { cx: 404, cy: 118, r: 62 } as const;
/** Faster than this many times a second, as shown, a lamp or a tine is drawn as a steady
 *  blur: the eye could not follow it, and nothing on the page may flicker. */
const SEEN_HZ = 2.5;

const cellAt = (k: number) => ({
  x: CELL.x + CELL.across * (k % CELL.row),
  y: CELL.y + CELL.down * Math.floor(k / CELL.row),
});

/** One tine from the foot up, bent `bend` units outwards at its tip. */
function Tine({ side, bend, watch, opacity }: { side: -1 | 1; bend: number; watch: Watch; opacity: number }) {
  const hue = useChartHue();
  const wide = watch.thickness_m * 1000 * FORK.perMm;
  const long = watch.length_m * 1000 * FORK.perMm;
  const x = FORK.cx + side * (FORK.gap / 2 + wide / 2);
  const top = FORK.foot - long;
  return (
    <path
      d={`M${x},${FORK.foot} Q${x},${FORK.foot - long / 2} ${(x + side * bend).toFixed(2)},${top.toFixed(1)}`}
      fill="none"
      stroke={hue(FORK_HUE)}
      strokeWidth={wide}
      strokeOpacity={opacity}
    />
  );
}

/** The fork in its can: swinging where the eye can follow, else a blur between its two ends. */
function ForkInCan({ watch, phase, blurred }: { watch: Watch; phase: number; blurred: boolean }) {
  const hue = useChartHue();
  const locale = useLocale();
  const bends = blurred ? [-FORK.swing, 0, FORK.swing] : [FORK.swing * Math.sin(2 * Math.PI * phase)];
  const half = FORK.gap / 2 + watch.thickness_m * 1000 * FORK.perMm;
  return (
    <g>
      <rect x={18} y={12} width={96} height={224} rx={14} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      {bends.map((bend, k) =>
        ([-1, 1] as const).map((side) => (
          <Tine key={`${side}/${k}`} side={side} bend={bend} watch={watch} opacity={blurred ? 0.4 : 1} />
        )),
      )}
      <rect x={FORK.cx - half} y={FORK.foot} width={2 * half} height={22} fill={hue(FORK_HUE)} />
      <text x={FORK.cx} y={31} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(watch.length_m * 1000, 3, locale)} mm`}
      </text>
      <text x={FORK.cx} y={225} fontSize={12} textAnchor="middle" className="fill-current">
        {`${formatNumber(watch.temperature_c, 0, locale)} °C`}
      </text>
    </g>
  );
}

/** The chain: each switch's lamp lit, dark, or, too fast to follow, half lit. */
function Chain({ stages, count, blurred }: { stages: number; count: number; blurred: (stage: number) => boolean }) {
  const hue = useChartHue();
  const last = cellAt(stages - 1);
  const mid = CELL.h / 2;
  return (
    <g>
      <line x1={114} y1={CELL.y + mid} x2={CELL.x} y2={CELL.y + mid} stroke="currentColor" />
      <polyline
        points={`${last.x + CELL.w},${last.y + mid} 336,${last.y + mid} 336,${FACE.cy} ${FACE.cx - FACE.r},${FACE.cy}`}
        fill="none"
        stroke="currentColor"
      />
      {Array.from({ length: stages }, (_, k) => {
        const { x, y } = cellAt(k);
        const fast = blurred(k + 1);
        const lit = level(count, k + 1) === 1;
        const wraps = k % CELL.row === CELL.row - 1;
        return (
          <g key={k}>
            {k < stages - 1 && !wraps && (
              <line x1={x + CELL.w} y1={y + mid} x2={x + CELL.across} y2={y + mid} stroke="currentColor" />
            )}
            {k < stages - 1 && wraps && (
              <polyline
                points={`${x + CELL.w},${y + mid} ${x + 30},${y + mid} ${x + 30},${y + 51} 126,${y + 51} 126,${y + CELL.down + mid} ${CELL.x},${y + CELL.down + mid}`}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.7}
              />
            )}
            <rect x={x} y={y} width={CELL.w} height={CELL.h} rx={4} fill="none" stroke="currentColor" />
            <circle
              cx={x + CELL.w / 2}
              cy={y + 13}
              r={7.5}
              fill={fast || lit ? hue(LAMP_HUE) : "none"}
              fillOpacity={fast ? 0.4 : 1}
              stroke={hue(LAMP_HUE)}
              strokeWidth={1.5}
            />
            <text x={x + CELL.w / 2} y={y + 34} fontSize={11} textAnchor="middle" className="fill-current">
              {k + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** A hand from the middle, `at` seconds round the face. */
function Hand({ at, long, stroke, wide }: { at: number; long: number; stroke: string; wide: number }) {
  const turn = ((at % 60) * Math.PI) / 30;
  return (
    <line
      x1={FACE.cx}
      y1={FACE.cy}
      x2={FACE.cx + long * Math.sin(turn)}
      y2={FACE.cy - long * Math.cos(turn)}
      stroke={stroke}
      strokeWidth={wide}
      strokeLinecap="round"
    />
  );
}

/**
 * The watch laid open: the quartz fork in its can on the left, to scale but for its
 * swing; the chain of switches, each halving the beat of the one before; the hand they
 * step on the right, and thin beside it a hand that shows true seconds. `timeS` is the
 * time the watch has lived, `slow` how many times slower than life it is shown.
 */
export function SceneView({
  watch,
  timeS,
  slow,
  running,
}: {
  watch: Watch;
  timeS: number;
  slow: number;
  running: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(watch);
  const { cx, cy, r } = FACE;
  const tooFast = (hz: number) => running && hz / slow > SEEN_HZ;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.quartz.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ForkInCan watch={watch} phase={(shown.hz * timeS) % 1} blurred={tooFast(shown.hz)} />
      <Chain stages={watch.stages} count={swings(watch, timeS)} blurred={(stage) => tooFast(shown.hz / 2 ** stage)} />
      {[cy - r - 34, cy + r].map((y) => (
        <rect key={y} x={cx - 24} y={y} width={48} height={34} className="fill-current" fillOpacity={0.2} />
      ))}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeWidth={3} />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k * Math.PI) / 6;
        return (
          <line
            key={k}
            x1={cx + 52 * Math.sin(a)}
            y1={cy - 52 * Math.cos(a)}
            x2={cx + 57 * Math.sin(a)}
            y2={cy - 57 * Math.cos(a)}
            stroke="currentColor"
            strokeWidth={k % 3 === 0 ? 3 : 1.5}
          />
        );
      })}
      <Hand at={Math.floor(timeS + 1e-9)} long={50} stroke="currentColor" wide={1.2} />
      <Hand at={steps(watch, timeS)} long={44} stroke={hue(HAND_HUE)} wide={3} />
      <circle cx={cx} cy={cy} r={4} fill={hue(HAND_HUE)} />
      <text x={SCENE.width / 2} y={258} fontSize={15} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.hz, 0, locale)} Hz ÷ 2`}
        {/* Raised by hand: the font draws the signs ¹²³ heavier than ⁴ to ⁹. */}
        <tspan dy={-6} fontSize={11}>
          {watch.stages}
        </tspan>
        <tspan dy={6}>{` = ${formatNumber(shown.steps_hz, 3, locale)} Hz`}</tspan>
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units, over the slider's temperatures. */
const CHART = { width: 360, height: 200, left: 50, right: 346, top: 26, base: 160, from: -10, to: 60 } as const;
const TEMPERATURES = Array.from({ length: 71 }, (_, i) => CHART.from + i);
const TICKS = [-10, 5, 25, 45, 60];
const atC = (c: number) => CHART.left + ((c - CHART.from) / (CHART.to - CHART.from)) * (CHART.right - CHART.left);

/** The axes both charts share: the temperatures below, `values` on the left. */
function Axes({ y, values, title }: { y: (v: number) => number; values: readonly number[]; title: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g>
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {values.map((v) => (
        <text key={v} x={CHART.left - 5} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {TICKS.map((c) => (
        <text key={c} x={atC(c)} y={CHART.base + 17} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={6} y={14} fontSize={11} className="fill-current">
        {title}
      </text>
      <text x={CHART.right} y={193} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.quartz.chart.temperature")}
      </text>
    </g>
  );
}

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const monthS = (c: number) => shiftPpm(c) * 1e-6 * DAY_S * MONTH_DAYS;
const LEAST_MONTH_S = -120;

/** What the temperature alone costs a fork in tune at 25 °C, seconds in thirty days, and where the reader's is. */
export function RateChart({ temperatureC }: { temperatureC: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (s: number) => CHART.top + (s / LEAST_MONTH_S) * (CHART.base - CHART.top);
  const now = monthS(temperatureC);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.quartz.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes y={y} values={[0, -60, -120]} title={t("experiments.quartz.chart.month")} />
      <polyline
        points={line(TEMPERATURES.map((c) => [atC(c), y(monthS(c))]))}
        fill="none"
        stroke={hue(FORK_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={atC(temperatureC)} cy={y(now)} r={5.5} fill={hue(HAND_HUE)} />
      <text x={atC(TURNOVER_C)} y={CHART.base - 26} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(temperatureC, 0, locale)} °C: ${formatNumber(now, 1, locale)} s`}
      </text>
    </svg>
  );
}

const MOST_DAY_S = 280;

/** The same change of temperature for a quartz and for a steel fork, both in tune at 25 °C, seconds a day. */
export function SteelView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const mid = (CHART.top + CHART.base) / 2;
  const y = (s: number) => mid - (s / MOST_DAY_S) * (mid - CHART.top);
  const steel = (c: number) => STEEL_PPM_K * (c - TURNOVER_C) * 1e-6 * DAY_S;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.quartz.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes y={y} values={[250, 0, -250]} title={t("experiments.quartz.chart.day")} />
      <polyline
        points={line([CHART.from, CHART.to].map((c) => [atC(c), y(steel(c))]))}
        fill="none"
        stroke={hue(STEEL_HUE)}
        strokeWidth={2.5}
      />
      <polyline
        points={line(TEMPERATURES.map((c) => [atC(c), y(shiftPpm(c) * 1e-6 * DAY_S)]))}
        fill="none"
        stroke={hue(FORK_HUE)}
        strokeWidth={3.5}
      />
      <text x={atC(5) + 10} y={y(steel(5)) - 2} fontSize={13} className="fill-current">
        {t("experiments.quartz.chart.steel")}
      </text>
      <text x={CHART.right - 4} y={mid - 9} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.quartz.chart.quartz")}
      </text>
    </svg>
  );
}

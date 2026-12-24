/**
 * The drawings of the page of the mains' frequency: `SceneView`, `FrequencyChart`, `SharesChart`, `MassesView`.
 *
 * Apart from `mains-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `mains-sections.tsx` the text below it, and this file the drawings. Every number drawn
 * is the port's (`simulate/mains.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { F0, run, SHED_HZ, type Moment, type Setup } from "./simulate/mains";
import { STAGE, VIEW_FRAME } from "./stage";

/** Who makes up for the missing power: a name's key, its share in a moment, its hue. */
const HELPERS = [
  { key: "wheels", share: "wheels_gw", hue: 1 },
  { key: "loads", share: "loads_gw", hue: 2 },
  { key: "primary", share: "primary_gw", hue: 0 },
  { key: "secondary", share: "secondary_gw", hue: 3 },
] as const;
const FREQUENCY_HUE = 1;
const LIGHT_HUE = 4;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units: the wheel at the left, four bars at the right. */
const SCENE = { width: 580, height: 330 };
const WHEEL = { x: 130, y: 162, r: 88 };
const BARS = { left: 270, right: 566, top: 70, row: 66, height: 20 };

/** The wheel all generators make together, seen in a lamp that flashes exactly 50 times a second: it stands
 *  still at 50 Hz and falls back by the cycles lost. Without the lamp only its disc is seen. */
function Wheel({ cycles, strobe }: { cycles: number; strobe: boolean }) {
  const hue = useChartHue();
  const { x, y, r } = WHEEL;
  const behind = -360 * (cycles % 1);
  return (
    <g stroke="currentColor">
      <circle cx={x} cy={y} r={r} fill="currentColor" fillOpacity={strobe ? 0.06 : 0.22} strokeWidth={12} />
      {/* Where the painted spoke stands as long as the mains keeps 50 Hz. */}
      <path d={`M${x},${y - r - 9} l-7,-12 h14 Z`} className="fill-current" stroke="none" />
      {strobe && (
        <g data-testid="wheel" transform={`rotate(${behind.toFixed(1)} ${x} ${y})`}>
          {[1, 2, 3, 4, 5].map((i) => (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x}
              y2={y - r + 6}
              strokeWidth={3}
              strokeOpacity={0.45}
              transform={`rotate(${i * 60} ${x} ${y})`}
            />
          ))}
          <line x1={x} y1={y} x2={x} y2={y - r + 6} stroke={hue(FREQUENCY_HUE)} strokeWidth={8} />
        </g>
      )}
      <circle cx={x} cy={y} r={12} className="fill-current" />
    </g>
  );
}

/** Who carries how much now: a bar for each, to the left where it takes power instead of giving it. */
function Bars({ moments, now }: { moments: readonly Moment[]; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [least, most] = useMemo(() => {
    const all = moments.flatMap((m) => HELPERS.map(({ share }) => m[share]));
    return [Math.min(0, ...all), Math.max(0.1, ...all)];
  }, [moments]);
  const perGw = (BARS.right - BARS.left) / (most - least);
  const zero = BARS.left - least * perGw;
  return (
    <>
      {HELPERS.map(({ key, share, hue: index }, i) => {
        const y = BARS.top + i * BARS.row;
        // A share too small for the page's last digit is naught, never "−0.00".
        const value = Math.abs(now[share]) < 0.005 ? 0 : now[share];
        const wide = Math.abs(value) * perGw;
        return (
          <g key={key}>
            <text x={BARS.left} y={y} fontSize={16} className="fill-current">
              {t(`experiments.mains.helpers.${key}`)}
            </text>
            <text x={BARS.right} y={y} fontSize={16} textAnchor="end" className="fill-current">
              {formatNumber(value, 2, locale)} GW
            </text>
            <rect
              data-testid={`bar-${key}`}
              x={value < 0 ? zero - wide : zero}
              y={y + 9}
              width={wide}
              height={BARS.height}
              fill={hue(index)}
              fillOpacity={value < 0 ? 0.45 : 1}
            />
            <line x1={zero} y1={y + 6} x2={zero} y2={y + 12 + BARS.height} stroke="currentColor" strokeWidth={2} />
          </g>
        );
      })}
    </>
  );
}

/**
 * The grid as one wheel, with its frequency and its turns a minute, and beside it who makes up for the missing
 * power at this moment.
 */
export function SceneView({
  setup,
  moments,
  now,
  strobe,
}: {
  setup: Setup;
  moments: readonly Moment[];
  now: Moment;
  strobe: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.mains.scene.${key}`, values);
  const hz = F0 + now.deviation_hz;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mains.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={WHEEL.x} y={36} fontSize={28} fontWeight={600} textAnchor="middle" className="fill-current">
        {formatNumber(hz, 3, locale)} Hz
      </text>
      <Wheel cycles={now.cycles} strobe={strobe} />
      <text x={WHEEL.x} y={286} fontSize={16} textAnchor="middle" className="fill-current">
        {s("turns", { n: formatNumber(60 * hz, 0, locale) })}
      </text>
      <text x={WHEEL.x} y={312} fontSize={16} textAnchor="middle" className="fill-current">
        {s("after", { s: formatNumber(now.t, 0, locale) })}
      </text>
      <text x={BARS.left} y={34} fontSize={16} fontWeight={600} className="fill-current">
        {setup.missing_gw > 0
          ? s("missing", { n: formatNumber(setup.missing_gw, 1, locale) })
          : t("experiments.mains.scene.nothing")}
      </text>
      <Bars moments={moments} now={now} />
    </svg>
  );
}

const CHART = { width: 340, height: 176, left: 36, right: 330, top: 26, base: 146 };

/** A chart's frame: its svg and its two axes. */
function Chart({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {children}
    </svg>
  );
}

/** Words on a chart, small and in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** The axis on the left: a faint line across for every tick and its number. */
function LeftAxis({
  ticks,
  y,
  digits,
  unit,
}: {
  ticks: number[];
  y: (v: number) => number;
  digits: number;
  unit: string;
}) {
  const locale = useLocale();
  return (
    <>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={CHART.left - 4} y={y(v) + 3.5} anchor="end">
            {formatNumber(v, digits, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={12}>
        {unit}
      </Words>
    </>
  );
}

/** The time along the foot: seconds for the first minute, minutes for the quarter of an hour. */
function TimeAxis({ seconds }: { seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const minutes = seconds > 60;
  const ticks = minutes ? [0, 5, 10, 15] : [0, 15, 30, 45, 60];
  const most = ticks[ticks.length - 1];
  const x = (v: number) => CHART.left + (v / most) * (CHART.right - CHART.left);
  return (
    <>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={CHART.base} x2={x(v)} y2={CHART.base + 3} stroke="currentColor" />
          <Words x={x(v)} y={CHART.base + 13} anchor={v === most ? "end" : "middle"}>
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={CHART.right} y={CHART.height - 4} anchor="end">
        {t(`experiments.mains.chart.${minutes ? "axis_minutes" : "axis_seconds"}`)}
      </Words>
    </>
  );
}

/** Round ticks from `low` to `high`, at most seven of them. */
function ticksOf(low: number, high: number, steps: readonly number[]): number[] {
  const step = steps.find((s) => (high - low) / s <= 6) ?? steps[steps.length - 1];
  const first = Math.ceil(low / step - 1e-9);
  const count = Math.floor(high / step + 1e-9) - first + 1;
  return Array.from({ length: count }, (_, i) => (first + i) * step);
}

const HZ_STEPS = [0.02, 0.05, 0.1, 0.2] as const;
const GW_STEPS = [0.1, 0.2, 0.5, 1, 2] as const;

const across = (seconds: number) => (t: number) => CHART.left + (t / seconds) * (CHART.right - CHART.left);
const heightOf = (low: number, high: number) => (v: number) =>
  CHART.base - ((v - low) / (high - low)) * (CHART.base - CHART.top);

/** The frequency after the loss: the whole run faint, up to now strong; dashed where the first reserve alone
 *  would leave it; at 49 Hz consumers are cut off. */
export function FrequencyChart({
  moments,
  now,
  steady,
  seconds,
}: {
  moments: readonly Moment[];
  now: Moment;
  steady: number | null;
  seconds: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.mains.chart.${key}`);
  const [low, high] = useMemo(() => {
    const all = moments.map((m) => m.deviation_hz);
    // A little air under the lowest point and over the highest, and never less than a tenth of a hertz.
    return [Math.max(SHED_HZ - 0.05, Math.min(-0.1, 1.1 * Math.min(...all))), Math.max(0.02, 1.2 * Math.max(...all))];
  }, [moments]);
  const x = across(seconds);
  const y = heightOf(F0 + low, F0 + high);
  const curve = (some: readonly Moment[]) => line(some.map((m) => [x(m.t), y(F0 + m.deviation_hz)]));
  const past = [...moments.filter((m) => m.t < now.t), now];
  const level = steady !== null && steady < F0 && steady > F0 + low ? y(steady) : null;
  return (
    <Chart label={t("experiments.mains.view_frequency")}>
      <LeftAxis ticks={ticksOf(F0 + low, F0 + high, HZ_STEPS)} y={y} digits={2} unit="Hz" />
      <TimeAxis seconds={seconds} />
      {level !== null && (
        <line x1={CHART.left} y1={level} x2={CHART.right} y2={level} stroke="currentColor" strokeDasharray="5 4" />
      )}
      {low <= SHED_HZ && (
        <line
          data-testid="cut-off"
          x1={CHART.left}
          y1={y(F0 + SHED_HZ)}
          x2={CHART.right}
          y2={y(F0 + SHED_HZ)}
          stroke={hue(LIGHT_HUE)}
          strokeWidth={2}
        />
      )}
      <polyline
        points={curve(moments)}
        fill="none"
        stroke={hue(FREQUENCY_HUE)}
        strokeOpacity={0.35}
        strokeWidth={1.6}
      />
      <polyline points={curve(past)} fill="none" stroke={hue(FREQUENCY_HUE)} strokeWidth={2.6} />
      <circle cx={x(now.t)} cy={y(F0 + now.deviation_hz)} r={4} fill={hue(FREQUENCY_HUE)} stroke="currentColor" />
      <Words x={CHART.right} y={14} anchor="end">
        {low <= SHED_HZ ? c("cut_off") : level !== null ? c("steady") : ""}
      </Words>
    </Chart>
  );
}

/** The four shares of the missing power over the time, in the hues of the scene's bars, and the moment shown. */
export function SharesChart({ moments, now, seconds }: { moments: readonly Moment[]; now: Moment; seconds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [low, high] = useMemo(() => {
    const all = moments.flatMap((m) => HELPERS.map(({ share }) => m[share]));
    return [Math.min(0, ...all), Math.max(0.1, ...all)];
  }, [moments]);
  const x = across(seconds);
  // Its own top, under the two lines of names.
  const y = (v: number) => CHART.base - ((v - low) / (high - low)) * (CHART.base - 42);
  const ticks = ticksOf(low, high, GW_STEPS);
  const whole = ticks.length > 1 && ticks[1] - ticks[0] > 0.99;
  return (
    <Chart label={t("experiments.mains.view_shares")}>
      <LeftAxis ticks={ticks} y={y} digits={whole ? 0 : 1} unit="GW" />
      <TimeAxis seconds={seconds} />
      <line x1={x(now.t)} y1={38} x2={x(now.t)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.6} />
      {HELPERS.map(({ key, share, hue: index }, i) => {
        const [left, top] = [CHART.left + 6 + (i % 2) * 150, 12 + Math.floor(i / 2) * 14];
        return (
          <g key={key}>
            <polyline
              points={line(moments.map((m) => [x(m.t), y(m[share])]))}
              fill="none"
              stroke={hue(index)}
              strokeWidth={2.2}
            />
            <rect x={left} y={top - 7} width={10} height={6} fill={hue(index)} />
            <Words x={left + 14} y={top}>
              {t(`experiments.mains.helpers.${key}`)}
            </Words>
          </g>
        );
      })}
    </Chart>
  );
}

/** The trick's two grids: the page's turning mass and half of it, for the first minute. */
const MASSES = { seconds: 60, every: 4, low: 49.4, high: 50.02, half: 0.5 };

/** The same loss with the page's turning mass and with half of it: twice as steep at first, and deeper. */
export const MassesView = memo(function MassesView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [whole, half] = useMemo(
    () =>
      [1, MASSES.half].map((share) => run({ ...start, start_s: share * start.start_s }, MASSES.seconds, MASSES.every)),
    [start],
  );
  const x = across(MASSES.seconds);
  const y = heightOf(MASSES.low, MASSES.high);
  const curve = (moments: readonly Moment[]) => line(moments.map((m) => [x(m.t), y(F0 + m.deviation_hz)]));
  const name = (seconds: number) => t("experiments.mains.chart.mass", { s: formatNumber(seconds, 0, locale) });
  return (
    <Chart label={t("experiments.mains.view_masses")}>
      <LeftAxis ticks={ticksOf(MASSES.low, MASSES.high, HZ_STEPS)} y={y} digits={2} unit="Hz" />
      <TimeAxis seconds={MASSES.seconds} />
      <polyline points={curve(half)} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={2} strokeDasharray="5 2" />
      <polyline points={curve(whole)} fill="none" stroke={hue(FREQUENCY_HUE)} strokeWidth={2.6} />
      <line x1={CHART.left + 6} y1={9} x2={CHART.left + 22} y2={9} stroke={hue(FREQUENCY_HUE)} strokeWidth={2.6} />
      <Words x={CHART.left + 26} y={12}>
        {name(start.start_s)}
      </Words>
      <line
        x1={CHART.left + 156}
        y1={9}
        x2={CHART.left + 172}
        y2={9}
        stroke={hue(LIGHT_HUE)}
        strokeWidth={2}
        strokeDasharray="5 2"
      />
      <Words x={CHART.left + 176} y={12}>
        {name(MASSES.half * start.start_s)}
      </Words>
    </Chart>
  );
});

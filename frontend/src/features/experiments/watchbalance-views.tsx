/**
 * The drawings of the page of the heart of the watch: `SceneView`, `RateChart`, `WarmthChart`.
 *
 * Apart from `watchbalance-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `watchbalance-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/watchbalance.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { STAGE, VIEW_FRAME } from "./stage";
import {
  AMPLITUDE_DEG,
  figures,
  IMBALANCE_UG_CM,
  TEMPERATURE_C,
  wheelDeg,
  type BalanceFigures,
  type Spring,
  type Watch,
} from "./simulate/watchbalance";

/** The wheel wears the first hue, its heavy spot the second. */
const WHEEL_HUE = 0;
const SPOT_HUE = 1;

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A rate with its sign; what rounds to naught has none. */
export function signed(value: number, digits: number, locale: string): string {
  const shown = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value;
  return `${shown > 0 ? "+" : ""}${formatNumber(shown, digits, locale)}`;
}

/** The scene in its own units, narrow so that its words are read on a phone: the watch from behind the glass on the left, the
 *  words in a column on the right. */
const SCENE = { width: 360, height: 252, x: 122, y: 126, words: 302 };
const RADII = { case: 112, hours: 100, mark: [85, 91], rim: 78, stud: 58, collet: 10 } as const;
/** The spring's turns at rest and its points; a real one has more turns, too fine to draw. */
const COIL = { turns: 6, points: 220 };

/** A place on the watch, `deg` clockwise from its bottom. */
function at(radius: number, deg: number): readonly [number, number] {
  const angle = (deg * Math.PI) / 180;
  return [SCENE.x - radius * Math.sin(angle), SCENE.y + radius * Math.cos(angle)];
}

/** The spiral spring, held at the watch's 12 outside and turned by the wheel inside. */
function coil(turn: number, wheel: number): string {
  const wound = wheel - 360 * COIL.turns;
  return line(
    Array.from({ length: COIL.points + 1 }, (_, n) => {
      const out = n / COIL.points;
      return at(RADII.collet + (RADII.stud - RADII.collet) * out, turn + 180 + (1 - out) * wound);
    }),
  );
}

/** The case with its crown, its four hours and the mark of the heavy spot's place at rest. */
function Case({ turn }: { turn: number }) {
  const [crownX, crownY] = at(RADII.case + 4, turn + 270);
  const [fromX, fromY] = at(RADII.mark[0], turn);
  const [toX, toY] = at(RADII.mark[1], turn);
  return (
    <>
      <circle cx={crownX} cy={crownY} r={6} fill="currentColor" fillOpacity={0.45} />
      <circle
        cx={SCENE.x}
        cy={SCENE.y}
        r={RADII.case}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {[6, 9, 12, 3].map((hour, n) => {
        const [x, y] = at(RADII.hours, turn + 90 * n);
        return (
          <text key={hour} x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current">
            {hour}
          </text>
        );
      })}
      <line x1={fromX} y1={fromY} x2={toX} y2={toY} stroke="currentColor" strokeWidth={3} />
    </>
  );
}

/** Which way gravity pulls: down the drawing, or away from the eye into it. */
function Gravity({ flat }: { flat: boolean }) {
  const { t } = useTranslation();
  const { words } = SCENE;
  return (
    <>
      <text x={words} y={22} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.watchbalance.scene.gravity")}
      </text>
      {flat ? (
        <g data-testid="gravity-away" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx={words} cy={50} r={13} />
          <path d={`M${words - 9},41 L${words + 9},59 M${words + 9},41 L${words - 9},59`} />
        </g>
      ) : (
        <g data-testid="gravity-down">
          <line x1={words} y1={32} x2={words} y2={62} stroke="currentColor" strokeWidth={3} />
          <path d={`M${words - 8},60 H${words + 8} L${words},74 Z`} fill="currentColor" />
        </g>
      )}
    </>
  );
}

/** A name and under it its value, in the column of words. */
function Reading({ y, name, value }: { y: number; name: string; value: string }) {
  return (
    <>
      <text x={SCENE.words} y={y} fontSize={12} textAnchor="middle" className="fill-current">
        {name}
      </text>
      <text x={SCENE.words} y={y + 22} fontSize={18} textAnchor="middle" className="fill-current">
        {value}
      </text>
    </>
  );
}

/** The balance wheel in its watch, turned as it is worn, with the spring and the heavy spot. */
export function SceneView({ watch, shown, t: seconds }: { watch: Watch; shown: BalanceFigures; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wheel = wheelDeg(watch, seconds);
  const [spotX, spotY] = at(RADII.rim, watch.turn_deg + wheel);
  const [studX, studY] = at(RADII.stud, watch.turn_deg + 180);
  const arm = (deg: number) => line([at(RADII.rim, deg), at(RADII.rim, deg + 180)]);
  const heavy = watch.imbalance_ug_cm / IMBALANCE_UG_CM[1];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.watchbalance.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Case turn={watch.turn_deg} />
      <circle cx={SCENE.x} cy={SCENE.y} r={RADII.rim} fill="none" stroke={hue(WHEEL_HUE)} strokeWidth={8} />
      <polyline points={arm(watch.turn_deg + wheel + 90)} stroke={hue(WHEEL_HUE)} strokeWidth={5} />
      <polyline
        data-testid="spring"
        points={coil(watch.turn_deg, wheel)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.3}
      />
      <circle cx={SCENE.x} cy={SCENE.y} r={RADII.collet} fill={hue(WHEEL_HUE)} stroke="currentColor" />
      <circle cx={studX} cy={studY} r={3.5} fill="currentColor" />
      {watch.imbalance_ug_cm > 0 && (
        <circle
          data-testid="heavy-spot"
          cx={spotX}
          cy={spotY}
          r={4 + 3 * Math.sqrt(heavy)}
          fill={hue(SPOT_HUE)}
          stroke="currentColor"
        />
      )}
      <Gravity flat={watch.posture === "flat"} />
      <Reading
        y={122}
        name={t("experiments.watchbalance.scene.wheel")}
        value={`${formatNumber(Math.round(wheel) + 0, 0, locale)}°`}
      />
      <Reading
        y={184}
        name={t("experiments.watchbalance.scene.rate")}
        value={`${signed(shown.rate_s, 1, locale)}\u00a0s`}
      />
    </svg>
  );
}

const CHART = { width: 340, height: 200, left: 44, right: 328, top: 30, base: 160 };

/** Words on a chart, in its ink. */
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
    <text x={x} y={y} fontSize={11} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** A line's sample and its name, above a chart. */
function Key({
  x,
  stroke,
  dashed = false,
  children,
}: {
  x: number;
  stroke: string;
  dashed?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <line
        x1={x}
        y1={11}
        x2={x + 14}
        y2={11}
        stroke={stroke}
        strokeWidth={2.6}
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      <Words x={x + 18} y={15}>
        {children}
      </Words>
    </>
  );
}

interface Axis {
  low: number;
  high: number;
  ticks: readonly number[];
}

/** A chart of a rate: its frame, its ticks and names, a line at naught, and what `draw` puts in. */
function Chart({
  label,
  across,
  most,
  name,
  draw,
}: {
  label: string;
  across: Axis;
  /** The rate at the top; the bottom is as far below naught. */
  most: number;
  name: string;
  draw: (x: (v: number) => number, y: (v: number) => number) => ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const x = (v: number) => left + ((v - across.low) / (across.high - across.low)) * (right - left);
  const y = (v: number) => (top + base) / 2 - (v / most) * ((base - top) / 2);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {[-most, 0, most].map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.6 : 0.15} />
          <Words x={left - 5} y={y(v) + 4} anchor="end">
            {signed(v, 0, locale)}
          </Words>
        </g>
      ))}
      {across.ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={base} x2={x(v)} y2={base + 4} stroke="currentColor" />
          <Words x={x(v)} y={base + 16} anchor="middle">
            {formatNumber(v, 0, locale)}
          </Words>
        </g>
      ))}
      <Words x={6} y={15}>
        {t("experiments.watchbalance.chart.axis_rate")}
      </Words>
      <Words x={right} y={CHART.height - 7} anchor="end">
        {name}
      </Words>
      {draw(x, y)}
    </svg>
  );
}

/** The rate axis' round ends, s a day. */
const ENDS = [1, 2, 5, 10, 20, 50, 100, 200, 300, 500];
/** The swings drawn, every 4°. */
const SWINGS = Array.from(
  { length: (AMPLITUDE_DEG[1] - AMPLITUDE_DEG[0]) / 4 + 1 },
  (_, n) => AMPLITUDE_DEG[0] + 4 * n,
);

/** The rate over the wheel's swing, for the watch as set and turned upside down. */
export function RateChart({ watch, shown }: { watch: Watch; shown: BalanceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.watchbalance.chart.${key}`);
  const curves = useMemo(() => {
    const rates = SWINGS.map((amplitude_deg) => figures({ ...watch, amplitude_deg }));
    return { set: rates.map((r) => r.rate_s), over: rates.map((r) => r.over_s + r.warmth_s) };
  }, [watch]);
  const reach = Math.max(...[...curves.set, ...curves.over].map(Math.abs));
  const most = ENDS.find((end) => end >= reach) ?? ENDS[ENDS.length - 1];
  return (
    <Chart
      label={t("experiments.watchbalance.view_rate")}
      across={{ low: AMPLITUDE_DEG[0], high: AMPLITUDE_DEG[1], ticks: [100, 160, 220, 280, 340] }}
      most={most}
      name={c("axis_swing")}
      draw={(x, y) => (
        <>
          <line
            x1={x(shown.still_deg)}
            y1={CHART.top}
            x2={x(shown.still_deg)}
            y2={CHART.base}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="4 4"
          />
          <polyline
            points={line(SWINGS.map((swing, n) => [x(swing), y(curves.over[n])]))}
            fill="none"
            stroke={hue(SPOT_HUE)}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <polyline
            points={line(SWINGS.map((swing, n) => [x(swing), y(curves.set[n])]))}
            fill="none"
            stroke={hue(WHEEL_HUE)}
            strokeWidth={2.6}
          />
          <circle
            data-testid="rate-now"
            cx={x(watch.amplitude_deg)}
            cy={y(shown.rate_s)}
            r={5}
            fill={hue(WHEEL_HUE)}
            stroke="currentColor"
          />
          <Key x={62} stroke={hue(WHEEL_HUE)}>
            {c("set")}
          </Key>
          <Key x={186} stroke={hue(SPOT_HUE)} dashed>
            {c("over")}
          </Key>
        </>
      )}
    />
  );
}

const DEGREES = Array.from({ length: TEMPERATURE_C[1] - TEMPERATURE_C[0] + 1 }, (_, n) => TEMPERATURE_C[0] + n);
const PAIRS: readonly Spring[] = ["steel", "alloy"];

/** The rate over the temperature for the old pair of steel and brass and for an alloy, the wheel in balance. */
export const WarmthChart = memo(function WarmthChart({ watch }: { watch: Watch }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.watchbalance.chart.${key}`);
  const curves = useMemo(
    () => PAIRS.map((spring) => DEGREES.map((temperature_c) => figures({ ...watch, spring, temperature_c }).warmth_s)),
    [watch],
  );
  return (
    <Chart
      label={t("experiments.watchbalance.view_warmth")}
      across={{ low: TEMPERATURE_C[0], high: TEMPERATURE_C[1], ticks: [4, 12, 20, 28, 36] }}
      most={150}
      name={c("axis_warmth")}
      draw={(x, y) =>
        curves.map((rates, k) => (
          <g key={PAIRS[k]}>
            <polyline
              points={line(rates.map((rate, n) => [x(DEGREES[n]), y(rate)]))}
              fill="none"
              stroke={hue(k)}
              strokeWidth={2.6}
              strokeDasharray={k === 0 ? "6 4" : undefined}
            />
            <Key x={k === 0 ? 62 : 206} stroke={hue(k)} dashed={k === 0}>
              {c(PAIRS[k])}
            </Key>
          </g>
        ))
      }
    />
  );
});

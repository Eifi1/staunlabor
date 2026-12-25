/**
 * The drawings of the page of the two weights that stop a satellite: `SceneView`, `SpinChart`, `CordChart`.
 *
 * Apart from `despin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `despin-sections.tsx` the text below it. Every number drawn is the port's (`simulate/despin.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CORD_M, SPIN_RPM, figures, moment, type Moment, type Setup } from "./simulate/despin";
import { STAGE, VIEW_FRAME } from "./stage";

const WEIGHT_HUE = 2;
const BODY_HUE = 4;

/** The scene in its own units: the view to scale in a square on the left, the satellite enlarged and the readings on
 *  the right. */
const SCENE = { width: 560, height: 300, cx: 150, cy: 150, half: 138, side: 326, nearX: 432, nearY: 76, near: 44 };
/** The view to scale reaches this much further than the weights on their stretched cords. */
const MARGIN = 1.25;
/** How far the free cord is drawn beside the enlarged satellite. */
const STUB = 22;
const BARS_M = [0.5, 1, 2, 5] as const;

/** A satellite seen along its axis, one half shaded and a coloured mark, so that its turning shows. */
function Body({ x, y, r, angle }: { x: number; y: number; r: number; angle: number }) {
  const hue = useChartHue();
  return (
    <g transform={`translate(${x},${y}) rotate(${((-angle * 180) / Math.PI).toFixed(2)})`}>
      <circle r={r} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <path d={`M0,${-r} A${r},${r} 0 0 1 0,${r} Z`} className="fill-current" fillOpacity={0.25} />
      <line x2={r} stroke={hue(BODY_HUE)} strokeWidth={Math.max(2, r / 10)} />
    </g>
  );
}

/** What is still wound of a cord, from the point it leaves the enlarged satellite to where it is fixed. */
function Wound({ from, angle }: { from: number; angle: number }) {
  const hue = useChartHue();
  const r = SCENE.near + 3;
  const style = { fill: "none", stroke: hue(WEIGHT_HUE), strokeWidth: 3 };
  if (angle <= 0) return null;
  if (angle >= 2 * Math.PI) return <circle cx={SCENE.nearX} cy={SCENE.nearY} r={r} {...style} />;
  const at = (a: number) =>
    `${(SCENE.nearX + r * Math.cos(a)).toFixed(2)},${(SCENE.nearY - r * Math.sin(a)).toFixed(2)}`;
  return <path d={`M${at(from)} A${r},${r} 0 ${angle > Math.PI ? 1 : 0} 0 ${at(from + angle)}`} {...style} />;
}

/** The satellite enlarged: what is wound of both cords, and the first bit of what is free. */
function Near({ setup, now }: { setup: Setup; now: Moment }) {
  const hue = useChartHue();
  const { nearX, nearY, near } = SCENE;
  const rim = now.angle_rad + now.free_m / setup.radius_m;
  const stub = Math.min(STUB, (now.free_m / setup.radius_m) * near);
  return (
    <g>
      <Body x={nearX} y={nearY} r={near} angle={now.angle_rad} />
      {now.phase !== "released" &&
        [0, Math.PI].map((turn) => {
          const x = nearX + (near + 3) * Math.cos(rim + turn);
          const y = nearY - (near + 3) * Math.sin(rim + turn);
          return (
            <g key={turn}>
              <Wound from={rim + turn} angle={(setup.cord_m - now.free_m) / setup.radius_m} />
              <line
                x1={x}
                y1={y}
                x2={x + stub * Math.cos(now.cord_rad + turn)}
                y2={y - stub * Math.sin(now.cord_rad + turn)}
                stroke={hue(WEIGHT_HUE)}
                strokeWidth={3}
              />
            </g>
          );
        })}
    </g>
  );
}

/** Satellite, cords and weights to one scale; the weights themselves are drawn larger than they are. */
function ToScale({ setup, now }: { setup: Setup; now: Moment }) {
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const reach = MARGIN * (setup.cord_m + setup.radius_m);
  const px = SCENE.half / reach;
  const bar = [...BARS_M].reverse().find((m) => m <= reach / 2) ?? BARS_M[0];
  return (
    <g>
      <clipPath id={clip}>
        <rect width={2 * SCENE.cx} height={SCENE.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {[1, -1].map((side) => {
          const x = SCENE.cx + side * px * now.x_m;
          const y = SCENE.cy - side * px * now.y_m;
          const back = side * px * now.free_m;
          return (
            <g key={side} stroke={hue(WEIGHT_HUE)}>
              <line
                x1={x}
                y1={y}
                x2={x - back * Math.cos(now.cord_rad)}
                y2={y + back * Math.sin(now.cord_rad)}
                strokeWidth={1.5}
              />
              <circle cx={x} cy={y} r={5} fill={hue(WEIGHT_HUE)} stroke="none" />
            </g>
          );
        })}
      </g>
      <Body x={SCENE.cx} y={SCENE.cy} r={px * setup.radius_m} angle={now.angle_rad} />
      <path
        d={`M12,280 V286 H${(12 + bar * px).toFixed(1)} V280`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={18 + bar * px} y={288} fontSize={12} className="fill-current">
        {`${formatNumber(bar, bar < 1 ? 1 : 0, locale)} m`}
      </text>
    </g>
  );
}

/** The spin, the free cord and how much slower it is shown, under the enlarged satellite. */
function Readings({ now, slower }: { now: Moment; slower: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.despin.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const big = { x: SCENE.side, fontSize: 18, fontWeight: 600 };
  const small = { x: SCENE.side, fontSize: 12, className: "fill-current" };
  return (
    <g>
      <line x1={306} y1={12} x2={306} y2={288} stroke="currentColor" strokeOpacity={0.3} />
      <text {...small} y={172}>
        {p("scene_spin")}
      </text>
      <text {...big} y={194} style={{ fill: hue(BODY_HUE) }}>
        {`${n(tidy(now.spin_rpm), 1)} ${p("rpm_unit")}`}
      </text>
      <text {...small} y={222}>
        {p("scene_free")}
      </text>
      <text {...big} y={244} style={{ fill: hue(WEIGHT_HUE) }}>{`${n(now.free_m, 2)} m`}</text>
      <text {...small} y={280}>
        {slower > 1 ? p("scene_slower", { times: n(slower, 1) }) : p("scene_real")}
      </text>
    </g>
  );
}

/** A spin to one decimal, naught without a minus sign. */
export const tidy = (rpm: number) => Math.round(rpm * 10) / 10 || 0;

/** The satellite from the front, its two weights unwinding and flying off; beside it the satellite enlarged. */
export function SceneView({ setup, now, slower }: { setup: Setup; now: Moment; slower: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.despin.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ToScale setup={setup} now={now} />
      <Near setup={setup} now={now} />
      <Readings now={now} slower={slower} />
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 320, height: 186, left: 44, right: 308, top: 26, foot: 158 };
const TICK = { fontSize: 9, className: "fill-current" };

/** The axes' frame: the spin's name above, its ends and naught at the left. */
function Axes({ low, high }: { low: number; high: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const y = (rpm: number) => CHART.foot - ((rpm - low) / (high - low)) * (CHART.foot - CHART.top);
  // The lower end is left out where it is naught or would run into naught's number.
  const marks = y(low) - y(0) > 9 ? [high, low, 0] : [high, 0];
  return (
    <g>
      <text {...TICK} x={6} y={13}>
        {t("experiments.despin.chart.spin")}
      </text>
      {marks.map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.35} />
          <text {...TICK} x={CHART.left - 4} y={y(v) + 3} textAnchor="end">
            {formatNumber(Math.round(v) || 0, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.foot} stroke="currentColor" />
    </g>
  );
}

const SPIN_POINTS = 160;
/** The chart goes on this much longer than the weights stay. */
const AFTER = 1.25;

/** The satellite's spin from letting go until a little after the weights have left, with the moment now. */
export function SpinChart({ setup, t: seconds }: { setup: Setup; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.despin.chart.${key}`);
  const shown = useMemo(() => figures(setup), [setup]);
  const span = shown.release_s * AFTER;
  const low = Math.min(0, shown.left_rpm);
  const high = setup.spin_rpm;
  const x = (at: number) => CHART.left + (Math.min(at, span) / span) * (CHART.right - CHART.left);
  const line = useMemo(
    () =>
      Array.from({ length: SPIN_POINTS + 1 }, (_, i) => {
        const now = moment(setup, (i * span) / SPIN_POINTS).spin_rpm;
        const px = CHART.left + (i / SPIN_POINTS) * (CHART.right - CHART.left);
        const py = CHART.foot - ((now - low) / (high - low)) * (CHART.foot - CHART.top);
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      }).join(" "),
    [setup, span, low, high],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.despin.view_spin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes low={low} high={high} />
      {[shown.unwind_s, shown.release_s].map((at) => (
        <line
          key={at}
          x1={x(at)}
          y1={CHART.top}
          x2={x(at)}
          y2={CHART.foot}
          stroke={hue(WEIGHT_HUE)}
          strokeDasharray="3 3"
        />
      ))}
      <polyline points={line} fill="none" stroke={hue(BODY_HUE)} strokeWidth={2} />
      <line x1={x(seconds)} y1={CHART.top - 4} x2={x(seconds)} y2={CHART.foot + 4} stroke="currentColor" />
      <text {...TICK} x={CHART.left} y={CHART.height - 10}>
        0
      </text>
      <text {...TICK} x={CHART.right} y={CHART.height - 10} textAnchor="end">
        {`${c("time")} ${formatNumber(span, 2, locale)} s`}
      </text>
    </svg>
  );
}

const CORD_POINTS = 80;
/** The trick's chart compares half, the same and twice the spin, up to this many times the stopping cord. */
const COMPARED = [0.5, 1, 2] as const;
const FURTHEST = 2.5;

/** The spin left over against the length of the cords, for three spins at the start: all three cross naught at one
 *  length. */
export function CordChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const stop = figures(setup).stop_cord_m;
  const [from, to] = [CORD_M[0], Math.min(CORD_M[1], FURTHEST * stop)];
  const spins = COMPARED.map((times) => Math.min(SPIN_RPM[1], Math.max(SPIN_RPM[0], times * setup.spin_rpm)));
  const high = Math.max(...spins);
  const x = (cord: number) => CHART.left + (cord / to) * (CHART.right - CHART.left);
  const y = (rpm: number) => CHART.foot - ((rpm + high) / (2 * high)) * (CHART.foot - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.despin.view_cords")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes low={-high} high={high} />
      {spins.map((spin_rpm, k) => {
        const seen = Array.from({ length: CORD_POINTS + 1 }, (_, i) => from + (i / CORD_POINTS) * (to - from));
        const left = (cord_m: number) => figures({ ...setup, spin_rpm, cord_m }).left_rpm;
        return (
          <g key={spin_rpm}>
            <polyline
              points={seen.map((cord) => `${x(cord).toFixed(1)},${y(left(cord)).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(k + 2)}
              strokeWidth={2}
            />
            {/* The slowest one's name above naught, where no curve is any more; the others' under their curves. */}
            <text
              x={CHART.right - 2}
              y={k === 0 ? y(0) - 3 : y(left(to)) + 9}
              textAnchor="end"
              fontSize={9}
              style={{ fill: hue(k + 2) }}
            >
              {`${n(spin_rpm, 0)} ${t("experiments.despin.play.rpm_unit")}`}
            </text>
          </g>
        );
      })}
      <circle cx={x(stop)} cy={y(0)} r={4} className="fill-current" />
      <text {...TICK} x={x(stop) + 5} y={y(0) - 8}>
        {`${n(stop, 2)} m`}
      </text>
      <text {...TICK} x={CHART.left} y={CHART.height - 10}>
        0
      </text>
      <text {...TICK} x={CHART.right} y={CHART.height - 10} textAnchor="end">
        {`${t("experiments.despin.chart.cord")} ${n(to, 0)} m`}
      </text>
    </svg>
  );
}

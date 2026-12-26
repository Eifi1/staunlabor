/**
 * The drawings of the page `stadiumwave`: `StadiumView`, `TimeChart`, `FrontView`. The page holds the state and the play,
 * `stadiumwave-sections.tsx` the text. Everyone drawn sits, stands and rests as the port says (`simulate/stadiumwave.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { crowd, ROWS, SEATS, share, STEP_S, UP_STEPS, type Crowd, type Run, type Setup } from "./simulate/stadiumwave";
import { STAGE, VIEW_FRAME } from "./stage";

const UP_HUE = 4;
const REST_HUE = 2;

/** The stand from above, in its own units: the ring's middle line is two straights and two half circles; rows `gap` apart. */
const RING = { width: 560, height: 340, cx: 280, cy: 170, straight: 105, radius: 120, gap: 3.9 } as const;

/** Where the seat `seat` of `row` is: seat 0 at the top, on from there clockwise, row 0 at the pitch. */
function spot(row: number, seat: number): [number, number] {
  const { cx, cy, straight, radius, gap } = RING;
  const out = radius + (row - (ROWS - 1) / 2) * gap;
  const arc = Math.PI * radius;
  // From the top's left corner on: the top, the right bend, the bottom, the left bend.
  const round = 4 * straight + 2 * arc;
  let way = (straight + (seat / SEATS) * round) % round;
  if (way < 2 * straight) return [cx - straight + way, cy - out];
  way -= 2 * straight;
  if (way < arc) return [cx + straight + out * Math.sin(way / radius), cy - out * Math.cos(way / radius)];
  way -= arc;
  if (way < 2 * straight) return [cx + straight - way, cy + out];
  way -= 2 * straight;
  return [cx - straight - out * Math.sin(way / radius), cy + out * Math.cos(way / radius)];
}

/** Every seat as a dot of a path. */
const DOTS = Array.from({ length: ROWS * SEATS }, (_, place) => {
  const [x, y] = spot(Math.floor(place / SEATS), place % SEATS);
  return `M${x.toFixed(1)},${y.toFixed(1)}h0`;
});
const ALL_DOTS = DOTS.join("");

/** The words on the pitch: their first line, the legend's first line and its lines' distance. */
const PITCH = { first: 124, legend: 158, line: 26, dot: 208, words: 222 } as const;

/** The stand from above, everyone a dot: faint who is ready, large who is up, middling who rests. */
export function StadiumView({ c, run }: { c: Crowd; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [up, rest] = useMemo(() => {
    const standing: string[] = [];
    const resting: string[] = [];
    for (const place of run.busy) {
      if (run.state[place] > c.wait + UP_STEPS) resting.push(DOTS[place]);
      else if (run.state[place] > c.wait) standing.push(DOTS[place]);
    }
    return [standing.join(""), resting.join("")];
  }, [c, run]);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.stadiumwave.scene.${key}`, o);
  const legend = [
    { key: "ready", stroke: "currentColor", width: 4 },
    { key: "up", stroke: hue(UP_HUE), width: 9 },
    { key: "resting", stroke: hue(REST_HUE), width: 6 },
  ];
  return (
    <svg
      viewBox={`0 0 ${RING.width} ${RING.height}`}
      role="img"
      aria-label={t("experiments.stadiumwave.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="none" strokeLinecap="round">
        <path d={ALL_DOTS} stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.5} />
        <path d={rest} stroke={hue(REST_HUE)} strokeWidth={2.4} />
        <path d={up} stroke={hue(UP_HUE)} strokeWidth={3.8} />
      </g>
      <text x={RING.cx} y={PITCH.first} fontSize={17} textAnchor="middle" className="fill-current">
        {w("now", { s: formatNumber(run.step * STEP_S, 1, locale), up: formatNumber(run.up, 0, locale) })}
      </text>
      {legend.map(({ key, stroke, width }, at) => {
        const y = PITCH.legend + at * PITCH.line;
        return (
          <g key={key}>
            <path d={`M${PITCH.dot},${y - 5}h0`} stroke={stroke} strokeWidth={width} strokeLinecap="round" />
            <text x={PITCH.words} y={y} fontSize={16} className="fill-current">
              {w(key)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart's frame in its own units, and how long it goes on, s. */
const CHART = { width: 320, height: 196, left: 30, right: 310, top: 22, base: 162 } as const;
const chartX = (seat: number) => CHART.left + (seat / SEATS) * (CHART.right - CHART.left);

/**
 * The middle row over time: every second seat a line going up through the run, thick while its owner stands, faint while they
 * rest. A wave shows as a slanting band.
 */
export function TimeChart({ c, run, longest }: { c: Crowd; run: Run; longest: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [up, rest] = useMemo(() => {
    const now = run.step;
    const y = (step: number) => (CHART.base - ((step * STEP_S) / longest) * (CHART.base - CHART.top)).toFixed(1);
    const restSteps = c.round - c.wait - UP_STEPS;
    let standing = "";
    let resting = "";
    for (const [step, seat] of run.rises) {
      if (seat % 2 === 1) continue;
      const x = chartX(seat).toFixed(1);
      const down = step + UP_STEPS;
      if (now > step) standing += `M${x},${y(step)}V${y(Math.min(now, down))}`;
      if (now > down && restSteps > 0) resting += `M${x},${y(down)}V${y(Math.min(now, down + restSteps))}`;
    }
    return [standing, resting];
  }, [c, run, longest]);
  const w = (key: string) => t(`experiments.stadiumwave.chart.${key}`);
  const { left, right, top, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stadiumwave.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={rest} stroke={hue(REST_HUE)} strokeOpacity={0.35} strokeWidth={1.4} fill="none" />
      <path d={up} stroke={hue(UP_HUE)} strokeWidth={1.7} fill="none" />
      <path d={`M${left},${top}V${base}H${right}`} stroke="currentColor" fill="none" />
      {[0, 20, 40, 60]
        .filter((s) => s <= longest)
        .map((s) => (
          <text
            key={s}
            x={left - 5}
            y={base - (s / longest) * (base - top) + 3.5}
            fontSize={10}
            textAnchor="end"
            className="fill-current"
          >
            {s}
          </text>
        ))}
      {[0, 100, 200, 300, 400].map((seat) => (
        <text key={seat} x={chartX(seat)} y={base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {seat}
        </text>
      ))}
      <text x={5} y={13} fontSize={10} className="fill-current">
        {w("time")}
      </text>
      <text x={right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {w("seat")}
      </text>
    </svg>
  );
}

/** The front's drawing in its own units: people `step` apart, their bars' foot, the ground, a percent's height. */
const FRONT = { width: 320, height: 176, first: 22, step: 25, foot: 78, ground: 150, percent: 1.1 } as const;
const BEHIND = 4;
const BAND = 3;
const AHEAD = 5;

/** A spectator: up with both arms in the air, or sitting with the hands down. */
function Person({ x, up, ink, faint }: { x: number; up: boolean; ink: string; faint: boolean }) {
  const { ground } = FRONT;
  const head = up ? ground - 42 : ground - 27;
  const body = up
    ? `M${x},${head + 5}V${ground - 14}M${x - 4},${ground}L${x},${ground - 14}L${x + 4},${ground}M${x - 8},${head - 10}L${x},${head + 9}L${x + 8},${head - 10}`
    : `M${x},${head + 5}V${ground - 9}H${x + 7}V${ground}M${x},${head + 9}L${x + 7},${head + 13}`;
  return (
    <g stroke={ink} strokeOpacity={faint ? 0.75 : 1} strokeWidth={2.2} strokeLinecap="round" fill="none">
      <circle cx={x} cy={head} r={4.5} fill={ink} fillOpacity={faint ? 0.75 : 1} />
      <path d={body} />
    </g>
  );
}

/**
 * Why the wave runs on and not back: a row of people round a straight front running to the right, over each the share of their
 * neighbours' weight that stands, both sides counting alike. As much pulls behind the band as ahead of it, but behind it
 * they rest.
 */
export function FrontView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = useMemo(() => crowd({ ...start, side_pct: 0 }), [start]);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.stadiumwave.front.${key}`, o);
  const x = (at: number) => FRONT.first + at * FRONT.step;
  const need = c.setup.threshold_pct;
  const line = FRONT.foot - need * FRONT.percent;
  const sides = [
    ...Array.from({ length: BEHIND }, (_, i) => ({ at: i, k: BEHIND - i, way: -1 as const })),
    ...Array.from({ length: AHEAD }, (_, i) => ({ at: BEHIND + BAND + i, k: i + 1, way: 1 as const })),
  ];
  const words = [
    { key: "resting", at: (BEHIND - 1) / 2 },
    { key: "up", at: BEHIND + (BAND - 1) / 2 },
    { key: "ready", at: BEHIND + BAND + (AHEAD - 1) / 2 },
  ];
  return (
    <svg
      viewBox={`0 0 ${FRONT.width} ${FRONT.height}`}
      role="img"
      aria-label={t("experiments.stadiumwave.view_front")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {sides.map(({ at, k, way }) => {
        const percent = 100 * share(c, k, way);
        const high = percent * FRONT.percent;
        const pulled = percent > need;
        const ink = pulled ? hue(UP_HUE) : "currentColor";
        return (
          <g key={at}>
            <rect
              x={x(at) - 7}
              y={FRONT.foot - high}
              width={14}
              height={high}
              fill={ink}
              fillOpacity={way === 1 ? 0.8 : 0.12}
              stroke={ink}
            />
            <Person x={x(at)} up={false} ink={way === 1 ? "currentColor" : hue(REST_HUE)} faint={way === 1} />
          </g>
        );
      })}
      {Array.from({ length: BAND }, (_, i) => (
        <Person key={i} x={x(BEHIND + i)} up ink={hue(UP_HUE)} faint={false} />
      ))}
      <path d={`M8,${line}H${FRONT.width - 8}`} stroke="currentColor" strokeDasharray="4 3" />
      {/* Over the line, on a ground of their own: a share just under the threshold stands on it. */}
      <g fontSize={10} textAnchor="middle" className="fill-current">
        {sides.map(({ at, k, way }) => {
          const percent = 100 * share(c, k, way);
          return (
            <text
              key={at}
              x={x(at)}
              y={FRONT.foot - percent * FRONT.percent - 4}
              stroke="var(--bg-surface-2)"
              strokeWidth={4}
              paintOrder="stroke"
            >
              {formatNumber(percent, 0, locale)}
            </text>
          );
        })}
      </g>
      <text x={x(BEHIND + 1)} y={line - 5} fontSize={10} textAnchor="middle" className="fill-current">
        {w("need", { need: formatNumber(need, 0, locale) })}
      </text>
      <path
        d={`M${x(BEHIND)},14H${x(BEHIND + 2)}m-6,-4l6,4l-6,4`}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      {words.map(({ key, at }) => (
        <text key={key} x={x(at)} y={FRONT.height - 8} fontSize={11} textAnchor="middle" className="fill-current">
          {w(key)}
        </text>
      ))}
    </svg>
  );
}

/**
 * The drawings of the countersteering page: `RideView`, `RideChart`, `SidewaysChart`.
 *
 * Apart from `countersteer-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `countersteer-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/countersteer.ts`); right is right in all of them.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MACHINES, run, type MachineName, type Sample, type Setup } from "./simulate/countersteer";
import { STAGE, VIEW_FRAME } from "./stage";

const LEAN_HUE = 1;
const BARS_HUE = 2;
const HANDS_HUE = 4;

/** The ride in its own units: the ground and where the tyre stands, 88 units a metre; the bars' middle, from above. */
const RIDE = {
  width: 440,
  height: 236,
  ground: 212,
  foot: 112,
  scale: 88,
  split: 226,
  bars: 333,
  front: 108,
  rear: 192,
};
/** How many times the bars' angle is drawn: a bend takes under half a degree of the motorbike and some two of the
 *  bicycle. Past `most` degrees the drawn bars stop. */
const MAGNIFIED: Record<MachineName, number> = { motorbike: 60, bicycle: 12 };
const MOST_DRAWN_DEG = 65;
/** The hands' arrows are this long at the sliders' most push, and no longer. */
const ARROW = 34;

/** The most push of each machine's slider, N·m: the page's, and the arrows' full length. */
export const MOST_PUSH: Record<MachineName, number> = { motorbike: 20, bicycle: 1 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** An angle or a torque with its side in words, "0.44° right"; naught has no side. */
function useSided() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (value: number, digits: number, unit: string) => {
    const size = formatNumber(Math.abs(value), digits, locale);
    if (Math.abs(value) < 0.5 / 10 ** digits) return `${size}${unit}`;
    return `${size}${unit} ${t(`experiments.countersteer.scene.${value > 0 ? "right" : "left"}`)}`;
  };
}

/** The machine and its rider from behind, upright, its tyre at the origin, y up as minus. */
function FromBehind({ machine }: { machine: MachineName }) {
  const motorbike = machine === "motorbike";
  const wheel = 2 * MACHINES[machine].wheel_m * RIDE.scale;
  const tyre = motorbike ? 15 : 5;
  const seat = motorbike ? -70 : -86;
  const shoulders = seat - 46;
  const bars = motorbike ? -88 : -92;
  const reach = motorbike ? 33 : 25;
  return (
    <g aria-hidden>
      {/* The bars reach out on both sides, in front of the rider. */}
      <path d={`M${-reach},${bars} H${reach}`} stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" />
      <rect x={-tyre / 2} y={-wheel} width={tyre} height={wheel} rx={tyre / 2} className="fill-current" />
      {motorbike ? (
        <path d={`M-17,-34 L-13,${seat} H13 L17,-34 Z`} className="fill-current" fillOpacity={0.45} />
      ) : (
        <path d={`M0,${-wheel} V${seat} M-9,${seat} H9`} stroke="currentColor" strokeWidth={3} />
      )}
      <g className="fill-current" fillOpacity={0.7}>
        <path d={`M-10,${seat} L-15,${shoulders} Q0,${shoulders - 9} 15,${shoulders} L10,${seat} Z`} />
        <circle cx={0} cy={shoulders - 17} r={10} />
      </g>
      <path
        d={`M-14,${shoulders + 4} L${-reach + 3},${bars} M14,${shoulders + 4} L${reach - 3},${bars}`}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={`M-9,${seat} L-19,-52 L-13,-26 M9,${seat} L19,-52 L13,-26`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeWidth={6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  );
}

/** The machine from above, driving up the page: the rear wheel, the frame, and the front wheel with its bars turned. */
function FromAbove({ machine, now }: { machine: MachineName; now: Sample }) {
  const hue = useChartHue();
  const { bars: x, front, rear } = RIDE;
  const turned = clamp(now.steer_deg * MAGNIFIED[machine], -MOST_DRAWN_DEG, MOST_DRAWN_DEG);
  const wide = machine === "motorbike" ? 11 : 6;
  // Pushed to the right the bars' left end goes forward and the right one back.
  const push = clamp(now.torque_n_m / MOST_PUSH[machine], -1, 1) * ARROW;
  return (
    <g aria-hidden>
      <line x1={x} y1={rear} x2={x} y2={front} stroke="currentColor" strokeWidth={5} strokeOpacity={0.4} />
      <rect x={x - wide / 2} y={rear - 18} width={wide} height={36} rx={wide / 2} className="fill-current" />
      <g transform={`translate(${x},${front}) rotate(${turned.toFixed(2)})`}>
        <rect x={-wide / 2} y={-18} width={wide} height={36} rx={wide / 2} fill={hue(BARS_HUE)} />
        <line x1={-44} y1={8} x2={44} y2={8} stroke={hue(BARS_HUE)} strokeWidth={4} strokeLinecap="round" />
        {Math.abs(push) > 1 &&
          [-44, 44].map((end) => {
            const tip = 8 + Math.sign(end) * push;
            const back = tip - Math.sign(end) * Math.sign(push) * 7;
            return (
              <path
                key={end}
                d={`M${end},8 V${tip.toFixed(1)} M${end - 5},${back.toFixed(1)} L${end},${tip.toFixed(1)} L${end + 5},${back.toFixed(1)}`}
                fill="none"
                stroke={hue(HANDS_HUE)}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            );
          })}
      </g>
    </g>
  );
}

/**
 * The ride now: on the left the machine from behind at its true lean, with its centre of mass and the plumb line
 * through the tyre; on the right from above, the bars turned a stated number of times as far as they are, and an
 * arrow at each grip for the hands.
 */
export function RideView({ machine, now }: { machine: MachineName; now: Sample }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const sided = useSided();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.countersteer.scene.${key}`, o);
  const { ground, foot, split } = RIDE;
  const right = split + 12;
  return (
    <svg
      viewBox={`0 0 ${RIDE.width} ${RIDE.height}`}
      role="img"
      aria-label={t("experiments.countersteer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={8} y1={ground} x2={split - 10} y2={ground} stroke="currentColor" strokeWidth={2} />
      <line x1={foot} y1={ground} x2={foot} y2={42} stroke="currentColor" strokeDasharray="4 4" strokeOpacity={0.6} />
      <g transform={`translate(${foot},${ground}) rotate(${now.lean_deg.toFixed(2)})`}>
        <FromBehind machine={machine} />
        <circle
          cx={0}
          cy={-MACHINES[machine].height_m * RIDE.scale}
          r={5.5}
          fill={hue(LEAN_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={2}
        />
      </g>
      <text x={8} y={18} fontSize={12} fontWeight={600} className="fill-current">
        {`${p("lean")} ${sided(now.lean_deg, 1, "°")}`}
      </text>
      <text x={8} y={230} fontSize={11} className="fill-current">
        {p("behind")}
      </text>
      <line x1={split} y1={10} x2={split} y2={RIDE.height - 10} stroke="currentColor" strokeOpacity={0.25} />
      <FromAbove machine={machine} now={now} />
      <text x={right} y={18} fontSize={12} fontWeight={600} className="fill-current">
        {`${p("bars")} ${sided(now.steer_deg, 2, "°")}`}
      </text>
      <text x={right} y={34} fontSize={12} className="fill-current">
        {`${p("hands")} ${sided(now.torque_n_m, machine === "motorbike" ? 1 : 2, " N·m")}`}
      </text>
      <text x={right} y={230} fontSize={11} className="fill-current">
        {p("above", { times: String(MAGNIFIED[machine]) })}
      </text>
    </svg>
  );
}

/** The chart of the ride: two bands over the same seconds, the lean above, the bars and the hands below. */
const CHART = { width: 440, height: 232, left: 12, right: 428, lean: [26, 104], bars: [128, 206], axis: 210 } as const;
/** The seconds the chart shows. */
export const CHART_S = 8;

/** One band: its frame, its naught line and its words, which say that up is right. */
function Band({ from, to, title, children }: { from: number; to: number; title: string; children: ReactNode }) {
  const middle = (from + to) / 2;
  return (
    <g>
      <rect
        x={CHART.left}
        y={from}
        width={CHART.right - CHART.left}
        height={to - from}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.25}
      />
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" strokeOpacity={0.5} />
      {children}
      <text x={CHART.left} y={from - 7} fontSize={11} fontWeight={600} className="fill-current">
        {title}
      </text>
    </g>
  );
}

/**
 * The last seconds of the ride: the lean, and under it the bars' angle with the hands' push (each on its own
 * height). The lean's line and the bars' go to opposite sides first and then to the same one.
 */
export function RideChart({ machine, trail }: { machine: MachineName; trail: readonly Sample[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.countersteer.chart.${key}`, o);
  const from = Math.max(0, trail[trail.length - 1].t_s - CHART_S);
  const x = (at: number) => CHART.left + ((at - from) / CHART_S) * (CHART.right - CHART.left);
  const most = (least: number, of: (s: Sample) => number) =>
    trail.reduce((top, s) => Math.max(top, Math.abs(of(s))), least);
  const leanMost = Math.ceil(most(5, (s) => s.lean_deg));
  const barsMost = Math.ceil(most(machine === "motorbike" ? 0.3 : 1.5, (s) => s.steer_deg) * 10) / 10;
  const line = ([top, foot]: readonly [number, number], full: number, of: (s: Sample) => number) =>
    trail
      .map((s) => {
        const share = clamp(of(s) / full, -1, 1);
        return `${x(s.t_s).toFixed(1)},${((top + foot) / 2 - (share * (foot - top)) / 2).toFixed(1)}`;
      })
      .join(" ");
  const first = Math.ceil(from);
  const ticks = Array.from({ length: CHART_S + 1 }, (_, i) => first + i).filter((s) => s <= from + CHART_S);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.countersteer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Band from={CHART.lean[0]} to={CHART.lean[1]} title={c("lean", { most: formatNumber(leanMost, 0, locale) })}>
        <polyline
          points={line(CHART.lean, leanMost, (s) => s.lean_deg)}
          fill="none"
          stroke={hue(LEAN_HUE)}
          strokeWidth={2.4}
        />
      </Band>
      <Band from={CHART.bars[0]} to={CHART.bars[1]} title={c("bars", { most: formatNumber(barsMost, 1, locale) })}>
        <polyline
          points={line(CHART.bars, MOST_PUSH[machine], (s) => s.torque_n_m)}
          fill="none"
          stroke={hue(HANDS_HUE)}
          strokeWidth={1.8}
          strokeDasharray="5 3"
        />
        <polyline
          points={line(CHART.bars, barsMost, (s) => s.steer_deg)}
          fill="none"
          stroke={hue(BARS_HUE)}
          strokeWidth={2.4}
        />
      </Band>
      {ticks.map((s) => (
        <text key={s} x={x(s)} y={CHART.axis + 13} fontSize={11} textAnchor="middle" className="fill-current">
          {s}
        </text>
      ))}
    </svg>
  );
}

/** The chart of the first moments, seen from above: how far aside, in centimetres, over the seconds. */
const ASIDE = { width: 440, height: 210, left: 40, right: 426, top: 14, base: 176, least: -5, most: 20, seconds: 1.2 };

/**
 * The trick: a push to the left at the page's start, and how far to the right of the old line the wheels and the
 * centre of mass are. The wheels run out to the left from under a weight that stays where it was.
 */
export function SidewaysChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.countersteer.aside.${key}`);
  const ride = run(setup, [[0, -setup.push_n_m]], false, ASIDE.seconds).filter((_, i) => i % 20 === 0);
  const x = (s: number) => ASIDE.left + (s / ASIDE.seconds) * (ASIDE.right - ASIDE.left);
  const y = (cm: number) => ASIDE.base - ((cm - ASIDE.least) / (ASIDE.most - ASIDE.least)) * (ASIDE.base - ASIDE.top);
  const line = (of: (s: Sample) => number) =>
    ride.map((s) => `${x(s.t_s).toFixed(1)},${y(100 * of(s)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${ASIDE.width} ${ASIDE.height}`}
      role="img"
      aria-label={t("experiments.countersteer.view_aside")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[-5, 0, 5, 10, 15, 20].map((cm) => (
        <g key={cm}>
          <line
            x1={ASIDE.left}
            y1={y(cm)}
            x2={ASIDE.right}
            y2={y(cm)}
            stroke="currentColor"
            strokeOpacity={cm === 0 ? 0.7 : 0.18}
          />
          <text x={ASIDE.left - 6} y={y(cm) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(cm, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].map((s) => (
        <text key={s} x={x(s)} y={ASIDE.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <polyline points={line((s) => s.weight_m)} fill="none" stroke={hue(LEAN_HUE)} strokeWidth={2.6} />
      <polyline points={line((s) => s.wheels_m)} fill="none" stroke={hue(BARS_HUE)} strokeWidth={2.6} />
      <text x={x(0.98)} y={y(8.6)} fontSize={12} fontWeight={600} textAnchor="end" className="fill-current">
        {c("weight")}
      </text>
      <text x={x(1.02)} y={y(-3.4)} fontSize={12} fontWeight={600} className="fill-current">
        {c("wheels")}
      </text>
      <text x={ASIDE.left + 8} y={y(17)} fontSize={11} className="fill-current">
        {c("up")}
      </text>
      <text x={ASIDE.right} y={ASIDE.base + 28} fontSize={11} textAnchor="end" className="fill-current">
        {c("along")}
      </text>
    </svg>
  );
}

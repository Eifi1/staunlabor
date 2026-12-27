/**
 * The drawings of the page "The first number pulls": `WheelView`, the wheel of fortune, covered until it is spun; `ResultView`, a
 * reader's answers before and after each number; `GroupsView`, what two groups answered; `LineView`, the straight line through both
 * groups; `MeasuredView`, how far 236 students moved.
 *
 * Apart from `firstnumber-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page and `firstnumber-own.tsx`
 * hold the state, `firstnumber-sections.tsx` the text below the play.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BINS, TRUTHS, type Groups, type Measured, type Row, type Setup } from "./simulate/firstnumber";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the group with the low number, the one with the high number, the number itself, the estimate without a number. */
export const LOW_HUE = 0;
export const HIGH_HUE = 1;
export const NUMBER_HUE = 2;
export const OWN_HUE = 3;

/** The questions of the reader's own try, in their order. */
export const QUESTIONS = Object.keys(TRUTHS) as (keyof typeof TRUTHS)[];

/** One line of a reader's result: a question of the page, or a check case's example, which has no true value. */
export interface ResultRow extends Row {
  question: keyof typeof TRUTHS | "example";
}

const WIDTH = 340;

function useView() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    v: (key: string, values?: Record<string, string>) => t(`experiments.firstnumber.view.${key}`, values),
    n: (value: number, digits = 0) => formatNumber(value, digits, locale),
  };
}

/** The wheel's middle and size. */
const WHEEL_AT = { x: WIDTH / 2, y: 118, r: 90, labels: 73, hub: 42 } as const;
const STOPS = 101;

/**
 * The wheel of fortune, 0 to 100, with its pointer on top. Covered (`number` null) it shows no figure at all, or it would be a first
 * number itself. `turn` is how much of its one turn is done, 0 to 1; its own number stands in the hub once it has stopped.
 */
export function WheelView({ number, turn }: { number: number | null; turn: number }) {
  const hue = useChartHue();
  const { v, n } = useView();
  const { x, y, r, labels, hub } = WHEEL_AT;
  const still = number !== null && turn >= 1;
  const left = (1 - Math.min(1, turn)) ** 2;
  const angle = number === null ? 0 : -360 * (number / STOPS + left);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 218`}
      role="img"
      aria-label={still ? v("wheel_at", { number: n(number) }) : v("wheel")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      <g transform={`rotate(${angle} ${x} ${y})`}>
        {number !== null &&
          Array.from({ length: STOPS }, (_, stop) => (
            <g key={stop} transform={`rotate(${(360 * stop) / STOPS} ${x} ${y})`}>
              <line
                x1={x}
                x2={x}
                y1={y - r}
                y2={y - r + (stop % 10 === 0 ? 8 : 4)}
                stroke="currentColor"
                strokeWidth={stop % 10 === 0 ? 1.6 : 0.8}
              />
              {stop % 10 === 0 && stop < 100 && (
                <text x={x} y={y - labels + 4} fontSize={12} textAnchor="middle" className="fill-current">
                  {stop}
                </text>
              )}
            </g>
          ))}
      </g>
      <circle cx={x} cy={y} r={hub} fill="var(--bg-surface-2)" stroke="currentColor" />
      <text
        x={x}
        y={y + 12}
        fontSize={34}
        fontWeight={600}
        textAnchor="middle"
        fill="var(--text-primary)"
        className="tabular-nums"
      >
        {still ? n(number) : "?"}
      </text>
      <path d={`M ${x - 9} 10 h 18 l -9 17 z`} fill={hue(NUMBER_HUE)} />
    </svg>
  );
}

/** The scale from 0 to 100 per cent that the results and the groups share. */
const LEFT = 16;
const RIGHT = 324;
const across = (value: number) => LEFT + ((RIGHT - LEFT) * value) / 100;

/** The scale's three figures under a drawing's foot. */
function ScaleFigures({ y }: { y: number }) {
  return (
    <g fontSize={11} className="fill-current tabular-nums">
      {[0, 50, 100].map((value) => (
        <text key={value} x={across(value)} y={y} textAnchor={value === 0 ? "start" : value === 50 ? "middle" : "end"}>
          {`${value}\u00a0%`}
        </text>
      ))}
    </g>
  );
}

const RESULT = { top: 18, pitch: 50, track: 22 } as const;

/** A reader's rows: the estimate before (ring) and after (disc), the number on the wheel (triangle), what is true (stroke below). */
export function ResultView({ rows }: { rows: readonly ResultRow[] }) {
  const hue = useChartHue();
  const { v, n } = useView();
  const height = RESULT.top + RESULT.pitch * rows.length + 14;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="img"
      aria-label={v("result")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ question, first, number, second }, i) => {
        const y = RESULT.top + RESULT.pitch * i;
        const line = y + RESULT.track;
        return (
          <g key={question}>
            <text x={LEFT - 4} y={y} fontSize={11} fill="var(--text-primary)">
              {v(`questions.${question}`)}
            </text>
            <text
              x={RIGHT + 4}
              y={y}
              fontSize={11}
              textAnchor="end"
              fill="var(--text-primary)"
              className="tabular-nums"
            >
              {`${n(first)} → ${n(second)}\u00a0%`}
            </text>
            <line x1={LEFT} x2={RIGHT} y1={line} y2={line} stroke="currentColor" strokeOpacity={0.4} />
            {question !== "example" && (
              <line
                x1={across(TRUTHS[question])}
                x2={across(TRUTHS[question])}
                y1={line + 2}
                y2={line + 13}
                stroke="var(--text-primary)"
                strokeWidth={2.5}
              />
            )}
            <path d={`M ${across(number) - 5} ${line - 15} h 10 l -5 9 z`} fill={hue(NUMBER_HUE)} />
            <line x1={across(first)} x2={across(second)} y1={line} y2={line} stroke={hue(HIGH_HUE)} strokeWidth={3} />
            <circle cx={across(second)} cy={line} r={4} fill={hue(HIGH_HUE)} />
            <circle cx={across(first)} cy={line} r={5.5} fill="none" stroke={hue(OWN_HUE)} strokeWidth={2} />
          </g>
        );
      })}
      <ScaleFigures y={height - 6} />
    </svg>
  );
}

/** Each group's ground, its bars' room and its label. */
const GROUP = { grounds: [92, 196], room: 60, label: 76 } as const;

/** What both groups answered: bars five per cent wide, the median (dashed), the number they saw (triangle under the ground). */
export function GroupsView({ setup, found }: { setup: Setup; found: Groups }) {
  const hue = useChartHue();
  const { v, n } = useView();
  const highest = Math.max(...found.low.bars, ...found.high.bars);
  const wide = (RIGHT - LEFT) / BINS;
  const groups = [
    { group: found.low, number: setup.low, colour: hue(LOW_HUE) },
    { group: found.high, number: setup.high, colour: hue(HIGH_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 246`}
      role="img"
      aria-label={v("groups")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {groups.map(({ group, number, colour }, i) => {
        const ground = GROUP.grounds[i];
        const middle = across(group.median);
        return (
          <g key={number}>
            <text x={LEFT - 4} y={ground - GROUP.label} fontSize={12} fill="var(--text-primary)">
              {v("group", { number: n(number), median: n(group.median, 1) })}
            </text>
            {group.bars.map((count, bin) => {
              const tall = (GROUP.room * count) / highest;
              return (
                <rect
                  key={bin}
                  x={LEFT + wide * bin + 0.5}
                  y={ground - tall}
                  width={wide - 1}
                  height={tall}
                  fill={colour}
                  fillOpacity={0.75}
                />
              );
            })}
            <line x1={LEFT} x2={RIGHT} y1={ground} y2={ground} stroke="currentColor" />
            <line
              x1={middle}
              x2={middle}
              y1={ground}
              y2={ground - GROUP.room - 6}
              stroke="var(--text-primary)"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <path d={`M ${across(number) - 5} ${ground + 11} h 10 l -5 -9 z`} fill={hue(NUMBER_HUE)} />
          </g>
        );
      })}
      <ScaleFigures y={222} />
      <text x={WIDTH / 2} y={238} fontSize={11} textAnchor="middle" className="fill-current">
        {v("answers")}
      </text>
    </svg>
  );
}

/** A chart's ends, its name of the way up standing over it. */
const PLOT = { left: 44, right: 324, top: 26, foot: 206 } as const;

/** The frame of both charts: a figure at each tick, up and along, and what is counted there. */
function Axes({ ticks, x, y, up, along }: AxesProps) {
  const { n } = useView();
  return (
    <g fontSize={11} className="fill-current tabular-nums">
      <text x={8} y={14}>
        {up}
      </text>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={PLOT.left} x2={PLOT.right} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={PLOT.left - 5} y={y(tick) + 4} textAnchor="end">
            {n(tick)}
          </text>
          <text x={x(tick)} y={PLOT.foot + 17} textAnchor="middle">
            {n(tick)}
          </text>
        </g>
      ))}
      <text x={WIDTH / 2} y={PLOT.foot + 34} textAnchor="middle">
        {along}
      </text>
    </g>
  );
}

interface AxesProps {
  ticks: readonly number[];
  x: (value: number) => number;
  y: (value: number) => number;
  up: string;
  along: string;
}

/** The answer over the number seen: both groups' medians, the line through them, and where it meets the dashed line on which the
 *  answer is the number itself: there a number changes nothing. */
export function LineView({ setup, found }: { setup: Setup; found: Groups }) {
  const hue = useChartHue();
  const { v } = useView();
  const x = (value: number) => PLOT.left + ((PLOT.right - PLOT.left) * value) / 100;
  const y = (value: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * value) / 100;
  const own = found.unprompted;
  const on = [
    [setup.low, found.low.median],
    [setup.high, found.high.median],
    ...(own === null ? [] : [[own, own]]),
  ].sort((a, b) => a[0] - b[0]);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 248`}
      role="img"
      aria-label={v("line")}
      data-no-dock
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes ticks={[0, 25, 50, 75, 100]} x={x} y={y} up={v("answer_axis")} along={v("number_axis")} />
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(100)}
        y2={y(100)}
        stroke={hue(NUMBER_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <polyline
        points={on.map(([number, answer]) => `${x(number)},${y(answer)}`).join(" ")}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2}
      />
      <circle cx={x(setup.low)} cy={y(found.low.median)} r={5} fill={hue(LOW_HUE)} />
      <circle cx={x(setup.high)} cy={y(found.high.median)} r={5} fill={hue(HIGH_HUE)} />
      {own !== null && <circle cx={x(own)} cy={y(own)} r={6.5} fill="none" stroke={hue(OWN_HUE)} strokeWidth={2.5} />}
    </svg>
  );
}

/** The students: how far the estimate moved over how far away the number was, both per cent of the first estimate. The figures at
 *  the line of nought are the change as a share of the distance. */
export function MeasuredView({ found }: { found: Measured }) {
  const hue = useChartHue();
  const { v, n } = useView();
  const x = (value: number) => (PLOT.left + PLOT.right) / 2 + ((PLOT.right - PLOT.left) * value) / 180;
  const y = (value: number) => (PLOT.top + PLOT.foot) / 2 - ((PLOT.foot - PLOT.top) * value) / 180;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 248`}
      role="img"
      aria-label={v("measured")}
      data-no-dock
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes ticks={[-80, -40, 0, 40, 80]} x={x} y={y} up={v("change_axis")} along={v("distance_axis")} />
      <line x1={PLOT.left} x2={PLOT.right} y1={y(0)} y2={y(0)} stroke="currentColor" />
      {[1, 0.5].map((share) => (
        <line
          key={share}
          x1={x(-85)}
          y1={y(-85 * share)}
          x2={x(85)}
          y2={y(85 * share)}
          stroke={share === 1 ? hue(NUMBER_HUE) : "currentColor"}
          strokeWidth={share === 1 ? 2 : 1.5}
          strokeDasharray={share === 1 ? "6 4" : "2 4"}
        />
      ))}
      {found.steps.map(({ distance, change, share }) => {
        const above = distance > 0;
        return (
          <g key={distance}>
            <circle cx={x(distance)} cy={y(change)} r={5} fill={hue(above ? HIGH_HUE : LOW_HUE)} />
            <text
              x={x(distance)}
              y={y(0) + (above ? 14 : -6)}
              fontSize={11}
              textAnchor="middle"
              fill="var(--text-primary)"
              className="tabular-nums"
            >
              {`${n(100 * share)}\u00a0%`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * The drawings of the space station and its four gyros: `StationView`, `HeldChart`, `PartsChart`, `NeedChart`.
 *
 * The page (`spacegyros-page.tsx`) holds the state and the play, `spacegyros-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/spacegyros.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HOLD_S,
  moment,
  needs,
  PIECES,
  QUICKEST_MIN,
  SLOWEST_MIN,
  type Course,
  type Moment,
  type Turn,
} from "./simulate/spacegyros";
import { STAGE, VIEW_FRAME } from "./stage";

const GYRO_HUE = 0;
const TURNING_HUE = 1;
const PULL_HUE = 3;

/** The scene in its own units: the station from the side over the Earth at the left, its gyros at the right. */
const SCENE = { width: 560, height: 330, station: 150, gyros: 420, middle: 152, words: 280 };
/** Gravity's greatest torque on the station, N·m, for the length of its arrow; below the least no arrow is drawn. */
const PULL = { most: 57.4, least: 0.5, radius: 98 };
/** A gyro's arrow, and its wheel on it. */
const GYRO = { length: 92, wheel: 22, at: 0.58 };
/** The gyros' axis is seen from a little above. */
const FROM_ABOVE = 0.34;

/** The station from the side, nose to the right: the modules in a row, a mast with its panels, a radiator below. */
function Station({ angle }: { angle: number }) {
  const hue = useChartHue();
  const { station: x, middle: y } = SCENE;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle.toFixed(2)})`}>
      <path d="M0,-8 V-42 M-14,8 V34" stroke="currentColor" strokeWidth={3} />
      <rect x={-46} y={-48} width={92} height={6} fill={hue(TURNING_HUE)} />
      <rect x={-20} y={20} width={12} height={26} fill="currentColor" fillOpacity={0.35} />
      {[-72, -36, 0, 36].map((left) => (
        <rect key={left} x={left} y={-9} width={34} height={18} rx={5} className="fill-current" />
      ))}
      <path d="M70,-8 L84,0 L70,8 Z" className="fill-current" />
      <circle r={4} fill={hue(GYRO_HUE)} />
    </g>
  );
}

/** Gravity's torque as an arrow bent round the station: the longer, the stronger; clockwise is with the turn. */
function PullArrow({ torque }: { torque: number }) {
  const hue = useChartHue();
  if (Math.abs(torque) < PULL.least) return null;
  const { station: x, middle: y } = SCENE;
  const way = Math.sign(torque);
  const from = -Math.PI / 4;
  const to = from + way * (0.15 + (0.85 * Math.abs(torque)) / PULL.most);
  const at = (a: number, r: number) => `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
  const { radius: r } = PULL;
  const back = to - way * 0.12;
  return (
    <path
      d={`M${at(from, r)} A${r},${r} 0 0 ${way > 0 ? 1 : 0} ${at(to, r)} M${at(back, r - 8)} L${at(to, r)} L${at(back, r + 8)}`}
      fill="none"
      stroke={hue(PULL_HUE)}
      strokeWidth={4}
      strokeLinejoin="round"
    />
  );
}

/** One gyro, evenly spread round the axis and tilted towards it by `tilt`, rad: its wheel, and the arrow along its axle. */
function Gyro({ round, tilt }: { round: number; tilt: number }) {
  const hue = useChartHue();
  const colour = hue(GYRO_HUE);
  // The axle, and two directions square to it, in which its wheel lies.
  const axle = [Math.cos(tilt) * Math.cos(round), Math.cos(tilt) * Math.sin(round), Math.sin(tilt)];
  const side = [-Math.sin(round), Math.cos(round), 0];
  const up = [-Math.sin(tilt) * Math.cos(round), -Math.sin(tilt) * Math.sin(round), Math.cos(tilt)];
  const seen = ([x, y, z]: readonly number[]) => [SCENE.gyros + x, SCENE.middle + FROM_ABOVE * y - z] as const;
  const point = (v: readonly number[]) =>
    seen(v)
      .map((c) => c.toFixed(1))
      .join(",");
  const rim = Array.from({ length: 28 }, (_, i) => {
    const a = (2 * Math.PI * i) / 28;
    return point(
      axle.map((v, k) => GYRO.at * GYRO.length * v + GYRO.wheel * (Math.cos(a) * side[k] + Math.sin(a) * up[k])),
    );
  });
  const [tipX, tipY] = seen(axle.map((v) => GYRO.length * v));
  const heading = Math.atan2(tipY - SCENE.middle, tipX - SCENE.gyros);
  const barb = (turn: number) =>
    `${(tipX - 11 * Math.cos(heading + turn)).toFixed(1)},${(tipY - 11 * Math.sin(heading + turn)).toFixed(1)}`;
  return (
    <g stroke={colour} strokeWidth={2.5} strokeLinejoin="round">
      <polygon points={rim.join(" ")} fill={colour} fillOpacity={0.3} />
      <path
        d={`M${point([0, 0, 0])} L${tipX.toFixed(1)},${tipY.toFixed(1)} M${barb(0.5)} L${tipX.toFixed(1)},${tipY.toFixed(1)} L${barb(-0.5)}`}
        fill="none"
      />
    </g>
  );
}

/**
 * The station at `now`: at the left from the side, flying to the right with the Earth below, gravity's torque as a bent arrow; at the right
 * its gyros round the axis of the turn, here drawn upright, each with an arrow along its axle, folding like an umbrella as they fill.
 */
export function StationView({ turn, now, capacity }: { turn: Turn; now: Moment; capacity: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.spacegyros.scene.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { station, gyros, middle, words } = SCENE;
  const word = { fontSize: 15, textAnchor: "middle", className: "fill-current tabular-nums" } as const;
  const share = Math.min(100, (100 * Math.abs(now.held_nms)) / capacity);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spacegyros.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={station} cy={620} r={322} fill="currentColor" fillOpacity={0.14} />
      <text x={station} y={320} {...word}>
        {s("earth")}
      </text>
      <text x={station} y={20} {...word}>
        {s("flight")}
      </text>
      <path d={`M${station - 60},32 H${station + 60} m-9,-5 l9,5 l-9,5`} fill="none" stroke="currentColor" />
      <PullArrow torque={now.pull_nm} />
      <Station angle={now.angle_deg} />
      <text x={station} y={words} {...word}>
        {s("pull", { torque: n(Math.abs(now.pull_nm), 0) })}
      </text>
      <text x={gyros} y={20} {...word}>
        {s("gyros")}
      </text>
      <line
        x1={gyros}
        y1={middle - 108}
        x2={gyros}
        y2={middle + 108}
        stroke="currentColor"
        strokeDasharray="5 5"
        strokeOpacity={0.7}
      />
      {Array.from({ length: turn.gyros }, (_, i) => (
        <Gyro key={i} round={0.4 + (2 * Math.PI * i) / turn.gyros} tilt={(now.tilt_deg * Math.PI) / 180} />
      ))}
      <text x={gyros} y={words} {...word}>
        {s("tilt", { tilt: n(Math.abs(now.tilt_deg), 0) })}
      </text>
      <text x={gyros} y={words + 22} {...word}>
        {s("full", { share: n(share, 0) })}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 210, left: 50, right: 310, top: 24, base: 176 };
/** The first chart shows a little more than the gyros can hold, either way. */
const MORE = 1.4;

/** The frame of a chart: its two axes, the title above the upright one, marks at the left and below, and what runs to the right. */
function Axes({
  title,
  along,
  marks,
  below,
}: {
  title: string;
  along: string;
  marks: readonly (readonly [value: number, y: number])[];
  below: readonly (readonly [value: number, x: number])[];
}) {
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  return (
    <g>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <text x={4} y={14} fontSize={10} className="fill-current">
        {title}
      </text>
      {marks.map(([value, y]) => (
        <g key={value}>
          <line x1={left - 3} y1={y} x2={left} y2={y} stroke="currentColor" />
          <text x={left - 5} y={y + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(value, 0, locale)}
          </text>
        </g>
      ))}
      {below.map(([value, x]) => (
        <text key={value} x={x} y={base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(value, 0, locale)}
        </text>
      ))}
      <text x={right} y={base + 27} fontSize={10} textAnchor="end" className="fill-current">
        {along}
      </text>
    </g>
  );
}

/** Where the gyros are full, either way. */
function FullLines({ y, capacity }: { y: (v: number) => number; capacity: number }) {
  return (
    <>
      {[capacity, -capacity].map((value) => (
        <line
          key={value}
          x1={CHART.left}
          y1={y(value)}
          x2={CHART.right}
          y2={y(value)}
          stroke="currentColor"
          strokeDasharray="4 4"
        />
      ))}
    </>
  );
}

/**
 * What the gyros hold over the time of the turn and the half hour after it, between the two dashed lines at which they are full. Once full
 * the run ends: the thin dashed curve goes on with what they would have had to hold. A line marks the moment now.
 */
export function HeldChart({ turn, plan, clock }: { turn: Turn; plan: Course; clock: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const { left, right, top, base } = CHART;
  const span = 60 * turn.minutes;
  const end = span + HOLD_S;
  const most = MORE * plan.capacity_nms;
  const x = (s: number) => left + (s / end) * (right - left);
  const y = (v: number) => (top + base) / 2 - (v / most) * ((base - top) / 2);
  const after = plan.held_nms[PIECES] + plan.hold_nm * HOLD_S;
  const points = [...plan.held_nms.map((v, i) => [(i * span) / PIECES, v] as const), [end, after] as const];
  const stops = plan.full_s === null || plan.full_s > end ? null : plan.full_s;
  const line = (from: number, to: number) =>
    points
      .filter(([s]) => s >= from && s <= to)
      .map(([s, v]) => `${x(s).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");
  // Where the gyros are full the curve meets a dashed line: the one on the side the curve is on there.
  const next = stops === null ? null : points.find(([s]) => s >= stops);
  const full = stops === null || !next ? null : ([x(stops), y(Math.sign(next[1]) * plan.capacity_nms)] as const);
  const joint = full ? `${full[0].toFixed(1)},${full[1].toFixed(1)}` : "";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spacegyros.view_held")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={left} y={top} width={right - left} height={base - top} />
      </clipPath>
      <rect x={x(span)} y={top} width={right - x(span)} height={base - top} fill="currentColor" fillOpacity={0.08} />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" strokeOpacity={0.4} />
      <FullLines y={y} capacity={plan.capacity_nms} />
      <g clipPath={`url(#${clip})`} fill="none" stroke={hue(GYRO_HUE)}>
        {stops !== null && <polyline points={`${joint} ${line(stops, end)}`} strokeWidth={1.2} strokeDasharray="2 3" />}
        <polyline points={`${line(0, stops ?? end)} ${joint}`} strokeWidth={2.8} />
      </g>
      {full && <circle cx={full[0]} cy={full[1]} r={4} fill={hue(GYRO_HUE)} />}
      <Axes
        title={t("experiments.spacegyros.chart.held")}
        along={t("experiments.spacegyros.chart.minutes")}
        marks={[plan.capacity_nms, 0, -plan.capacity_nms].map((v) => [v, y(v)] as const)}
        below={[0, turn.minutes].map((v) => [v, x(60 * v)] as const)}
      />
      <text x={left + 4} y={y(plan.capacity_nms) - 4} fontSize={10} className="fill-current">
        {t("experiments.spacegyros.chart.full")}
      </text>
      {clock !== null && (
        <line x1={x(clock)} y1={top} x2={x(clock)} y2={base} stroke="currentColor" strokeWidth={1.5} />
      )}
    </svg>
  );
}

/** Into how many pieces the trick's curves are drawn. */
const STEPS = 60;
const PARTS = { most: 66_000, least: -24_000 };

/** A colour and what it stands for, under a chart. */
function Key({ colour, children }: { colour: string; children: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden className="inline-block h-1 w-5 shrink-0 rounded" style={{ backgroundColor: colour }} />
      {children}
    </li>
  );
}

/**
 * The trick: what gravity gives the station during the page's turn and what the turning takes, two hills several times as high as what the
 * gyros can hold, and their small difference, which is all the gyros have to hold.
 */
export function PartsChart({ turn, plan }: { turn: Turn; plan: Course }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const moments = useMemo(
    () => Array.from({ length: STEPS + 1 }, (_, i) => moment(turn, (i * 60 * turn.minutes) / STEPS)),
    [turn],
  );
  const x = (i: number) => left + (i / STEPS) * (right - 8 - left);
  const y = (v: number) => base - ((v - PARTS.least) / (PARTS.most - PARTS.least)) * (base - top);
  const curves = [
    { key: "given_nms", word: "given", colour: hue(PULL_HUE), width: 2 },
    { key: "turning_nms", word: "turning", colour: hue(TURNING_HUE), width: 2 },
    { key: "held_nms", word: "rest", colour: hue(GYRO_HUE), width: 3.2 },
  ] as const;
  const { capacity_nms: capacity } = plan;
  return (
    <div className="space-y-1">
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.spacegyros.view_parts")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" strokeOpacity={0.4} />
        <FullLines y={y} capacity={capacity} />
        {curves.map(({ key, colour, width }) => (
          <polyline
            key={key}
            points={moments.map((m, i) => `${x(i).toFixed(1)},${y(m[key]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={width}
          />
        ))}
        <Axes
          title={t("experiments.spacegyros.chart.spin")}
          along={t("experiments.spacegyros.chart.minutes")}
          marks={[40_000, 60_000, capacity, 0, -capacity].map((v) => [v, y(v)] as const)}
          below={[0, turn.minutes / 2, turn.minutes].map((v) => [v, x((STEPS * v) / turn.minutes)] as const)}
        />
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        {curves.map(({ word, colour }) => (
          <Key key={word} colour={colour}>
            {t(`experiments.spacegyros.chart.${word}`)}
          </Key>
        ))}
      </ul>
    </div>
  );
}

/** The last chart's height: above it a turn is far out of reach. */
const NEED_MOST = 80_000;

/**
 * The most the gyros have to hold during a turn like the page's, over how long it takes: a valley. Only where it dips below the line of
 * what they can hold, shaded, does the turn work.
 */
export function NeedChart({ turn, plan }: { turn: Turn; plan: Course }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const { left, right, top, base } = CHART;
  const need = useMemo(() => needs(turn.angle_deg), [turn.angle_deg]);
  const x = (minutes: number) => left + ((minutes - QUICKEST_MIN) / (SLOWEST_MIN - QUICKEST_MIN)) * (right - 8 - left);
  const y = (v: number) => base - (v / NEED_MOST) * (base - top);
  const works = need.flatMap((v, i) => (v < plan.capacity_nms ? [QUICKEST_MIN + i] : []));
  const [first, last] = [works[0], works[works.length - 1]];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spacegyros.view_need")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={left} y={top} width={right - left} height={base - top} />
      </clipPath>
      {works.length > 0 && (
        <g>
          <rect
            x={x(first)}
            y={top}
            width={x(last) - x(first)}
            height={base - top}
            fill={hue(GYRO_HUE)}
            fillOpacity={0.25}
          />
          <text x={x((first + last) / 2)} y={top + 12} fontSize={10} textAnchor="middle" className="fill-current">
            {`${formatNumber(first, 0, locale)}–${formatNumber(last, 0, locale)}\u00a0min`}
          </text>
        </g>
      )}
      <line
        x1={left}
        y1={y(plan.capacity_nms)}
        x2={right}
        y2={y(plan.capacity_nms)}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <polyline
        points={need.map((v, i) => `${x(QUICKEST_MIN + i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
        clipPath={`url(#${clip})`}
        fill="none"
        stroke={hue(GYRO_HUE)}
        strokeWidth={2.8}
      />
      <text x={right} y={y(plan.capacity_nms) - 4} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.spacegyros.chart.full")}
      </text>
      <Axes
        title={t("experiments.spacegyros.chart.need")}
        along={t("experiments.spacegyros.chart.length")}
        marks={[0, plan.capacity_nms, 40_000, 60_000].map((v) => [v, y(v)] as const)}
        below={[QUICKEST_MIN, 60, 120, 180, SLOWEST_MIN].map((v) => [v, x(v)] as const)}
      />
    </svg>
  );
}

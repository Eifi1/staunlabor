/**
 * The drawings of the page on braking without a skid: `SceneView`, `WheelChart`, `ShareChart`.
 *
 * Apart from `stutterbrake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `stutterbrake-sections.tsx` the text below it. Every number drawn is the port's (`simulate/stutterbrake.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  endOf,
  momentAt,
  shares,
  SLIP_HIGH,
  SLIP_LOW,
  type BrakeFigures,
  type Drive,
  type Moment,
  type Run,
} from "./simulate/stutterbrake";
import { STAGE, VIEW_FRAME } from "./stage";

const LOCKED_HUE = 1;
const ABS_HUE = 3;
const DEGREES = 180 / Math.PI;

/** The road from above, in the drawing's units: where the pedal goes down and the furthest a car's nose comes, a lane's height,
 *  its words, its road from edge to edge, the line the car comes along, and a metre across the road. */
const SCENE = {
  width: 560,
  height: 256,
  from: 62,
  to: 536,
  lane: 114,
  words: 20,
  top: 30,
  foot: 106,
  middle: 88,
  across: 14,
};
/** A car's length and width, and how much larger than true its wheels' angle is drawn. */
const CAR = { long: 46, wide: 25, turned: 4 };

/** A car from above, its nose at the origin, pointing right. */
function CarTop({ steer, colour }: { steer: number; colour: string }) {
  const wheels = [
    { x: -10, y: -11, turn: -steer * DEGREES * CAR.turned },
    { x: -10, y: 11, turn: -steer * DEGREES * CAR.turned },
    { x: -36, y: -11, turn: 0 },
    { x: -36, y: 11, turn: 0 },
  ];
  return (
    <g>
      {wheels.map(({ x, y, turn }) => (
        <rect
          key={`${x} ${y}`}
          x={-6}
          y={-3}
          width={12}
          height={6}
          rx={1.5}
          fill="currentColor"
          transform={`translate(${x} ${y}) rotate(${turn.toFixed(1)})`}
        />
      ))}
      <rect
        x={-CAR.long}
        y={-CAR.wide / 2 + 2}
        width={CAR.long}
        height={CAR.wide - 4}
        rx={6}
        fill={colour}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <path d="M-15,-7 L-19,-6 V6 L-15,7 z M-38,-6 H-34 V6 H-38 z" fill="var(--bg-surface-2)" stroke="none" />
    </g>
  );
}

interface LaneProps {
  top: number;
  name: string;
  run: Run;
  time: number;
  ahead: number;
  scale: number;
  colour: string;
  skids: boolean;
}

/** One car's road: its name, how fast it is or what became of it, the obstacle, its tracks and the car. */
function Lane({ top, name, run, time, ahead, scale, colour, skids }: LaneProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const now = momentAt(run, time);
  const hit = run.outcome === "hits" && time >= endOf(run);
  const kmh = (v: number) => ({ v: formatNumber(v, 0, locale) });
  const x = (m: number) => SCENE.from + m * scale;
  const y = (m: number) => top + SCENE.middle - m * SCENE.across;
  const track = (side: number) =>
    run.trace
      .filter((at: Moment, k: number) => at.time_s <= now.time_s && k % 4 === 0)
      .concat(now)
      .map((at) => `${(x(at.along_m) - 10).toFixed(1)},${(y(at.side_m) + side).toFixed(1)}`)
      .join(" ");
  return (
    <g>
      <g fontSize={16} className="fill-current">
        <circle cx={14} cy={top + SCENE.words - 6} r={6} fill={colour} />
        <text x={26} y={top + SCENE.words}>
          {name}
        </text>
        <text x={SCENE.width - 10} y={top + SCENE.words} textAnchor="end" fontWeight={hit ? 600 : 400}>
          {hit
            ? t("experiments.stutterbrake.scene.hit", kmh(run.reach_kmh))
            : t("experiments.stutterbrake.scene.speed", kmh(now.car_kmh))}
        </text>
      </g>
      <path
        d={`M0,${top + SCENE.top} H${SCENE.width} M0,${top + SCENE.foot} H${SCENE.width}`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line
        x1={0}
        x2={SCENE.width}
        y1={y(1.5)}
        y2={y(1.5)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="14 12"
      />
      {[-9, 9].map((side) => (
        <polyline
          key={side}
          points={track(side)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={skids ? 0.75 : 0.45}
          strokeWidth={skids ? 4 : 2}
          strokeDasharray={skids ? undefined : "3 4"}
        />
      ))}
      <rect
        x={x(ahead)}
        y={y(0.9)}
        width={11}
        height={1.8 * SCENE.across}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <g
        transform={`translate(${x(now.along_m).toFixed(1)} ${y(now.side_m).toFixed(1)}) rotate(${(-now.turn * DEGREES).toFixed(1)})`}
      >
        <CarTop steer={now.steer} colour={colour} />
      </g>
    </g>
  );
}

/** Both roads from above, `time` seconds after both pedals went down. A car that hits the obstacle stays there. */
export function SceneView({ drive, shown, time }: { drive: Drive; shown: BrakeFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = [shown.locked, shown.antilock];
  const furthest = runs.map((run) => (run.outcome === "hits" ? drive.ahead_m : run.stop_m));
  const scale = (SCENE.to - SCENE.from) / Math.max(drive.ahead_m + 1, ...furthest);
  const mark = SCENE.from + drive.ahead_m * scale;
  const foot = SCENE.lane + SCENE.foot;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.stutterbrake.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {runs.map((run, k) => (
        <Lane
          key={k === 0 ? "locked" : "antilock"}
          top={k * SCENE.lane}
          name={t(`experiments.stutterbrake.cars.${k === 0 ? "locked" : "antilock"}`)}
          run={run}
          time={time}
          ahead={drive.ahead_m}
          scale={scale}
          colour={hue(k === 0 ? LOCKED_HUE : ABS_HUE)}
          skids={k === 0}
        />
      ))}
      <path
        d={`M${SCENE.from},${foot + 13} H${mark} M${SCENE.from},${foot + 8} v10 M${mark},${foot + 8} v10`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text
        x={Math.min(SCENE.width - 60, Math.max(70, (SCENE.from + mark) / 2))}
        y={foot + 31}
        fontSize={16}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.stutterbrake.scene.ahead", { m: formatNumber(drive.ahead_m, 0, locale) })}
      </text>
    </svg>
  );
}

/** Both charts' frame, in its own units; the wheels' chart has the brakes' torque on a second plot below. */
const CHART = { width: 320, height: 186, left: 36, right: 308, base: 150, top: 32 };
const WHEELS = { height: 262, base: 138, second: 168, foot: 226 };

/** A round step that cuts `reach` into at most `most` parts. */
function niceStep(reach: number, most: number): number {
  const ten = 10 ** Math.floor(Math.log10(reach / most));
  return [1, 2, 5, 10].map((f) => f * ten).find((step) => reach / step <= most) ?? 10 * ten;
}
const upTo = (reach: number, step: number) =>
  Array.from({ length: Math.floor(reach / step + 1e-9) + 1 }, (_, k) => k * step);

/** A row of colours and their names over a chart. */
function Legend({ entries }: { entries: { x: number; colour: string; name: string }[] }) {
  return (
    <g fontSize={10} className="fill-current">
      {entries.map(({ x, colour, name }) => (
        <g key={name}>
          <line x1={x} x2={x + 10} y1={9} y2={9} stroke={colour} strokeWidth={3} />
          <text x={x + 13} y={12}>
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Numbers under an axis or beside it. */
function Ticks({
  across,
  up,
}: {
  across: { at: number; y: number; label: string }[];
  up: { at: number; label: string }[];
}) {
  return (
    <g fontSize={10} className="fill-current">
      {across.map(({ at, y, label }) => (
        <text key={label} x={at} y={y} textAnchor="middle">
          {label}
        </text>
      ))}
      {up.map(({ at, label }) => (
        <text key={`${at} ${label}`} x={CHART.left - 5} y={at + 3} textAnchor="end">
          {label}
        </text>
      ))}
    </g>
  );
}

/** The antilock car's speed and both rims' over time, and under it both brakes' torque with the most this road can hold. */
export function WheelChart({ drive, shown, time }: { drive: Drive; shown: BrakeFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stutterbrake.chart.${key}`);
  const reach = 1.02 * Math.max(shown.locked.stop_s, shown.antilock.stop_s);
  // Under 6 km/h the antilock is off and both brakes go on to their end: the plot stops above the part that matters.
  const most = 1.5 * shown.hold_nm;
  const x = (s: number) => CHART.left + (s / reach) * (CHART.right - CHART.left);
  const speed = (v: number) => WHEELS.base - (v / (1.05 * drive.speed_kmh)) * (WHEELS.base - CHART.top);
  const torque = (m: number) => WHEELS.foot - (Math.min(m, most) / most) * (WHEELS.foot - WHEELS.second);
  const line = (run: Run, of: (at: Moment) => number) =>
    run.trace.map((at) => `${x(at.time_s).toFixed(1)},${of(at).toFixed(1)}`).join(" ");
  const thin = { fill: "none", strokeWidth: 1.6, strokeLinejoin: "round" as const };
  const [locked, abs] = [hue(LOCKED_HUE), hue(ABS_HUE)];
  const now = x(Math.min(time, reach));
  const whole = (v: number) => formatNumber(v, 0, locale);
  const step = niceStep(reach, 5);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${WHEELS.height}`}
      role="img"
      aria-label={t("experiments.stutterbrake.view_wheels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Legend
        entries={[
          { x: 34, colour: "currentColor", name: c("car") },
          { x: 121, colour: abs, name: c("rim_abs") },
          { x: 218, colour: locked, name: c("rim_locked") },
        ]}
      />
      <path
        d={`M${CHART.left},${CHART.top - 6} V${WHEELS.base} H${CHART.right} M${CHART.left},${WHEELS.second - 4} V${WHEELS.foot} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <Ticks
        across={upTo(reach, step).map((s) => ({
          at: x(s),
          y: WHEELS.foot + 14,
          label: formatNumber(s, step < 1 ? 1 : 0, locale),
        }))}
        up={[
          ...upTo(drive.speed_kmh, niceStep(drive.speed_kmh, 4)).map((v) => ({ at: speed(v), label: whole(v) })),
          ...upTo(most, niceStep(most, 2)).map((m) => ({ at: torque(m), label: whole(m) })),
        ]}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={24}>
          km/h
        </text>
        <text x={4} y={WHEELS.second - 11}>
          {c("torque")}
        </text>
        <text x={CHART.right} y={WHEELS.height - 6} textAnchor="end">
          {c("time")}
        </text>
      </g>
      <polyline points={line(shown.locked, (at) => speed(at.rim_kmh))} stroke={locked} {...thin} />
      <polyline points={line(shown.antilock, (at) => speed(at.car_kmh))} stroke="currentColor" {...thin} />
      <polyline points={line(shown.antilock, (at) => speed(at.rim_kmh))} stroke={abs} {...thin} />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={torque(shown.hold_nm)}
        y2={torque(shown.hold_nm)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={line(shown.locked, (at) => torque(at.torque_nm))} stroke={locked} {...thin} />
      <polyline points={line(shown.antilock, (at) => torque(at.torque_nm))} stroke={abs} {...thin} />
      <path
        d={`M${now},${CHART.top - 4} V${WHEELS.base} M${now},${WHEELS.second - 4} V${WHEELS.foot}`}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
    </svg>
  );
}

/** What the grip gives along the way and across it, over the wheel's slip, at the angle steered; between the lines the antilock
 *  works, at the right end the wheel stands. */
export function ShareChart({ drive }: { drive: Drive }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stutterbrake.chart.${key}`);
  const steer = drive.steer_deg / DEGREES;
  const x = (slip: number) => CHART.left + slip * (CHART.right - CHART.left);
  const y = (mu: number) => CHART.base - (mu / 1.1) * (CHART.base - CHART.top);
  const curve = (which: 0 | 1) =>
    Array.from({ length: 201 }, (_, k) => {
      // Closer together where the curves bend.
      const slip = (k / 200) ** 2;
      return `${x(slip).toFixed(1)},${y(shares(drive.road, steer, 1 - slip)[which]).toFixed(1)}`;
    }).join(" ");
  const both = [
    { which: 0 as const, colour: hue(LOCKED_HUE), name: c("braking"), at: 96 },
    { which: 1 as const, colour: hue(ABS_HUE), name: c("steering"), at: 202 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.stutterbrake.view_shares")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={x(SLIP_LOW)}
        y={CHART.top}
        width={x(SLIP_HIGH) - x(SLIP_LOW)}
        height={CHART.base - CHART.top}
        fill="currentColor"
        fillOpacity={0.18}
      />
      <text
        x={x((SLIP_LOW + SLIP_HIGH) / 2)}
        y={CHART.top - 4}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {c("works")}
      </text>
      <Legend entries={both.map(({ colour, name, at }) => ({ x: at, colour, name }))} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <Ticks
        across={[0, 0.25, 0.5, 0.75, 1].map((s) => ({
          at: x(s),
          y: CHART.base + 14,
          label: formatNumber(100 * s, 0, locale),
        }))}
        up={[0, 0.5, 1].map((mu) => ({ at: y(mu), label: formatNumber(mu, 1, locale) }))}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("grip")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("slip")}
        </text>
      </g>
      {both.map(({ which, colour, name }) => (
        <g key={name}>
          <polyline points={curve(which)} fill="none" stroke={colour} strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={x(1)} cy={y(shares(drive.road, steer, 0)[which])} r={4.5} fill={colour} />
        </g>
      ))}
    </svg>
  );
}

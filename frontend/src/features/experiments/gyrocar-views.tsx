/**
 * The drawings of the car on two wheels: `SceneView`, `TraceChart`, `TrickChart`.
 *
 * Apart from `gyrocar-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `gyrocar-sections.tsx` the text below it, and this file the drawings. Every angle is
 * the port's (`simulate/gyrocar.ts`) and is drawn as it is. The car from behind is 80 units a metre, its
 * body and the wheel's frame are a sketch of ours.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOARD_M,
  SIDE_WHEEL_DEG,
  SPINS_RPM,
  STEP_S,
  STOP_DEG,
  advance,
  motorNm,
  start,
  type Car,
  type Drive,
} from "./simulate/gyrocar";
import { STAGE, VIEW_FRAME } from "./stage";

const BODY_HUE = 0;
const MOTOR_HUE = 1;
const WHEEL_HUE = 3;
const LEAN_HUE = 4;

const DEG = 180 / Math.PI;
const TURN = 2 * Math.PI;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** One moment of the car's track, as the chart keeps it. */
export interface Moment {
  t: number;
  lean: number;
  tip: number;
}

/** The scene in its own units: the car from behind on the left, its wheel from the side on the right. */
const SCENE = { width: 400, height: 300 } as const;
const CAR = { x: 122, ground: 250, perM: 80 } as const;
/** The side wheels: beside the middle, their radius, and the height at which the lean of 12° brings them down. */
const SIDE_WHEEL = { x: 50, r: 6, y: 16.8 } as const;
const WHEEL = { x: 314, y: 140, rim: 40, thick: 10, shell: 50, axle: 60 } as const;
/** The motor's arrow: units per N·m, and its longest. */
const ARROW = { perNm: 0.09, most: 40, least: 3 } as const;
/** How fast the drawn wheel turns at full speed, turns a second: the real one would be a blur. */
const SHOWN_TURNS_S = 0.6;
const RIBS = 8;

/** Whoever stands on the running board, 1.7 m tall, the weight over the head. */
function Person({ kg }: { kg: string }) {
  const x = BOARD_M * CAR.perM;
  return (
    <g>
      <path
        d={`M${x - 5},-24 L${x},-76 L${x + 5},-24 M${x},-76 V-128 M${x - 10},-92 L${x},-122 L${x + 10},-92`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={x} cy={-142} r={11} fill="currentColor" />
      <text x={x} y={-162} fontSize={12} textAnchor="middle" className="fill-current">
        {kg}
      </text>
    </g>
  );
}

/** The car from behind on its one track, leaning about the ground, the upright dashed. */
function FromBehind({ car, kg }: { car: Car; kg: string | null }) {
  const hue = useChartHue();
  const { x, ground } = CAR;
  const board = BOARD_M * CAR.perM;
  return (
    <g>
      <line x1={x} y1={76} x2={x} y2={ground} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 3" />
      <g transform={`translate(${x} ${ground}) rotate(${(car.lean * DEG).toFixed(2)})`}>
        <line x1={0} y1={-128} x2={0} y2={-168} stroke={hue(LEAN_HUE)} strokeWidth={3} />
        <rect x={-7} y={-64} width={14} height={64} rx={5} fill="currentColor" />
        {[-1, 1].map((side) => (
          <g key={side}>
            <line x1={side * 38} y1={-32} x2={side * 50} y2={-SIDE_WHEEL.y} stroke="currentColor" strokeWidth={2.5} />
            <circle
              cx={side * SIDE_WHEEL.x}
              cy={-SIDE_WHEEL.y}
              r={SIDE_WHEEL.r}
              className="fill-surface"
              stroke="currentColor"
              strokeWidth={2}
            />
          </g>
        ))}
        {kg !== null && (
          <line x1={48} y1={-26} x2={board + 10} y2={-26} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
        )}
        <path
          d="M-54,-28 V-84 L-44,-128 H44 L54,-84 V-28 Z"
          fill={hue(BODY_HUE)}
          stroke="currentColor"
          strokeWidth={1.4}
        />
        <path d="M-44,-92 L-37,-120 H37 L44,-92 Z" className="fill-surface" stroke="currentColor" />
        <ellipse
          cx={0}
          cy={-58}
          rx={40}
          ry={4.5 + 32 * Math.abs(Math.sin(car.tip))}
          fill={hue(WHEEL_HUE)}
          stroke="currentColor"
        />
        {kg !== null && <Person kg={kg} />}
      </g>
      <line x1={10} y1={ground} x2={232} y2={ground} stroke="currentColor" strokeWidth={2} />
    </g>
  );
}

/** The motor's push at the axle's upper end, drawn in the frame, so it turns with it; nothing when it is small. */
function MotorArrow({ nm }: { nm: number }) {
  const hue = useChartHue();
  const { x, y, axle } = WHEEL;
  const long = Math.min(ARROW.most, Math.abs(nm) * ARROW.perNm);
  if (long < ARROW.least) return null;
  const way = Math.sign(nm);
  const tip = x + way * (long + 8);
  const at = y - axle;
  return (
    <g fill={hue(MOTOR_HUE)} stroke={hue(MOTOR_HUE)}>
      <line x1={x} y1={at} x2={tip - way * 8} y2={at} strokeWidth={5} />
      <path d={`M${tip - way * 9},${at - 7} L${tip},${at} L${tip - way * 9},${at + 7} Z`} />
    </g>
  );
}

/** The wheel from the side in its frame, the car's front to the right, its axle tipped between the two stops. */
function FromTheSide({ drive, car }: { drive: Drive; car: Car }) {
  const hue = useChartHue();
  const { x, y, rim, thick, shell, axle } = WHEEL;
  const turned = TURN * SHOWN_TURNS_S * (drive.spin_rpm / SPINS_RPM[1]) * car.t;
  const ribs = Array.from({ length: RIBS }, (_, k) => ({ k, a: turned + (TURN * k) / RIBS })).filter(
    ({ a }) => Math.cos(a) > 0,
  );
  // Beside the axle at its furthest, not under it.
  const stop = (STOP_DEG + 4) / DEG;
  return (
    <g>
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={x + side * (shell + 4) * Math.sin(stop)}
          y1={y - (shell + 4) * Math.cos(stop)}
          x2={x + side * (axle + 8) * Math.sin(stop)}
          y2={y - (axle + 8) * Math.cos(stop)}
          stroke={hue(LEAN_HUE)}
          strokeWidth={4}
        />
      ))}
      <path
        d={`M${x - 54},${y + 72} H${x + 54} M${x - 24},${y + 72} L${x},${y} L${x + 24},${y + 72}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g transform={`rotate(${(car.tip * DEG).toFixed(2)} ${x} ${y})`}>
        <circle cx={x} cy={y} r={shell} className="fill-surface" stroke="currentColor" strokeWidth={1.4} />
        <line x1={x} y1={y - axle} x2={x} y2={y + shell} stroke="currentColor" strokeWidth={4} />
        <rect
          x={x - rim}
          y={y - thick / 2}
          width={2 * rim}
          height={thick}
          rx={3}
          fill={hue(WHEEL_HUE)}
          stroke="currentColor"
        />
        {ribs.map(({ k, a }) => (
          <line
            key={k}
            x1={x + (rim - 2) * Math.sin(a)}
            y1={y - thick / 2}
            x2={x + (rim - 2) * Math.sin(a)}
            y2={y + thick / 2}
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
        <MotorArrow nm={motorNm(drive, car)} />
      </g>
      <circle cx={x} cy={y} r={4} fill="currentColor" />
      {drive.frame === "locked" && (
        <rect x={x - 11} y={y + 54} width={22} height={18} rx={3} fill={hue(LEAN_HUE)} stroke="currentColor" />
      )}
    </g>
  );
}

/** The car from behind, leaning or lying on a side wheel, and its wheel from the side, tipping between its stops. */
export function SceneView({ drive, car }: { drive: Drive; car: Car }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.gyrocar.scene.${key}`, o);
  const degrees = (angle: number) => formatNumber(Math.abs(angle) * DEG, 1, locale);
  const kg = drive.load_kg > 0 ? w("load", { kg: formatNumber(drive.load_kg, 0, locale) }) : null;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.gyrocar.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FromBehind car={car} kg={kg} />
      <FromTheSide drive={drive} car={car} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={CAR.x} y={20}>
          {w("behind")}
        </text>
        <text x={WHEEL.x} y={20}>
          {w("side")}
        </text>
        <text x={WHEEL.x} y={236}>
          {w(`frame_${drive.frame}`)}
        </text>
        {car.down && (
          <text x={CAR.x} y={267}>
            {w("down")}
          </text>
        )}
      </g>
      <g fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        <text x={CAR.x} y={288}>
          {w("lean", { deg: degrees(car.lean) })}
        </text>
        <text x={WHEEL.x} y={288}>
          {w("tip", { deg: degrees(car.tip) })}
        </text>
      </g>
    </svg>
  );
}

/** The seconds the track shows, and the page keeps. */
export const TRACK_S = 40;
const TRACE = { width: 340, height: 232, left: 36, right: 328 } as const;
/** The two lanes: their middle, half their height, and the angle that stands for, degrees. */
const LEAN_LANE = { middle: 62, half: 40, most: 13, limit: SIDE_WHEEL_DEG } as const;
const TIP_LANE = { middle: 160, half: 40, most: 55, limit: STOP_DEG } as const;

/** One lane of the chart: its scale, the two limits dashed, its line and its name over it. */
function Lane({
  lane,
  name,
  line,
  hue,
}: {
  lane: typeof LEAN_LANE | typeof TIP_LANE;
  name: string;
  line: readonly (readonly [number, number])[];
  hue: string;
}) {
  const { left, right } = TRACE;
  const { middle, half, most, limit } = lane;
  const y = (deg: number) => middle - (deg / most) * half;
  return (
    <g>
      <text x={left} y={middle - half - 7} fontSize={11} className="fill-current">
        {name}
      </text>
      {[-limit, 0, limit].map((deg) => (
        <g key={deg}>
          <line
            x1={left}
            y1={y(deg)}
            x2={right}
            y2={y(deg)}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray={deg ? "4 3" : undefined}
          />
          <text x={left - 5} y={y(deg) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${deg < 0 ? "−" : ""}${Math.abs(deg)}°`}
          </text>
        </g>
      ))}
      <polyline points={points(line.map(([x, deg]) => [x, y(deg)]))} fill="none" stroke={hue} strokeWidth={2} />
    </g>
  );
}

/** The lean and the wheel's tip over the last 40 seconds, one above the other, side wheels and stops dashed. */
export function TraceChart({ track }: { track: readonly Moment[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right } = TRACE;
  const from = Math.max(0, track[track.length - 1].t - TRACK_S);
  const x = (s: number) => left + ((s - from) / TRACK_S) * (right - left);
  const seconds = Array.from({ length: 5 }, (_, k) => (Math.ceil(from / 10) + k) * 10).filter(
    (s) => s <= from + TRACK_S,
  );
  const w = (key: string) => t(`experiments.gyrocar.trace.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.gyrocar.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lane lane={LEAN_LANE} name={w("lean")} line={track.map((m) => [x(m.t), m.lean * DEG])} hue={hue(LEAN_HUE)} />
      <Lane lane={TIP_LANE} name={w("tip")} line={track.map((m) => [x(m.t), m.tip * DEG])} hue={hue(WHEEL_HUE)} />
      {seconds.map((s) => (
        <text key={s} x={x(s)} y={214} fontSize={11} textAnchor="middle" className="fill-current">
          {s}
        </text>
      ))}
      <text x={right} y={228} fontSize={11} textAnchor="end" className="fill-current">
        {w("axis_time")}
      </text>
    </svg>
  );
}

/** The trick's chart: the first 20 seconds, the lean from −2° to the side wheel's 12°. */
const TRICK = { width: 340, height: 210, left: 36, right: 328, top: 24, bottom: 168, seconds: 20, low: -2 } as const;

/** The car's lean from its start, every tenth of a second, until it lies or the chart ends. */
function leans(drive: Drive): Moment[] {
  const steps = Math.round(0.1 / STEP_S);
  const kept: Car[] = [start()];
  while (!kept[kept.length - 1].down && kept.length <= TRICK.seconds * 10) {
    kept.push(advance(drive, kept[kept.length - 1], steps));
  }
  return kept;
}

/** The same car with the same motor, once drawing the wheel back to the middle and once pushing it on. */
export function TrickChart({ drive }: { drive: Drive }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, bottom, seconds, low } = TRICK;
  const back = useMemo(() => leans({ ...drive, centre_nm_deg: -drive.centre_nm_deg }), [drive]);
  const on = useMemo(() => leans(drive), [drive]);
  const x = (s: number) => left + (s / seconds) * (right - left);
  const y = (deg: number) => bottom - ((deg - low) / (SIDE_WHEEL_DEG - low)) * (bottom - top);
  const line = (track: readonly Moment[]) => points(track.map((m) => [x(m.t), y(m.lean * DEG)]));
  const w = (key: string) => t(`experiments.gyrocar.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.gyrocar.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, SIDE_WHEEL_DEG].map((deg) => (
        <g key={deg}>
          <line
            x1={left}
            y1={y(deg)}
            x2={right}
            y2={y(deg)}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray={deg ? "4 3" : undefined}
          />
          <text x={left - 5} y={y(deg) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${deg}°`}
          </text>
        </g>
      ))}
      <polyline points={line(back)} fill="none" stroke={hue(LEAN_HUE)} strokeWidth={2.5} />
      <polyline points={line(on)} fill="none" stroke={hue(MOTOR_HUE)} strokeWidth={2.5} />
      <g fontSize={11} className="fill-current">
        <text x={left + 4} y={y(7.5)}>
          {w("back")}
        </text>
        <text x={right} y={y(0) + 17} textAnchor="end">
          {w("on")}
        </text>
        {[0, 5, 10, 15, 20].map((s) => (
          <text key={s} x={x(s)} y={bottom + 18} textAnchor="middle">
            {s}
          </text>
        ))}
        <text x={right} y={bottom + 34} textAnchor="end">
          {w("axis_time")}
        </text>
      </g>
    </svg>
  );
}

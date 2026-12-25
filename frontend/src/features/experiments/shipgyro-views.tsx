/**
 * The drawings of the yacht's gyro: `SceneView`, `TraceChart`, `TrickView`.
 *
 * Apart from `shipgyro-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `shipgyro-sections.tsx` the text below it, and this file the drawings. Every
 * angle is the port's (`simulate/shipgyro.ts`). The yacht from behind and the water are to one scale,
 * 20 units a metre, heights as widths; its lines and the wheel's frame are a sketch of ours.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FULL_NMS, SPINS_RPM, STOP_DEG, slopeRad, type Sea, type Yacht } from "./simulate/shipgyro";
import { STAGE, VIEW_FRAME } from "./stage";

const HULL_HUE = 0;
const WATER_HUE = 2;
const WHEEL_HUE = 3;
const ROLL_HUE = 4;

const DEG = 180 / Math.PI;
const TURN = 2 * Math.PI;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** An angle without its sign, in degrees: one digit, two below one degree. */
export function degrees(angle: number, locale: string): string {
  const deg = Math.abs(angle) * DEG;
  return formatNumber(deg, deg < 1 ? 2 : 1, locale);
}

/** One moment of the yacht's track, as the chart keeps it. */
export interface Moment {
  t: number;
  roll: number;
  tip: number;
}

/** The scene in its own units: the yacht from behind on the left, the wheel from the side on the right. */
const SCENE = { width: 480, height: 300 } as const;
const STERN = { left: 10, right: 292, x: 151, y: 176, floor: 262, perM: 20 } as const;
const WHEEL = { x: 390, y: 148, rim: 40, thick: 26, shell: 54, axle: 66 } as const;
/** How fast the drawn wheel turns at full speed, turns a second: the real one would be a blur. */
const SHOWN_TURNS_S = 0.6;
const RIBS = 8;

/** The yacht from behind, 5 m wide; the waterline at naught. */
const HULL = "M-50,-26 L50,-26 L46,2 Q42,16 0,24 Q-42,16 -46,2 Z";
const CABIN = "M-38,-26 L-34,-54 L34,-54 L38,-26 Z M-24,-54 L-21,-74 L21,-74 L24,-54 Z";

/** The yacht from behind on the wave that runs to the right, its wheel low in the hull. */
function FromBehind({ sea, yacht }: { sea: Sea; yacht: Yacht }) {
  const hue = useChartHue();
  const { left, right, x, y, floor, perM } = STERN;
  const crest = (sea.height_m / 2) * perM;
  // k, from the steepest slope: slope = k · H/2.
  const wave = sea.height_m > 0 ? slopeRad(sea) / crest : 0;
  // Under the yacht the water falls to the right as the phase passes a quarter turn, and pushes it that way.
  const surface = Array.from({ length: 48 }, (_, i): [number, number] => {
    const px = left + ((right - left) * i) / 47;
    return [px, y + crest * Math.cos(wave * (px - x) - yacht.phase)];
  });
  const water = hue(WATER_HUE);
  return (
    <g>
      <line x1={x} y1={54} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 3" />
      <g
        transform={`translate(${x} ${(y + crest * Math.cos(yacht.phase)).toFixed(2)}) rotate(${(yacht.roll * DEG).toFixed(2)})`}
      >
        <line x1={0} y1={-74} x2={0} y2={-112} stroke={hue(ROLL_HUE)} strokeWidth={2.5} />
        <path d={CABIN} className="fill-surface" stroke="currentColor" strokeWidth={1.2} />
        <path d={HULL} fill={hue(HULL_HUE)} stroke="currentColor" strokeWidth={1.2} />
        <circle cx={0} cy={-2} r={11} className="fill-surface" stroke="currentColor" />
        <ellipse cx={0} cy={-2} rx={8.5} ry={2.5 + 6 * Math.abs(Math.sin(yacht.tip))} fill={hue(WHEEL_HUE)} />
      </g>
      <polygon points={points([...surface, [right, floor], [left, floor]])} fill={water} fillOpacity={0.35} />
      <polyline points={points(surface)} fill="none" stroke={water} strokeWidth={1.8} />
    </g>
  );
}

/** The wheel from the side in its frame, the bow to the right, its axle tipped between the two stops. */
function FromTheSide({ sea, yacht, free }: { sea: Sea; yacht: Yacht; free: boolean }) {
  const hue = useChartHue();
  const { x, y, rim, thick, shell, axle } = WHEEL;
  const turned = TURN * SHOWN_TURNS_S * (sea.spin_rpm / SPINS_RPM[1]) * yacht.t;
  const ribs = Array.from({ length: RIBS }, (_, k) => ({ k, a: turned + (TURN * k) / RIBS })).filter(
    ({ a }) => Math.cos(a) > 0,
  );
  // Beside the axle at its furthest, not under it.
  const stop = (STOP_DEG + 3.5) / DEG;
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side}>
          <line
            x1={x + side * (shell + 4) * Math.sin(stop)}
            y1={y - (shell + 4) * Math.cos(stop)}
            x2={x + side * (axle + 8) * Math.sin(stop)}
            y2={y - (axle + 8) * Math.cos(stop)}
            stroke={hue(ROLL_HUE)}
            strokeWidth={4}
          />
          <text
            x={x + side * 71}
            y={y - 44}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
          >{`${STOP_DEG}°`}</text>
        </g>
      ))}
      <path
        d={`M${x - 58},${y + 74} H${x + 58} M${x - 26},${y + 74} L${x},${y} L${x + 26},${y + 74}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g transform={`rotate(${(yacht.tip * DEG).toFixed(2)} ${x} ${y})`}>
        <circle cx={x} cy={y} r={shell} className="fill-surface" stroke="currentColor" strokeWidth={1.4} />
        <line x1={x} y1={y - axle} x2={x} y2={y + shell} stroke="currentColor" strokeWidth={4} />
        <rect
          x={x - rim}
          y={y - thick / 2}
          width={2 * rim}
          height={thick}
          rx={4}
          fill={hue(WHEEL_HUE)}
          stroke="currentColor"
        />
        {ribs.map(({ k, a }) => (
          <line
            key={k}
            x1={x + (rim - 2) * Math.sin(a)}
            y1={y - thick / 2 + 2}
            x2={x + (rim - 2) * Math.sin(a)}
            y2={y + thick / 2 - 2}
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
      </g>
      <circle cx={x} cy={y} r={5} fill="currentColor" />
      {!free && <rect x={x - 11} y={y + 60} width={22} height={18} rx={3} fill={hue(ROLL_HUE)} stroke="currentColor" />}
    </g>
  );
}

/** The yacht from behind in the waves, and its wheel from the side, tipping between its stops or locked. */
export function SceneView({ sea, yacht, free }: { sea: Sea; yacht: Yacht; free: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.shipgyro.scene.${key}`, o);
  const whole = (angle: number) => formatNumber(Math.abs(angle) * DEG, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.shipgyro.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FromBehind sea={sea} yacht={yacht} />
      <FromTheSide sea={sea} yacht={yacht} free={free} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={STERN.x} y={20}>
          {w("behind")}
        </text>
        <text x={WHEEL.x} y={20}>
          {w("side")}
        </text>
        <text x={WHEEL.x} y={250}>
          {free ? w("free") : w("locked")}
        </text>
      </g>
      <g fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
        <text x={STERN.x} y={286}>
          {w("roll", { deg: whole(yacht.roll) })}
        </text>
        <text x={WHEEL.x} y={286}>
          {w("tip", { deg: whole(yacht.tip) })}
        </text>
      </g>
    </svg>
  );
}

/** The seconds the track shows, and the page keeps. */
export const TRACK_S = 40;
const TRACE = { width: 340, height: 232, left: 34, right: 328 } as const;
/** The two lanes: their middle, half their height, and the angle that stands for, degrees. */
const ROLL_LANE = { middle: 62, half: 40, most: 40, ticks: [-30, 0, 30] } as const;
const TIP_LANE = { middle: 160, half: 40, most: 66, ticks: [-60, 0, 60] } as const;

/** One lane of the chart: its scale, its line and its name over it. */
function Lane({
  lane,
  name,
  line,
  hue,
  stops = false,
}: {
  lane: typeof ROLL_LANE | typeof TIP_LANE;
  name: string;
  line: readonly (readonly [number, number])[];
  hue: string;
  stops?: boolean;
}) {
  const { left, right } = TRACE;
  const { middle, half, most, ticks } = lane;
  const y = (deg: number) => middle - (Math.max(-most, Math.min(most, deg)) / most) * half;
  return (
    <g>
      <text x={left} y={middle - half - 7} fontSize={10} className="fill-current">
        {name}
      </text>
      {ticks.map((deg) => (
        <g key={deg}>
          <line
            x1={left}
            y1={y(deg)}
            x2={right}
            y2={y(deg)}
            stroke="currentColor"
            strokeOpacity={deg ? (stops ? 0.6 : 0.2) : 0.6}
            strokeDasharray={deg && stops ? "4 3" : undefined}
          />
          <text x={left - 5} y={y(deg) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {`${deg < 0 ? "−" : ""}${Math.abs(deg)}°`}
          </text>
        </g>
      ))}
      <polyline points={points(line.map(([x, deg]) => [x, y(deg)]))} fill="none" stroke={hue} strokeWidth={2} />
    </g>
  );
}

/** The roll and the wheel's tip over the last 40 seconds, one above the other, the stops dashed. */
export function TraceChart({ track }: { track: readonly Moment[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right } = TRACE;
  const from = Math.max(0, track[track.length - 1].t - TRACK_S);
  const x = (s: number) => left + ((s - from) / TRACK_S) * (right - left);
  const seconds = Array.from({ length: 5 }, (_, k) => (Math.ceil(from / 10) + k) * 10).filter(
    (s) => s <= from + TRACK_S,
  );
  const w = (key: string) => t(`experiments.shipgyro.trace.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.shipgyro.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lane lane={ROLL_LANE} name={w("roll")} line={track.map((m) => [x(m.t), m.roll * DEG])} hue={hue(ROLL_HUE)} />
      <Lane lane={TIP_LANE} name={w("tip")} line={track.map((m) => [x(m.t), m.tip * DEG])} hue={hue(WHEEL_HUE)} stops />
      {seconds.map((s) => (
        <text key={s} x={x(s)} y={212} fontSize={10} textAnchor="middle" className="fill-current">
          {s}
        </text>
      ))}
      <text x={right} y={226} fontSize={10} textAnchor="end" className="fill-current">
        {w("axis_time")}
      </text>
    </svg>
  );
}

/** The trick's drawing: two wheels, the arrow of their spin this long for the whole of it. */
const TRICK = { width: 340, height: 200, y: 112, arrow: 72, left: 78, right: 226, rim: 30, thick: 14 } as const;

/** A wheel tipped by `tip`, and the arrow of its spin along the axle. */
function SpinArrow({ x, tip }: { x: number; tip: number }) {
  const hue = useChartHue();
  const { y, arrow, rim, thick } = TRICK;
  return (
    <g transform={`rotate(${(tip * DEG).toFixed(2)} ${x} ${y})`}>
      <rect
        x={x - rim}
        y={y - thick / 2}
        width={2 * rim}
        height={thick}
        rx={3}
        fill={hue(WHEEL_HUE)}
        fillOpacity={0.6}
      />
      <line x1={x} y1={y} x2={x} y2={y - arrow + 6} stroke="currentColor" strokeWidth={3} />
      <path d={`M${x - 6},${y - arrow + 10} L${x},${y - arrow} L${x + 6},${y - arrow + 10} Z`} fill="currentColor" />
    </g>
  );
}

/**
 * Why the wheel must tip: upright, none of its spin lies along the ship; tipped by the angle that would hold
 * the start's yacht still, more than half of it does.
 */
export function TrickView({ tip }: { tip: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, y, arrow } = TRICK;
  const along = arrow * Math.sin(tip);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.shipgyro.trick.${key}`, o);
  const lies = (n: number, digits: number) => w("along", { n: formatNumber(n / 1000, digits, locale) });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.shipgyro.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SpinArrow x={left} tip={0} />
      <SpinArrow x={right} tip={tip} />
      <line
        x1={right + along}
        y1={y - arrow * Math.cos(tip)}
        x2={right + along}
        y2={y + 38}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <line x1={right} y1={y} x2={right} y2={y + 38} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="3 3" />
      <line x1={right} y1={y + 38} x2={right + along} y2={y + 38} stroke={hue(ROLL_HUE)} strokeWidth={5} />
      <circle cx={left} cy={y + 38} r={2.5} fill={hue(ROLL_HUE)} />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={left} y={22}>
          {w("upright")}
        </text>
        <text x={right + along / 2} y={22}>
          {w("tipped", { deg: formatNumber(tip * DEG, 0, locale) })}
        </text>
        <text x={left} y={y + 62}>
          {lies(0, 0)}
        </text>
        <text x={right + along / 2} y={y + 62}>
          {lies(FULL_NMS * Math.sin(tip), 1)}
        </text>
        <text x={TRICK.width / 2} y={y + 80} fontSize={10}>
          {w("axis")}
        </text>
      </g>
    </svg>
  );
}

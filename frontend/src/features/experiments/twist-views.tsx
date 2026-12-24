/**
 * The drawings of the twisting somersault: `DiverView`, the diver in the air seen from the front, with the angular
 * momentum that stays put and the body's tilt beside; `TimeChart`, somersaults and twists over the flight; `BackChart`,
 * the tilt that is left by when the arms go back.
 *
 * The page holds the state and the play, `twist-sections.tsx` the text. Where the body is comes from the port
 * (`simulate/twist.ts`); how the diver looks is the drawing's own.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, BACKS, figures, FLIGHT_S, type Dive, type Diver, type Moment } from "./simulate/twist";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number, number];

const FRONT_HUE = 0;
const BACK_HUE = 3;
const ARMS_HUE = 2;
const TWIST_HUE = 0;
const SALTO_HUE = 3;
const TURN = 2 * Math.PI;

/** The view: its size, the diver's middle in it, and pixels to a metre. */
const VIEW = { width: 360, height: 280, cx: 180, cy: 140, scale: 102 };
/** The camera stands in front of the platform, a little to the side and a little above. */
const YAW = (18 * Math.PI) / 180;
const PITCH = (10 * Math.PI) / 180;
/** The drawn diver, metres from the centre of mass: to the side, out of the chest, to the head. */
const TORSO = { side: 0.17, deep: 0.09, low: -0.05, high: 0.55 };
const HEAD = { at: 0.71, radius: 0.12, eyes: 0.045 };
const SHOULDER = { side: 0.2, up: 0.5 };
const ARM_M = 0.62;
const HIP = { side: 0.09, up: -0.05 };
const FOOT = { side: 0.07, up: -0.93 };
const ARROW_M = 1.5;

/** A body's point carried into space, `R₁(somersault)·R₂(tilt)·R₃(twist)`, and onto the screen, its depth last. */
function placing(now: Moment): (p: Point) => Point {
  const [cp, sp] = [Math.cos(now.somersault), Math.sin(now.somersault)];
  const [ct, st] = [Math.cos(now.tilt), Math.sin(now.tilt)];
  const [cw, sw] = [Math.cos(now.twist), Math.sin(now.twist)];
  return ([x, y, z]) => {
    const [x3, y3] = [cw * x - sw * y, sw * x + cw * y];
    const [x2, z2] = [ct * x3 + st * z, -st * x3 + ct * z];
    return onScreen([x2, cp * y3 - sp * z2, sp * y3 + cp * z2]);
  };
}

/** Space (to the diver's right at take-off, to the front, up) onto the screen: from the front, right is left. */
function onScreen([x, y, z]: Point): Point {
  const [side, near] = [-Math.cos(YAW) * x - Math.sin(YAW) * y, -Math.sin(YAW) * x + Math.cos(YAW) * y];
  const [up, depth] = [Math.cos(PITCH) * z - Math.sin(PITCH) * near, Math.sin(PITCH) * z + Math.cos(PITCH) * near];
  return [VIEW.cx + VIEW.scale * side, VIEW.cy - VIEW.scale * up, depth];
}

const path = (points: readonly Point[], close = false) =>
  points.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("") + (close ? "Z" : "");

/** The trunk: a box, its chest in one colour and its back in another. */
function Trunk({ place }: { place: (p: Point) => Point }) {
  const hue = useChartHue();
  const { side, deep, low, high } = TORSO;
  const corner = (x: number, y: number, z: number): Point => place([x * side, y * deep, z > 0 ? high : low]);
  const faces = ([0, 1, 2] as const).flatMap((axis) =>
    [1, -1].map((sign) => {
      const corners = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([a, b]) => (axis === 0 ? corner(sign, a, b) : axis === 1 ? corner(a, sign, b) : corner(a, b, sign)));
      return { axis, sign, corners, depth: corners.reduce((sum, c) => sum + c[2], 0) };
    }),
  );
  return (
    <g stroke="currentColor" strokeWidth={1} strokeLinejoin="round">
      {[...faces]
        .sort((a, b) => a.depth - b.depth)
        .map((f) => (
          <path
            key={`${f.axis}${f.sign}`}
            d={path(f.corners, true)}
            fill={f.axis === 1 ? hue(f.sign > 0 ? FRONT_HUE : BACK_HUE) : "var(--bg-surface-2)"}
          />
        ))}
    </g>
  );
}

/** The head, with two eyes where the face looks at the reader. */
function Head({ place }: { place: (p: Point) => Point }) {
  const middle = place([0, 0, HEAD.at]);
  const eyes = [-1, 1].map((s) => place([s * HEAD.eyes, HEAD.radius * 0.9, HEAD.at + 0.02]));
  return (
    <g>
      <circle
        cx={middle[0]}
        cy={middle[1]}
        r={HEAD.radius * VIEW.scale}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {eyes
        .filter((eye) => eye[2] > middle[2] + 0.02)
        .map((eye, i) => (
          <circle key={i} cx={eye[0]} cy={eye[1]} r={2} fill="currentColor" />
        ))}
    </g>
  );
}

/** Trunk, head, legs and arms, the farthest first. */
function Body({ now }: { now: Moment }) {
  const hue = useChartHue();
  const place = placing(now);
  const limb = (from: Point, to: Point, colour: string, width: number) => {
    const ends = [place(from), place(to)];
    return {
      depth: (ends[0][2] + ends[1][2]) / 2,
      drawn: <path d={path(ends)} stroke={colour} strokeWidth={width} strokeLinecap="round" />,
    };
  };
  const [reach, lift] = [ARM_M * Math.cos(now.arms), ARM_M * Math.sin(now.arms)];
  const parts: { depth: number; drawn: ReactNode }[] = [
    { depth: place([0, 0, (TORSO.low + TORSO.high) / 2])[2], drawn: <Trunk place={place} /> },
    { depth: place([0, 0, HEAD.at])[2], drawn: <Head place={place} /> },
    ...[-1, 1].map((s) => limb([s * HIP.side, 0, HIP.up], [s * FOOT.side, 0, FOOT.up], "currentColor", 10)),
    // Turned like a steering wheel: one arm goes up as the other goes down.
    ...[-1, 1].map((s) =>
      limb(
        [s * SHOULDER.side, 0, SHOULDER.up],
        [s * (SHOULDER.side + reach), 0, SHOULDER.up + s * lift],
        hue(ARMS_HUE),
        7,
      ),
    ),
  ];
  return (
    <g fill="none">
      {parts
        .map((part, i) => ({ ...part, i }))
        .sort((a, b) => a.depth - b.depth)
        .map((part) => (
          <g key={part.i}>{part.drawn}</g>
        ))}
    </g>
  );
}

/** The angular momentum: an arrow through the middle that never moves. */
function MomentumArrow() {
  const [from, tip] = [onScreen([-ARROW_M, 0, 0]), onScreen([ARROW_M, 0, 0])];
  const size = Math.hypot(tip[0] - from[0], tip[1] - from[1]);
  const [ux, uy] = [(tip[0] - from[0]) / size, (tip[1] - from[1]) / size];
  const wing = (s: 1 | -1) =>
    `M${tip[0].toFixed(1)},${tip[1].toFixed(1)}l${(-9 * ux + s * 5 * uy).toFixed(1)},${(-9 * uy - s * 5 * ux).toFixed(1)}`;
  return (
    <g stroke="currentColor" strokeWidth={2} strokeLinecap="round" fill="none">
      <path d={path([from, tip])} strokeDasharray="6 5" />
      <path d={wing(1) + wing(-1)} />
    </g>
  );
}

/** The body's tilt alone, without the somersault: a line leaning off a dashed one. */
function TiltGauge({ tilt, label }: { tilt: number; label: string }) {
  const hue = useChartHue();
  const [x, foot, tall] = [322, 252, 52];
  return (
    <g>
      <line x1={x} y1={foot} x2={x} y2={foot - tall} stroke="currentColor" strokeDasharray="3 3" />
      <line
        x1={x}
        y1={foot}
        x2={x - tall * Math.sin(tilt)}
        y2={foot - tall * Math.cos(tilt)}
        stroke={hue(TWIST_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <text x={352} y={269} fontSize={11} textAnchor="end" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The diver at one moment of the flight, the camera falling along. */
export function DiverView({ now }: { now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const d = (key: string, o?: Record<string, string>) => t(`experiments.twist.drawing.${key}`, o);
  // Rounded first, so that a tilt just gone is not written "−0.0".
  const degrees = Math.round((Math.abs(now.tilt) * 1800) / Math.PI) / 10;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.twist.view_diver")}
    >
      <MomentumArrow />
      <Body now={now} />
      <TiltGauge tilt={now.tilt} label={d("tilt", { degrees: n(degrees, 1) })} />
      <g fontSize={11} className="fill-current">
        <line x1={8} y1={14} x2={26} y2={14} stroke="currentColor" strokeWidth={2} strokeDasharray="6 5" />
        <text x={8} y={30}>
          {d("momentum")}
        </text>
        <text x={352} y={18} textAnchor="end">
          {`${n(now.t_s, 2)} s`}
        </text>
        <text x={8} y={253}>
          {d("somersaults", { count: n(now.somersault / TURN, 2) })}
        </text>
        <text x={8} y={269}>
          {d("twists", { count: n(now.twist / TURN, 2) })}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 180, left: 40, right: 350, top: 30, base: 150 };
const CHART_STEPS = 150;
const BACK_STEPS = 100;
/** The last number of twists whose swing back still ends in the air for the page's own dive. */
const LAST_BACK = 3;

/** A line's name with its colour, above a chart. */
function Key({ x, colour, name }: { x: number; colour: string; name: string }) {
  return (
    <g>
      <line x1={x} y1={12} x2={x + 14} y2={12} stroke={colour} strokeWidth={3} />
      <text x={x + 19} y={15.5} fontSize={10} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** Somersaults and twists over the flight; grey where the arms are turning. */
export function TimeChart({ way, time }: { way: Dive; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.twist.chart.${key}`);
  const moments = Array.from({ length: CHART_STEPS + 1 }, (_, i) => at(way, (FLIGHT_S * i) / CHART_STEPS));
  const most = Math.max(
    2,
    Math.ceil(moments[CHART_STEPS].twist / TURN),
    Math.ceil(moments[CHART_STEPS].somersault / TURN),
  );
  const x = (s: number) => CHART.left + (s / FLIGHT_S) * (CHART.right - CHART.left);
  const y = (angle: number) => CHART.base - (angle / TURN / most) * (CHART.base - CHART.top);
  const line = (key: "twist" | "somersault") =>
    moments.map((m, i) => `${i ? "L" : "M"}${x(m.t_s).toFixed(1)},${y(m[key]).toFixed(1)}`).join("");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.twist.view_time")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[way.out, way.back]
        .filter((part) => part.length > 0)
        .map((part, i) => {
          const [from, to] = [x(part[0].t_s), Math.min(CHART.right, x(part[part.length - 1].t_s))];
          return (
            <rect
              key={i}
              x={from}
              y={CHART.top}
              width={to - from}
              height={CHART.base - CHART.top}
              fill={hue(ARMS_HUE)}
              fillOpacity={0.25}
            />
          );
        })}
      <path
        d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <path d={line("somersault")} fill="none" stroke={hue(SALTO_HUE)} strokeWidth={2.5} />
      <path d={line("twist")} fill="none" stroke={hue(TWIST_HUE)} strokeWidth={2.5} />
      <line x1={x(time)} y1={CHART.top} x2={x(time)} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <Key x={CHART.left} colour={hue(TWIST_HUE)} name={c("twists")} />
      <Key x={CHART.left + 105} colour={hue(SALTO_HUE)} name={c("somersaults")} />
      <Key x={CHART.left + 210} colour={hue(ARMS_HUE)} name={c("arms")} />
      <g fontSize={10} className="fill-current">
        <text x={CHART.left - 5} y={CHART.top + 7} textAnchor="end">
          {formatNumber(most, 0, locale)}
        </text>
        <text x={CHART.left - 5} y={CHART.base} textAnchor="end">
          0
        </text>
        <text x={CHART.left} y={CHART.base + 15}>
          0 s
        </text>
        <text x={CHART.right} y={CHART.base + 15} textAnchor="end">
          {`${formatNumber(FLIGHT_S, 1, locale)} s`}
        </text>
      </g>
    </svg>
  );
}

/** The tilt left after both swings, by the number of twists the arms go back at: gone at every whole one. */
export function BackChart({ diver }: { diver: Diver }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.twist.chart.${key}`);
  const [first, last] = [BACKS[0], LAST_BACK];
  const points = Array.from({ length: BACK_STEPS + 1 }, (_, i) => {
    const back = first + ((last - first) * i) / BACK_STEPS;
    return [back, Math.abs(figures({ ...diver, back_twists: back }).end_tilt_deg)] as const;
  });
  const most = 15;
  const x = (back: number) => CHART.left + ((back - first) / (last - first)) * (CHART.right - CHART.left);
  const y = (degrees: number) => CHART.base - (degrees / most) * (CHART.base - CHART.top);
  const before = figures(diver).tilt_deg;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.twist.view_back")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <line
        x1={CHART.left}
        y1={y(before)}
        x2={CHART.right}
        y2={y(before)}
        stroke={hue(SALTO_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <path
        d={points.map(([back, tilt], i) => `${i ? "L" : "M"}${x(back).toFixed(1)},${y(tilt).toFixed(1)}`).join("")}
        fill="none"
        stroke={hue(TWIST_HUE)}
        strokeWidth={2.5}
      />
      <Key x={CHART.left} colour={hue(SALTO_HUE)} name={c("before")} />
      <Key x={CHART.left + 150} colour={hue(TWIST_HUE)} name={c("after")} />
      <g fontSize={10} className="fill-current">
        <text x={CHART.left - 5} y={CHART.top + 7} textAnchor="end">
          {`${most}°`}
        </text>
        <text x={CHART.left - 5} y={CHART.base} textAnchor="end">
          0°
        </text>
        {[1, 1.5, 2, 2.5].map((back) => (
          <text key={back} x={x(back)} y={CHART.base + 14} textAnchor="middle">
            {formatNumber(back, back % 1 ? 1 : 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 26} textAnchor="end">
          {c("back_at")}
        </text>
      </g>
    </svg>
  );
}

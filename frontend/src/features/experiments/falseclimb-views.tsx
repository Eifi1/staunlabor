/**
 * The drawings of the page on speeding up and climbing: `FlightView`, `FeltChart`, `PushChart`.
 *
 * Apart from `falseclimb-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `falseclimb-sections.tsx` the text below it, and this file the drawings. Every angle and the arrows'
 * lengths are the port's (`simulate/falseclimb.ts`); the aircraft is a sketch of ours.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G } from "./simulate/constants";
import { leanAtDeg, vectorDeg, type FalseclimbFigures, type Flight } from "./simulate/falseclimb";
import { STAGE, VIEW_FRAME } from "./stage";

/** How long the page goes on after the push, s: with the start's delay the feeling has faded by then. */
export const AFTER_S = 12;

const INERTIA_HUE = 0;
const SUM_HUE = 2;
const FELT_HUE = 4;

/** A number rounded first, so that a last bit under naught does not read "−0". */
const written = (value: number, digits: number, locale: string) =>
  formatNumber(Number(value.toFixed(digits)) + 0, digits, locale);

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The two pictures side by side, in their own units; `g` is the weight arrow's length. */
const SCENE = { width: 460, height: 264, y: 130, real: 115, felt: 345, g: 60 } as const;

/** An aircraft from the side, its nose to the right and `pitch` degrees up, its middle at `x`. */
function Aircraft({ x, pitch, colour }: { x: number; pitch: number; colour: string }) {
  return (
    <g transform={`translate(${x} ${SCENE.y}) rotate(${(-pitch).toFixed(3)})`} stroke={colour} strokeWidth={2}>
      <path d="M-62,-4 L-72,-32 L-58,-32 L-36,-10 Z" className="fill-surface" />
      <path d="M-62,-4 Q-20,-14 40,-12 Q62,-8 66,0 Q62,9 36,11 L-20,11 Q-50,8 -62,-4 Z" className="fill-surface" />
      <path d="M12,4 L-20,17 L-32,17 L-14,4 Z" className="fill-surface" />
      <path d="M44,-6 L56,-3 L46,-1 Z" fill={colour} stroke="none" />
    </g>
  );
}

/** An arrow from the aircraft's middle by `dx`, `dy`; none at all where it would be shorter than its head. */
function Arrow({ x, dx, dy, colour, width }: { x: number; dx: number; dy: number; colour: string; width: number }) {
  const length = Math.hypot(dx, dy);
  if (length < 3) return null;
  const [ux, uy] = [dx / length, dy / length];
  const head = Math.min(9, length);
  const [tx, ty] = [x + dx, SCENE.y + dy];
  const [bx, by] = [tx - head * ux, ty - head * uy];
  return (
    <g>
      <line x1={x} y1={SCENE.y} x2={bx} y2={by} stroke={colour} strokeWidth={width} />
      <polygon
        points={points([
          [tx, ty],
          [bx - 4.5 * uy, by + 4.5 * ux],
          [bx + 4.5 * uy, by - 4.5 * ux],
        ])}
        fill={colour}
      />
    </g>
  );
}

/** The flight as it is and as it feels, `t` seconds after the push set in. */
export function FlightView({ flight, shown, t: now }: { flight: Flight; shown: FalseclimbFigures; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.falseclimb.scene.${key}`, o);
  const pushing = now > 0 && now <= flight.push_s;
  const real = flight.pitch_deg;
  const felt = real + leanAtDeg(flight, now);
  // The pull in the cabin: with the push on, the figures'; without it, the weight alone.
  const [pointsTo, strength] = pushing ? [shown.vector_deg, shown.strength_g] : [real, 1];
  const sum = (nose: number) => {
    const back = ((pointsTo - nose) * Math.PI) / 180;
    return { dx: -SCENE.g * strength * Math.sin(back), dy: SCENE.g * strength * Math.cos(back) };
  };
  const pitch = (real * Math.PI) / 180;
  const inertia = pushing ? (SCENE.g * flight.accel_ms2) / G : 0;
  const pictures = [
    { key: "real", x: SCENE.real, nose: real, colour: "currentColor" },
    { key: "felt", x: SCENE.felt, nose: felt, colour: hue(FELT_HUE) },
  ];
  const legend = [
    { key: "weight", x: 8, colour: "currentColor" },
    { key: "inertia", x: 118, colour: hue(INERTIA_HUE) },
    { key: "sum", x: 246, colour: hue(SUM_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.falseclimb.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={230} y1={48} x2={230} y2={236} stroke="currentColor" strokeOpacity={0.3} />
      {pictures.map(({ key, x, nose, colour }) => (
        <g key={key}>
          <line
            x1={x - 105}
            y1={SCENE.y}
            x2={x + 105}
            y2={SCENE.y}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="4 4"
          />
          <Aircraft x={x} pitch={nose} colour={colour} />
          <g className="fill-current" textAnchor="middle">
            <text x={x} y={20} fontSize={15} fontWeight={600}>
              {w(key)}
            </text>
            <text x={x} y={39} fontSize={14}>
              {w("nose", { deg: written(nose, 1, locale) })}
            </text>
          </g>
          <Arrow x={x} {...sum(nose)} colour={hue(SUM_HUE)} width={4} />
        </g>
      ))}
      <Arrow x={SCENE.real} dx={0} dy={SCENE.g} colour="currentColor" width={2} />
      <Arrow
        x={SCENE.real}
        dx={-inertia * Math.cos(pitch)}
        dy={inertia * Math.sin(pitch)}
        colour={hue(INERTIA_HUE)}
        width={3}
      />
      <text x={230} y={20} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(now, 1, locale)} s`}
      </text>
      {legend.map(({ key, x, colour }) => (
        <g key={key}>
          <line x1={x} y1={250} x2={x + 16} y2={250} stroke={colour} strokeWidth={3} />
          <text x={x + 21} y={254} fontSize={12} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const PLOT = { width: 340, height: 200, left: 38, right: 330, top: 34, bottom: 164 } as const;

/** A chart's frame: the numbers and names of both axes. */
function Axes({
  xs,
  ys,
  x,
  y,
  name,
}: {
  xs: readonly number[];
  ys: readonly number[];
  x: (v: number) => number;
  y: (v: number) => number;
  name: string;
}) {
  const locale = useLocale();
  return (
    <g fontSize={10} className="fill-current">
      {ys.map((v) => (
        <g key={v}>
          <line
            x1={PLOT.left}
            y1={y(v)}
            x2={PLOT.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 0.6 : 0.2}
          />
          <text x={PLOT.left - 9} y={y(v) + 3} textAnchor="end">
            {`${written(v, 0, locale)}°`}
          </text>
        </g>
      ))}
      {xs.map((v) => (
        <text key={v} x={x(v)} y={PLOT.bottom + 14} textAnchor="middle">
          {written(v, 0, locale)}
        </text>
      ))}
      <text x={PLOT.right} y={PLOT.bottom + 29} textAnchor="end">
        {name}
      </text>
    </g>
  );
}

/** The lines' names over a chart, each with a piece of its line. */
function Names({ lines }: { lines: readonly { text: string; x: number; colour: string; dash?: string }[] }) {
  return (
    <g fontSize={10} className="fill-current">
      {lines.map(({ text, x, colour, dash }) => (
        <g key={text}>
          <line x1={x} y1={14} x2={x + 18} y2={14} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
          <text x={x + 22} y={17}>
            {text}
          </text>
        </g>
      ))}
    </g>
  );
}

const ticks = (low: number, high: number, step: number) =>
  Array.from(
    { length: Math.floor(high / step) - Math.ceil(low / step) + 1 },
    (_, i) => (Math.ceil(low / step) + i) * step,
  );

/** The nose over the time: as it stands, where the pull points, and as it feels. */
export function FeltChart({ flight, shown, t: now }: { flight: Flight; shown: FalseclimbFigures; t: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.falseclimb.chart.${key}`);
  const end = flight.push_s + AFTER_S;
  const [real, pull] = [flight.pitch_deg, shown.vector_deg];
  // At least ten degrees, or a steady flight would fill the chart with nothing.
  const low = Math.min(0, real, pull) - 2;
  const high = Math.max(low + 12, Math.max(0, real, pull) + 2);
  const x = (s: number) => PLOT.left + (s / end) * (PLOT.right - PLOT.left);
  const y = (deg: number) => PLOT.bottom - ((deg - low) / (high - low)) * (PLOT.bottom - PLOT.top);
  const felt = (s: number) => real + leanAtDeg(flight, s);
  const curve = Array.from({ length: 121 }, (_, i): [number, number] => [x((i / 120) * end), y(felt((i / 120) * end))]);
  const step = high - low > 45 ? 20 : high - low > 22 ? 10 : 5;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.falseclimb.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes xs={ticks(0, end, end > 24 ? 10 : 5)} ys={ticks(low, high, step)} x={x} y={y} name={w("axis_time")} />
      <polyline
        points={points([
          [x(0), y(pull)],
          [x(flight.push_s), y(pull)],
          [x(flight.push_s), y(real)],
          [x(end), y(real)],
        ])}
        fill="none"
        stroke={hue(SUM_HUE)}
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      <line x1={x(0)} y1={y(real)} x2={x(end)} y2={y(real)} stroke="currentColor" strokeWidth={2} />
      <polyline points={points(curve)} fill="none" stroke={hue(FELT_HUE)} strokeWidth={3} />
      <circle cx={x(Math.min(now, end))} cy={y(felt(now))} r={4.5} fill={hue(FELT_HUE)} />
      <Names
        lines={[
          { text: w("real"), x: 8, colour: "currentColor" },
          { text: w("pull"), x: 106, colour: hue(SUM_HUE), dash: "6 3" },
          { text: w("felt"), x: 230, colour: hue(FELT_HUE) },
        ]}
      />
    </svg>
  );
}

/** How far the nose is drawn either way, degrees, and the dive among the three marked flights. */
const NOSE_DEG = 30;
const DIVE_DEG = -10;

/**
 * The page's push along the cabin with the nose anywhere: as it stands and as it feels in the end. Marked are the dive,
 * level flight and the steady climb, where the two lines cross.
 */
export function PushChart({ shown }: { shown: FalseclimbFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.falseclimb.chart.${key}`);
  const push = shown.surplus_ms2;
  const x = (deg: number) => PLOT.left + ((deg + NOSE_DEG) / (2 * NOSE_DEG)) * (PLOT.right - PLOT.left);
  const y = (deg: number) => PLOT.bottom - ((deg + NOSE_DEG) / (2 * NOSE_DEG)) * (PLOT.bottom - PLOT.top);
  const curve = Array.from({ length: 2 * NOSE_DEG + 1 }, (_, i): [number, number] => [
    x(i - NOSE_DEG),
    y(vectorDeg(push, i - NOSE_DEG)),
  ]);
  const climb = shown.climb_deg ?? 0;
  // The climb's name stands under the crossing, off the rising line; the level flight's a line higher than the dive's.
  const marks = [
    { key: "dive", nose: DIVE_DEG, dx: 0, dy: -9, anchor: "middle" },
    { key: "level", nose: 0, dx: 0, dy: -22, anchor: "middle" },
    { key: "climb", nose: climb, dx: 6, dy: 15, anchor: "start" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.falseclimb.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes xs={ticks(-30, 30, 10)} ys={ticks(-30, 30, 10)} x={x} y={y} name={w("axis_nose")} />
      <line x1={x(-30)} y1={y(-30)} x2={x(30)} y2={y(30)} stroke="currentColor" strokeWidth={2} />
      <polyline points={points(curve)} fill="none" stroke={hue(FELT_HUE)} strokeWidth={3} />
      {marks.map(({ key, nose, dx, dy, anchor }) => (
        <g key={key}>
          <circle cx={x(nose)} cy={y(vectorDeg(push, nose))} r={4.5} fill={hue(FELT_HUE)} />
          <text
            x={x(nose) + dx}
            y={y(vectorDeg(push, nose)) + dy}
            fontSize={10}
            textAnchor={anchor}
            className="fill-current"
          >
            {w(key)}
          </text>
        </g>
      ))}
      <Names
        lines={[
          { text: w("real"), x: 8, colour: "currentColor" },
          { text: w("settled"), x: 140, colour: hue(FELT_HUE) },
        ]}
      />
    </svg>
  );
}

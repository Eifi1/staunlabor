/**
 * The drawings of the diabolo on its string: `SceneView`, `TopView`, `RateChart`.
 *
 * The page (`diabolo-page.tsx`) holds the state and the play, `diabolo-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/diabolo.ts`).
 */

import type { SVGProps } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, RUN_M, SPOOLS, SPREAD_DEG, type Motion, type Play, type Size } from "./simulate/diabolo";
import { STAGE, VIEW_FRAME } from "./stage";

const NEAR_HUE = 1;
const FAR_HUE = 2;
const YOU_HUE = 3;

const RAD = Math.PI / 180;

/** A place or a direction: to the player's right, away from him at the start, up. */
type Vec = readonly [number, number, number];
const add = (a: Vec, b: Vec, by = 1): Vec => [a[0] + by * b[0], a[1] + by * b[1], a[2] + by * b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The scene: its size, where the spool's middle stands, how many units a metre has, and from where it is seen. */
const SCENE = { width: 360, height: 310, cx: 180, cy: 202, scale: 850, side: 35 * RAD, above: 18 * RAD };
const RIGHT: Vec = [Math.cos(SCENE.side), Math.sin(SCENE.side), 0];
const UP: Vec = [
  -Math.sin(SCENE.side) * Math.sin(SCENE.above),
  Math.cos(SCENE.side) * Math.sin(SCENE.above),
  Math.cos(SCENE.above),
];
const TO_VIEWER: Vec = [
  Math.sin(SCENE.side) * Math.cos(SCENE.above),
  -Math.cos(SCENE.side) * Math.cos(SCENE.above),
  Math.sin(SCENE.above),
];
/** The strings are drawn this long, m, and the sticks this long; both shorter than they are. */
const STRING_M = 0.19;
const STICK_M = 0.1;
/** The axle's line goes this far beyond the cups, m. */
const BEYOND_M = 0.06;
/** The rim from this many points, and the painted stripes on each cup. */
const RIM = 40;
const STRIPES = 3;

const place = (v: Vec) => ({ x: SCENE.cx + SCENE.scale * dot(v, RIGHT), y: SCENE.cy - SCENE.scale * dot(v, UP) });
const points = (list: readonly { x: number; y: number }[]) =>
  list.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The spool's own directions: `near` along the axle to the player's end, `side` across it and level, `top` square to both. */
function frameOf({ tilt, turn }: { tilt: number; turn: number }): { near: Vec; side: Vec; top: Vec } {
  const [st, ct, sp, cp] = [Math.sin(tilt), Math.cos(tilt), Math.sin(turn), Math.cos(turn)];
  return { near: [-sp * ct, -cp * ct, st], side: [cp, -sp, 0], top: [sp * st, cp * st, ct] };
}
type Frame = ReturnType<typeof frameOf>;

function Line({ from, to, ...rest }: { from: Vec; to: Vec } & Omit<SVGProps<SVGLineElement>, "from" | "to">) {
  const [a, b] = [place(from), place(to)];
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeLinecap="round" {...rest} />;
}

/** One cup, a cone from the middle to its rim: from outside or, if it opens towards the viewer, with its inside. */
function Cup({
  size,
  frame,
  end,
  phase,
  colour,
}: {
  size: Size;
  frame: Frame;
  end: 1 | -1;
  phase: number;
  colour: string;
}) {
  const [radius, half] = SPOOLS[size].map((v) => v / 2);
  const out: Vec = add([0, 0, 0], frame.near, end);
  const radial = (angle: number): Vec => add(add([0, 0, 0], frame.side, Math.cos(angle)), frame.top, Math.sin(angle));
  const rimAt = (angle: number) => add(add([0, 0, 0], out, half), radial(angle), radius);
  const rim = Array.from({ length: RIM }, (_, i) => place(rimAt((2 * Math.PI * i) / RIM)));
  const [apex, middle] = [place([0, 0, 0]), place(add([0, 0, 0], out, half))];
  // The rim's two points farthest to either side as seen from the cone's point: the outline runs through them.
  const away = ({ x, y }: { x: number; y: number }) => {
    const [mx, my, px, py] = [middle.x - apex.x, middle.y - apex.y, x - apex.x, y - apex.y];
    return Math.atan2(mx * py - my * px, mx * px + my * py);
  };
  const sorted = [...rim].sort((a, b) => away(a) - away(b));
  const open = dot(out, TO_VIEWER) > 0;
  // A stripe shows on the wall's outside where that faces the viewer, and in an open cup on the inside opposite.
  const stripes = Array.from({ length: STRIPES }, (_, i) => phase + (2 * Math.PI * i) / STRIPES).filter((angle) => {
    const outside = dot(add(add([0, 0, 0], radial(angle), half), out, -radius), TO_VIEWER) > 0;
    return outside !== open;
  });
  const wall = <polygon points={points([apex, sorted[0], sorted[RIM - 1]])} fill={colour} />;
  return (
    <g strokeLinejoin="round">
      {open && wall}
      <polygon points={points(rim)} fill={colour} stroke="currentColor" strokeWidth={1.5} />
      {open ? <polygon points={points(rim)} fill="var(--bg-surface-2)" fillOpacity={0.45} /> : wall}
      {stripes.map((angle) => (
        <Line
          key={angle}
          from={add([0, 0, 0], rimAt(angle), 0.25)}
          to={rimAt(angle)}
          stroke="var(--bg-surface-2)"
          strokeWidth={5}
        />
      ))}
    </g>
  );
}

/** The two halves of the string from under the axle to the sticks, and the sticks in the player's hands. */
function Strings({ motion }: { motion: Motion }) {
  // The player stays square behind the spool: his right and his back turn with it, level.
  const { near, side } = frameOf({ tilt: 0, turn: motion.turn });
  const lean = Math.sin(SPREAD_DEG * RAD);
  const foot = add([0, 0, 0], near, motion.off_m);
  return (
    <g>
      {([1, -1] as const).map((hand) => {
        // The spool hangs half-way between the two hands: each is half the difference before or behind it.
        const back = (hand * STRING_M * motion.back_m) / (2 * RUN_M);
        const tip = add(
          add(add(foot, side, hand * lean * STRING_M), near, back),
          [0, 0, 1],
          STRING_M * Math.cos(SPREAD_DEG * RAD),
        );
        return (
          <g key={hand}>
            <Line from={foot} to={tip} strokeWidth={1.8} />
            <Line from={tip} to={add(add(tip, near, STICK_M), [0, 0, -1], STICK_M / 4)} strokeWidth={5} />
          </g>
        );
      })}
    </g>
  );
}

/** A coloured mark and what it stands for. */
function Key({ x, y, colour, children }: { x: number; y: number; colour: string; children: string }) {
  return (
    <g>
      <circle cx={x} cy={y - 4.5} r={5} fill={colour} stroke="currentColor" />
      <text x={x + 11} y={y} fontSize={13} className="fill-current">
        {children}
      </text>
    </g>
  );
}

/**
 * The spool on the string from behind the player and to his right, to scale but for the shortened string and sticks: the near cup in
 * its colour, the axle's line, and dashed the level line it is measured by.
 */
export function SceneView({ play, motion, phase }: { play: Play; motion: Motion; phase: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const frame = frameOf(motion);
  const long = SPOOLS[play.size][1] / 2 + BEYOND_M;
  const nearFirst = dot(frame.near, TO_VIEWER) < 0;
  // The end that points at the viewer: there the axle's line and the level one stand over the open cup.
  const seen = nearFirst ? -long : long;
  const level = frameOf({ tilt: 0, turn: motion.turn }).near;
  const near = <Cup size={play.size} frame={frame} end={1} phase={phase} colour={hue(NEAR_HUE)} />;
  const far = <Cup size={play.size} frame={frame} end={-1} phase={phase} colour={hue(FAR_HUE)} />;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.diabolo.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key x={14} y={20} colour={hue(NEAR_HUE)}>
        {t("experiments.diabolo.scene.near")}
      </Key>
      <Line from={[0, 0, 0]} to={add([0, 0, 0], frame.near, -seen)} strokeWidth={3} />
      {/* What is farther from the viewer first; the string runs between the cups. */}
      {nearFirst ? near : far}
      <Strings motion={motion} />
      {nearFirst ? far : near}
      <Line from={[0, 0, 0]} to={add([0, 0, 0], level, seen)} strokeWidth={1.8} strokeDasharray="5 5" />
      <Line from={[0, 0, 0]} to={add([0, 0, 0], frame.near, seen)} strokeWidth={3} />
    </svg>
  );
}

/** The view from above: its size, its middle, how many units a metre has, and how many times too far off the middle the string is. */
const TOP = { width: 360, height: 230, cx: 180, cy: 115, scale: 700, wider: 5, string: 60, you: 98 };

/**
 * The same moment from straight above: how far the spool has swung round from where it began (dashed), the string across it, at its true
 * slant and five times as far off the middle as it is, and the player, who has walked round behind it.
 */
export function TopView({ play, motion }: { play: Play; motion: Motion }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [radius, half] = SPOOLS[play.size].map((v) => (v / 2) * TOP.scale);
  const long = half * Math.cos(motion.tilt);
  // Up the drawing is away from the player at the start.
  const slope = motion.back_m / (2 * RUN_M) / Math.sin(SPREAD_DEG * RAD);
  const off = motion.off_m * TOP.scale * TOP.wider;
  return (
    <svg
      viewBox={`0 0 ${TOP.width} ${TOP.height}`}
      role="img"
      aria-label={t("experiments.diabolo.view_top")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key x={14} y={20} colour={hue(YOU_HUE)}>
        {t("experiments.diabolo.top.you")}
      </Key>
      <line
        x1={TOP.cx}
        y1={TOP.cy - TOP.you}
        x2={TOP.cx}
        y2={TOP.cy + TOP.you}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      {/* To the player's left is clockwise from above, as SVG turns. */}
      <g transform={`translate(${TOP.cx} ${TOP.cy}) rotate(${(motion.turn / RAD).toFixed(2)})`} strokeLinejoin="round">
        <polygon
          points={`0,0 ${-radius},${-long} ${radius},${-long}`}
          fill={hue(FAR_HUE)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <polygon
          points={`0,0 ${-radius},${long} ${radius},${long}`}
          fill={hue(NEAR_HUE)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <line
          x1={-TOP.string}
          y1={off - slope * TOP.string}
          x2={TOP.string}
          y2={off + slope * TOP.string}
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={0} cy={TOP.you} r={8} fill={hue(YOU_HUE)} stroke="currentColor" />
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 210, left: 36, right: 348, top: 28, base: 174, most: 40, fastest: 3000 };
const CHART_SIZES: readonly (readonly [Size, string | undefined])[] = [
  ["small", "2 4"],
  ["middle", "8 4"],
  ["big", undefined],
];
const SPIN_MARKS = [400, 1000, 2000, 3000];
const RATE_MARKS = [0, 10, 20, 30, 40];

/** How fast the string beside the middle swings the spool round, over the spin, for the three sizes: the faster the spin, the slower. */
export function RateChart({ play }: { play: Play }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (rpm: number) => CHART.left + (rpm / CHART.fastest) * (CHART.right - CHART.left);
  const y = (rate: number) => CHART.base - (rate / CHART.most) * (CHART.base - CHART.top);
  const spins = Array.from({ length: CHART.fastest / 20 }, (_, i) => 20 * (i + 1));
  const course = (size: Size) =>
    spins
      .map((spin_rpm) => ({ spin_rpm, rate: figures({ ...play, size, spin_rpm }).turn_deg_s }))
      .flatMap(({ spin_rpm, rate }) => (rate !== null && rate <= CHART.most ? [{ x: x(spin_rpm), y: y(rate) }] : []));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.diabolo.view_rate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={16} fontSize={12} className="fill-current">
        {t("experiments.diabolo.chart.rate")}
      </text>
      {RATE_MARKS.map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v ? 0.2 : 1}
          />
          <text x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {SPIN_MARKS.map((v) => (
        <text
          key={v}
          x={Math.min(x(v), CHART.right - 12)}
          y={CHART.base + 15}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.diabolo.chart.spin")}
      </text>
      {CHART_SIZES.map(([size, dashes], i) => (
        <g key={size}>
          <polyline
            points={points(course(size))}
            fill="none"
            stroke={hue(NEAR_HUE)}
            strokeWidth={2.5}
            strokeDasharray={dashes}
          />
          <line
            x1={190}
            y1={44 + 18 * i}
            x2={222}
            y2={44 + 18 * i}
            stroke={hue(NEAR_HUE)}
            strokeWidth={2.5}
            strokeDasharray={dashes}
          />
          <text
            x={228}
            y={48 + 18 * i}
            fontSize={12}
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={4}
            paintOrder="stroke"
          >
            {t(`experiments.diabolo.play.sizes.${size}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

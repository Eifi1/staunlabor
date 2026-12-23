/**
 * The drawings of how soap carries grease into water: `SceneView` (a piece of
 * water forty millionths of a millimetre wide, true to scale), `SplitView` (the
 * soap that swims alone and the soap in balls, over all of it) and `TailView`
 * (the limit over the tail's length, the measured ones as dots).
 *
 * Apart from `soap-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `soap-sections.tsx` the
 * text below it. How many molecules and balls are drawn is the port's
 * (`simulate/soap.ts`); where they swim, and how many sit on the drop of grease,
 * is this file's.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HELD, MEASURED, OTHERS, WINDOW_NM, figures, limitMmol, type Bath, type SoapFigures } from "./simulate/soap";
import { STAGE, VIEW_FRAME } from "./stage";

const HEAD_HUE = 0;
const BALL_HUE = 2;
const GREASE = "#f2b134";
const GREASE_EDGE = "#a8720c";

/** The scene: so many units to the nanometre, so the width is the engine's window. */
const PX = 16;
const SCENE = { width: WINDOW_NM[0] * PX, height: WINDOW_NM[1] * PX };
/** A head's radius, a stretched tail's length: Tanford's, as the engine's. */
const HEAD = 3.6;
const tailPx = (tail: number) => (0.28 + (tail - 1) * 0.1265) * PX;
/** The drop of grease, cut off by the picture's edge. */
const DROP = { x: -22, y: SCENE.height / 2, r: 92 };
const ON_DROP = 11;
/** Where balls stand, in the order they appear. */
const BALLS: readonly (readonly [number, number])[] = [
  [388, 188],
  [212, 82],
  [562, 306],
  [226, 318],
  [540, 78],
  [396, 332],
  [292, 196],
  [386, 58],
  [586, 192],
  [150, 236],
  [482, 246],
];

const frac = (x: number) => x - Math.floor(x);
/** Where the single molecules swim, but for the drop, the balls and the scale: evenly strewn points (the plastic number's), each with a turn of its own. */
const PLACES = Array.from({ length: 520 }, (_, i) => ({
  x: 24 + frac(0.5 + 0.7548776662466927 * (i + 1)) * (SCENE.width - 48),
  y: 18 + frac(0.5 + 0.5698402909980532 * (i + 1)) * (SCENE.height - 36),
  turn: (i * 137.508) % 360,
}));

/** A tail of so many carbons from a head at the origin, to the right, as a zigzag. */
function zigzag(carbons: number, length: number, from = 0): string {
  const step = (length - from) / carbons;
  const points = Array.from({ length: carbons + 1 }, (_, i) => `${(from + i * step).toFixed(1)},${i % 2 ? 1.5 : -1.5}`);
  return `M${points.join(" L")}`;
}

/** One molecule: its head at a point, its tail pointing along `turn` (degrees). */
function Molecule({ x, y, turn, tail, hue }: { x: number; y: number; turn: number; tail: number; hue: string }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})`} data-testid="molecule">
      <path d={zigzag(tail, HEAD + tailPx(tail), HEAD)} fill="none" stroke="currentColor" strokeWidth={1.4} />
      <circle r={HEAD} fill={hue} />
    </g>
  );
}

/** The grease in a ball: two chains of sixteen carbons, bent to lie in it. */
function Held({ reach }: { reach: number }) {
  const w = reach * 0.62;
  return (
    <g fill="none" stroke={GREASE} strokeWidth={5} strokeLinecap="round">
      {Array.from({ length: HELD }, (_, i) => {
        const y = (i - (HELD - 1) / 2) * reach * 0.5;
        return <path key={i} d={`M${-w},${y} Q${-w / 2},${y - 7} 0,${y} T${w},${y}`} />;
      })}
    </g>
  );
}

/** A ball cut through its middle: heads outside, tails in, two molecules of grease among them. */
function Ball({
  x,
  y,
  tail,
  count,
  hue,
  halo,
}: {
  x: number;
  y: number;
  tail: number;
  count: number;
  hue: string;
  halo: string;
}) {
  const reach = tailPx(tail);
  // As many as stand round the middle of a ball of `count`, each with the same room.
  const round = Math.round(Math.sqrt(Math.PI * count));
  return (
    <g transform={`translate(${x} ${y})`} data-testid="ball">
      <circle r={reach + 2 * HEAD} fill={halo} fillOpacity={0.24} />
      {Array.from({ length: round }, (_, i) => (
        <g key={i} transform={`rotate(${((360 * i) / round).toFixed(1)}) translate(${(reach + HEAD).toFixed(1)} 0)`}>
          <path
            d={zigzag(tail, -reach * 0.86, -HEAD)}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.7}
            strokeWidth={1.2}
          />
          <circle r={HEAD} fill={hue} />
        </g>
      ))}
      <Held reach={reach} />
    </g>
  );
}

/** The edge of a drop of grease, and the soap on it: tails in the grease, heads in the water. */
function Drop({ filled, tail, hue }: { filled: number; tail: number; hue: string }) {
  const { t } = useTranslation();
  const { x, y, r } = DROP;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={GREASE} fillOpacity={0.85} stroke={GREASE_EDGE} />
      {Array.from({ length: filled }, (_, i) => {
        // From the middle outwards, one above, one below.
        const step = i % 2 ? (i + 1) / 2 : -i / 2;
        const turn = step * 13;
        const a = (turn * Math.PI) / 180;
        return (
          <Molecule
            key={i}
            x={x + (r + HEAD) * Math.cos(a)}
            y={y + (r + HEAD) * Math.sin(a)}
            turn={180 + turn}
            tail={tail}
            hue={hue}
          />
        );
      })}
      <text
        x={8}
        y={y + 5}
        fontSize={18}
        fontWeight={600}
        fill="#3d2a04"
        stroke={GREASE}
        strokeWidth={4}
        paintOrder="stroke"
      >
        {t("experiments.soap.scene.grease")}
      </text>
    </g>
  );
}

/**
 * The piece of water: 40 by 24 nanometres of it, 8 deep, with as many single
 * molecules and balls as are in it on average, each to scale; at its left edge a
 * drop of grease, on which soap sits as far as there is any (the drawing's own
 * count, not the model's).
 */
export function SceneView({ bath, shown }: { bath: Bath; shown: SoapFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const head = hue(HEAD_HUE);
  const balls = BALLS.slice(0, Math.round(shown.seen_balls));
  const clear = tailPx(bath.tail) + 2 * HEAD + 26;
  const free = PLACES.filter(
    ({ x, y }) =>
      Math.hypot(x - DROP.x, y - DROP.y) > DROP.r + 30 &&
      !(x > SCENE.width - 130 && y > SCENE.height - 60) &&
      balls.every(([bx, by]) => Math.hypot(x - bx, y - by) > clear),
  );
  const filled = Math.round(ON_DROP * Math.min(1, shown.singles_mmol / shown.limit_mmol));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.soap.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} fill="#3b82f6" fillOpacity={0.09} />
      {free.slice(0, Math.round(shown.seen_singles)).map(({ x, y, turn }) => (
        <Molecule key={x} x={x} y={y} turn={turn} tail={bath.tail} hue={head} />
      ))}
      {balls.map(([x, y]) => (
        <Ball key={`${x},${y}`} x={x} y={y} tail={bath.tail} count={shown.ball} hue={head} halo={hue(BALL_HUE)} />
      ))}
      <Drop filled={filled} tail={bath.tail} hue={head} />
      <g transform={`translate(${SCENE.width - 14} ${SCENE.height - 12})`} className="fill-current">
        <line x1={-5 * PX} y1={0} x2={0} y2={0} stroke="currentColor" strokeWidth={2.5} />
        <text x={-2.5 * PX} y={-8} fontSize={18} textAnchor="middle">
          {`${formatNumber(5, 0, locale)} nm`}
        </text>
      </g>
    </svg>
  );
}

/** A chart's box in its own units. */
const CHART = { width: 360, height: 232, left: 40, right: 346, top: 30, foot: 188 };

/** The two axes, their ticks and their names. */
function Frame({
  xs,
  ys,
  names,
}: {
  xs: readonly { at: number; label: string }[];
  ys: readonly { at: number; label: string }[];
  names: { x: string; y: ReactNode };
}) {
  const { left, right, top, foot } = CHART;
  return (
    <g className="fill-current" fontSize={9.5}>
      {ys.map(({ at, label }) => (
        <g key={label}>
          <line x1={left} y1={at} x2={right} y2={at} stroke="currentColor" strokeOpacity={0.14} />
          <text x={left - 5} y={at + 3} textAnchor="end">
            {label}
          </text>
        </g>
      ))}
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {xs.map(({ at, label }) => (
        <text key={label} x={at} y={foot + 14} textAnchor="middle">
          {label}
        </text>
      ))}
      <text x={right} y={foot + 32} fontSize={10} textAnchor="end">
        {names.x}
      </text>
      <text x={left - 28} y={top - 14} fontSize={10}>
        {names.y}
      </text>
    </g>
  );
}

/**
 * All the soap from left to right, and where it is: the single molecules, level
 * from the limit on, and the ones in balls, which take the rest. The dots are
 * the reader's bath.
 */
export function SplitView({ bath, shown, most }: { bath: Bath; shown: SoapFigures; most: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = CHART;
  const s = (key: string) => t(`experiments.soap.split.${key}`);
  const xOf = (c: number) => left + (c / most) * (right - left);
  const yOf = (c: number) => foot - (c / most) * (foot - top);
  const stops = Array.from({ length: 111 }, (_, i) => figures({ tail: bath.tail, total_mmol: (i / 110) * most }));
  const line = (of: (f: SoapFigures) => number) =>
    stops.map((f, i) => `${xOf((i / 110) * most).toFixed(1)},${yOf(of(f)).toFixed(1)}`).join(" ");
  const ticks = [0, 25, 50, 75, 100].map((c) => ({ c, label: formatNumber(c, 0, locale) }));
  const limit = xOf(shown.limit_mmol);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.soap.view_split")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame
        xs={ticks.map(({ c, label }) => ({ at: xOf(c), label }))}
        ys={ticks.map(({ c, label }) => ({ at: yOf(c), label }))}
        names={{
          x: s("axis"),
          y: (
            <>
              <tspan fill={hue(HEAD_HUE)} fontWeight={600}>
                {s("singles")}
              </tspan>
              <tspan dx={14} fill={hue(BALL_HUE)} fontWeight={600}>
                {s("balls")}
              </tspan>
              <tspan dx={14}>mmol/L</tspan>
            </>
          ),
        }}
      />
      <line x1={limit} y1={top} x2={limit} y2={foot} stroke="currentColor" strokeDasharray="3 4" />
      <text x={limit + 5} y={top + 9} fontSize={10} className="fill-current">
        {s("limit")}
      </text>
      <polyline points={line((f) => f.in_balls_mmol)} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.4} />
      <polyline points={line((f) => f.singles_mmol)} fill="none" stroke={hue(HEAD_HUE)} strokeWidth={2.4} />
      <circle cx={xOf(bath.total_mmol)} cy={yOf(shown.in_balls_mmol)} r={4.5} fill={hue(BALL_HUE)} />
      <circle cx={xOf(bath.total_mmol)} cy={yOf(shown.singles_mmol)} r={4.5} fill={hue(HEAD_HUE)} />
    </svg>
  );
}

/** The limits' axis, mmol/L, by powers of ten; the tails', carbons. */
const LOG = { low: 0, high: 2.4 };
const CARBONS = { low: 7.5, high: 14.5 };

/** The limit over the tail's length: the page's line, full dots for the three it is laid through, rings for the others. */
export function TailView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = CHART;
  const s = (key: string) => t(`experiments.soap.tail.${key}`);
  const xOf = (n: number) => left + ((n - CARBONS.low) / (CARBONS.high - CARBONS.low)) * (right - left);
  const yOf = (c: number) => foot - ((Math.log10(c) - LOG.low) / (LOG.high - LOG.low)) * (foot - top);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const dots = [...MEASURED, ...OTHERS].map(([tail, limit], i) => ({ tail, limit, laid: i < MEASURED.length }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.soap.view_tail")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame
        xs={[8, 9, 10, 11, 12, 13, 14].map((tail) => ({ at: xOf(tail), label: n(tail, 0) }))}
        ys={[1, 10, 100].map((c) => ({ at: yOf(c), label: n(c, 0) }))}
        names={{ x: s("axis"), y: s("limit") }}
      />
      <line
        x1={xOf(CARBONS.low)}
        y1={yOf(limitMmol(CARBONS.low))}
        x2={xOf(CARBONS.high)}
        y2={yOf(limitMmol(CARBONS.high))}
        stroke={hue(HEAD_HUE)}
        strokeWidth={2}
      />
      {dots.map(({ tail, limit, laid }) => (
        <g key={tail}>
          <circle
            cx={xOf(tail)}
            cy={yOf(limit)}
            r={4.5}
            fill={laid ? hue(HEAD_HUE) : "transparent"}
            stroke={hue(HEAD_HUE)}
            strokeWidth={2}
          />
          <text x={xOf(tail) + 6} y={yOf(limit) - 7} fontSize={10} className="fill-current">
            {n(limit, limit < 10 ? 2 : limit < 100 ? 1 : 0)}
          </text>
        </g>
      ))}
    </svg>
  );
}

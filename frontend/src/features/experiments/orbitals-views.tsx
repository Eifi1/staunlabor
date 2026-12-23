/**
 * The drawings of the page about hydrogen's electron: `CloudView` (the looks as dots),
 * `DistanceChart` (how far from the nucleus they lie, against the theory) and `TrickView`
 * (why the electron is most often found where the cloud is not densest).
 *
 * Apart from `orbitals-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `orbitals-sections.tsx` the text
 * below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/orbitals.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bars, BOHR_PM, density, distanceChance, HALF_BOHR, type State } from "./simulate/orbitals";
import { STAGE, VIEW_FRAME } from "./stage";

const CHANCE_HUE = 2;
const COUNT_HUE = 4;
const BOHR_HUE = 1;

/** The picture in the canvas's pixels, dark in both themes. */
const SKY = { width: 1120, height: 640, ground: "#0b1120", dot: "#dbeafe", latest: "#fbbf24" };
const MARKS = { nucleus: "#f87171", circle: "#f87171", scale: "#e2e8f0", font: 34 };
/** How big and how opaque a dot is, by how many there are: few must be seen one by one,
 *  many must not run into a white field. */
const DOTS = [
  { upTo: 30, size: 14, alpha: 1 },
  { upTo: 700, size: 8, alpha: 0.9 },
  { upTo: 3000, size: 5.5, alpha: 0.7 },
  { upTo: Infinity, size: 4.2, alpha: 0.55 },
];
/** The slice reaches so far to each side of its middle, as a share of half the picture's height. */
const SLICE = 0.06;
/** The lengths the scale bar may have, pm, and the most it may take of the canvas. */
const SCALES = { lengths: [1000, 500, 200, 100], most: 190 };
/** The bars of the distances. */
export const BARS = 40;

/** The looks, `x`, `y` and `z` in turn, in the batches they came in. */
export type Batches = readonly Float64Array[];

/** Half the picture's height, pm. */
export const halfPm = (n: number) => HALF_BOHR[n - 1] * BOHR_PM;

const inSlice = (y: number, half: number) => Math.abs(y) < SLICE * half;

/** How many of the looks lie in the slice. */
export function countSliced(batches: Batches, n: number): number {
  const half = halfPm(n);
  return batches.reduce((sum, dots) => {
    let here = 0;
    for (let i = 1; i < dots.length; i += 3) if (inSlice(dots[i], half)) here += 1;
    return sum + here;
  }, 0);
}

/** Bohr's circle, the nucleus and the scale bar over the dots. */
function paintMarks(ctx: CanvasRenderingContext2D, n: number, perPm: number, scaleText: (pm: number) => string): void {
  const [cx, cy] = [SKY.width / 2, SKY.height / 2];
  ctx.globalAlpha = 1;
  ctx.strokeStyle = MARKS.circle;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, n * n * BOHR_PM * perPm, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = MARKS.nucleus;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, 2 * Math.PI);
  ctx.fill();
  const length = SCALES.lengths.find((pm) => pm * perPm <= SCALES.most) ?? 100;
  const [x, y] = [34, SKY.height - 34];
  ctx.fillStyle = MARKS.scale;
  ctx.fillRect(x, y, length * perPm, 5);
  ctx.font = `${MARKS.font}px system-ui, sans-serif`;
  ctx.fillText(scaleText(length), x, y - 14);
}

/**
 * The cloud: every look a dot, seen from the side (`tilt` 0°, the axis upright) to from
 * above (90°), or only those in a thin slice through the nucleus and the axis. The newest
 * look is yellow while they are few. All is painted anew each time: the marks lie over the
 * dots, and ten thousand of them take a phone a few milliseconds.
 */
export function CloudView({
  state,
  batches,
  tilt,
  slice,
}: {
  state: State;
  batches: Batches;
  tilt: number;
  slice: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const half = halfPm(state.n);
    const perPm = SKY.height / 2 / half;
    const angle = slice ? 0 : (tilt * Math.PI) / 180;
    const [up, away] = [Math.cos(angle), Math.sin(angle)];
    const many = slice ? countSliced(batches, state.n) : batches.reduce((sum, dots) => sum + dots.length / 3, 0);
    const { size, alpha } = DOTS.find(({ upTo }) => many <= upTo)!;
    const dot = (dots: Float64Array, i: number, wide: number) => {
      if (slice && !inSlice(dots[i + 1], half)) return;
      const x = SKY.width / 2 + dots[i] * perPm;
      const y = SKY.height / 2 - (dots[i + 2] * up + dots[i + 1] * away) * perPm;
      ctx.fillRect(x - wide / 2, y - wide / 2, wide, wide);
    };
    ctx.globalAlpha = 1;
    ctx.fillStyle = SKY.ground;
    ctx.fillRect(0, 0, SKY.width, SKY.height);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = SKY.dot;
    for (const dots of batches) for (let i = 0; i < dots.length; i += 3) dot(dots, i, size);
    const last = batches[batches.length - 1];
    if (last && many <= DOTS[0].upTo) {
      ctx.fillStyle = SKY.latest;
      dot(last, last.length - 3, 1.4 * size);
    }
    paintMarks(ctx, state.n, perPm, (pm) => `${formatNumber(pm, 0, locale)} pm`);
  }, [batches, state, tilt, slice, locale]);
  return (
    <canvas
      ref={canvas}
      width={SKY.width}
      height={SKY.height}
      role="img"
      aria-label={t("experiments.orbitals.view_cloud")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

/** The chart's frame in its own units. */
const CHART = { width: 560, height: 200, top: 12, base: 166 };
/** The distances named under the chart, pm, by the step. */
const TICKS = [
  [0, 100, 200],
  [0, 200, 400, 600],
  [0, 500, 1000],
  [0, 500, 1000, 1500, 2000],
];

/**
 * The looks counted by their distance from the nucleus, as shares of all, and the line the
 * theory gives for the same bars; the dashed upright is Bohr's circle.
 */
export function DistanceChart({ state, hits, count }: { state: State; hits: readonly number[]; count: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const expected = useMemo(() => bars(state, BARS), [state]);
  const { width, height, top, base } = CHART;
  const shares = hits.map((n) => (count === 0 ? 0 : n / count));
  const most = 1.06 * Math.max(...expected, ...shares);
  const bar = width / BARS;
  const y = (share: number) => base - (share / most) * (base - top);
  const at = (pm: number) => (pm / halfPm(state.n)) * width;
  const line = expected.map((share, b) => `${((b + 0.5) * bar).toFixed(1)},${y(share).toFixed(1)}`).join(" ");
  const bohr = at(state.n * state.n * BOHR_PM);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.orbitals.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={shares.map((s, b) => (s > 0 ? `M${b * bar},${base}V${y(s).toFixed(1)}h${bar}V${base}Z` : "")).join("")}
        fill={hue(COUNT_HUE)}
        fillOpacity={0.6}
      />
      <polyline points={line} fill="none" stroke={hue(CHANCE_HUE)} strokeWidth={2.4} />
      <line x1={bohr} y1={top - 4} x2={bohr} y2={base} stroke={hue(BOHR_HUE)} strokeWidth={2} strokeDasharray="6 5" />
      <line x1={0} y1={base} x2={width} y2={base} stroke="currentColor" />
      {TICKS[state.n - 1].map((pm) => (
        <g key={pm}>
          <line x1={at(pm)} y1={base} x2={at(pm)} y2={base + 5} stroke="currentColor" />
          <text
            x={pm === 0 ? 4 : at(pm)}
            y={base + 21}
            fontSize={14}
            textAnchor={pm === 0 ? "start" : "middle"}
            className="fill-current"
          >
            {`${formatNumber(pm, 0, locale)} pm`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's frame: three named lines above, the curves below, up to so many Bohr radii. */
const TRICK = { width: 380, height: 250, left: 10, right: 370, top: 74, base: 222, reach: 5, room: 2.6 };
const GROUND: State = { n: 1, l: 0, m: 0 };

/**
 * The lowest state over the distance: the chance of a small box, falling from the nucleus
 * outwards; the room in a thin shell, growing with the square of the distance (it leaves the
 * picture at the top); and the two multiplied, the chance of a distance, greatest at Bohr's radius.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, reach, room } = TRICK;
  const x = (r: number) => left + (r / reach) * (right - left);
  const curve = (value: (r: number) => number, end = reach) =>
    Array.from({ length: 81 }, (_, i) => {
      const r = (i / 80) * end;
      return `${x(r).toFixed(1)},${(base - value(r) * (base - top)).toFixed(1)}`;
    }).join(" ");
  const box = curve((r) => density(GROUND, r, 0) / density(GROUND, 0, 0));
  const shell = curve((r) => (r / room) ** 2, room);
  const both = curve((r) => distanceChance(GROUND, r) / distanceChance(GROUND, 1));
  const rows = [
    { key: "box", colour: hue(COUNT_HUE), points: box, dash: "7 4" },
    { key: "room", colour: "currentColor", points: shell, dash: "2 4" },
    { key: "both", colour: hue(CHANCE_HUE), points: both, dash: undefined },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.orbitals.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${x(0)},${base} ${both} ${x(reach)},${base}`} fill={hue(CHANCE_HUE)} fillOpacity={0.18} />
      <line x1={x(1)} y1={top} x2={x(1)} y2={base} stroke={hue(BOHR_HUE)} strokeWidth={1.5} strokeDasharray="5 4" />
      {rows.map(({ key, colour, points, dash }, row) => (
        <g key={key} stroke={colour} strokeWidth={2.4} strokeDasharray={dash}>
          <polyline points={points} fill="none" />
          <line x1={12} y1={15 + 19 * row} x2={42} y2={15 + 19 * row} />
          <text x={50} y={19 + 19 * row} fontSize={12.5} stroke="none" className="fill-current">
            {t(`experiments.orbitals.trick.${key}`)}
          </text>
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={x(0)} y={base + 17} textAnchor="start">
          0
        </text>
        <text x={x(1)} y={base + 17}>{`${formatNumber(BOHR_PM, 1, locale)} pm`}</text>
        <text x={x(200 / BOHR_PM)} y={base + 17}>{`${formatNumber(200, 0, locale)} pm`}</text>
      </g>
    </svg>
  );
}

/**
 * The drawings of the snowflake's page: `FlakeView` (the ice and the vapour about it, cell by
 * cell), `ReachChart` (how far the arms and the hollows between them reach, step by step) and
 * `CornerView` (what a plate's side is given from corner to corner).
 *
 * Apart from `snowflake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 * Every number drawn is the port's (`simulate/snowflake.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ICE, MOST_VAPOUR, ONE, OUTSIDE, PLATE, REACH, RIM, uptake } from "./simulate/snowflake";
import type { FlakeShown } from "./snowflake-run";
import { STAGE, VIEW_FRAME } from "./stage";

const ROW = Math.sqrt(3) / 2;

/** The picture in the canvas's pixels, dark in both themes as the sky it stands for: a cell's width and
 *  the middle. The flake reaches 48 cells, 384 pixels across and 333 up. */
const SCENE = { width: 800, height: 720, cell: 8 };
/** The air without vapour and with the most the slider gives, as red, green and blue. */
const DRY = [9, 24, 43];
const HUMID = [70, 140, 196];
const RIM_INK = "#050d18";
const ICE_INK = "#f3f9ff";
const FRESH_INK = "#ffb454";
/** Shades of the vapour. */
const SHADES = Array.from({ length: 25 }, (_, k) => {
  const [r, g, b] = DRY.map((dry, c) => Math.round(dry + (HUMID[c] - dry) * (k / 24)));
  return `rgb(${r} ${g} ${b})`;
});
/** Uneven air may hold half as much again as the most. */
const shadeOf = (vapour: number) => SHADES[Math.min(24, Math.round((24 * vapour) / (MOST_VAPOUR * ONE)))];

/** A hexagon's six corners about its middle, the points up and down, a hair larger than the cell so that no seam shows. */
const CORNERS = Array.from({ length: 6 }, (_, k) => {
  const angle = Math.PI * (k / 3 + 1 / 6);
  const r = (1.04 * SCENE.cell) / Math.sqrt(3);
  return [r * Math.cos(angle), r * Math.sin(angle)] as const;
});

function hexagon(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  CORNERS.forEach(([dx, dy], k) => (k ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
  ctx.closePath();
}

function paint(ctx: CanvasRenderingContext2D, { width, half, kind, vapour, fresh }: FlakeShown): void {
  const { cell } = SCENE;
  const spot = (i: number) => {
    const r = Math.floor(i / width) - half;
    const q = (i % width) - half;
    return [SCENE.width / 2 + cell * (q + r / 2), SCENE.height / 2 + cell * ROW * r] as const;
  };
  ctx.fillStyle = SHADES[0];
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  const ice: number[] = [];
  kind.forEach((k, i) => {
    if (k === ICE) ice.push(i);
    if (k === ICE || k === OUTSIDE) return;
    const [x, y] = spot(i);
    if (x < -cell || x > SCENE.width + cell || y < -cell || y > SCENE.height + cell) return;
    ctx.fillStyle = k === RIM ? RIM_INK : shadeOf(vapour[i]);
    ctx.fillRect(x - cell / 2, y - (cell * ROW) / 2, cell + 0.5, cell * ROW + 0.5);
  });
  for (const [cells, ink] of [
    [ice, ICE_INK],
    [fresh, FRESH_INK],
  ] as const) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    for (const i of cells) hexagon(ctx, ...spot(i));
    ctx.fill();
  }
}

/** The flake from above: white its ice, in another colour what has just frozen, about it the vapour. */
export function FlakeView({ shown }: { shown: FlakeShown }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (ctx) paint(ctx, shown);
  }, [shown]);
  return (
    <canvas
      ref={canvas}
      width={SCENE.width}
      height={SCENE.height}
      role="img"
      aria-label={t("experiments.snowflake.view_flake")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

const ARM_HUE = 0;
const HOLLOW_HUE = 4;
const CHART = { width: 320, height: 186, left: 30, right: 308, top: 36, base: 150 };
/** Where the legend's three entries begin; `catalogues` keep them to some 18 letters. */
const LEGEND = [30, 100, 205];

/** How far ice reaches along the longest arm and, at its furthest, between two arms, over the steps; dashed the side of a
 *  full hexagon whose corners reach as far as the arm. */
export function ReachChart({ shown }: { shown: FlakeShown }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.snowflake.chart.${key}`);
  const { trace } = shown;
  const [last, arm, hollow] = trace[trace.length - 1];
  const span = Math.max(100, last);
  const x = (steps: number) => CHART.left + (steps / span) * (CHART.right - CHART.left);
  const y = (cells: number) => CHART.base - (cells / REACH) * (CHART.base - CHART.top);
  const line = (of: (at: readonly [number, number, number]) => number) =>
    trace.map((at) => `${x(at[0]).toFixed(1)},${y(of(at)).toFixed(1)}`).join(" ");
  const entries = [
    { key: "tips", stroke: hue(ARM_HUE), dash: undefined },
    { key: "between", stroke: hue(HOLLOW_HUE), dash: undefined },
    { key: "hexagon", stroke: "currentColor", dash: "4 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.snowflake.view_reach")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fill="none" strokeWidth={2.2}>
        <polyline points={line((at) => ROW * at[1])} stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" />
        <polyline points={line((at) => at[2])} stroke={hue(HOLLOW_HUE)} />
        <polyline points={line((at) => at[1])} stroke={hue(ARM_HUE)} />
      </g>
      <circle cx={x(last)} cy={y(hollow)} r={3.6} fill={hue(HOLLOW_HUE)} />
      <circle cx={x(last)} cy={y(arm)} r={3.6} fill={hue(ARM_HUE)} />
      {entries.map(({ key, stroke, dash }, k) => (
        <line
          key={key}
          x1={LEGEND[k]}
          y1={22}
          x2={LEGEND[k] + 11}
          y2={22}
          stroke={stroke}
          strokeWidth={dash ? 1.2 : 2.2}
          strokeDasharray={dash}
        />
      ))}
      <g fontSize={9} className="fill-current">
        {entries.map(({ key }, k) => (
          <text key={key} x={LEGEND[k] + 14} y={25}>
            {c(key)}
          </text>
        ))}
        {[0, REACH / 2, REACH].map((cells) => (
          <text key={cells} x={CHART.left - 5} y={y(cells) + 3} textAnchor="end">
            {cells}
          </text>
        ))}
        <text x={CHART.left} y={CHART.base + 12} textAnchor="middle">
          0
        </text>
        <text x={CHART.right} y={CHART.base + 12} textAnchor="end">
          {formatNumber(span, 0, locale)}
        </text>
        <text x={4} y={11}>
          {c("axis_reach")}
        </text>
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("axis_steps")}
        </text>
      </g>
    </svg>
  );
}

/** The plate on the left, a dot on every cell of its rim, and on the right one side's cells as bars. */
const PLATE_AT = { x: 70, y: 86, cell: 6.4 };
const BARS = { left: 150, pitch: 20, wide: 14, base: 142, unit: 44 };

/** A plate of ice at rest in its vapour: what each cell along one side is given, the side's middle as one. */
export function CornerView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.snowflake.trick.${key}`);
  const shares = useMemo(() => {
    const given = uptake();
    return given.map((v) => v / given[Math.floor(given.length / 2)]);
  }, []);
  const n = PLATE + 1;
  const at = (q: number, r: number) => ({
    cx: PLATE_AT.x + PLATE_AT.cell * (q + r / 2),
    cy: PLATE_AT.y + PLATE_AT.cell * ROW * r,
  });
  /** The rim's six sides, each turned by 60° from the one before; every corner belongs to the side it begins. */
  const sides = Array.from({ length: 6 }, (_, turn) =>
    shares.map((share, k) => {
      let [q, r] = [n - k, k];
      for (let i = 0; i < turn; i++) [q, r] = [-r, q + r];
      return { ...at(q, r), r: 2 * Math.sqrt(share), mine: turn === 0 };
    }),
  );
  const outline = Array.from({ length: 6 }, (_, k) => {
    const far = (PLATE + 0.5) * PLATE_AT.cell;
    return `${PLATE_AT.x + far * Math.cos((k * Math.PI) / 3)},${PLATE_AT.y + far * Math.sin((k * Math.PI) / 3)}`;
  });
  const middle = BARS.left + ((shares.length - 1) * BARS.pitch + BARS.wide) / 2;
  const barMiddle = (k: number) => BARS.left + k * BARS.pitch + BARS.wide / 2;
  const top = (share: number) => BARS.base - share * BARS.unit;
  return (
    <svg
      viewBox="0 0 360 166"
      role="img"
      aria-label={t("experiments.snowflake.view_corner")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={outline.join(" ")} fill={hue(ARM_HUE)} fillOpacity={0.25} stroke={hue(ARM_HUE)} />
      {/* The side shown as bars is drawn last, over its neighbours' corners. */}
      {[...sides.slice(1), sides[0]].flat().map(({ cx, cy, r, mine }, i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={mine ? hue(HOLLOW_HUE) : "currentColor"} />
      ))}
      {shares.map((share, k) => (
        <rect
          key={k}
          x={BARS.left + k * BARS.pitch}
          y={top(share)}
          width={BARS.wide}
          height={share * BARS.unit}
          fill={hue(HOLLOW_HUE)}
        />
      ))}
      <line x1={BARS.left - 4} y1={BARS.base} x2={352} y2={BARS.base} stroke="currentColor" />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        {[0, shares.length - 1].map((k) => (
          <text key={k} x={barMiddle(k)} y={top(shares[k]) - 5}>
            {`${formatNumber(shares[k], 1, locale)}×`}
          </text>
        ))}
        <text x={middle} y={top(1) - 7}>
          1×
        </text>
        <text x={barMiddle(0)} y={BARS.base + 15}>
          {c("corner")}
        </text>
        <text x={middle} y={BARS.base + 15}>
          {c("middle")}
        </text>
        <text x={barMiddle(shares.length - 1)} y={BARS.base + 15}>
          {c("corner")}
        </text>
      </g>
    </svg>
  );
}

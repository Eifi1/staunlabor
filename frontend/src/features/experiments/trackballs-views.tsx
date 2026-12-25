/**
 * The drawings of the page "How many balls can one follow?": `FieldView` (the balls, and what the visitor
 * named or the model follows), `KeptView` (how many the model still has over how many it should follow, with
 * the visitor's own on it) and `LimitView` (Holcombe and Chen's three limits on the model's curve).
 *
 * Apart from `trackballs-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn
 * is the port's (`simulate/trackballs.ts`) or the visitor's own.
 */

import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HEIGHT,
  MEASURED_HZ,
  MOST_BALLS,
  MOST_TARGETS,
  WIDTH,
  figures,
  nearest,
  type Place,
  type Setup,
} from "./simulate/trackballs";
import { STAGE, VIEW_FRAME } from "./stage";

const MODEL_HUE = 2;
const MINE_HUE = 4;

/** The field is dark in both appearances, so that the marked balls stand out alike. */
const PAPER = "#16181d";
const BALL = "#c3cad6";
const MARKED = "#ffb020";
const RING = "#f1f3f7";

/** A ball's diameter on the drawing; the rings round one, and how far from a ball's middle a tap still means it, diameters. */
const UNIT = 20;
const RINGS = { r: 0.68, wide: 0.86 } as const;
const REACH = 1.6;

/**
 * The field. `marked` are the balls to be followed, while they may be seen; `ringed` those the visitor named or
 * the model takes for them, `at` the one the model looks at now. With `onPick` a tap means the ball nearest to it, and
 * each ball is a box to tick for the keyboard and for a screen reader.
 */
export function FieldView({
  balls,
  marked = 0,
  ringed = [],
  at = null,
  onPick,
}: {
  balls: readonly Place[];
  marked?: number;
  ringed?: readonly number[];
  at?: number | null;
  onPick?: (ball: number) => void;
}) {
  const { t } = useTranslation();
  const tap = (event: MouseEvent<SVGSVGElement>) => {
    const point = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!point || !onPick) return;
    const [x, y] = [point[0] / UNIT, point[1] / UNIT];
    const ball = nearest(balls, [x, y]);
    if (Math.hypot(balls[ball][0] - x, balls[ball][1] - y) <= REACH) onPick(ball);
  };
  const press = (event: KeyboardEvent, ball: number) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onPick?.(ball);
  };
  // The first balls are the ones to be followed: numbered as they stand, from left to right, they do not say so.
  const row = balls.map((_, i) => i);
  if (onPick) row.sort((a, b) => balls[a][0] - balls[b][0]);
  return (
    <svg
      viewBox={`0 0 ${WIDTH * UNIT} ${HEIGHT * UNIT}`}
      role={onPick ? "group" : "img"}
      aria-label={t("experiments.trackballs.view_field")}
      onClick={onPick ? tap : undefined}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-pointer" : ""}`}
    >
      <rect width={WIDTH * UNIT} height={HEIGHT * UNIT} fill={PAPER} />
      {row.map((i, place) => (
        <g
          key={i}
          transform={`translate(${(balls[i][0] * UNIT).toFixed(2)},${(balls[i][1] * UNIT).toFixed(2)})`}
          {...(onPick && {
            role: "checkbox",
            tabIndex: 0,
            "aria-checked": ringed.includes(i),
            "aria-label": t("experiments.trackballs.ball", { n: String(place + 1) }),
            onKeyDown: (event: KeyboardEvent) => press(event, i),
          })}
        >
          <circle data-testid={i < marked ? "marked" : undefined} r={UNIT / 2} fill={i < marked ? MARKED : BALL} />
          {/* Not by the colour alone. */}
          {i < marked && <circle r={UNIT / 7} fill={PAPER} />}
          {ringed.includes(i) && (
            <circle data-testid="ringed" r={RINGS.r * UNIT} fill="none" stroke={RING} strokeWidth={2.5} />
          )}
          {i === at && <circle data-testid="at" r={RINGS.wide * UNIT} fill="none" stroke={RING} strokeWidth={1.5} />}
        </g>
      ))}
    </svg>
  );
}

/** The charts' frame, in their own units: 400 wide, the plot under its legend. */
const PLOT = { width: 400, left: 34, right: 384, height: 180, foot: 38 } as const;
const COUNTS = Array.from({ length: MOST_TARGETS }, (_, k) => k + 1);
const EIGHTS = [0, 2, 4, 6, 8];
const xOf = (targets: number) => PLOT.left + (targets / (MOST_TARGETS + 0.4)) * (PLOT.right - PLOT.left);

/** Two axes, both to eight: the balls to be followed across, `up` its name upwards. */
function Axes({ top, up, children }: { top: number; up: string; children: ReactNode }) {
  const { t } = useTranslation();
  const foot = top + PLOT.height;
  return (
    <>
      <text x={6} y={14} fontSize={12} className="fill-current">
        {up}
      </text>
      {EIGHTS.map((v) => {
        const y = foot - (v / 8) * PLOT.height;
        return (
          <g key={v}>
            <line x1={PLOT.left} y1={y} x2={PLOT.right} y2={y} stroke="currentColor" opacity={v === 0 ? 1 : 0.2} />
            <text x={PLOT.left - 8} y={y + 4} fontSize={12} textAnchor="end" className="fill-current">
              {String(v)}
            </text>
          </g>
        );
      })}
      {COUNTS.map((n) => (
        <text key={n} x={xOf(n)} y={foot + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {String(n)}
        </text>
      ))}
      <text x={PLOT.right} y={foot + 32} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.trackballs.chart.targets")}
      </text>
      {children}
    </>
  );
}

/** A line's or a square's sample and its name, one under another. */
function Legend({
  row,
  colour,
  square,
  dash,
  name,
}: {
  row: number;
  colour: string;
  square?: boolean;
  dash?: string;
  name: string;
}) {
  const y = 30 + row * 17;
  return (
    <g>
      {square ? (
        <rect x={PLOT.left + 8} y={y - 5} width={10} height={10} fill={colour} />
      ) : (
        <line
          x1={PLOT.left}
          y1={y}
          x2={PLOT.left + 26}
          y2={y}
          stroke={colour}
          strokeWidth={2.5}
          strokeDasharray={dash}
        />
      )}
      <text x={PLOT.left + 34} y={y + 4} fontSize={12} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** One mean of the visitor's for a number of balls to be followed. */
export interface Mine {
  targets: number;
  followed: number;
}

/**
 * How many balls the model still has at the end over how many it should follow (`kept`, from one on), the line on which
 * none is lost, and the visitor's own means.
 */
export function KeptView({ kept, now, mine }: { kept: readonly number[]; now: number; mine: readonly Mine[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [model, own] = [hue(MODEL_HUE), hue(MINE_HUE)];
  const top = 82;
  const y = (v: number) => top + PLOT.height - (v / 8) * PLOT.height;
  const last = kept.length;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${top + PLOT.height + PLOT.foot}`}
      role="img"
      aria-label={t("experiments.trackballs.view_kept")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes top={top} up={t("experiments.trackballs.chart.kept")}>
        <line
          x1={xOf(1)}
          y1={y(1)}
          x2={xOf(last)}
          y2={y(last)}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
        <polyline
          points={kept.map((v, k) => `${xOf(k + 1).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={model}
          strokeWidth={2.5}
        />
        {kept.map((v, k) => (
          <circle key={k} cx={xOf(k + 1)} cy={y(v)} r={k + 1 === now ? 6 : 3.5} fill={model} />
        ))}
        {mine.map(({ targets, followed }) => (
          <rect
            key={targets}
            data-testid="mine"
            x={xOf(targets) - 5}
            y={y(followed) - 5}
            width={10}
            height={10}
            fill={own}
          />
        ))}
      </Axes>
      <Legend row={0} colour="currentColor" dash="5 4" name={t("experiments.trackballs.chart.all")} />
      <Legend row={1} colour={model} name={t("experiments.trackballs.chart.model")} />
      <Legend row={2} colour={own} square name={t("experiments.trackballs.chart.mine")} />
    </svg>
  );
}

/** How many times a second the next ball may take a target's place: the model's limit and the three measured ones. */
export function LimitView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [model, seen] = [hue(MODEL_HUE), hue(MINE_HUE)];
  const top = 66;
  const y = (v: number) => top + PLOT.height - (v / 8) * PLOT.height;
  const limits = COUNTS.map((targets) => figures({ ...setup, balls: MOST_BALLS, targets }).limit_hz);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${top + PLOT.height + PLOT.foot}`}
      role="img"
      aria-label={t("experiments.trackballs.view_limit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes top={top} up={t("experiments.trackballs.chart.limit")}>
        <polyline
          points={limits.map((v, k) => `${xOf(k + 1).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={model}
          strokeWidth={2.5}
        />
        {limits.map((v, k) => (
          <circle key={k} cx={xOf(k + 1)} cy={y(v)} r={3.5} fill={model} />
        ))}
        {MEASURED_HZ.map((v, k) => (
          <g key={k}>
            <rect x={xOf(k + 1) - 5} y={y(v) - 5} width={10} height={10} fill={seen} />
            <text x={xOf(k + 1) + 10} y={y(v) - 6} fontSize={13} className="fill-current">
              {formatNumber(v, v % 1 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
      </Axes>
      <Legend row={0} colour={model} name={t("experiments.trackballs.chart.model_limit")} />
      <Legend row={1} colour={seen} square name={t("experiments.trackballs.chart.measured")} />
    </svg>
  );
}

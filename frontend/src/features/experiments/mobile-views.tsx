/**
 * The drawings of the mobile's page: `MobileView`, the mobile from the side, and `AnswerChart`, which rods tilt when
 * one leaf gets heavier.
 *
 * The page holds the state and the play, `mobile-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/mobile.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, LENGTHS_CM, LEVEL_DEG, type Mobile } from "./simulate/mobile";
import { STAGE, VIEW_FRAME } from "./stage";

export const LEAF_NAMES = ["A", "B", "C", "D", "E"] as const;

/** How the mobile hangs at this moment: where its threads sit and how far its rods tilt, in degrees. */
export interface Pose {
  threads: readonly number[];
  tilts: readonly number[];
}

type Point = readonly [number, number];

const VIEW = { width: 440, height: 300, top: 8, side: 26, foot: 26, scale: 5.6 };
/** The threads' lengths in the drawing, cm: over rods 1 to 4 (rod 3 lower than rod 2, so they keep clear), over a leaf. */
const THREADS = [3, 5, 12, 4] as const;
const LEAF_THREAD = 3;
/** Half a leaf's length for one gram, cm: its area grows with its weight. */
const LEAF_CM = 1.1;
/** Half the bail's foot on the rod, cm. */
const FOOT_CM = 1.4;
/** The room a rod's name needs to the right of its thread; without it the name stands to the left. */
const NAME_ROOM = 66;
const ROD_HUE = 0;
const TILTED_HUE = 3;
const LEAF_HUE = 2;

interface RodPlace {
  /** Where the thread is tied, then the rod's left and right end and the bail's two feet. */
  tied: Point;
  left: Point;
  right: Point;
  feet: readonly [Point, Point];
  /** The centre of mass of what hangs on the rod. */
  centre: Point;
}

interface LeafPlace {
  end: Point;
  middle: Point;
  half: number;
}

/** Rod `k` hung from `tied`: its points, x to the right and y down, cm. */
function placeRod(k: number, tied: Point, pose: Pose, bail: number, offset: number): RodPlace {
  const angle = (pose.tilts[k] * Math.PI) / 180;
  const at = (along: number): Point => [
    tied[0] + along * Math.cos(angle) - bail * Math.sin(angle),
    tied[1] + along * Math.sin(angle) + bail * Math.cos(angle),
  ];
  const thread = pose.threads[k];
  const [low, high] = [-thread, LENGTHS_CM[k] - thread];
  return {
    tied,
    left: at(low),
    right: at(high),
    feet: [at(Math.max(low, -FOOT_CM)), at(Math.min(high, FOOT_CM))],
    centre: at(offset),
  };
}

/** The whole mobile, from the ceiling down, cm; the ceiling's hook at the origin. */
function layOut(mobile: Mobile, pose: Pose): { rods: RodPlace[]; leaves: LeafPlace[] } {
  const { rods: solved } = figures(mobile);
  const rod = (k: number, from: Point) =>
    placeRod(k, [from[0], from[1] + THREADS[k]], pose, mobile.bail_cm, solved[k].offset_cm);
  const first = rod(0, [0, 0]);
  const second = rod(1, first.left);
  const third = rod(2, first.right);
  const fourth = rod(3, third.right);
  const leaves = [second.left, second.right, third.left, fourth.left, fourth.right].map((end, i) => {
    const half = LEAF_CM * Math.sqrt(mobile.leaves_g[i]);
    return { end, half, middle: [end[0], end[1] + LEAF_THREAD + half] as const };
  });
  return { rods: [first, second, third, fourth], leaves };
}

/** From centimetres to the drawing: the mobile in the middle, as large as fits. A steep rod's end may stand above the ceiling. */
function fit({ rods, leaves }: { rods: RodPlace[]; leaves: LeafPlace[] }) {
  const xs = [0, ...rods.flatMap((r) => [r.left[0], r.right[0]]), ...leaves.map((l) => l.end[0])];
  const ends = rods.flatMap((r) => [r.left[1], r.right[1]]);
  const top = Math.min(0, ...ends);
  const depth = Math.max(...ends, ...leaves.map((l) => l.middle[1] + l.half)) - top;
  const [low, high] = [Math.min(...xs), Math.max(...xs)];
  const scale = Math.min(
    VIEW.scale,
    (VIEW.width - 2 * VIEW.side) / (high - low),
    (VIEW.height - VIEW.top - VIEW.foot) / depth,
  );
  const left = VIEW.width / 2 - ((low + high) / 2) * scale;
  return { scale, to: ([x, y]: Point): Point => [left + x * scale, VIEW.top + (y - top) * scale] };
}

/** Words on the drawing, with a rim in the ground's colour so that a thread or a rod behind them does not cross them. */
function Label({
  x,
  y,
  anchor,
  children,
}: {
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={12}
      className="fill-current"
      stroke="var(--bg-surface-2)"
      strokeWidth={3}
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** One rod with its bail and its centre of mass; beside its level line where it tilts. */
function RodView({
  place,
  to,
  tilted,
  chosen,
}: {
  place: RodPlace;
  to: (p: Point) => Point;
  tilted: boolean;
  chosen: boolean;
}) {
  const hue = useChartHue();
  const [tied, left, right, centre] = [place.tied, place.left, place.right, place.centre].map(to);
  const [near, far] = place.feet.map(to);
  const colour = hue(tilted ? TILTED_HUE : ROD_HUE);
  return (
    <g>
      {tilted && (
        <line
          x1={centre[0] - 34}
          y1={centre[1]}
          x2={centre[0] + 34}
          y2={centre[1]}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="4 3"
        />
      )}
      <path
        d={`M${near[0]},${near[1]}L${tied[0]},${tied[1]}L${far[0]},${far[1]}`}
        fill="none"
        stroke={colour}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <line
        x1={left[0]}
        y1={left[1]}
        x2={right[0]}
        y2={right[1]}
        stroke={colour}
        strokeWidth={chosen ? 5 : 3}
        strokeLinecap="round"
      />
      <circle cx={centre[0]} cy={centre[1]} r={3.5} className="fill-current" stroke="var(--bg-surface-2)" />
    </g>
  );
}

/** A leaf on its thread, its name and weight under it. */
function LeafView({
  place,
  to,
  scale,
  chosen,
  name,
}: {
  place: LeafPlace;
  to: (p: Point) => Point;
  scale: number;
  chosen: boolean;
  name: string;
}) {
  const hue = useChartHue();
  const [end, middle] = [to(place.end), to(place.middle)];
  const half = place.half * scale;
  const [x, top, foot] = [middle[0], middle[1] - half, middle[1] + half];
  const wide = half * 0.85;
  return (
    <g>
      <line x1={end[0]} y1={end[1]} x2={x} y2={top} stroke="currentColor" />
      <path
        d={`M${x},${top}Q${x + wide},${middle[1]} ${x},${foot}Q${x - wide},${middle[1]} ${x},${top}Z`}
        fill={hue(LEAF_HUE)}
        fillOpacity={chosen ? 0.95 : 0.55}
        stroke={hue(LEAF_HUE)}
        strokeWidth={chosen ? 2.5 : 1}
      />
      <Label x={x} y={foot + 14} anchor="middle">
        {name}
      </Label>
    </g>
  );
}

/**
 * The mobile from the side: the ceiling's hook, every rod on its bail, level or tilted, with the centre of mass of what
 * hangs on it, and the five leaves. The thick rod and the full leaf are the chosen ones.
 */
export function MobileView({
  mobile,
  pose,
  rod,
  leaf,
}: {
  mobile: Mobile;
  pose: Pose;
  rod: number | null;
  leaf: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const placed = layOut(mobile, pose);
  const { scale, to } = fit(placed);
  const { rods, leaves } = placed;
  const hook = to([0, 0]);
  /** Every rod's thread, from the end above it. */
  const above = [[0, 0] as Point, rods[0].left, rods[0].right, rods[2].right].map(to);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.mobile.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={hook[0] - 40} y1={hook[1]} x2={hook[0] + 40} y2={hook[1]} stroke="currentColor" strokeWidth={4} />
      {rods.map((place, k) => {
        const tied = to(place.tied);
        return <line key={k} x1={above[k][0]} y1={above[k][1]} x2={tied[0]} y2={tied[1]} stroke="currentColor" />;
      })}
      {rods.map((place, k) => (
        <RodView key={k} place={place} to={to} tilted={Math.abs(pose.tilts[k]) > LEVEL_DEG} chosen={rod === k} />
      ))}
      {leaves.map((place, i) => (
        <LeafView
          key={LEAF_NAMES[i]}
          place={place}
          to={to}
          scale={scale}
          chosen={leaf === i}
          name={`${LEAF_NAMES[i]} ${formatNumber(mobile.leaves_g[i], 0, locale)} g`}
        />
      ))}
      {rods.map((place, k) => {
        const [x, y] = to(place.tied);
        const right = x < VIEW.width - NAME_ROOM;
        return (
          <Label key={k} x={right ? x + 7 : x - 7} y={y + 3} anchor={right ? "start" : "end"}>
            {t("experiments.mobile.drawing.rod", { n: String(k + 1) })}
          </Label>
        );
      })}
    </svg>
  );
}

const CHART = { width: 380, height: 196, left: 58, right: 376, top: 30, row: 41, reach: 20 };

/** What each rod does when one leaf gets 1 g heavier: a column for every leaf, a row for every rod. */
export function AnswerChart({ mobile }: { mobile: Mobile }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const column = (CHART.right - CHART.left) / LEAF_NAMES.length;
  const answers = LEAF_NAMES.map((_, i) =>
    figures({ ...mobile, leaves_g: mobile.leaves_g.map((g, j) => (i === j ? g + 1 : g)) }),
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mobile.view_answers")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {LENGTHS_CM.map((_, k) => (
        <text key={k} x={6} y={CHART.top + (k + 0.5) * CHART.row} fontSize={11} className="fill-current">
          {t("experiments.mobile.drawing.rod", { n: String(k + 1) })}
        </text>
      ))}
      {answers.map(({ rods }, i) => {
        const x = CHART.left + (i + 0.5) * column;
        return (
          <g key={LEAF_NAMES[i]}>
            <text x={x} y={16} fontSize={11} textAnchor="middle" className="fill-current">
              {t("experiments.mobile.drawing.more", { leaf: LEAF_NAMES[i] })}
            </text>
            {rods.map(({ tilt_deg }, k) => {
              const y = CHART.top + (k + 0.32) * CHART.row;
              const tilted = Math.abs(tilt_deg) > LEVEL_DEG;
              const angle = (tilt_deg * Math.PI) / 180;
              const [dx, dy] = [CHART.reach * Math.cos(angle), CHART.reach * Math.sin(angle)];
              return (
                <g key={k} opacity={tilted ? 1 : 0.6}>
                  <line
                    x1={x - dx}
                    y1={y - dy}
                    x2={x + dx}
                    y2={y + dy}
                    stroke={hue(tilted ? TILTED_HUE : ROD_HUE)}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                  <text x={x} y={y + 18} fontSize={10} textAnchor="middle" className="fill-current">
                    {`${formatNumber(Math.abs(tilt_deg), tilted ? 1 : 0, locale)}°`}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * The drawings of the sunflower's play: `HeadView` (the head of florets with the
 * spirals at its rim, their numbers round it) and `RimView` (how close the
 * neighbours of each set of spirals stand, over the size of the head).
 *
 * Apart from `sunflower-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sunflower-charts.tsx` the
 * charts of the text, `sunflower-sections.tsx` the text. Every place and distance
 * is the port's (`simulate/sunflower.ts`); a floret's size is the drawing's own.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  HONEYCOMB,
  LEAST_FLORETS,
  MOST_FLORETS,
  apart,
  figures,
  type Head,
  type HeadFigures,
  type Spirals,
} from "./simulate/sunflower";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the florets, the set with fewer spirals, the one with more. */
export const FLORET_HUE = 3;
const FEWER_HUE = 0;
const MORE_HUE = 4;

/** Which spirals are drawn: both sets, the one with fewer, the one with more, or none. */
export type Shown = "both" | "fewer" | "more" | "none";

/** The two sets at the rim, the one with fewer spirals first. */
export function setsOf({ first, second }: HeadFigures): [Spirals, Spirals | null] {
  if (!second) return [first, null];
  return first.count < second.count ? [first, second] : [second, first];
}

const VIEW = { size: 400, middle: 200, radius: 176 } as const;
/** A floret's radius in the drawing, in `c`: on the golden angle the closest just do not touch. */
const FLORET = 0.8;
/** Neighbours along a spiral are joined where they stand at most so far apart, in `c`. */
const JOINED = 2.4;
/** A small head stays small: it is drawn as if it had so many florets. */
const DRAWN_LEAST = 60;

type Point = readonly [number, number];

/** Where the florets stand in the drawing, floret 1 first, and the length of `c` in it. */
function placesOf(head: Head): { at: Point[]; c: number } {
  const c = VIEW.radius / (Math.sqrt(Math.max(head.florets, DRAWN_LEAST)) + FLORET);
  const at = Array.from({ length: head.florets }, (_, i): Point => {
    const r = c * Math.sqrt(i + 1);
    const turn = ((((i + 1) * head.angle_deg) % 360) * Math.PI) / 180;
    return [VIEW.middle + r * Math.cos(turn), VIEW.middle - r * Math.sin(turn)];
  });
  return { at, c };
}

const f1 = (v: number) => v.toFixed(1);

/** The spirals of the set of `m`, each floret joined to the one `m` further in where they stand close. */
function linesOf(at: readonly Point[], m: number, angle: number): string {
  let path = "";
  for (let n = m + 1; n <= at.length; n++) {
    if (apart(n, m, angle) > JOINED) continue;
    const [from, to] = [at[n - m - 1], at[n - 1]];
    path += `M${f1(from[0])} ${f1(from[1])}L${f1(to[0])} ${f1(to[1])}`;
  }
  return path;
}

/** One set's spirals as lines, dark under light so they stand out from the florets. */
function SpiralLines({ path, colour }: { path: string; colour: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={path} stroke="var(--bg-surface-2)" strokeWidth={3.2} />
      <path d={path} stroke={colour} strokeWidth={1.7} />
    </g>
  );
}

/** The spirals of one set numbered round the rim, clockwise from the top: each, or every fifth and the last. */
function Numbers({ at, m, colour }: { at: readonly Point[]; m: number; colour: string }) {
  const step = m > 60 ? 5 : 1;
  const ends = at
    .slice(-m)
    .map(([x, y]) => (Math.atan2(x - VIEW.middle, VIEW.middle - y) + 2 * Math.PI) % (2 * Math.PI))
    .sort((a, b) => a - b);
  const outer = at[at.length - 1];
  const r = Math.hypot(outer[0] - VIEW.middle, outer[1] - VIEW.middle) + 13;
  return (
    <g fontSize={m > 40 ? 9 : 10} fontWeight={600} textAnchor="middle" fill={colour}>
      {ends.map((turn, i) =>
        (i + 1) % step === 0 || i + 1 === m ? (
          <text key={i} x={VIEW.middle + r * Math.sin(turn)} y={VIEW.middle - r * Math.cos(turn) + 3}>
            {i + 1}
          </text>
        ) : null,
      )}
    </g>
  );
}

/** The turn from the last floret but one to the last, in a small head: two rays and the arc between them. */
function Turned({ at, angle }: { at: readonly Point[]; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { middle } = VIEW;
  const [before, last] = at.slice(-2);
  const r = 30;
  const rim = ([x, y]: Point): Point => {
    const d = Math.hypot(x - middle, y - middle);
    return [middle + (r * (x - middle)) / d, middle + (r * (y - middle)) / d];
  };
  const [from, to] = [rim(before), rim(last)];
  const half = Math.atan2(middle - before[1], before[0] - middle) + (angle * Math.PI) / 360;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.4} pointerEvents="none">
      <path d={`M${f1(before[0])} ${f1(before[1])}L${middle} ${middle}L${f1(last[0])} ${f1(last[1])}`} />
      <path d={`M${f1(from[0])} ${f1(from[1])}A${r} ${r} 0 0 0 ${f1(to[0])} ${f1(to[1])}`} strokeWidth={2.4} />
      <text
        x={middle + 50 * Math.cos(half)}
        y={middle - 50 * Math.sin(half) + 5}
        fontSize={14}
        fontWeight={600}
        textAnchor="middle"
        fill="var(--text-primary)"
        stroke="var(--bg-surface-2)"
        strokeWidth={4}
        paintOrder="stroke"
      >
        {t("experiments.sunflower.angle_label", { angle: formatNumber(angle, 1, locale) })}
      </text>
    </g>
  );
}

/**
 * The head from above: its florets, the last one ringed, the chosen spirals as
 * lines, their numbers round the rim if only one set is shown, and in a small
 * head the angle between the last two florets.
 */
export function HeadView({ head, shape, shown }: { head: Head; shape: HeadFigures; shown: Shown }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { at, c } = useMemo(() => placesOf(head), [head]);
  const r = FLORET * c;
  const florets = useMemo(
    () =>
      at
        .map(
          ([x, y]) =>
            `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`,
        )
        .join(""),
    [at, r],
  );
  const [fewer, more] = setsOf(shape);
  const only = shown === "fewer" || (shown === "more" && !more) ? fewer : shown === "more" ? more : null;
  const lines = [
    { set: fewer, colour: hue(FEWER_HUE), on: shown === "both" || only === fewer },
    { set: more, colour: hue(MORE_HUE), on: shown === "both" || (only !== null && only === more) },
  ].flatMap(({ set, colour, on }) => (set && on ? [{ m: set.count, colour }] : []));
  const last = at[at.length - 1];
  return (
    <svg
      viewBox={`0 0 ${VIEW.size} ${VIEW.size}`}
      role="img"
      aria-label={t("experiments.sunflower.view_head")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={florets} fill={hue(FLORET_HUE)} fillOpacity={0.55} stroke={hue(FLORET_HUE)} strokeWidth={0.8} />
      {lines.map(({ m, colour }) => (
        <SpiralLines key={m} path={linesOf(at, m, head.angle_deg)} colour={colour} />
      ))}
      {only && <Numbers at={at} m={only.count} colour={lines[0].colour} />}
      {head.florets <= DRAWN_LEAST && <Turned at={at} angle={head.angle_deg} />}
      <circle
        cx={last[0]}
        cy={last[1]}
        r={Math.max(r, 3)}
        fill={hue(FLORET_HUE)}
        stroke="var(--text-primary)"
        strokeWidth={1.6}
      />
    </svg>
  );
}

const RIM = { width: 400, height: 250, left: 46, right: 388, top: 14, foot: 206, most: 1.5 } as const;
/** The head sizes the chart looks at: evenly on its logarithmic axis. */
const SIZES = Array.from({ length: 61 }, (_, i) =>
  Math.round(LEAST_FLORETS * (MOST_FLORETS / LEAST_FLORETS) ** (i / 60)),
);

const rimX = (florets: number) =>
  RIM.left + (Math.log(florets / LEAST_FLORETS) / Math.log(MOST_FLORETS / LEAST_FLORETS)) * (RIM.right - RIM.left);
const rimY = (share: number) => RIM.foot - (share / RIM.most) * (RIM.foot - RIM.top);

/** One curve: the set of `m`, its neighbours' distance over the head's size, and where it is least. */
function curveOf(m: number, angle: number) {
  const points = SIZES.filter((n) => n > m).map((n): Point => [n, apart(n, m, angle) / HONEYCOMB]);
  const inside = points.filter(([, share]) => share <= RIM.most);
  const least = inside.reduce((best, point) => (point[1] < best[1] ? point : best), [0, Infinity] as Point);
  return { m, inside, least };
}

/**
 * How far the last floret stands from its neighbour in each set of spirals, as a
 * share of a honeycomb's distance, over the number of florets: every set that is
 * among the two closest for some size, its number where it comes closest, and the
 * head as it is.
 */
export function RimView({ head, shape }: { head: Head; shape: HeadFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => {
    const seen = SIZES.flatMap((florets) => {
      const { first, second } = figures({ angle_deg: head.angle_deg, florets });
      return second ? [first.count, second.count] : [first.count];
    });
    return [...new Set(seen)].map((m) => curveOf(m, head.angle_deg)).filter(({ inside }) => inside.length > 1);
  }, [head.angle_deg]);
  const [fewer, more] = setsOf(shape);
  const colourOf = (m: number) => {
    if (m === fewer.count) return hue(FEWER_HUE);
    return m === more?.count ? hue(MORE_HUE) : "currentColor";
  };
  const x = rimX(head.florets);
  return (
    <svg
      viewBox={`0 0 ${RIM.width} ${RIM.height}`}
      role="img"
      aria-label={t("experiments.sunflower.view_rim")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={RIM.left} y1={RIM.foot} x2={RIM.right} y2={RIM.foot} />
        <line x1={RIM.left} y1={RIM.top} x2={RIM.left} y2={RIM.foot} />
        <line x1={RIM.left} y1={rimY(1)} x2={RIM.right} y2={rimY(1)} strokeDasharray="4 4" strokeOpacity={0.6} />
        <line x1={x} y1={RIM.top} x2={x} y2={RIM.foot} strokeOpacity={0.8} strokeWidth={1.4} />
      </g>
      {curves.map(({ m, inside, least }) => {
        const on = m === fewer.count || m === more?.count;
        // A curve cut off at the chart's edge before it comes close: its number would land on the other curves.
        const cut = least[1] > 0.95;
        const under = rimY(least[1]) + 15;
        const labelX = Math.min(RIM.right - 10, Math.max(RIM.left + 12, rimX(least[0])));
        return (
          <g key={m}>
            <polyline
              points={inside.map(([n, share]) => `${f1(rimX(n))},${f1(rimY(share))}`).join(" ")}
              fill="none"
              stroke={colourOf(m)}
              strokeWidth={on ? 2.6 : 1.3}
              strokeOpacity={on ? 1 : 0.6}
            />
            {(on || !cut) && (
              <text
                x={labelX}
                y={under > RIM.foot - 4 ? rimY(least[1]) - 9 : under}
                fontSize={on ? 13 : 11}
                fontWeight={on ? 700 : 400}
                textAnchor="middle"
                fill={colourOf(m)}
              >
                {m}
              </text>
            )}
          </g>
        );
      })}
      <g fontSize={10} className="fill-current">
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={RIM.left - 5} y={rimY(v) + 4} textAnchor="end">
            {`${formatNumber(100 * v, 0, locale)} %`}
          </text>
        ))}
        {[10, 30, 100, 300, 1000].map((v) => (
          <text key={v} x={rimX(v)} y={RIM.foot + 14} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        <text x={RIM.right} y={RIM.height - 10} textAnchor="end">
          {t("experiments.sunflower.axes.florets")}
        </text>
      </g>
    </svg>
  );
}

/**
 * The charts of the sunflower's trick: `RoomView` (the narrowest place of a head
 * over the angle), `SettleView` (the turns of elements that find the angle by
 * themselves) and `CountedView` (what was counted on real heads).
 *
 * Apart from `sunflower-views.tsx`, the play's drawings, for the size limits
 * (Marcel, 2026-12-11). Every number drawn is the port's (`simulate/sunflower.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { COUNTED, GOLDEN_DEG, HONEYCOMB, LUCAS_DEG, nearest, settle } from "./simulate/sunflower";
import { STAGE, VIEW_FRAME } from "./stage";
import { FLORET_HUE } from "./sunflower-views";

const ROOM = { width: 400, height: 210, left: 44, right: 388, top: 26, foot: 172 } as const;
/** The head both charts of the room look at. */
const ROOM_FLORETS = 500;
const GOLDEN_HUE = 2;

/** The angles a chart looks at: evenly, and the two that stand out exactly. */
function anglesOf(from: number, to: number, steps: number): number[] {
  const even = Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
  return [...even, GOLDEN_DEG, LUCAS_DEG].filter((a) => a >= from && a <= to).sort((a, b) => a - b);
}

/**
 * The narrowest place of a head of 500 florets, as a share of a honeycomb's
 * distance, over the angle: from 90 to 180 degrees, or one degree round the golden
 * angle (`close`). The angle set above is the upright line.
 */
export function RoomView({ angle, close = false }: { angle: number; close?: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [from, to] = close ? [137, 138] : [90, 180];
  const points = useMemo(
    () =>
      anglesOf(from, to, close ? 200 : 1800).map((a): [number, number] => [
        a,
        nearest({ angle_deg: a, florets: ROOM_FLORETS }).apart / HONEYCOMB,
      ]),
    [from, to, close],
  );
  const xOf = (a: number) => ROOM.left + ((a - from) / (to - from)) * (ROOM.right - ROOM.left);
  const yOf = (share: number) => ROOM.foot - share * (ROOM.foot - ROOM.top);
  const ticks = close ? [137, 137.25, 137.5, 137.75, 138] : [90, 120, 150, 180];
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={t(close ? "experiments.sunflower.view_room_close" : "experiments.sunflower.view_room")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={ROOM.left} y1={ROOM.foot} x2={ROOM.right} y2={ROOM.foot} />
        <line x1={ROOM.left} y1={ROOM.top} x2={ROOM.left} y2={ROOM.foot} />
        {angle >= from && angle <= to && (
          <line
            x1={xOf(angle)}
            y1={ROOM.top + 13}
            x2={xOf(angle)}
            y2={ROOM.foot}
            strokeOpacity={0.7}
            strokeDasharray="4 3"
          />
        )}
      </g>
      <polyline
        points={points.map(([a, share]) => `${xOf(a).toFixed(1)},${yOf(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={close ? 2 : 1.1}
        strokeLinejoin="round"
      />
      {(close ? [GOLDEN_DEG] : [GOLDEN_DEG, LUCAS_DEG]).map((a) => (
        <g key={a}>
          <circle
            cx={xOf(a)}
            cy={yOf(nearest({ angle_deg: a, florets: ROOM_FLORETS }).apart / HONEYCOMB)}
            r={4}
            fill={hue(GOLDEN_HUE)}
          />
          <text x={xOf(a)} y={ROOM.top + 8} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
            {t("experiments.sunflower.angle_label", { angle: formatNumber(a, 1, locale) })}
          </text>
        </g>
      ))}
      <g fontSize={10} className="fill-current">
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={ROOM.left - 5} y={yOf(v) + 4} textAnchor="end">
            {`${formatNumber(100 * v, 0, locale)} %`}
          </text>
        ))}
        {ticks.map((a, i) => (
          <text key={a} x={xOf(a)} y={ROOM.foot + 14} textAnchor={i === ticks.length - 1 ? "end" : "middle"}>
            {`${formatNumber(a, close ? 2 : 0, locale)}°`}
          </text>
        ))}
        <text x={ROOM.right} y={ROOM.height - 8} textAnchor="end">
          {t("experiments.sunflower.axes.angle")}
        </text>
      </g>
    </svg>
  );
}

const SETTLE = { width: 400, height: 220, left: 44, right: 388, top: 14, foot: 182, low: 120, high: 185 } as const;
const ELEMENTS = 100;

/** The turn from each element to the next, as they find their places: two opposite, then nearer and nearer the golden angle. */
export function SettleView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const turns = useMemo(() => settle(ELEMENTS), []);
  const xOf = (k: number) => SETTLE.left + ((k + 1) / ELEMENTS) * (SETTLE.right - SETTLE.left);
  const yOf = (turn: number) =>
    SETTLE.foot - ((turn - SETTLE.low) / (SETTLE.high - SETTLE.low)) * (SETTLE.foot - SETTLE.top);
  return (
    <svg
      viewBox={`0 0 ${SETTLE.width} ${SETTLE.height}`}
      role="img"
      aria-label={t("experiments.sunflower.view_settle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={SETTLE.left} y1={SETTLE.foot} x2={SETTLE.right} y2={SETTLE.foot} />
        <line x1={SETTLE.left} y1={SETTLE.top} x2={SETTLE.left} y2={SETTLE.foot} />
      </g>
      <line
        x1={SETTLE.left}
        y1={yOf(GOLDEN_DEG)}
        x2={SETTLE.right}
        y2={yOf(GOLDEN_DEG)}
        stroke={hue(GOLDEN_HUE)}
        strokeWidth={1.6}
        strokeDasharray="5 4"
      />
      <text
        x={SETTLE.right}
        y={yOf(GOLDEN_DEG) + 18}
        fontSize={12}
        fontWeight={600}
        textAnchor="end"
        className="fill-current"
      >
        {t("experiments.sunflower.angle_label", { angle: formatNumber(GOLDEN_DEG, 1, locale) })}
      </text>
      <polyline
        points={turns.map((turn, k) => `${xOf(k).toFixed(1)},${yOf(turn).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeOpacity={0.45}
      />
      {turns.map((turn, k) => (
        <circle key={k} cx={xOf(k)} cy={yOf(turn)} r={2.3} fill={hue(0)} />
      ))}
      <g fontSize={10} className="fill-current">
        {[120, 140, 160, 180].map((v) => (
          <text key={v} x={SETTLE.left - 5} y={yOf(v) + 4} textAnchor="end">
            {`${formatNumber(v, 0, locale)}°`}
          </text>
        ))}
        {[1, 25, 50, 75, 99].map((v) => (
          <text key={v} x={xOf(v - 1)} y={SETTLE.foot + 14} textAnchor="middle">
            {v}
          </text>
        ))}
        <text x={SETTLE.right} y={SETTLE.height - 8} textAnchor="end">
          {t("experiments.sunflower.axes.elements")}
        </text>
      </g>
    </svg>
  );
}

const COUNTED_KEYS = ["fibonacci", "doubled", "lucas", "f4", "less", "more", "other"] as const;
const BAR = { width: 400, left: 168, right: 356, row: 24, top: 10 } as const;

/** What was counted on real heads: 768 counts by kind, the Fibonacci numbers and their kin in one colour, the rest in another. */
export function CountedView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const height = BAR.top + COUNTED.length * BAR.row + 6;
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${height}`}
      role="img"
      aria-label={t("experiments.sunflower.view_counted")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {COUNTED.map((count, i) => {
        const y = BAR.top + i * BAR.row;
        const width = (count / COUNTED[0]) * (BAR.right - BAR.left);
        return (
          <g key={COUNTED_KEYS[i]} fontSize={12} className="fill-current">
            <text x={BAR.left - 8} y={y + 15} textAnchor="end">
              {t(`experiments.sunflower.counted.${COUNTED_KEYS[i]}`)}
            </text>
            <rect x={BAR.left} y={y + 3} width={Math.max(width, 1)} height={16} fill={hue(i < 4 ? FLORET_HUE : 1)} />
            <text x={BAR.left + width + 6} y={y + 15}>
              {formatNumber(count, 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

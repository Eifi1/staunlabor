/**
 * The charts of the machine that learns from its mistakes: `RoundsView` (the
 * mistakes in each round), `LengthView` (why the mistakes must come to an end)
 * and `CurveView` (how it does on dots it was never taught).
 *
 * Apart from `perceptron-views.tsx`, the play's drawings, for the size limits
 * (Marcel, 2026-12-11). Every number drawn is the port's (`simulate/perceptron.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ROUNDS, curve, lengths, margin, order, reach, type Board, type Lesson } from "./simulate/perceptron";
import { CIRCLE_HUE, SQUARE_HUE } from "./perceptron-views";
import { STAGE, VIEW_FRAME } from "./stage";

const BARS = { width: 400, height: 170, left: 34, right: 388, top: 22, foot: 136 } as const;

/** The mistakes in each of the last forty rounds, the current one last. */
export function RoundsView({ lesson }: { lesson: Lesson }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { tail, rounds } = lesson;
  const from = rounds - tail.length;
  const slots = tail.length > 20 ? ROUNDS : tail.length > 10 ? 20 : 10;
  const slot = (BARS.right - BARS.left) / slots;
  const high = Math.max(4, ...tail);
  const yOf = (m: number) => BARS.foot - (m / high) * (BARS.foot - BARS.top);
  const every = slots / 10;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.perceptron.view_rounds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {tail.map((m, k) => (
        <rect
          key={k}
          x={BARS.left + k * slot + slot * 0.12}
          y={yOf(m)}
          width={slot * 0.76}
          height={BARS.foot - yOf(m)}
          fill={hue(SQUARE_HUE)}
        />
      ))}
      <line x1={BARS.left} y1={BARS.foot} x2={BARS.right} y2={BARS.foot} stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {Array.from({ length: 10 }, (_, k) => k * every).map((k) => (
          <text key={k} x={BARS.left + (k + 0.5) * slot} y={BARS.foot + 14} textAnchor="middle">
            {formatNumber(from + k + 1, 0, locale)}
          </text>
        ))}
        <text x={BARS.left - 6} y={BARS.foot} textAnchor="end">
          0
        </text>
        <text x={BARS.left - 6} y={BARS.top + 4} textAnchor="end">
          {formatNumber(high, 0, locale)}
        </text>
        <text x={BARS.left - 6} y={12}>
          {t("experiments.perceptron.axes.mistakes")}
        </text>
        <text x={BARS.right} y={BARS.height - 5} textAnchor="end">
          {t("experiments.perceptron.axes.round")}
        </text>
      </g>
    </svg>
  );
}

const BOX = { width: 400, height: 230, left: 40, right: 388, top: 24, foot: 190 } as const;

/** A chart's axes with their ticks and words. */
function Axes({
  xs,
  ys,
  xWord,
  yWord,
  yUnit = "",
}: {
  xs: readonly (readonly [number, string])[];
  ys: readonly (readonly [number, string])[];
  xWord: string;
  yWord: string;
  yUnit?: string;
}) {
  return (
    <g fontSize={11} className="fill-current">
      <path
        d={`M ${BOX.left} ${BOX.top} V ${BOX.foot} H ${BOX.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.8}
      />
      {xs.map(([x, word]) => (
        <text key={word} x={x} y={BOX.foot + 14} textAnchor="middle">
          {word}
        </text>
      ))}
      {ys.map(([y, word]) => (
        <text key={word} x={BOX.left - 5} y={y + 4} textAnchor="end">
          {`${word}${yUnit}`}
        </text>
      ))}
      <text x={BOX.right} y={BOX.height - 6} textAnchor="end">
        {xWord}
      </text>
      <text x={6} y={13}>
        {yWord}
      </text>
    </g>
  );
}

/**
 * How long the weights grow with every mistake: at least the straight line `kγ`,
 * at most the curve `√k·R`. Where the two meet, no further mistake is possible.
 */
export function LengthView({ at }: { at: Board }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { gamma, longest, grown } = useMemo(
    () => ({ gamma: margin(at), longest: reach(at), grown: lengths(at, order(at.dots.length, 0), 1000) }),
    [at],
  );
  const limit = (longest / gamma) ** 2;
  const end = 1.12 * limit;
  const high = 1.12 * limit * gamma;
  const xOf = (k: number) => BOX.left + (k / end) * (BOX.right - BOX.left);
  const yOf = (l: number) => BOX.foot - (l / high) * (BOX.foot - BOX.top);
  const point = (k: number, l: number) => `${xOf(k).toFixed(1)},${yOf(l).toFixed(1)}`;
  const root = Array.from({ length: 81 }, (_, i) => end * (i / 80) ** 2);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.perceptron.length.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const marks = [0, 20, 40, 60, 80, 100].filter((k) => k <= end);
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.perceptron.view_length")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={marks.map((k) => [xOf(k), n(k)])}
        ys={[0, 5, 10, 15, 20].filter((l) => l <= high).map((l) => [yOf(l), n(l)])}
        xWord={t("experiments.perceptron.axes.mistakes")}
        yWord={t("experiments.perceptron.axes.length")}
      />
      <line
        x1={xOf(limit)}
        y1={yOf(limit * gamma)}
        x2={xOf(limit)}
        y2={BOX.foot}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <line
        x1={xOf(grown.length)}
        y1={yOf(grown[grown.length - 1])}
        x2={xOf(grown.length)}
        y2={BOX.foot}
        stroke="var(--text-primary)"
        strokeDasharray="4 3"
      />
      <polyline
        points={root.map((k) => point(k, Math.sqrt(k) * longest)).join(" ")}
        fill="none"
        stroke={hue(SQUARE_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={`${point(0, 0)} ${point(end, end * gamma)}`}
        fill="none"
        stroke={hue(CIRCLE_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={grown.map((l, k) => point(k + 1, l)).join(" ")}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2.6}
      />
      <g fontSize={12}>
        <text x={xOf(0.36 * limit)} y={yOf(0.6 * limit * gamma) - 14} textAnchor="end" fill={hue(SQUARE_HUE)}>
          {say("most")}
        </text>
        <text x={xOf(0.62 * limit)} y={yOf(0.62 * limit * gamma) + 24} fill={hue(CIRCLE_HUE)}>
          {say("least")}
        </text>
        <text x={xOf(grown.length) + 5} y={BOX.foot - 7} fill="var(--text-primary)">
          {say("real", { k: n(grown.length) })}
        </text>
        <text x={xOf(limit) - 5} y={BOX.foot - 7} textAnchor="end" className="fill-current">
          {say("limit", { k: n(Math.floor(limit)) })}
        </text>
      </g>
    </svg>
  );
}

/** The share of a thousand dots never taught that it gets right, over how many it was taught: a hundred rules' average. */
export function CurveView({ gap }: { gap: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const points = useMemo(() => curve(gap), [gap]);
  // Every doubling of the dots is as wide as the next.
  const [first, last] = [Math.log(points[0][0]), Math.log(points[points.length - 1][0])];
  const xOf = (n: number) => BOX.left + 24 + ((Math.log(n) - first) / (last - first)) * (BOX.right - BOX.left - 48);
  const yOf = (share: number) => BOX.foot - ((share - 50) / 50) * (BOX.foot - BOX.top);
  const pc = (v: number, digits: number) => `${formatNumber(v, digits, locale)} %`;
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.perceptron.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={points.map(([n]) => [xOf(n), formatNumber(n, 0, locale)])}
        ys={[50, 75, 100].map((v) => [yOf(v), formatNumber(v, 0, locale)])}
        xWord={t("experiments.perceptron.axes.taught")}
        yWord={t("experiments.perceptron.axes.fresh")}
      />
      <line
        x1={BOX.left}
        y1={yOf(100)}
        x2={BOX.right}
        y2={yOf(100)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 3"
      />
      <polyline
        points={points.map(([n, share]) => `${xOf(n).toFixed(1)},${yOf(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(CIRCLE_HUE)}
        strokeWidth={2.4}
      />
      {points.map(([n, share]) => (
        <g key={n}>
          <circle cx={xOf(n)} cy={yOf(share)} r={4} fill={hue(CIRCLE_HUE)} />
          {/* Right of its dot, under the curve, which climbs over it. */}
          <text
            x={xOf(n) + (share > 99 ? 24 : 4)}
            y={yOf(share) + 18}
            fontSize={11}
            {...(share > 99 && { textAnchor: "end" })}
            fill="var(--text-primary)"
          >
            {pc(share, share > 99 ? 1 : 0)}
          </text>
        </g>
      ))}
    </svg>
  );
}

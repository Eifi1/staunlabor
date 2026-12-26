/**
 * The drawings of the half moon's page: `SceneView`, `GrainsView`, `MonthChart`.
 *
 * Apart from `halfmoon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `halfmoon-sections.tsx` the text below it. Every number drawn is the port's (`simulate/halfmoon.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GRAINS,
  MOST_DAY,
  PERIOD,
  chalkShare,
  litShare,
  moonShare,
  phaseDeg,
  seen,
  surge,
  type HalfmoonFigures,
} from "./simulate/halfmoon";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's amber for the moon's light, blue for the ball of chalk. */
const MOON_HUE = 3;
const CHALK_HUE = 2;
/** The night sky, the moon's dark side and its lit one, the same in both themes. */
const SKY = "#10131c";
const NIGHT = "#2b2f3a";
const DAY = "#f4efe0";

const RAD = Math.PI / 180;

/** A share as "50 %" from ten per cent on, "8.2 %" below, and plain "0 %" for none. */
export const percent = (share: number, locale: string): string =>
  `${formatNumber(100 * share, share > 0 && share < 0.0995 ? 1 : 0, locale)}\u00a0%`;

/** The lit part of a disc round `(x, y)`: the limb towards the sun (on the right before full moon, as seen from the
 *  north) and the terminator, half an ellipse `r·|cos α|` wide. */
function litPath(x: number, y: number, r: number, phase: number): string {
  const rx = r * Math.abs(Math.cos(phase * RAD));
  const waxing = phase <= 0;
  const gibbous = Math.abs(phase) < 90;
  const limb = waxing ? 1 : 0;
  const back = gibbous ? limb : 1 - limb;
  return `M${x},${y - r} A${r},${r} 0 0 ${limb} ${x},${y + r} A${rx.toFixed(2)},${r} 0 0 ${back} ${x},${y - r} Z`;
}

/** The scene in its own units: the sky's square and the moon in it, the bars' left end and the length of 100 %. */
const SCENE = { width: 360, height: 182, sky: 128, r: 47, left: 150, right: 352, whole: 145, bar: 14 };

/** One bar: its name and its value above it, its length the share. */
function Bar({ y, name, value, share, fill }: { y: number; name: string; value: string; share: number; fill: string }) {
  return (
    <g>
      <text x={SCENE.left} y={y} fontSize={11.5} className="fill-current">
        {name}
      </text>
      <text x={SCENE.right} y={y} fontSize={12} fontWeight={600} textAnchor="end" className="fill-current">
        {value}
      </text>
      <rect
        x={SCENE.left}
        y={y + 6}
        width={SCENE.whole}
        height={SCENE.bar}
        className="fill-current"
        fillOpacity={0.12}
      />
      <rect x={SCENE.left} y={y + 6} width={SCENE.whole * share} height={SCENE.bar} fill={fill} />
    </g>
  );
}

/**
 * The moon as it stands in the sky, and three bars beside it: how much of it is lit, what a ball of chalk of the same
 * phase would give, and what the moon gives, each against its full phase. Near full moon the surge goes on past the
 * moon's bar, framed by a dashed line. Under it, how many such moons make a full one.
 */
export function SceneView({ shown }: { shown: HalfmoonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.halfmoon.play.${key}`, values);
  const middle = 8 + SCENE.sky / 2;
  const extra = SCENE.whole * shown.moon * (shown.surge - 1);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.halfmoon.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={8} y={8} width={SCENE.sky} height={SCENE.sky} rx={6} fill={SKY} />
      <circle cx={middle} cy={middle} r={SCENE.r} fill={NIGHT} />
      <path d={litPath(middle, middle, SCENE.r, shown.phase_deg)} fill={DAY} />
      <Bar y={20} name={p("bar_lit")} value={percent(shown.lit, locale)} share={shown.lit} fill="currentColor" />
      <Bar
        y={66}
        name={p("bar_chalk")}
        value={percent(shown.chalk, locale)}
        share={shown.chalk}
        fill={hue(CHALK_HUE)}
      />
      <Bar y={112} name={p("bar_moon")} value={percent(shown.moon, locale)} share={shown.moon} fill={hue(MOON_HUE)} />
      {extra > 0 && (
        <rect
          x={SCENE.left + SCENE.whole * shown.moon}
          y={118}
          width={extra}
          height={SCENE.bar}
          fill="none"
          stroke={hue(MOON_HUE)}
          strokeDasharray="3 2"
        />
      )}
      <text x={SCENE.width / 2} y={166} fontSize={12.5} textAnchor="middle" className="fill-current">
        {p("moons_line", { moons: formatNumber(shown.moons, shown.moons < 100 ? 1 : 0, locale) })}
      </text>
    </svg>
  );
}

/** The heap in its own units: a grain's radius of 1, the floor, and where the two ways of the light meet. */
const HEAP = { width: 360, height: 188, unit: 30, floor: 158, x: 180, y: 76, near: 12, far: 54 };

/** One way of the light over the heap: a line at `angle` from the vertical, its head at one end, its name at the other. */
function Way({ angle, side, name, inward }: { angle: number; side: 1 | -1; name: string; inward: boolean }) {
  const dx = side * Math.sin(angle);
  const dy = -Math.cos(angle);
  const x0 = HEAP.x + side * 5;
  const at = (far: number): [number, number] => [x0 + far * dx, HEAP.y + far * dy];
  const [tip, back] = inward ? [at(HEAP.near), at(HEAP.near + 8)] : [at(HEAP.far), at(HEAP.far - 8)];
  const [x1, y1] = at(HEAP.near);
  const [x2, y2] = at(HEAP.far);
  const [tx, ty] = at(HEAP.far + 6);
  const head = [tip, [back[0] - 3.5 * dy, back[1] + 3.5 * dx], [back[0] + 3.5 * dy, back[1] - 3.5 * dx]];
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={1.6} />
      <polygon points={head.map((point) => point.join(",")).join(" ")} className="fill-current" />
      <text x={tx + side * 4} y={ty + 6} fontSize={12} textAnchor={side > 0 ? "start" : "end"} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/**
 * The invented heap of grains, sun and earth each half the phase angle from the vertical: every place the earth sees as
 * a dot, bright where the sun reaches it, dark in the shade, and the shade's share below.
 */
export function GrainsView({ phase, label }: { phase: number; label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const spots = useMemo(() => seen(phase), [phase]);
  const shade = spots.filter((spot) => !spot.lit).length / spots.length;
  const half = (Math.abs(phase) / 2) * RAD;
  const sunSide = phase <= 0 ? 1 : -1;
  const y = (height: number) => HEAP.floor - height * HEAP.unit;
  return (
    <svg
      viewBox={`0 0 ${HEAP.width} ${HEAP.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={0}
        y={HEAP.floor}
        width={HEAP.width}
        height={HEAP.height - HEAP.floor}
        className="fill-current"
        fillOpacity={0.1}
      />
      {GRAINS.flatMap(([x, height, r], i) =>
        [-1, 0, 1].map((copy) => (
          <circle
            key={`${i}_${copy}`}
            cx={(x + copy * PERIOD) * HEAP.unit}
            cy={y(height)}
            r={r * HEAP.unit}
            className="fill-current"
            fillOpacity={0.22}
          />
        )),
      )}
      {spots.map((spot, i) => (
        <circle
          key={i}
          cx={(((spot.x % PERIOD) + PERIOD) % PERIOD) * HEAP.unit}
          cy={y(spot.y)}
          r={spot.lit ? 2.2 : 1.8}
          fill={spot.lit ? hue(MOON_HUE) : "currentColor"}
        />
      ))}
      <Way angle={half} side={sunSide} name={t("experiments.halfmoon.play.sun")} inward />
      <Way angle={half} side={sunSide > 0 ? -1 : 1} name={t("experiments.halfmoon.play.earth")} inward={false} />
      <text x={HEAP.width / 2} y={178} fontSize={12.5} textAnchor="middle" className="fill-current">
        {t("experiments.halfmoon.play.shade_line", { share: percent(shade, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame in its own units; `most` is the share at its top. */
const CHART = { width: 360, height: 212, left: 42, right: 350, top: 12, base: 172, most: 1.4 };
const DAYS = Array.from({ length: 241 }, (_, i) => -MOST_DAY + i / 10);

const chartX = (day: number) => CHART.left + ((day + MOST_DAY) / (2 * MOST_DAY)) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.base - (share / CHART.most) * (CHART.base - CHART.top);
const line = (days: readonly number[], share: (phase: number) => number) =>
  days.map((day) => `${chartX(day).toFixed(1)},${chartY(share(phaseDeg(day))).toFixed(1)}`).join(" ");
const LIT_LINE = line(DAYS, litShare);
const CHALK_LINE = line(DAYS, chalkShare);
const MOON_LINE = line(DAYS, moonShare);
const SURGE_LINE = line(
  DAYS.filter((day) => surge(phaseDeg(day)) > 1),
  (phase) => moonShare(phase) * surge(phase),
);

/** The days round full moon: the lit share, the chalk ball's light, the moon's with its surge dashed, and the night now. */
export function MonthChart({ day, shown }: { day: number; shown: HalfmoonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.halfmoon.chart.${key}`);
  const now = chartX(day);
  const curves = [
    { key: "lit", points: LIT_LINE, stroke: "currentColor", width: 1.5 },
    { key: "chalk", points: CHALK_LINE, stroke: hue(CHALK_HUE), width: 2 },
    { key: "moon", points: MOON_LINE, stroke: hue(MOON_HUE), width: 2.5 },
  ];
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.halfmoon.view_chart")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={CHART.left}
              y1={chartY(share)}
              x2={CHART.right}
              y2={chartY(share)}
              stroke="currentColor"
              strokeOpacity={share === 0 ? 1 : 0.25}
            />
            <text x={CHART.left - 5} y={chartY(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
              {percent(share, locale)}
            </text>
          </g>
        ))}
        {[-10, -5, 0, 5, 10].map((tick) => (
          <text
            key={tick}
            x={chartX(tick)}
            y={CHART.base + 15}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
          >
            {formatNumber(tick, 0, locale)}
          </text>
        ))}
        <text
          x={(CHART.left + CHART.right) / 2}
          y={CHART.base + 32}
          fontSize={11.5}
          textAnchor="middle"
          className="fill-current"
        >
          {c("axis")}
        </text>
        <line x1={now} y1={CHART.top} x2={now} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
        {curves.map((curve) => (
          <polyline key={curve.key} points={curve.points} fill="none" stroke={curve.stroke} strokeWidth={curve.width} />
        ))}
        <polyline points={SURGE_LINE} fill="none" stroke={hue(MOON_HUE)} strokeWidth={2} strokeDasharray="4 3" />
        <circle cx={now} cy={chartY(shown.moon)} r={4.5} fill={hue(MOON_HUE)} stroke="currentColor" />
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        {curves.map((curve) => (
          <li key={curve.key} className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-1 w-4 rounded" style={{ background: curve.stroke }} />
            {t(`experiments.halfmoon.play.bar_${curve.key}`)}
          </li>
        ))}
      </ul>
    </>
  );
}

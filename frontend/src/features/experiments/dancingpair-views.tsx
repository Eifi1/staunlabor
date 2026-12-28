/**
 * The drawings of the page of two bodies about their common point: `SceneView`, `BorderChart`, `BalanceView`.
 *
 * Apart from `dancingpair-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `dancingpair-sections.tsx` the text below it, and this file the drawings. Every length is the port's (`simulate/dancingpair.ts`), drawn
 * to scale but for a body that would be too small to see, which is a dot of a fixed size; the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PAIRS,
  PAIR_NAMES,
  RATIO,
  border,
  figures,
  type DancingpairFigures,
  type PairName,
  type Setup,
} from "./simulate/dancingpair";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the heavier body, purple for the lighter one, red for the point between them. */
const HEAVY_HUE = 2;
const LIGHT_HUE = 1;
const POINT_HUE = 4;

type Point = readonly [number, number];
/** What stands still in the drawing: the common point, or the heavier body. */
export type Seen = "point" | "heavy";

/** The scene in its own units: the whole pair on the left, the heavier body enlarged on the right, the legend under both. */
const SCENE = { width: 480, height: 362, legend: 346 } as const;
const PAIR_AT: Point = [128, 158];
const LENS_AT: Point = [364, 158];
/** The distance of the two centres on the left, and how far the heavier body and its circle reach on the right. */
const APART = 100;
const LENS = 100;
/** The least a body is drawn with, so that it can be seen. */
const LEAST = { heavy: 3.5, light: 2.5 } as const;

/** `r` away from a point, at an angle counted against the clock. */
const away = ([x, y]: Point, r: number, angle: number): Point => [x + r * Math.cos(angle), y - r * Math.sin(angle)];

/** Where the three stand, `per` units a kilometre, around what stands still at `at`. */
function places(shown: DancingpairFigures, seen: Seen, angle: number, at: Point, per: number) {
  if (seen === "heavy") {
    return {
      heavy: at,
      point: away(at, per * shown.heavy_path_km, angle),
      light: away(at, per * shown.apart_km, angle),
    };
  }
  return {
    heavy: away(at, per * shown.heavy_path_km, angle + Math.PI),
    point: at,
    light: away(at, per * shown.light_path_km, angle),
  };
}

function Label({ at: [x, y], children, strong }: { at: Point; children: string; strong?: boolean }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={strong ? 15 : 13}
      fontWeight={strong ? 600 : undefined}
      textAnchor="middle"
      className="fill-current"
    >
      {children}
    </text>
  );
}

/** A circle that something runs on. */
function Path({ at: [cx, cy], r, hue }: { at: Point; r: number; hue: string }) {
  return <circle cx={cx} cy={cy} r={r} fill="none" stroke={hue} strokeWidth={1.4} strokeDasharray="4 3" />;
}

/** The common point, in both parts of the scene the same. */
function Common({ at: [cx, cy], hue }: { at: Point; hue: string }) {
  return <circle cx={cx} cy={cy} r={3.6} fill={hue} stroke="var(--bg-surface-2)" strokeWidth={1} />;
}

/** The whole pair from above: both circles, the line that always runs through the point, and the distance. */
function PairView({ shown, seen, angle }: { shown: DancingpairFigures; seen: Seen; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.dancingpair.scene.${key}`);
  const per = APART / shown.apart_km;
  const { heavy, point, light } = places(shown, seen, angle, PAIR_AT, per);
  return (
    <g>
      <Label at={[PAIR_AT[0], 18]}>{s("pair")}</Label>
      <Path at={PAIR_AT} r={per * (seen === "heavy" ? shown.apart_km : shown.light_path_km)} hue={hue(LIGHT_HUE)} />
      <Path at={PAIR_AT} r={per * shown.heavy_path_km} hue={hue(seen === "heavy" ? POINT_HUE : HEAVY_HUE)} />
      <line x1={heavy[0]} y1={heavy[1]} x2={light[0]} y2={light[1]} stroke="currentColor" strokeOpacity={0.6} />
      <circle
        cx={heavy[0]}
        cy={heavy[1]}
        r={Math.max(LEAST.heavy, per * shown.heavy_km)}
        fill={hue(HEAVY_HUE)}
        stroke="currentColor"
      />
      <circle
        cx={light[0]}
        cy={light[1]}
        r={Math.max(LEAST.light, per * shown.light_km)}
        fill={hue(LIGHT_HUE)}
        stroke="currentColor"
      />
      <Common at={point} hue={hue(POINT_HUE)} />
      <Label at={[PAIR_AT[0], 300]}>{s("apart")}</Label>
      <Label at={[PAIR_AT[0], 320]} strong>
        {`${formatNumber(shown.apart_km, 0, locale)}\u00a0km`}
      </Label>
    </g>
  );
}

/** The heavier body as large as it fits with its circle: whether the point lies in it or outside it. */
function LensView({ shown, seen, angle }: { shown: DancingpairFigures; seen: Seen; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.dancingpair.scene.${key}`);
  const per = LENS / (shown.heavy_path_km + shown.heavy_km);
  const { heavy, point, light } = places(shown, seen, angle, LENS_AT, per);
  // Far outside the window for most pairs: only near ones are drawn, so that no circle of a million units is.
  const near = per * (shown.apart_km - shown.light_km) < 4 * LENS;
  return (
    <g>
      <Label at={[LENS_AT[0], 18]}>{s("lens")}</Label>
      <circle cx={LENS_AT[0]} cy={LENS_AT[1]} r={LENS + 6} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      <g clipPath="url(#dancingpair-lens)">
        <circle
          cx={heavy[0]}
          cy={heavy[1]}
          r={Math.max(LEAST.heavy, per * shown.heavy_km)}
          fill={hue(HEAVY_HUE)}
          fillOpacity={0.45}
          stroke={hue(HEAVY_HUE)}
          strokeWidth={1.6}
        />
        {near && (
          <circle
            cx={light[0]}
            cy={light[1]}
            r={Math.max(LEAST.light, per * shown.light_km)}
            fill={hue(LIGHT_HUE)}
            fillOpacity={0.45}
            stroke={hue(LIGHT_HUE)}
            strokeWidth={1.6}
          />
        )}
        <Path at={LENS_AT} r={per * shown.heavy_path_km} hue={hue(seen === "heavy" ? POINT_HUE : HEAVY_HUE)} />
        <line x1={heavy[0]} y1={heavy[1]} x2={point[0]} y2={point[1]} stroke="currentColor" strokeWidth={1.4} />
        <circle cx={heavy[0]} cy={heavy[1]} r={2.4} fill="currentColor" />
        <Common at={point} hue={hue(POINT_HUE)} />
      </g>
      <Label at={[LENS_AT[0], 300]}>{s("from_middle")}</Label>
      <Label at={[LENS_AT[0], 320]} strong>
        {`${formatNumber(shown.heavy_path_km, 0, locale)}\u00a0km`}
      </Label>
    </g>
  );
}

/** The two bodies and their common point from above, `round` the way round in turns; on the right the heavier body enlarged. */
export function SceneView({
  pair,
  shown,
  seen,
  round,
}: {
  pair: PairName;
  shown: DancingpairFigures;
  seen: Seen;
  round: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const angle = 2 * Math.PI * round;
  const legend = [
    { x: 24, colour: hue(HEAVY_HUE), name: t(`experiments.dancingpair.names.${pair}.heavy`) },
    { x: 144, colour: hue(LIGHT_HUE), name: t(`experiments.dancingpair.names.${pair}.light`) },
    { x: 264, colour: hue(POINT_HUE), name: t("experiments.dancingpair.scene.point") },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dancingpair.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="dancingpair-lens">
          <circle cx={LENS_AT[0]} cy={LENS_AT[1]} r={LENS + 6} />
        </clipPath>
      </defs>
      <PairView shown={shown} seen={seen} angle={angle} />
      <LensView shown={shown} seen={seen} angle={angle} />
      {legend.map(({ x, colour, name }) => (
        <g key={x}>
          <circle cx={x} cy={SCENE.legend - 4.5} r={5} fill={colour} />
          <text x={x + 11} y={SCENE.legend} fontSize={13} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame: the ratio of the masses to the right, the distance in radii of the heavier body upwards, both by powers of ten. */
const CHART = { width: 360, height: 250, left: 40, right: 340, top: 26, base: 200, decades: 4 } as const;
const chartX = (ratio: number) => CHART.right - (Math.log10(ratio) / Math.log10(RATIO[0])) * (CHART.right - CHART.left);
const chartY = (radii: number) => CHART.base - (Math.log10(radii) / CHART.decades) * (CHART.base - CHART.top);
const ACROSS = [
  [1e-6, "10⁻⁶"],
  [1e-4, "10⁻⁴"],
  [1e-2, "10⁻²"],
  [1, "1"],
] as const;
const UP = [
  [1, "1"],
  [10, "10"],
  [100, "100"],
  [1000, "1000"],
  [10_000, "10⁴"],
] as const;
/** Where each pair's name stands beside its dot, clear of the line. */
const NAME_AT: Readonly<Record<PairName, { dx: number; dy: number; anchor: "start" | "middle" | "end" }>> = {
  pluto: { dx: 7, dy: -3, anchor: "start" },
  moon: { dx: -7, dy: 14, anchor: "end" },
  jupiter: { dx: 9, dy: 1, anchor: "start" },
  earth: { dx: 0, dy: 19, anchor: "middle" },
};

/** The line on which the point lies at the heavier body's surface, from the top of the chart to equal masses. */
const BORDER = Array.from({ length: 41 }, (_, k) => {
  // It leaves the chart where the distance is ten thousand radii.
  const ratio = (1 / 9999) ** (1 - k / 40);
  return `${chartX(ratio).toFixed(1)},${chartY(border(ratio)).toFixed(1)}`;
}).join(" ");

/** Masses and distance together: above the line the point lies between the two, below it inside the heavier one. A ring for the setting. */
export function BorderChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.dancingpair.chart.${key}`);
  const radii = (setup.distance * PAIRS[setup.pair].apart_km) / PAIRS[setup.pair].heavy_km;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dancingpair.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={`${BORDER} ${CHART.right},${CHART.top}`} fill={hue(POINT_HUE)} fillOpacity={0.14} />
      {UP.map(([value, word]) => (
        <g key={word}>
          <line
            x1={CHART.left}
            y1={chartY(value)}
            x2={CHART.right}
            y2={chartY(value)}
            stroke="currentColor"
            strokeOpacity={value === 1 ? 1 : 0.15}
          />
          <text x={CHART.left - 5} y={chartY(value) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {word}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ACROSS.map(([value, word]) => (
        <text
          key={word}
          x={chartX(value)}
          y={CHART.base + 15}
          fontSize={11}
          textAnchor="middle"
          className="fill-current"
        >
          {word}
        </text>
      ))}
      <polyline points={BORDER} fill="none" stroke={hue(POINT_HUE)} strokeWidth={2} />
      <text x={8} y={15} fontSize={11} className="fill-current">
        {c("up")}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {c("across")}
      </text>
      <text x={268} y={46} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {c("between")}
      </text>
      <text x={130} y={172} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {c("inside")}
      </text>
      {PAIR_NAMES.map((name) => {
        const { ratio, apart_km, heavy_km } = PAIRS[name];
        const { dx, dy, anchor } = NAME_AT[name];
        const [x, y] = [chartX(ratio), chartY(apart_km / heavy_km)];
        return (
          <g key={name}>
            <circle cx={x} cy={y} r={3.4} fill={hue(LIGHT_HUE)} stroke="currentColor" />
            <text x={x + dx} y={y + dy} fontSize={11} textAnchor={anchor} className="fill-current">
              {t(`experiments.dancingpair.names.${name}.light`)}
            </text>
          </g>
        );
      })}
      <circle cx={chartX(setup.ratio)} cy={chartY(radii)} r={6.5} fill="none" stroke="currentColor" strokeWidth={2} />
    </svg>
  );
}

/** The balance in its own units: the beam between the two centres, its support where the point is. */
const BEAM = { width: 480, height: 162, left: 48, right: 440, y: 72 } as const;
const REAL: Setup = { pair: "pluto", ratio: PAIRS.pluto.ratio, distance: 1 };

/** Pluto and Charon on a beam as long as their distance: it balances on the common point. */
export function BalanceView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(REAL);
  const { left, right, y } = BEAM;
  const support = left + ((right - left) * shown.heavy_path_km) / shown.apart_km;
  const km = (value: number) => `${formatNumber(value, 0, locale)}\u00a0km`;
  const arms = [
    { from: left, to: support, words: km(shown.heavy_path_km) },
    { from: support, to: right, words: km(shown.light_path_km) },
  ];
  return (
    <svg
      viewBox={`0 0 ${BEAM.width} ${BEAM.height}`}
      role="img"
      aria-label={t("experiments.dancingpair.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeWidth={4} />
      <circle cx={left} cy={y} r={24} fill={hue(HEAVY_HUE)} stroke="currentColor" />
      <circle cx={right} cy={y} r={12} fill={hue(LIGHT_HUE)} stroke="currentColor" />
      <polygon
        points={`${support},${y + 2} ${support - 11},${y + 28} ${support + 11},${y + 28}`}
        fill={hue(POINT_HUE)}
        stroke="currentColor"
      />
      <Label at={[left + 12, 32]}>
        {t("experiments.dancingpair.balance.heavy", { mass: formatNumber(1 / PAIRS.pluto.ratio, 1, locale) })}
      </Label>
      <Label at={[right - 12, 32]}>{t("experiments.dancingpair.balance.light")}</Label>
      {arms.map(({ from, to, words }) => (
        <g key={from}>
          <path
            d={`M${from + 1},${y + 40} V${y + 50} H${to - 1} V${y + 40}`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.7}
          />
          <Label at={[(from + to) / 2, y + 70]}>{words}</Label>
        </g>
      ))}
    </svg>
  );
}

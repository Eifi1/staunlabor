/**
 * The drawings of the balloon's page: `WallView`, `AngleChart`, `ForcesView`, `GapChart`, and how a force is written.
 *
 * Apart from `clingballoon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `clingballoon-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/clingballoon.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DENSITY_UC,
  RADIUS_M,
  figures,
  lastsMin,
  pullAtMn,
  type Balloon,
  type ClingFigures,
} from "./simulate/clingballoon";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A force as the page writes it: tenths below 100 mN, whole millinewtons from there. */
export function forceText(millinewtons: number, locale: string): string {
  return `${formatNumber(millinewtons, millinewtons < 99.95 ? 1 : 0, locale)}${NBSP}mN`;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
type Point = readonly [number, number];
const at = ([x, y]: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;
const curveOf = (points: Point[]) => points.map((point, k) => `${k ? "L" : "M"}${at(point)}`).join(" ");

/** The scene in its own units: the wall's surface, where the balloon's middle hangs at first, its radius, where it lies. */
const SCENE = {
  width: 520,
  height: 320,
  wall: 120,
  high: 92,
  radius: 70,
  floor: 302,
  fallen: 370,
  words: 292,
} as const;
/** The charges' signs: how far inside the balloon's edge and the wall's, how far apart, half as long as they are drawn. */
const SIGNS = { inside: 9, apart: 10, half: 3.5 } as const;

interface Shown {
  balloon: Balloon;
  shown: ClingFigures;
}

/** Where the spot's signs stand, as angles from the spot's middle, rad: more of them on a larger spot. */
function signAngles(spotCm: number): number[] {
  const half = spotCm / 100 / RADIUS_M;
  const count = Math.max(3, Math.round((2 * half * SCENE.radius) / SIGNS.apart));
  return Array.from({ length: count }, (_, k) => half * ((2 * k + 1) / count - 1));
}

/** The balloon round `middle`, turned clockwise by `turned` (rad): its skin, its knot, the rubbed spot with its charge. */
function Rubber({ middle, turned, balloon, shown }: { middle: Point; turned: number } & Shown) {
  const hue = useChartHue();
  const { radius } = SCENE;
  const half = balloon.spot_cm / 100 / RADIUS_M;
  /** On a circle of `r` round the middle, `up` radians above the point nearest the wall when the balloon is fresh. */
  const on = (r: number, up: number): Point => [
    middle[0] - r * Math.cos(up + turned),
    middle[1] - r * Math.sin(up + turned),
  ];
  const knot = -Math.PI / 2;
  const left = 0.25 + 0.75 * (shown.density_uc / DENSITY_UC[1]);
  return (
    <g>
      <circle
        cx={middle[0]}
        cy={middle[1]}
        r={radius}
        fill={hue(1)}
        fillOpacity={0.22}
        stroke={hue(1)}
        strokeWidth={2.5}
      />
      <path
        d={`M${at(on(radius, knot))} L${at(on(radius + 11, knot - 0.09))} L${at(on(radius + 11, knot + 0.09))} Z`}
        fill={hue(1)}
      />
      <path
        d={`M${at(on(radius, half))} A${radius},${radius} 0 0 0 ${at(on(radius, -half))}`}
        fill="none"
        stroke={hue(0)}
        strokeWidth={5}
      />
      {signAngles(balloon.spot_cm).map((up) => {
        const [x, y] = on(radius - SIGNS.inside, up);
        return (
          <path
            key={up}
            d={`M${x - SIGNS.half},${y} h${2 * SIGNS.half}`}
            stroke={hue(0)}
            strokeOpacity={left}
            strokeWidth={2.2}
          />
        );
      })}
    </g>
  );
}

/** The charge drawn forth in the wall, opposite the spot's: fainter where the wall answers less. */
function WallCharge({ balloon, shown, middle }: Shown & { middle: number }) {
  const hue = useChartHue();
  const strength = shown.image_share * (0.25 + 0.75 * (shown.density_uc / DENSITY_UC[1]));
  const x = SCENE.wall - SIGNS.inside;
  return (
    <g stroke={hue(2)} strokeOpacity={0.3 + 0.7 * strength} strokeWidth={2.2} data-testid="wall-charge">
      {signAngles(balloon.spot_cm).map((up) => {
        const y = middle - (SCENE.radius - SIGNS.inside) * Math.sin(up + radians(shown.angle_deg));
        return (
          <path key={up} d={`M${x - SIGNS.half},${y} h${2 * SIGNS.half} M${x},${y - SIGNS.half} v${2 * SIGNS.half}`} />
        );
      })}
    </g>
  );
}

/** The balloon at the wall, rolled down by its angle; fallen, it lies on the floor, dashed where it hung last. */
export function WallView({ balloon, shown }: Shown) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.clingballoon.scene.${key}`, values);
  const { wall, radius, floor, words } = SCENE;
  const angle = radians(shown.angle_deg);
  const middle: Point = [wall + radius, SCENE.high + radius * angle];
  const spot: Point = [middle[0] - radius * Math.cos(angle), middle[1] - radius * Math.sin(angle)];
  const rows = shown.holds
    ? [
        s("time", { minutes: formatNumber(balloon.time_min, 1, locale) }),
        s("pull", { force: forceText(shown.pull_mn, locale) }),
        s("weight", { force: forceText(shown.weight_mn, locale) }),
        s("angle", { angle: formatNumber(shown.angle_deg, 1, locale) }),
      ]
    : [
        s("weight", { force: forceText(shown.weight_mn, locale) }),
        s("least", { force: forceText(shown.least_mn, locale) }),
      ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.clingballoon.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={0} width={wall} height={floor} fill="currentColor" fillOpacity={0.12} />
      <path d={`M${wall},0 V${floor} H${SCENE.width}`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={8} y={26} fontSize={14} className="fill-current">
        {t(`experiments.clingballoon.play.walls.${balloon.wall}`)}
      </text>
      {shown.holds ? (
        <g data-testid="hanging">
          <WallCharge balloon={balloon} shown={shown} middle={middle[1]} />
          <Rubber middle={middle} turned={angle} balloon={balloon} shown={shown} />
          <path d={`M${at(middle)} H${wall}`} stroke="currentColor" strokeWidth={1.2} />
          <path d={`M${at(middle)} L${at(spot)}`} stroke={hue(0)} strokeWidth={1.5} strokeDasharray="4 3" />
          <circle cx={middle[0]} cy={middle[1]} r={3} fill="currentColor" />
        </g>
      ) : (
        <g data-testid="fallen">
          <circle
            cx={middle[0]}
            cy={middle[1]}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="4 5"
          />
          <Rubber middle={[SCENE.fallen, floor - radius]} turned={3.6} balloon={balloon} shown={shown} />
        </g>
      )}
      <g fontSize={15} className="fill-current">
        {rows.map((row, k) => (
          <text key={row} x={words} y={34 + 24 * k}>
            {row}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** A chart in its own units; its legend stands above it. */
const CHART = { width: 340, height: 250, left: 46, right: 322, top: 58, base: 202 } as const;
const SAMPLES = 60;

/** The next round number up. */
function roundUp(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 3, 4, 6, 8].find((m) => m * ten >= value) ?? 10) * ten;
}

interface Tick {
  value: number;
  text: string;
}

/** The legend's two rows, the frame and the axes' numbers, the same for both charts. */
function ChartFrame({
  rows,
  ticks,
  levels,
  x,
  y,
  axis,
}: {
  rows: readonly { text: string; colour: string; dash?: string }[];
  ticks: readonly Tick[];
  levels: readonly Tick[];
  x: (value: number) => number;
  y: (value: number) => number;
  axis: string;
}) {
  return (
    <g fontSize={12} className="fill-current">
      {rows.map(({ text, colour, dash }, k) => (
        <g key={text}>
          <path d={`M10,${14 + 18 * k} h22`} stroke={colour} strokeWidth={3} strokeDasharray={dash} />
          <text x={38} y={18 + 18 * k}>
            {text}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {levels.map(({ value, text }) => (
        <text key={value} x={CHART.left - 6} y={y(value) + 4} textAnchor="end">
          {text}
        </text>
      ))}
      {ticks.map(({ value, text }) => (
        <text key={value} x={x(value)} y={CHART.base + 17} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 37} textAnchor="end">
        {axis}
      </text>
    </g>
  );
}

/** The angles' chart ends above the largest tipping angle, 27.8 degrees. */
const STEEPEST_DEG = 30;

/** How far the balloon has rolled, over the time since rubbing, up to its fall; no curve if it never holds. */
export function AngleChart({ balloon, shown }: Shown) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.clingballoon.chart.${key}`);
  const fresh = useMemo(() => figures({ ...balloon, time_min: 0 }), [balloon]);
  const lasts = shown.lasts_min;
  const end = roundUp(Math.max(0.5, lasts > 0 ? 1.15 * lasts : balloon.half_life_min));
  const x = (minutes: number) => CHART.left + (minutes / end) * (CHART.right - CHART.left);
  const y = (degrees: number) => CHART.base - (degrees / STEEPEST_DEG) * (CHART.base - CHART.top);
  const curve = Array.from({ length: SAMPLES + 1 }, (_, k): Point => {
    const angle = fresh.angle_deg + ((shown.last_deg - fresh.angle_deg) * k) / SAMPLES;
    return [x(Math.max(0, lastsMin(balloon, radians(angle)))), y(angle)];
  });
  const number = (value: number) => formatNumber(value, Number.isInteger(value) ? 0 : 1, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.clingballoon.view_angle")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame
        rows={[
          { text: c("angle"), colour: hue(0) },
          { text: c(shown.slides ? "slides" : "rolls"), colour: hue(2), dash: "7 4" },
        ]}
        ticks={[0, end / 2, end].map((value) => ({ value, text: number(value) }))}
        levels={[0, 10, 20, 30].map((value) => ({ value, text: `${number(value)}°` }))}
        x={x}
        y={y}
        axis={c("time")}
      />
      <path
        d={`M${CHART.left},${y(shown.last_deg)} H${CHART.right}`}
        stroke={hue(2)}
        strokeWidth={2}
        strokeDasharray="7 4"
      />
      {lasts > 0 && <path d={curveOf(curve)} fill="none" stroke={hue(0)} strokeWidth={2.5} data-testid="angles" />}
      {shown.holds && (
        <circle cx={x(balloon.time_min)} cy={y(shown.angle_deg)} r={5} fill={hue(0)} stroke="currentColor" />
      )}
    </svg>
  );
}

/** The forces' drawing in its own units: the wall's surface, the balloon's middle and radius, and an angle that shows well. */
const FORCES = { width: 340, height: 240, wall: 70, middle: [170, 128] as Point, radius: 100, angle: 24 } as const;

/** An arrow along x or y from `from` to `to`. */
function Arrow({ from, to, colour }: { from: Point; to: Point; colour: string }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const way: Point = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const neck: Point = [to[0] - 11 * way[0], to[1] - 11 * way[1]];
  return (
    <g stroke={colour} fill={colour}>
      <path d={`M${at(from)} L${at(neck)}`} strokeWidth={3} />
      <path
        d={`M${at(to)} L${at([neck[0] - 5 * way[1], neck[1] + 5 * way[0]])} L${at([neck[0] + 5 * way[1], neck[1] - 5 * way[0]])} Z`}
      />
    </g>
  );
}

/** Weight and pull with their two lever arms about the place where the balloon touches the wall; the same for every setting. */
export function ForcesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { wall, middle, radius, angle } = FORCES;
  const spot: Point = [middle[0] - radius * Math.cos(radians(angle)), middle[1] - radius * Math.sin(radians(angle))];
  return (
    <svg
      viewBox={`0 0 ${FORCES.width} ${FORCES.height}`}
      role="img"
      aria-label={t("experiments.clingballoon.view_forces")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={0} width={wall} height={FORCES.height} fill="currentColor" fillOpacity={0.12} />
      <path d={`M${wall},0 V${FORCES.height}`} stroke="currentColor" strokeWidth={1.5} />
      <circle
        cx={middle[0]}
        cy={middle[1]}
        r={radius}
        fill={hue(1)}
        fillOpacity={0.18}
        stroke={hue(1)}
        strokeWidth={2}
      />
      <path d={`M${at(middle)} H${wall}`} stroke="currentColor" />
      <path d={`M${at(middle)} L${at(spot)}`} stroke="currentColor" strokeDasharray="4 3" />
      <circle cx={wall} cy={middle[1]} r={4} fill="currentColor" />
      <Arrow from={spot} to={[14, spot[1]]} colour={hue(0)} />
      <Arrow from={middle} to={[middle[0], middle[1] + 70]} colour={hue(2)} />
      <g fontSize={16} fontStyle="italic" className="fill-current">
        <text x={26} y={spot[1] - 10}>
          F
        </text>
        <text x={middle[0] + 10} y={middle[1] + 64}>
          W
        </text>
        <text x={114} y={middle[1] + 20}>
          R
        </text>
        <text x={84} y={middle[1] - 8} fontSize={14}>
          Rθ
        </text>
      </g>
    </svg>
  );
}

/** The gaps' chart, cm: from a hand's breadth down to where the round balloon could not come closer anyway. */
const GAPS_CM = { from: 0.25, to: 10 } as const;

/** What the wall pulls with on the fresh spot, held flat before it, over the distance; beside it the balloon's weight. */
export function GapChart({ balloon, shown }: Shown) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.clingballoon.chart.${key}`);
  const pulls = useMemo(
    () =>
      Array.from({ length: SAMPLES + 1 }, (_, k): Point => {
        // Closer together near the wall, where the pull changes fast.
        const gap = GAPS_CM.from + (GAPS_CM.to - GAPS_CM.from) * (k / SAMPLES) ** 2;
        return [gap, pullAtMn(balloon, gap)];
      }),
    [balloon],
  );
  const most = roundUp(Math.max(pulls[0][1], 1.2 * shown.weight_mn));
  const x = (gap: number) => CHART.left + (gap / GAPS_CM.to) * (CHART.right - CHART.left);
  const y = (force: number) => CHART.base - (force / most) * (CHART.base - CHART.top);
  const tick = (value: number): Tick => ({ value, text: formatNumber(value, Number.isInteger(value) ? 0 : 1, locale) });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.clingballoon.view_gap")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame
        rows={[
          { text: c("pull"), colour: hue(0) },
          { text: c("weight"), colour: hue(2), dash: "7 4" },
        ]}
        ticks={[0, 2, 4, 6, 8, 10].map(tick)}
        levels={[0, most / 2, most].map(tick)}
        x={x}
        y={y}
        axis={c("gap")}
      />
      <path
        d={`M${CHART.left},${y(shown.weight_mn)} H${CHART.right}`}
        stroke={hue(2)}
        strokeWidth={2}
        strokeDasharray="7 4"
      />
      <path
        d={curveOf(pulls.map(([gap, pull]): Point => [x(gap), y(pull)]))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
    </svg>
  );
}

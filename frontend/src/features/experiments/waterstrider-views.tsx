/**
 * The drawings of the page of the runner on the water: `StriderView`, `DimpleView`, `ReserveChart`.
 *
 * Apart from `waterstrider-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `waterstrider-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/waterstrider.ts`); the animal is a sketch with its dimples exaggerated, the cut through the leg is to scale, and
 * the captions say so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANIMALS, figures, surface, type Animal, type Setup, type WaterstriderFigures } from "./simulate/waterstrider";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const WATER_HUE = 0;
const BODY_HUE = 1;
const RIDER_HUE = 3;

/** The animals' names, the same in every language. */
export const LATIN: Readonly<Record<Animal, string>> = {
  paludum: `A.${NBSP}paludum`,
  tigrina: `P.${NBSP}tigrina`,
  gigas: `G.${NBSP}gigas`,
};

/** How many digits tell a load and what the surface can carry apart: two, or more where two would read alike. */
export function forceDigits(shown: WaterstriderFigures): number {
  for (const digits of [2, 3]) {
    if (shown.load_mn.toFixed(digits) !== shown.most_mn.toFixed(digits)) return digits;
  }
  return 4;
}

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The animal from the side, on water at `level`; sunk, it lies `sunk` lower. */
const SCENE = { width: 360, height: 270, x: 180, level: 164, body: 118, sunk: 92, deep: 26 } as const;
/** How many riders lie side by side, and how high a layer of them is. */
const PILE = { across: 5, layer: 10 } as const;

/** The dimples as they are drawn: a dent this deep at each foot, its rim gone after a few of its widths. */
function waterLine(feet: readonly number[], deep: number): string {
  const y = (x: number) => SCENE.level + feet.reduce((dent, foot) => dent + deep / (1 + ((x - foot) / 13) ** 4), 0);
  return Array.from({ length: 121 }, (_, k) => point(k * 3, y(k * 3))).join(" ");
}

/** One of those on its back: a body with a head. */
function Rider({ x, y, half }: { x: number; y: number; half: number }) {
  const hue = useChartHue();
  return (
    <g fill={hue(RIDER_HUE)} data-testid="rider">
      <ellipse cx={x} cy={y} rx={half * 0.84} ry={3.6} />
      <circle cx={x + half * 0.84} cy={y - 0.5} r={2.6} />
    </g>
  );
}

/** The water strider with its load, its feet in their dimples, or under the water it has broken through. */
export function StriderView({ setup, shown }: { setup: Setup; shown: WaterstriderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Drawn larger with its size, but not in proportion: ten times lie between the sliders' ends.
  const half = 36 + 12 * Math.log2(setup.times);
  const feet = [-2.35, -1.75, 1.55, 2.15].map((share) => SCENE.x + share * half);
  const deep = shown.depth_mm === null ? 0 : SCENE.deep * Math.sqrt(shown.depth_mm / 3.9);
  const lower = shown.floats ? 0 : SCENE.sunk;
  const line = waterLine(feet, deep);
  const digits = forceDigits(shown);
  const force = (key: string, mn: number) =>
    t(`experiments.waterstrider.scene.${key}`, { force: formatNumber(mn, digits, locale) });
  const wide = (1.7 * half) / PILE.across;
  const riders = Array.from({ length: setup.riders }, (_, k) => {
    const row = Math.floor(k / PILE.across);
    const inRow = Math.min(PILE.across, setup.riders - row * PILE.across);
    return {
      x: SCENE.x + ((k % PILE.across) - (inRow - 1) / 2) * wide,
      y: SCENE.body - 12 - row * PILE.layer,
    };
  });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.waterstrider.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${line} ${SCENE.width},${SCENE.height} 0,${SCENE.height}`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.2}
      />
      <polyline points={line} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} />
      <g transform={`translate(0 ${lower})`} data-testid={shown.floats ? "stands" : "sunk"}>
        <g fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          {feet.map((foot, k) => {
            const side = k < 2 ? -1 : 1;
            const hip = SCENE.x + side * half * (k === 0 || k === 3 ? 0.2 : 0.35);
            const knee = SCENE.x + (foot - SCENE.x) * 0.62;
            const sole = SCENE.level + deep - 2;
            return (
              <path
                key={foot}
                d={`M${point(hip, SCENE.body)} L${point(knee, SCENE.body - 16)} L${point(foot - side * 5, sole)} h${side * 12}`}
              />
            );
          })}
          <path
            d={`M${point(SCENE.x + half * 0.8, SCENE.body)} l${point(half * 0.2, 14)} l${point(half * 0.22, 20)}`}
          />
        </g>
        <ellipse cx={SCENE.x} cy={SCENE.body} rx={half} ry={7} fill={hue(BODY_HUE)} />
        <circle cx={SCENE.x + half} cy={SCENE.body - 1} r={5} fill={hue(BODY_HUE)} />
        {riders.map((rider) => (
          <Rider key={`${rider.x} ${rider.y}`} x={rider.x} y={rider.y} half={wide / 2} />
        ))}
      </g>
      <g fontSize={13} className="fill-current">
        <text x={10} y={20}>
          {force("load", shown.load_mn)}
        </text>
        <text x={10} y={38}>
          {force("most", shown.most_mn)}
        </text>
      </g>
    </svg>
  );
}

/** The cut across one leg: 20 units to a millimetre, the level of the water at `level`. */
const CUT = { width: 360, height: 196, x: 180, level: 56, mm: 20, pull: 54 } as const;

/** An arrow from a point, `long` with its head, turned upwards by `slope` degrees to the right or the left. */
function Pull({ x, y, long, slope, left }: { x: number; y: number; long: number; slope: number; left: boolean }) {
  return (
    <g
      transform={`translate(${point(x, y)}) scale(${left ? -1 : 1} 1) rotate(${(-slope).toFixed(1)})`}
      stroke="currentColor"
      fill="currentColor"
      data-testid="pull"
    >
      <line x1={6} y1={0} x2={long - 7} y2={0} strokeWidth={3} />
      <path d={`M${(long - 9).toFixed(1)},-5 v10 l9,-5 z`} stroke="none" />
    </g>
  );
}

/** A leg cut across in its dimple, to scale: the surface, its two pulls, and how deep a dimple can get. */
export function DimpleView({ setup, shown }: { setup: Setup; shown: WaterstriderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.waterstrider.dimple.${key}`, values);
  const mm = (value: number) => formatNumber(value, 2, locale);
  const down = (depth: number) => CUT.level + depth * CUT.mm;
  const side = shown.slope_deg === null ? [] : surface(setup, shown.slope_deg, 49);
  const right = side.map(([x, depth]) => point(CUT.x + x * CUT.mm, down(depth)));
  const left = side.map(([x, depth]) => point(CUT.x - x * CUT.mm, down(depth))).reverse();
  const line = [`0,${CUT.level}`, ...left, ...right, `${CUT.width},${CUT.level}`].join(" ");
  const leg = shown.depth_mm === null ? CUT.height - 14 : down(shown.depth_mm);
  const deepest = down(shown.deepest_mm);
  const long = (setup.tension_mn_m / 72.8) * CUT.pull;
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.waterstrider.view_dimple")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${line} ${CUT.width},${CUT.height} 0,${CUT.height}`} fill={hue(WATER_HUE)} fillOpacity={0.2} />
      <polyline points={line} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2.5} />
      {shown.deepest_mm > 0 && (
        <line
          x1={10}
          y1={deepest}
          x2={CUT.width - 10}
          y2={deepest}
          stroke="currentColor"
          strokeWidth={1.2}
          strokeDasharray="4 4"
        />
      )}
      {shown.slope_deg !== null && (
        <>
          <Pull x={CUT.x} y={leg} long={long} slope={shown.slope_deg} left={false} />
          <Pull x={CUT.x} y={leg} long={long} slope={shown.slope_deg} left />
        </>
      )}
      <circle cx={CUT.x} cy={leg} r={5} fill={hue(BODY_HUE)} stroke="currentColor" strokeWidth={1.2} />
      <g fontSize={13} className="fill-current">
        <text x={10} y={20}>
          {shown.depth_mm === null ? c("none") : c("now", { depth: mm(shown.depth_mm) })}
        </text>
        {shown.deepest_mm > 0 && (
          <text x={CUT.width - 10} y={deepest + 17} textAnchor="end">
            {c("deepest", { depth: mm(shown.deepest_mm) })}
          </text>
        )}
        <path d={`M12,${CUT.height - 12} h${2 * CUT.mm} m0,-4 v8 m${-2 * CUT.mm},0 v-8`} stroke="currentColor" />
        <text x={18 + 2 * CUT.mm} y={CUT.height - 8}>{`2${NBSP}mm`}</text>
      </g>
    </svg>
  );
}

/** Both axes in powers of ten: 1 mg to 100 g across, a tenth to a hundred times upwards. */
const CHART = {
  width: 360,
  height: 226,
  left: 40,
  right: 346,
  top: 30,
  base: 182,
  decades: 5,
  low: -1,
  high: 2,
} as const;
/** Where each animal's name stands beside its dot. */
const NAMES: Readonly<Record<Animal, { dx: number; dy: number; anchor: "start" | "end" }>> = {
  paludum: { dx: -12, dy: 8, anchor: "end" },
  tigrina: { dx: -4, dy: 18, anchor: "end" },
  gigas: { dx: 6, dy: -8, anchor: "start" },
};

/**
 * How many times its load the surface could carry, over the animal's own mass: the three measured animals as dots, the chosen
 * one's shape made larger and smaller as a line (its reserve falls as the mass to the power of two thirds), the reader's as a
 * ring, and at 1 the line below which it sinks.
 */
export function ReserveChart({ setup, shown }: { setup: Setup; shown: WaterstriderFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.waterstrider.chart.${key}`);
  const x = (mg: number) => CHART.left + (Math.log10(mg) / CHART.decades) * (CHART.right - CHART.left);
  const y = (times: number) => {
    const share = (Math.log10(Math.max(times, 10 ** CHART.low)) - CHART.low) / (CHART.high - CHART.low);
    return CHART.base - share * (CHART.base - CHART.top);
  };
  const line = Array.from({ length: 101 }, (_, k) => 10 ** ((k / 100) * CHART.decades))
    .map((mg) => [mg, shown.margin * (mg / shown.mass_mg) ** (-2 / 3)] as const)
    .filter(([, times]) => times >= 0.1 && times <= 100)
    .map(([mg, times]) => point(x(mg), y(times)));
  const animals = (Object.keys(ANIMALS) as Animal[]).map((animal) => {
    const own = figures({ ...setup, animal, times: 1, riders: 0 });
    return { animal, at: x(own.mass_mg), margin: own.margin };
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.waterstrider.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={y(1)}
        width={CHART.right - CHART.left}
        height={CHART.base - y(1)}
        fill={hue(WATER_HUE)}
        fillOpacity={0.2}
      />
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <polyline points={line.join(" ")} fill="none" stroke={hue(BODY_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      {animals.map(({ animal, at, margin }) => (
        <g key={animal}>
          <circle cx={at} cy={y(margin)} r={4} fill={hue(BODY_HUE)} />
          {margin > 0 && (
            <text
              x={at + NAMES[animal].dx}
              y={y(margin) + NAMES[animal].dy}
              textAnchor={NAMES[animal].anchor}
              fontSize={11}
              fontStyle="italic"
              className="fill-current"
            >
              {LATIN[animal]}
            </text>
          )}
        </g>
      ))}
      <circle
        cx={x(shown.mass_mg)}
        cy={y(shown.most_mn / shown.load_mn)}
        r={7}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        data-testid="here"
      />
      <g fontSize={12} className="fill-current">
        <text x={8} y={16}>
          {c("reserve")}
        </text>
        <text x={CHART.right - 6} y={y(1) - 6} textAnchor="end">
          {c("stands")}
        </text>
        <text x={CHART.right - 6} y={y(1) + 16} textAnchor="end">
          {c("sinks")}
        </text>
        {[0.1, 1, 10, 100].map((times) => (
          <text key={times} x={CHART.left - 6} y={y(times) + 4} textAnchor="end">
            {formatNumber(times, times < 1 ? 1 : 0, locale)}
          </text>
        ))}
        {[1, 100, 10_000].map((mg) => (
          <text key={mg} x={x(mg)} y={CHART.base + 16} textAnchor="middle">
            {formatNumber(mg, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
          {c("mass")}
        </text>
      </g>
    </svg>
  );
}

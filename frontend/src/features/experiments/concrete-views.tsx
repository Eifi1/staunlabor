/**
 * The drawings of the concrete that hardens under water: `SceneView` (the wall cut through with its temperatures, and
 * the test cube in its water or dried), `CourseChart` (both over the 28 days) and `WaterView` (where a cubic metre's
 * water is, the trick), with the wall at a moment (`wallAt`).
 *
 * Apart from `concrete-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `concrete-sections.tsx` the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/concrete.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CELLS, CEMENT_KG_M3, END_H, STEP_H, cube, type Course, type CubeNow, type Setup } from "./simulate/concrete";
import { STAGE, VIEW_FRAME } from "./stage";

const FACE_HUE = 0;
const MIDDLE_HUE = 1;
const CUBE_HUE = 2;
/** The top of every temperature scale, °C: over the warmest wall the sliders allow, 85 °C. */
const TOP_C = 90;
/** The top of the strength's scale, MPa: over the strongest cube the sliders allow. */
const TOP_MPA = 50;

/** The wall's temperatures `hour` hours after mixing, on a straight line between two steps. */
export function wallAt(wall: Course, hour: number): number[] {
  const at = Math.min(wall.temps.length - 1, Math.max(0, hour / STEP_H));
  const i = Math.min(wall.temps.length - 2, Math.floor(at));
  return wall.temps[i].map((temp, k) => temp + (at - i) * (wall.temps[i + 1][k] - temp));
}

/** The words of one drawing, and a number in the reader's language. */
function useWords(part: string) {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    w: (key: string, o?: Record<string, string>) => t(`experiments.concrete.${part}.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The scene in its own units: the wall's middle, its pixels a metre, the temperatures' frame; the cube's tub. */
const SCENE = { width: 400, height: 250, left: 34, right: 250, middle: 142, perM: 44, top: 34, base: 206, tub: 331 };
const sceneY = (c: number) => SCENE.base - (c / TOP_C) * (SCENE.base - SCENE.top);

/** The wall cut through, warmer the more orange, with its temperatures drawn across it. */
function WallView({ setup, temps }: { setup: Setup; temps: number[] }) {
  const { w, n } = useWords("scene");
  const hue = useChartHue();
  const half = (setup.thick_m / 2) * SCENE.perM;
  // From one face through the middle to the other: the half the engine computes, mirrored.
  const across = Array.from({ length: 2 * CELLS + 1 }, (_, i) => temps[Math.abs(i - CELLS)]);
  const xOf = (i: number) => SCENE.middle + (half * (i - CELLS)) / CELLS;
  const strip = half / CELLS;
  return (
    <g>
      <rect
        x={SCENE.middle - half}
        y={SCENE.top}
        width={2 * half}
        height={SCENE.base - SCENE.top}
        fill="currentColor"
        fillOpacity={0.2}
      />
      {across.slice(1).map((temp, i) => (
        <rect
          key={i}
          x={xOf(i)}
          y={SCENE.top}
          width={strip}
          height={SCENE.base - SCENE.top}
          fill="#f97316"
          fillOpacity={0.75 * Math.min(1, Math.max(0, ((temp + across[i]) / 2 - 5) / 65))}
        />
      ))}
      <line x1={SCENE.left} y1={SCENE.base} x2={SCENE.right} y2={SCENE.base} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.base} stroke="currentColor" />
      {[0, 30, 60, 90].map((c) => (
        <text key={c} x={SCENE.left - 4} y={sceneY(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {n(c, 0)}
        </text>
      ))}
      <text x={SCENE.left - 4} y={18} fontSize={9} textAnchor="end" className="fill-current">
        °C
      </text>
      <line
        x1={SCENE.left}
        y1={sceneY(setup.air_c)}
        x2={SCENE.right}
        y2={sceneY(setup.air_c)}
        stroke={hue(FACE_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />
      <polyline
        points={across.map((temp, i) => `${xOf(i).toFixed(2)},${sceneY(temp).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(MIDDLE_HUE)}
        strokeWidth={2.5}
      />
      <text x={SCENE.middle} y={22} fontSize={13} textAnchor="middle" className="fill-current">
        {w("middle", { t: n(temps[0], 1) })}
      </text>
      <text x={SCENE.middle} y={222} fontSize={10} textAnchor="middle" className="fill-current">
        {w("wall", { d: n(setup.thick_m, 2) })}
      </text>
      <text x={SCENE.middle} y={237} fontSize={10} textAnchor="middle" fill={hue(FACE_HUE)}>
        {w("air", { t: n(setup.air_c, 0) })}
      </text>
    </g>
  );
}

/** The test cube: in its tub of water, or on a board above it once it is dried. */
function CubeView({ now, dry }: { now: CubeNow; dry: boolean }) {
  const { w, n } = useWords("scene");
  const x = SCENE.tub;
  const top = dry ? 50 : 140;
  return (
    <g>
      <rect x={x - 54} y={124} width={108} height={82} fill="#0ea5e9" fillOpacity={0.3} />
      <polyline
        points={`${x - 54},112 ${x - 54},206 ${x + 54},206 ${x + 54},112`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {dry && <line x1={x - 46} y1={107} x2={x + 46} y2={107} stroke="currentColor" strokeWidth={3} />}
      <rect
        x={x - 28}
        y={top}
        width={56}
        height={56}
        fill="currentColor"
        // The share that has reacted: from pale to stone.
        fillOpacity={0.25 + 0.6 * now.reacted}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={x} y={222} fontSize={10} textAnchor="middle" className="fill-current">
        {w("cube", { f: n(now.strength_mpa, 1) })}
      </text>
      <text x={x} y={237} fontSize={10} textAnchor="middle" className="fill-current">
        {w(dry ? "dry" : "wet")}
      </text>
    </g>
  );
}

/** The wall and the cube `hour` hours after mixing. */
export function SceneView({ setup, wall, hour }: { setup: Setup; wall: Course; hour: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.concrete.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WallView setup={setup} temps={wallAt(wall, hour)} />
      <CubeView now={cube(setup, hour)} dry={isDry(setup, hour)} />
    </svg>
  );
}

/** Whether the cube has been taken out of its water: at 28 days it stays in to the end. */
export function isDry(setup: Setup, hour: number): boolean {
  return 24 * setup.wet_d < END_H && hour >= 24 * setup.wet_d;
}

/** The chart in its own units: two frames over one axis of days. */
const CHART = {
  width: 400,
  height: 300,
  left: 40,
  right: 384,
  warmTop: 26,
  warmFoot: 128,
  hardTop: 168,
  hardFoot: 262,
};
const WEEKS = [0, 7, 14, 21, 28];
const chartX = (hour: number) => CHART.left + (hour / END_H) * (CHART.right - CHART.left);

/** One frame: its ticks, its unit over the left axis. */
function Frame({
  top,
  foot,
  most,
  ticks,
  unit,
}: Record<"top" | "foot" | "most", number> & { ticks: number[]; unit: string }) {
  const { n } = useWords("chart");
  const yOf = (v: number) => foot - (v / most) * (foot - top);
  return (
    <g>
      <line x1={CHART.left} y1={foot} x2={CHART.right} y2={foot} stroke="currentColor" />
      <line x1={CHART.left} y1={top} x2={CHART.left} y2={foot} stroke="currentColor" />
      {ticks.map((v) => (
        <text key={v} x={CHART.left - 4} y={yOf(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {n(v, 0)}
        </text>
      ))}
      <text x={CHART.left - 4} y={top - 10} fontSize={9} textAnchor="end" className="fill-current">
        {unit}
      </text>
    </g>
  );
}

/** The wall's middle and face, and the cube's strength beside one that stays in water, over the 28 days. */
export function CourseChart({ setup, wall, hour }: { setup: Setup; wall: Course; hour: number }) {
  const { t } = useTranslation();
  const { w, n } = useWords("chart");
  const hue = useChartHue();
  const warmY = (c: number) => CHART.warmFoot - (c / TOP_C) * (CHART.warmFoot - CHART.warmTop);
  const hardY = (f: number) => CHART.hardFoot - (f / TOP_MPA) * (CHART.hardFoot - CHART.hardTop);
  const temps = (node: number) =>
    wall.temps
      .flatMap((row, i) => (i % 4 === 0 ? [`${chartX(i * STEP_H).toFixed(1)},${warmY(row[node]).toFixed(1)}`] : []))
      .join(" ");
  const strengths = (of: Setup) =>
    Array.from({ length: 169 }, (_, i) => {
      const h = (i * END_H) / 168;
      return `${chartX(h).toFixed(1)},${hardY(cube(of, h).strength_mpa).toFixed(1)}`;
    }).join(" ");
  const x = chartX(hour);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.concrete.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Frame top={CHART.warmTop} foot={CHART.warmFoot} most={TOP_C} ticks={[0, 30, 60, 90]} unit="°C" />
      <Frame top={CHART.hardTop} foot={CHART.hardFoot} most={TOP_MPA} ticks={[0, 25, 50]} unit="MPa" />
      <text x={CHART.left + 8} y={16} fontSize={10} fill={hue(MIDDLE_HUE)}>
        {w("middle")}
      </text>
      <text x={CHART.right} y={16} fontSize={10} textAnchor="end" fill={hue(FACE_HUE)}>
        {w("face")}
      </text>
      <text x={CHART.left + 8} y={158} fontSize={10} fill={hue(CUBE_HUE)}>
        {w("cube")}
      </text>
      <text x={CHART.right} y={158} fontSize={10} textAnchor="end" className="fill-current">
        {w("wet")}
      </text>
      <polyline points={temps(CELLS)} fill="none" stroke={hue(FACE_HUE)} strokeWidth={1.8} />
      <polyline points={temps(0)} fill="none" stroke={hue(MIDDLE_HUE)} strokeWidth={2.2} />
      <polyline points={strengths(setup)} fill="none" stroke={hue(CUBE_HUE)} strokeWidth={2.2} />
      <polyline
        points={strengths({ ...setup, wet_d: END_H / 24 })}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <line x1={x} y1={CHART.warmTop} x2={x} y2={CHART.warmFoot} stroke="currentColor" strokeDasharray="2 3" />
      <line x1={x} y1={CHART.hardTop} x2={x} y2={CHART.hardFoot} stroke="currentColor" strokeDasharray="2 3" />
      {WEEKS.map((d) => (
        <text
          key={d}
          x={chartX(24 * d)}
          y={CHART.hardFoot + 13}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {n(d, 0)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {w("days")}
      </text>
    </svg>
  );
}

/** The trick's frame in its own units. */
const WATER = { width: 360, height: 230, left: 40, right: 346, top: 24, foot: 192 };

/** Where the water of a cubic metre is over the 28 days: in the solid, in the gel's pores, left in the coarser ones. */
export function WaterView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const { w, n } = useWords("water");
  const hue = useChartHue();
  const mixed = setup.water * CEMENT_KG_M3;
  const xOf = (hour: number) => WATER.left + (hour / END_H) * (WATER.right - WATER.left);
  const yOf = (kg: number) => WATER.foot - (kg / mixed) * (WATER.foot - WATER.top);
  const course = Array.from({ length: 169 }, (_, i) => ({ h: (i * END_H) / 168, now: cube(setup, (i * END_H) / 168) }));
  /** The area between two heights over the days. */
  const between = (low: (c: CubeNow) => number, high: (c: CubeNow) => number) =>
    [
      ...course.map(({ h, now }) => `${xOf(h).toFixed(1)},${yOf(high(now)).toFixed(1)}`),
      ...course.map(({ h, now }) => `${xOf(h).toFixed(1)},${yOf(low(now)).toFixed(1)}`).reverse(),
    ].join(" ");
  const end = course[course.length - 1].now;
  const bands = [
    { key: "solid", low: () => 0, high: (c: CubeNow) => c.solid_kg, hue: CUBE_HUE },
    { key: "gel", low: (c: CubeNow) => c.solid_kg, high: (c: CubeNow) => c.solid_kg + c.gel_kg, hue: MIDDLE_HUE },
    { key: "free", low: (c: CubeNow) => c.solid_kg + c.gel_kg, high: () => mixed, hue: FACE_HUE },
  ];
  return (
    <svg
      viewBox={`0 0 ${WATER.width} ${WATER.height}`}
      role="img"
      aria-label={t("experiments.concrete.view_water")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bands.map((band) => (
        <g key={band.key}>
          <polygon points={between(band.low, band.high)} fill={hue(band.hue)} fillOpacity={0.28} />
          <text
            x={WATER.right - 8}
            y={yOf((band.low(end) + band.high(end)) / 2) + 4}
            fontSize={11}
            textAnchor="end"
            className="fill-current text-primary"
          >
            {w(band.key, { kg: n(band.high(end) - band.low(end), 0) })}
          </text>
        </g>
      ))}
      <line x1={WATER.left} y1={WATER.foot} x2={WATER.right} y2={WATER.foot} stroke="currentColor" />
      <line x1={WATER.left} y1={WATER.top} x2={WATER.left} y2={WATER.foot} stroke="currentColor" />
      {[0, 50, 100, 150]
        .filter((kg) => kg <= mixed)
        .map((kg) => (
          <text key={kg} x={WATER.left - 4} y={yOf(kg) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {n(kg, 0)}
          </text>
        ))}
      <text x={WATER.left - 4} y={12} fontSize={9} textAnchor="end" className="fill-current">
        kg
      </text>
      {WEEKS.map((d) => (
        <text key={d} x={xOf(24 * d)} y={WATER.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {n(d, 0)}
        </text>
      ))}
      <text x={WATER.right} y={WATER.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.concrete.chart.days")}
      </text>
    </svg>
  );
}

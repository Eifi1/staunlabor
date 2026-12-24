/**
 * The drawings of the compost heap: `SceneView` (the heap cut through beside
 * its temperature over the twelve weeks) and `TrickView` (the heat a square
 * metre of the heap's dome makes and loses, over its temperature), with the
 * moment they show (`nowOf`).
 *
 * Apart from `compost-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `compost-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/compost.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DAYS,
  HOT_C,
  LOSS_W_M2_K,
  RIM_M,
  T_MAX_C,
  built,
  productionW,
  radiusM,
  steadyC,
  surfaceM2,
  type CompostRun,
  type Heap,
} from "./simulate/compost";
import { STAGE, VIEW_FRAME } from "./stage";

/** The heap at a moment of its run: the core's temperature and the share of its food left. */
export interface Now {
  temp_c: number;
  food_left: number;
}

/** The run at `day`, between its samples on a straight line. */
export function nowOf(course: CompostRun, day: number): Now {
  const last = course.day.length - 1;
  const at = Math.min(last, Math.max(0, (day / DAYS) * last));
  const i = Math.min(last - 1, Math.floor(at));
  const w = at - i;
  const mix = (v: number[]) => v[i] + w * (v[i + 1] - v[i]);
  return { temp_c: mix(course.temp_c), food_left: mix(course.food_left) };
}

const CORE_HUE = 1;
const FOOD_HUE = 2;
const AIR_HUE = 0;
/** The scene in its own units: the heap on the left on its ground, the chart's frame on the right. */
const SCENE = { width: 420, height: 260, heapX: 100, ground: 200, left: 236, right: 386, top: 24, foot: 214 };
/** The largest heap the page's slider builds, m³, and the most it draws of a larger one's radius, px. */
const PAGE_LARGEST_M3 = 5;
const MOST_R = 96;
/** Pixels a metre: the page's largest heap, 1.34 m in radius, fills the left half. */
const PX_M = 92 / radiusM({ volume_m3: PAGE_LARGEST_M3, air_c: 15, food: 0.5 });

/** A warm tint for a temperature: from the air's cool to the hot core's orange. */
function warmth(tempC: number): number {
  return Math.min(1, Math.max(0, (tempC - 10) / 60));
}

/** The upper half of a disc, or of a ring between two radii, as a path on the ground. */
function dome(r: number, inner = 0): string {
  const x = SCENE.heapX;
  const g = SCENE.ground;
  const outer = `M ${x - r} ${g} A ${r} ${r} 0 0 1 ${x + r} ${g}`;
  return inner > 0 ? `${outer} L ${x + inner} ${g} A ${inner} ${inner} 0 0 0 ${x - inner} ${g} Z` : `${outer} Z`;
}

/** The heap cut through: its cool rim, its core tinted by its warmth, steam over it, a thermometer in it. */
function HeapView({ heap, now, day }: { heap: Heap; now: Now; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // The engine's largest heap, 8 m³, comes only from outside the page: drawn at the frame's edge.
  const scale = Math.min(PX_M, MOST_R / radiusM(heap));
  const r = radiusM(heap) * scale;
  const inner = Math.max(0, (radiusM(heap) - RIM_M) * scale);
  const steam = Math.min(1, Math.max(0, (now.temp_c - 40) / 25));
  const top = SCENE.ground - r;
  return (
    <g>
      <line x1={4} y1={SCENE.ground} x2={196} y2={SCENE.ground} stroke="currentColor" strokeWidth={1.5} />
      <path d={dome(r, inner)} fill="#a16207" fillOpacity={0.35} stroke="currentColor" strokeWidth={1} />
      <path d={dome(inner)} fill="#a16207" fillOpacity={0.45} />
      <path d={dome(inner)} fill="#f97316" fillOpacity={0.75 * warmth(now.temp_c)} />
      {[-0.45, -0.1, 0.25].map((dx) => (
        <path
          key={dx}
          d={`M ${SCENE.heapX + dx * r} ${top - 6} q 6 -8 0 -16 q -6 -8 0 -16`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeOpacity={0.6 * steam}
          strokeLinecap="round"
        />
      ))}
      <line
        x1={SCENE.heapX + 0.35 * r}
        y1={top - 36}
        x2={SCENE.heapX + 0.15 * inner}
        y2={SCENE.ground - 0.4 * inner}
        stroke={hue(CORE_HUE)}
        strokeWidth={2}
      />
      <circle cx={SCENE.heapX + 0.15 * inner} cy={SCENE.ground - 0.4 * inner} r={3} fill={hue(CORE_HUE)} />
      <text x={SCENE.heapX + 0.35 * r} y={top - 42} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(now.temp_c, 1, locale)} °C`}
      </text>
      <text x={SCENE.heapX} y={SCENE.ground + 16} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.compost.scene.day", { n: formatNumber(day, 1, locale) })}
      </text>
      <text x={SCENE.heapX} y={SCENE.ground + 30} fontSize={10} textAnchor="middle" fill={hue(FOOD_HUE)}>
        {t("experiments.compost.scene.food", { n: formatNumber(100 * now.food_left, 0, locale) })}
      </text>
    </g>
  );
}

/** The core's temperature and the food left over the twelve weeks, the part still to come faint. */
function Chart({ heap, course, day }: { heap: Heap; course: CompostRun; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const low = Math.min(0, Math.floor(heap.air_c / 10) * 10);
  const high = 80;
  const xOf = (d: number) => SCENE.left + (d / DAYS) * (SCENE.right - SCENE.left);
  const yOf = (c: number) => SCENE.foot - ((c - low) / (high - low)) * (SCENE.foot - SCENE.top);
  const yFood = (share: number) => SCENE.foot - share * (SCENE.foot - SCENE.top);
  const line = (values: number[], y: (v: number) => number, to: number) =>
    course.day.flatMap((d, i) => (d <= to ? [`${xOf(d).toFixed(1)},${y(values[i]).toFixed(1)}`] : [])).join(" ");
  const x = xOf(Math.min(day, DAYS));
  return (
    <g>
      <line x1={SCENE.left} y1={SCENE.foot} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.foot} stroke="currentColor" />
      {[
        { c: HOT_C, stroke: "currentColor" },
        { c: heap.air_c, stroke: hue(AIR_HUE) },
      ].map((g) => (
        <g key={g.c === HOT_C ? "hot" : "air"}>
          <line
            x1={SCENE.left}
            y1={yOf(g.c)}
            x2={SCENE.right}
            y2={yOf(g.c)}
            stroke={g.stroke}
            strokeOpacity={0.5}
            strokeDasharray="3 3"
          />
          <text x={SCENE.left - 4} y={yOf(g.c) + 3} fontSize={9} textAnchor="end" fill={g.stroke}>
            {formatNumber(g.c, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 28, 56, 84].map((d) => (
        <text key={d} x={xOf(d)} y={SCENE.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(d, 0, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.compost.chart.axis_t")}
      </text>
      <text x={SCENE.left} y={SCENE.top - 8} fontSize={9} className="fill-current">
        {t("experiments.compost.chart.axis_temp")}
      </text>
      <text x={SCENE.right + 4} y={SCENE.top + 3} fontSize={9} fill={hue(FOOD_HUE)}>
        100 %
      </text>
      <text x={SCENE.right + 4} y={SCENE.foot + 3} fontSize={9} fill={hue(FOOD_HUE)}>
        0 %
      </text>
      <g fill="none" strokeOpacity={0.3}>
        <polyline points={line(course.food_left, yFood, DAYS)} stroke={hue(FOOD_HUE)} strokeWidth={1.5} />
        <polyline points={line(course.temp_c, yOf, DAYS)} stroke={hue(CORE_HUE)} strokeWidth={2} />
      </g>
      <g fill="none">
        <polyline points={line(course.food_left, yFood, day)} stroke={hue(FOOD_HUE)} strokeWidth={1.5} />
        <polyline points={line(course.temp_c, yOf, day)} stroke={hue(CORE_HUE)} strokeWidth={2.2} />
      </g>
      {course.turns.map((d) => (
        <path key={d} d={`M ${xOf(d)} ${SCENE.top - 2} l -4 -7 h 8 Z`} fill={hue(CORE_HUE)} />
      ))}
      <line x1={x} y1={SCENE.top} x2={x} y2={SCENE.foot} stroke="currentColor" strokeDasharray="2 3" />
    </g>
  );
}

/**
 * The heap cut through on its ground, drawn to scale: its cool rim of 15 cm,
 * its core tinted the warmer it is, steam over it once it is hot, a
 * thermometer in its core with the reading, the day and the food left; beside
 * it the core's temperature over the twelve weeks and the food left on the
 * right's scale, the part still to come faint, 55 °C and the air dashed, a
 * mark for each turning and the moment now.
 */
export function SceneView({ heap, course, day }: { heap: Heap; course: CompostRun; day: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.compost.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <HeapView heap={heap} now={nowOf(course, day)} day={day} />
      <Chart heap={heap} course={course} day={day} />
    </svg>
  );
}

/** The trick's frame in its own units; the heaps it compares, m³. */
const CHART = { width: 320, height: 220, left: 40, right: 304, top: 16, base: 186 };
const TRICK_VOLUMES = [0.25, 1, 4] as const;

/**
 * The trick: what a square metre of the heap's dome makes, a full core's heat
 * shared over its surface, against what it loses, over the core's
 * temperature. The loss is one line for every heap, `U·(T − T_a)`; the heat
 * made rises to the microbes' optimum and falls to naught at 80 °C, and the
 * bigger the heap, the more food stands behind each square metre. Where a
 * curve meets the line, a heap that never ran out of food would stay.
 */
export function TrickView({ heap }: { heap: Heap }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const heaps = TRICK_VOLUMES.map((v) => ({ ...heap, volume_m3: v }));
  const steady = heaps.map(steadyC);
  const perM2 = (h: Heap, c: number) => productionW(c, built(h).core_kg) / surfaceM2(h);
  const temps = Array.from({ length: 86 }, (_, i) => i);
  const top = Math.max(...temps.map((c) => perM2(heaps[2], c))) * 1.1;
  const low = Math.min(0, heap.air_c);
  const xOf = (c: number) => CHART.left + ((c - low) / (T_MAX_C + 5 - low)) * (CHART.right - CHART.left);
  const yOf = (w: number) => CHART.base - (Math.max(0, Math.min(w, top)) / top) * (CHART.base - CHART.top);
  const curve = (h: Heap) => temps.map((c) => `${xOf(c).toFixed(1)},${yOf(perM2(h, c)).toFixed(1)}`).join(" ");
  const lossTo = Math.min(T_MAX_C + 5, heap.air_c + top / LOSS_W_M2_K);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.compost.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 20, 40, 60, 80].map((c) => (
        <text key={c} x={xOf(c)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.compost.trick.axis_t")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.compost.trick.axis_w")}
      </text>
      <line
        x1={xOf(heap.air_c)}
        y1={yOf(0)}
        x2={xOf(lossTo)}
        y2={yOf(LOSS_W_M2_K * (lossTo - heap.air_c))}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <text x={xOf(lossTo) - 4} y={yOf(LOSS_W_M2_K * (lossTo - heap.air_c)) - 6} fontSize={9} textAnchor="end">
        <tspan className="fill-current">{t("experiments.compost.trick.loss")}</tspan>
      </text>
      {heaps.map((h, i) => (
        <g key={h.volume_m3}>
          <polyline points={curve(h)} fill="none" stroke={hue(i)} strokeWidth={2} />
          <circle cx={xOf(steady[i])} cy={yOf(LOSS_W_M2_K * (steady[i] - heap.air_c))} r={3.5} fill={hue(i)} />
          {/* The smallest heap's name under its curve: above it, the loss line crosses it. */}
          <text x={xOf(55)} y={yOf(perM2(h, 55)) + (i === 0 ? 14 : -5)} fontSize={9} textAnchor="middle" fill={hue(i)}>
            {t("experiments.compost.trick.heap", { v: formatSig(h.volume_m3, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

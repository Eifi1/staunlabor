/**
 * The drawings of the bottle that fizzes: `SceneView` (the bottle with its gauge,
 * beside it a hollow in the glass much enlarged), `CourseView` (the gas left over
 * the time) and `TrickView` (what water holds over the pressure, at three
 * temperatures).
 *
 * Apart from `soda-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `soda-sections.tsx` the text
 * below it, `soda-bottle.tsx` the bottle itself, and this file the drawings round
 * it. Every number drawn is the port's (`simulate/soda.ts`); how many dots stand
 * for how much, and how fast they drift, is this file's and `soda-bottle.tsx`'s.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOTTLE, BottleDrawing, Gauge } from "./soda-bottle";
import {
  AIR_BAR,
  GERMS,
  TASTE_G_L,
  dissolvedGL,
  holdsGL,
  type Bottle,
  type GermKind,
  type SodaFigures,
} from "./simulate/soda";
import { STAGE, VIEW_FRAME } from "./stage";

const SCENE = { width: 400, height: 258 };
/** The enlarged hollow: its frame, the glass's top, pixels a micrometre, the most a circle is drawn. */
const ZOOM = { left: 222, right: 390, top: 32, base: 212, glass: 172, x: 306, px: 8, most: 62 };
const WATER_HUE = 0;
const GAS_HUE = 1;

/** The time as the page says it: hours for the quiet bottle, minutes for the others. */
export function timeOf(germs: GermKind, seconds: number): { value: number; unit: "h" | "min"; digits: number } {
  if (germs === "still") return { value: seconds / 3600, unit: "h", digits: 1 };
  return { value: seconds / 60, unit: "min", digits: germs === "mint" ? 1 : 0 };
}

type ZoomState = "shut" | "none" | "grows" | "small";

function zoomState(bottle: Bottle, shown: SodaFigures): ZoomState {
  if (GERMS[bottle.germs].size_um === null) return "none";
  if (bottle.cap !== "open") return "shut";
  return shown.stops_g_l !== null && shown.dissolved_g_l > shown.stops_g_l ? "grows" : "small";
}

/** A hollow in the glass or the candy with the gas caught in it, and dashed the smallest bubble that grows now. */
function Hollow({ bottle, shown, clock }: { bottle: Bottle; shown: SodaFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, glass, x, px, most } = ZOOM;
  const state = zoomState(bottle, shown);
  const size = (GERMS[bottle.germs].size_um ?? 0) * px;
  const critical = shown.critical_um === null || state === "none" ? null : shown.critical_um * px;
  // A growing bubble leaves at twice the hollow's size, a new one starts from what stays behind.
  const phase = (clock * 0.55) % 1;
  const grown = state === "grows" ? size * (1 + Math.min(phase, 0.6) / 0.6) : size;
  const risen = phase > 0.6 ? ((phase - 0.6) / 0.4) * (glass - top + 2 * size) : 0;
  return (
    <g data-testid="hollow" data-state={state}>
      <clipPath id="soda-zoom">
        <rect x={left} y={top} width={right - left} height={base - top} rx={6} />
      </clipPath>
      <text x={(left + right) / 2} y={top - 10} fontSize={11} textAnchor="middle" className="fill-current">
        {t(`experiments.soda.scene.zoom_${bottle.germs}`)}
      </text>
      <g clipPath="url(#soda-zoom)">
        <rect x={left} y={top} width={right - left} height={base - top} fill={hue(WATER_HUE)} fillOpacity={0.12} />
        <rect x={left} y={glass} width={right - left} height={base - glass} className="fill-current" opacity={0.28} />
        {size > 0 && (
          <>
            <path
              d={`M${x - size},${glass} L${x},${Math.min(base - 4, glass + 1.6 * size)} L${x + size},${glass} Z`}
              className="fill-surface"
            />
            <path
              d={`M${x - size},${glass} A${size},${size} 0 0 1 ${x + size},${glass} L${x},${Math.min(base - 4, glass + 1.6 * size)} Z`}
              fill={hue(GAS_HUE)}
              fillOpacity={0.35}
              stroke={hue(GAS_HUE)}
              strokeWidth={1.4}
            />
          </>
        )}
        {state === "grows" && (
          <circle
            cx={x}
            cy={glass - grown * 0.5 - risen}
            r={grown}
            fill={hue(GAS_HUE)}
            fillOpacity={0.18}
            stroke={hue(GAS_HUE)}
            strokeWidth={1.6}
          />
        )}
        {critical !== null && critical <= most && (
          <circle
            cx={x}
            cy={glass}
            r={critical}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.4}
            strokeDasharray="4 3"
            data-testid="critical"
          />
        )}
      </g>
      <rect x={left} y={top} width={right - left} height={base - top} rx={6} fill="none" stroke="currentColor" />
      {state !== "none" && shown.critical_um !== null && (
        <text x={(left + right) / 2} y={base + 37} fontSize={11} textAnchor="middle" className="fill-current">
          {t("experiments.soda.scene.critical", {
            r: formatNumber(shown.critical_um, shown.critical_um < 10 ? 1 : 0, locale),
          })}
        </text>
      )}
      <text x={(left + right) / 2} y={base + 20} fontSize={12} fontWeight={600} textAnchor="middle" fill="currentColor">
        {t(`experiments.soda.scene.${state}`)}
      </text>
    </g>
  );
}

/**
 * The bottle, its gas as dots among the drink and in the neck, bubbles once it is
 * open, its gauge; beside it a hollow in the glass, much enlarged, with the smallest
 * bubble that would grow.
 */
export function SceneView({ bottle, shown, clock }: { bottle: Bottle; shown: SodaFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = timeOf(bottle.germs, bottle.time_s);
  const middle = (BOTTLE.left + BOTTLE.right) / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.soda.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <BottleDrawing bottle={bottle} shown={shown} clock={clock} />
      <Gauge bar={shown.gauge_bar} />
      <text x={middle} y={BOTTLE.base + 20} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.dissolved_g_l, 1, locale)} g/L`}
      </text>
      <text x={middle} y={BOTTLE.base + 37} fontSize={11} textAnchor="middle" className="fill-current">
        {bottle.cap === "open"
          ? t(`experiments.soda.scene.after_${time.unit}`, { t: formatNumber(time.value, time.digits, locale) })
          : t("experiments.soda.scene.closed")}
      </text>
      <Hollow bottle={bottle} shown={shown} clock={clock} />
    </svg>
  );
}

const CHART = { width: 400, height: 190, left: 34, right: 386, top: 24, foot: 152, points: 120 };

/** The gas left in a litre over the time since the cap was turned; shut, what would come after opening. */
export function CourseView({ bottle, shown }: { bottle: Bottle; shown: SodaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, points } = CHART;
  const { span_s } = GERMS[bottle.germs];
  const span = timeOf(bottle.germs, span_s);
  const opened: Bottle = {
    ...bottle,
    cap: "open",
    grams_l: bottle.cap === "open" ? bottle.grams_l : shown.dissolved_g_l,
  };
  const high = Math.max(4, Math.ceil(opened.grams_l + 0.3));
  const xOf = (s: number) => left + (Math.min(s, span_s) / span_s) * (right - left);
  const yOf = (c: number) => foot - (c / high) * (foot - top);
  const at = (s: number) => `${xOf(s).toFixed(1)},${yOf(dissolvedGL({ ...opened, time_s: s })).toFixed(1)}`;
  const time = bottle.cap === "open" ? Math.min(bottle.time_s, span_s) : 0;
  const course = Array.from({ length: points + 1 }, (_, i) => (i / points) * span_s);
  const ticks = bottle.germs === "mint" ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.25, 0.5, 0.75, 1];
  // The words stand where the course does not pass: right over the line it nears late,
  // left on the side of the taste limit it does not start on.
  const levels = [
    { key: "stops", at: shown.stops_g_l, color: hue(GAS_HUE), x: right - 4, anchor: "end", dy: -5 },
    {
      key: "taste",
      at: TASTE_G_L,
      color: "currentColor",
      x: left + 8,
      anchor: "start",
      dy: opened.grams_l > TASTE_G_L ? 11 : -5,
    },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.soda.view_course")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      <text x={left - 5} y={top - 9} fontSize={10} className="fill-current">
        g/L
      </text>
      {Array.from({ length: Math.floor(high / 2) + 1 }, (_, k) => 2 * k).map((c) => (
        <g key={c}>
          <line x1={left} y1={yOf(c)} x2={right} y2={yOf(c)} stroke="currentColor" strokeOpacity={0.13} />
          <text x={left - 5} y={yOf(c) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {c}
          </text>
        </g>
      ))}
      {ticks.map((k) => (
        <text key={k} x={left + k * (right - left)} y={foot + 14} fontSize={10} textAnchor="middle" fill="currentColor">
          {formatNumber(k * span.value, 0, locale)}
        </text>
      ))}
      <text x={right} y={foot + 30} fontSize={10} textAnchor="end" className="fill-current">
        {t(`experiments.soda.chart.axis_${span.unit}`)}
      </text>
      {levels.map(
        ({ key, at: level, color, x, anchor, dy }) =>
          level !== null &&
          level <= high && (
            <g key={key}>
              <line x1={left} y1={yOf(level)} x2={right} y2={yOf(level)} stroke={color} strokeDasharray="5 4" />
              <text x={x} y={yOf(level) + dy} fontSize={10} textAnchor={anchor} fill={color}>
                {t(`experiments.soda.chart.${key}`)}
              </text>
            </g>
          ),
      )}
      <polyline
        points={course.map(at).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <polyline
        points={[...course.filter((s) => s < time).map(at), at(time)].join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.4}
      />
      <circle cx={xOf(time)} cy={yOf(dissolvedGL({ ...opened, time_s: time }))} r={4.5} fill={hue(WATER_HUE)} />
    </svg>
  );
}

const TRICK = { width: 400, height: 250, left: 34, right: 384, top: 26, foot: 208, bar: 8, grams: 9 };
/** The three waters of the trick, °C, and the gas of a litre in it. */
const TRICK_C = [5, 20, 40] as const;
const TRICK_G = 7;

/**
 * The trick: what a litre holds over the gas's pressure, for cold, cool and warm water;
 * across, a drink's 7 g and the pressure each needs; upright, the one atmosphere outside.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, bar, grams } = TRICK;
  const xOf = (p: number) => left + (p / bar) * (right - left);
  const yOf = (c: number) => foot - (c / grams) * (foot - top);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.soda.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      <text x={left - 5} y={top - 11} fontSize={10} className="fill-current">
        g/L
      </text>
      {[0, 3, 6, 9].map((c) => (
        <g key={c}>
          <line x1={left} y1={yOf(c)} x2={right} y2={yOf(c)} stroke="currentColor" strokeOpacity={0.13} />
          <text x={left - 5} y={yOf(c) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {c}
          </text>
        </g>
      ))}
      {[0, 2, 4, 6, 8].map((p) => (
        <text key={p} x={xOf(p)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {p}
        </text>
      ))}
      <text x={right} y={foot + 31} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.soda.trick.axis")}
      </text>
      <line x1={left} y1={yOf(TRICK_G)} x2={right} y2={yOf(TRICK_G)} stroke="currentColor" strokeDasharray="5 4" />
      <line x1={xOf(AIR_BAR)} y1={top} x2={xOf(AIR_BAR)} y2={foot} stroke="currentColor" strokeDasharray="5 4" />
      <text x={xOf(AIR_BAR) + 5} y={top + 7} fontSize={10} className="fill-current">
        {t("experiments.soda.trick.outside")}
      </text>
      {TRICK_C.map((celsius, i) => {
        const one = holdsGL(celsius, 1);
        const end = Math.min(bar, grams / one);
        const need = TRICK_G / one;
        return (
          <g key={celsius}>
            <line
              x1={left}
              y1={foot}
              x2={xOf(end)}
              y2={yOf(end * one)}
              stroke={hue(i)}
              strokeWidth={2.4}
              data-testid={`line-${celsius}`}
            />
            <text x={Math.min(xOf(end), right) - 2} y={yOf(end * one) - 6} fontSize={11} textAnchor="end" fill={hue(i)}>
              {`${celsius} °C`}
            </text>
            <line x1={xOf(need)} y1={yOf(TRICK_G)} x2={xOf(need)} y2={foot} stroke={hue(i)} strokeDasharray="2 3" />
            <circle cx={xOf(need)} cy={yOf(TRICK_G)} r={4} fill={hue(i)} />
            <text x={xOf(need) + 4} y={foot - 6} fontSize={10} fill={hue(i)}>
              {`${formatNumber(need, 1, locale)} bar`}
            </text>
            <circle cx={xOf(AIR_BAR)} cy={yOf(one * AIR_BAR)} r={3} fill={hue(i)} />
          </g>
        );
      })}
    </svg>
  );
}

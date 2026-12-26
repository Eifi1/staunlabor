/**
 * The drawings of the plumb line's page: `SceneView`, `PlaceChart`, `EarthChart`.
 *
 * Apart from `plumbline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `plumbline-sections.tsx` the text below it. Every number drawn is the port's (`simulate/plumbline.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MEASURED_ARCSEC, bestPlace, figures, halfWidthM, leanArcsec, type Setup } from "./simulate/plumbline";
import { STAGE, VIEW_FRAME } from "./stage";

const LINE_HUE = 1;
const MEASURED_HUE = 4;

/** Arc seconds as a reader writes them: "5.80″"; the measured lean has one digit. */
export const arcsec = (angle: number, locale: string, digits = 2): string => `${formatNumber(angle, digits, locale)}″`;

/** The scene in its own units: the plain's height on it, the room for the mountain, the stand and its line. */
const SCENE = { width: 400, height: 246, cx: 200, plain: 206, high: 122, wide: 124, stand: 66, line: 46 };
/** How steep a line is drawn at the mountain's best place on an Earth of the same density, and at the very most, in degrees. */
const STEEP = 25;
const STEEPEST = 50;

/**
 * How many times too slanted the lines are drawn: 1, 2 or 5 with noughts. It follows the mountain and not the densities, so
 * a denser Earth is seen to straighten the lines; only a rock far denser than the Earth takes it down a tenth.
 */
function slantFactor(setup: Setup, best: number): number {
  const most = leanArcsec({ ...setup, share: best, earth_kg_m3: setup.rock_kg_m3 }) / 3600;
  const ten = 10 ** Math.floor(Math.log10(STEEP / most));
  const factor = ten * ([5, 2].find((times) => times * ten * most <= STEEP) ?? 1);
  const now = (leanArcsec({ ...setup, share: best }) / 3600) * factor;
  return now > STEEPEST ? factor / 10 : factor;
}

/** The mountain's outline, `foot` wide on either side and `high` high. */
function outline(shape: Setup["shape"], foot: number, high: number): string {
  const [left, right] = [SCENE.cx - foot, SCENE.cx + foot];
  if (shape === "dome") return `M${left},${SCENE.plain} A${foot},${foot} 0 0 1 ${right},${SCENE.plain} Z`;
  return `M${left},${SCENE.plain} L${SCENE.cx},${SCENE.plain - high} L${right},${SCENE.plain} Z`;
}

/** A stand with its line: where a line would hang without the mountain (dashed), and where it hangs. */
function Stand({ x, y, side, slant, lean }: { x: number; y: number; side: 1 | -1; slant: number; lean: string }) {
  const hue = useChartHue();
  const top = y - SCENE.stand;
  const tip = [x - side * SCENE.line * Math.sin(slant), top + SCENE.line * Math.cos(slant)];
  return (
    <g>
      <path
        d={`M${x + side * 12},${y} V${top} H${x - side * 3}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <line x1={x} y1={top} x2={x} y2={y - 8} stroke="currentColor" strokeDasharray="3 3" />
      <line x1={x} y1={top} x2={tip[0]} y2={tip[1]} stroke={hue(LINE_HUE)} strokeWidth={2} />
      <circle cx={tip[0]} cy={tip[1]} r={4.5} fill={hue(LINE_HUE)} />
      <text
        x={x + side * 18}
        y={top + 10}
        fontSize={13}
        fontWeight={600}
        textAnchor={side > 0 ? "start" : "end"}
        className="fill-current"
      >
        {lean}
      </text>
    </g>
  );
}

/**
 * The mountain from the side, high and wide in one scale, a stand on either flank: dashed where the line would hang
 * without the mountain, coloured where it hangs, drawn so many times too slanted as the words under it say.
 */
export function SceneView({ setup, best }: { setup: Setup; best: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const factor = slantFactor(setup, best);
  const foot = halfWidthM(setup);
  const scale = Math.min(SCENE.high / setup.height_m, SCENE.wide / foot);
  const slant = ((shown.lean_arcsec / 3600) * factor * Math.PI) / 180;
  const y = SCENE.plain - setup.share * setup.height_m * scale;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.plumbline.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={outline(setup.shape, foot * scale, setup.height_m * scale)}
        className="fill-current"
        fillOpacity={0.16}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line x1={8} y1={SCENE.plain} x2={SCENE.width - 8} y2={SCENE.plain} stroke="currentColor" strokeWidth={1.5} />
      {([-1, 1] as const).map((side) => (
        <Stand
          key={side}
          x={SCENE.cx + side * shown.side_m * scale}
          y={y}
          side={side}
          slant={slant}
          lean={arcsec(shown.lean_arcsec, locale)}
        />
      ))}
      <text x={SCENE.cx} y={232} fontSize={12.5} textAnchor="middle" className="fill-current">
        {t("experiments.plumbline.play.slant_line", { factor: formatNumber(factor, 0, locale) })}
      </text>
    </svg>
  );
}

/** Both charts' frame in its own units. */
const CHART = { width: 360, height: 206, left: 50, right: 346, top: 20, base: 162 };
const STEPS = 40;

const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const upTo = (value: number, most: number) => CHART.base - (value / most) * (CHART.base - CHART.top);

/** A chart's frame: its two axes, the marks along the foot and the words under it. */
function Frame({ marks, axis }: { marks: { at: number; text: string }[]; axis: string }) {
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {marks.map(({ at, text }) => (
        <text key={text} x={across(at)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
      <text x={across(0.5)} y={CHART.base + 34} fontSize={11.5} textAnchor="middle" className="fill-current">
        {axis}
      </text>
    </g>
  );
}

/** One line's lean from the foot of the mountain to its top: the best place dashed, the station as a dot. */
export function PlaceChart({ setup, best }: { setup: Setup; best: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { shape, height_m, slope_deg, rock_kg_m3, earth_kg_m3, share } = setup;
  const curve = useMemo(
    () =>
      Array.from({ length: STEPS + 1 }, (_, i) =>
        leanArcsec({ shape, height_m, slope_deg, rock_kg_m3, earth_kg_m3, share: i / STEPS }),
      ),
    [shape, height_m, slope_deg, rock_kg_m3, earth_kg_m3],
  );
  const most = leanArcsec({ ...setup, share: best });
  const points = curve.map((lean, i) => `${across(i / STEPS).toFixed(1)},${upTo(lean, most).toFixed(1)}`).join(" ");
  const percent = (part: number) => `${formatNumber(100 * part, 0, locale)}\u00a0%`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.plumbline.view_place")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame
        marks={[0, 0.5, 1].map((at) => ({ at, text: percent(at) }))}
        axis={t("experiments.plumbline.chart.axis_place")}
      />
      {[0, most].map((lean, i) => (
        <text
          key={i}
          x={CHART.left - 5}
          y={upTo(lean, most) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {arcsec(lean, locale)}
        </text>
      ))}
      <line
        x1={across(best)}
        y1={CHART.top}
        x2={across(best)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <text x={across(best) + 6} y={CHART.base - 8} fontSize={11.5} className="fill-current">
        {percent(best)}
      </text>
      <polyline points={points} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.5} />
      <circle cx={across(share)} cy={upTo(leanArcsec(setup), most)} r={5} fill={hue(LINE_HUE)} stroke="currentColor" />
    </svg>
  );
}

/** The Earth's densities along the trick's chart, g/cm³, and its top, arc seconds. */
const EARTHS = { from: 2, to: 8, top: 28 };

/**
 * What both lines would lean together at Schiehallion on an Earth of each density: the measured 11.6 arc seconds dashed
 * across it, the Earth of the mountain's own rock and the one that fits as dots.
 */
export function EarthChart({ start, matching }: { start: Setup; matching: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = useMemo(
    () =>
      Array.from({ length: STEPS + 1 }, (_, i) => {
        const density = EARTHS.from + ((EARTHS.to - EARTHS.from) * i) / STEPS;
        return { density, sum: 2 * leanArcsec({ ...start, earth_kg_m3: 1000 * density }) };
      }),
    [start],
  );
  const x = (density: number) => across((density - EARTHS.from) / (EARTHS.to - EARTHS.from));
  const points = curve.map(({ density, sum }) => `${x(density).toFixed(1)},${upTo(sum, EARTHS.top).toFixed(1)}`);
  // The first dot's words stand to its right, above the falling curve; the second's to its left, under it.
  const dots = [
    { key: "rock", density: start.rock_kg_m3 / 1000, sum: 2 * leanArcsec({ ...start, earth_kg_m3: start.rock_kg_m3 }) },
    { key: "earth", density: matching / 1000, sum: MEASURED_ARCSEC },
  ];
  const measured = upTo(MEASURED_ARCSEC, EARTHS.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.plumbline.view_earth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame
        marks={[2, 4, 6, 8].map((density) => ({
          at: (density - EARTHS.from) / (EARTHS.to - EARTHS.from),
          text: formatNumber(density, 0, locale),
        }))}
        axis={t("experiments.plumbline.chart.axis_earth")}
      />
      {[0, 10, 20].map((sum) => (
        <text
          key={sum}
          x={CHART.left - 5}
          y={upTo(sum, EARTHS.top) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {`${formatNumber(sum, 0, locale)}″`}
        </text>
      ))}
      <line
        x1={CHART.left}
        y1={measured}
        x2={CHART.right}
        y2={measured}
        stroke={hue(MEASURED_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.5} />
      <text x={CHART.right} y={measured - 7} fontSize={11.5} textAnchor="end" className="fill-current">
        {t("experiments.plumbline.chart.measured", { sum: arcsec(MEASURED_ARCSEC, locale, 1) })}
      </text>
      {dots.map(({ key, density, sum }) => (
        <g key={key}>
          <circle cx={x(density)} cy={upTo(sum, EARTHS.top)} r={5} fill={hue(LINE_HUE)} stroke="currentColor" />
          <text
            x={x(density) + (key === "rock" ? 10 : -8)}
            y={upTo(sum, EARTHS.top) + (key === "rock" ? -8 : 18)}
            fontSize={11.5}
            textAnchor={key === "rock" ? "start" : "end"}
            className="fill-current"
          >
            {t(`experiments.plumbline.chart.dot_${key}`, { density: formatNumber(density, 1, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** How far up a line leans most, worked out anew only for another mountain. */
export function useBestPlace({ shape, height_m, slope_deg, rock_kg_m3, earth_kg_m3 }: Setup): number {
  return useMemo(
    () => bestPlace({ shape, height_m, slope_deg, rock_kg_m3, earth_kg_m3, share: 0 }),
    [shape, height_m, slope_deg, rock_kg_m3, earth_kg_m3],
  );
}

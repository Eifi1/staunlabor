/**
 * The drawings of the page of water that swells as it cools: `FlaskView`, `LevelChart`, `LatticeView`.
 *
 * Apart from `fourdegrees-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `fourdegrees-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/fourdegrees.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ICE_KG_M3,
  TEMP_C,
  TUBE_MM,
  VESSELS,
  levelMm,
  packing,
  readings,
  type FourdegreesFigures,
  type Setup,
  type Vessel,
} from "./simulate/fourdegrees";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const WATER_HUE = 0;
const DOT_HUE = 2;

/** The flask in its own units: the tube's middle, foot and top, half its width, and the flask's middle and inner radius. */
const SCENE = { width: 360, height: 326, x: 156, foot: 226, top: 26, half: 5, y: 270, radius: 44 } as const;
const PER_MM = (SCENE.foot - SCENE.top) / TUBE_MM;

const heightOf = (mm: number) => SCENE.foot - PER_MM * Math.min(TUBE_MM, mm);

/** The flask's outline: the tube standing in the neck of a round flask, drawn far too wide. */
function Glass() {
  const { x, foot, top, half, y, radius } = SCENE;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d={`M${x - half},${top} V${foot} M${x + half},${top} V${foot}`} />
      <circle cx={x} cy={y} r={radius + 1.5} />
      <rect x={x - 11} y={foot - 6} width={22} height={9} fill="currentColor" stroke="none" />
    </g>
  );
}

/** The millimetres beside the tube, a mark every hundred. */
function Scale() {
  const locale = useLocale();
  const x = SCENE.x + SCENE.half;
  return (
    <g>
      {[100, 200, 300, 400].map((mm) => (
        <g key={mm}>
          <path d={`M${x + 3},${heightOf(mm)} h6`} stroke="currentColor" />
          <text x={x + 13} y={heightOf(mm) + 4} fontSize={12} className="fill-current">
            {`${formatNumber(mm, 0, locale)}${NBSP}mm`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The flask in its bath: the water's level against the lowest it can have, the ice growing inwards from the wall. */
export function FlaskView({ setup, shown }: { setup: Setup; shown: FourdegreesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.fourdegrees.scene.${key}`, o);
  const { x, y, half, radius, foot } = SCENE;
  const level = heightOf(shown.level_mm);
  const least = heightOf(levelMm(setup.vessel, shown.lowest_c));
  const over = shown.spilled_ml > 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fourdegrees.view.flask")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={x} cy={y} r={radius} fill="var(--bg-surface)" />
      <circle cx={x} cy={y} r={radius * Math.cbrt(1 - setup.frozen)} fill={hue(WATER_HUE)} fillOpacity={0.55} />
      <rect x={x - half} y={level} width={2 * half} height={foot - level} fill={hue(WATER_HUE)} />
      {over && (
        <g fill={hue(WATER_HUE)}>
          <ellipse cx={x} cy={SCENE.top - 1} rx={half + 4} ry={4} />
          {[14, 40, 74].map((down) => (
            <ellipse key={down} cx={x - half - 4} cy={SCENE.top + down} rx={2.5} ry={4} />
          ))}
        </g>
      )}
      <Glass />
      <Scale />
      <path d={`M${x + half + 2},${least} H226`} stroke="currentColor" strokeDasharray="4 3" />
      <text x={230} y={least - 2} fontSize={12} className="fill-current">
        {s("lowest")}
      </text>
      <text x={230} y={least + 13} fontSize={12} className="fill-current">
        {`${formatNumber(shown.lowest_c, 1, locale)}${NBSP}°C`}
      </text>
      {over ? (
        <text x={x - half - 12} y={SCENE.top + 4} fontSize={12} textAnchor="end" className="fill-current">
          {s("over")}
        </text>
      ) : (
        <>
          <path d={`M${x - half - 3},${level} l-8,-5 v10 z`} className="fill-current" />
          <text x={x - half - 15} y={level + 4} fontSize={12} textAnchor="end" className="fill-current">
            {`${formatNumber(shown.level_mm, 0, locale)}${NBSP}mm`}
          </text>
        </>
      )}
      <text x={12} y={266} fontSize={18} className="fill-current">
        {`${formatNumber(setup.temp_c, 1, locale)}${NBSP}°C`}
      </text>
      <text x={12} y={286} fontSize={12} className="fill-current">
        {`${formatNumber(shown.density_kg_m3, 2, locale)}${NBSP}kg/m³`}
      </text>
      {setup.frozen > 0 && (
        <text x={212} y={274} fontSize={12} className="fill-current">
          {s("ice", { share: formatNumber(100 * setup.frozen, 1, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The chart in its own units, and the levels it spans, mm. */
const CHART = { width: 360, height: 246, left: 40, right: 344, top: 34, base: 194, low: 30, high: 110 } as const;
const SAMPLES = 60;
const chartX = (c: number) => CHART.left + (c / TEMP_C[1]) * (CHART.right - CHART.left);
const chartY = (mm: number) => CHART.base - ((mm - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);

function curveOf(vessel: Vessel): string {
  return Array.from({ length: SAMPLES + 1 }, (_, k) => {
    const c = (TEMP_C[1] * k) / SAMPLES;
    return `${k ? "L" : "M"}${chartX(c).toFixed(2)},${chartY(levelMm(vessel, c)).toFixed(2)}`;
  }).join(" ");
}

/** The level over the temperature: the chosen flask as a thick line, the others thin, a maker's readings as dots. */
export function LevelChart({ setup, shown }: { setup: Setup; shown: FourdegreesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => VESSELS.map((vessel) => ({ vessel, path: curveOf(vessel) })), []);
  const dots = useMemo(() => readings().filter(([c]) => c <= TEMP_C[1]), []);
  const least = levelMm(setup.vessel, shown.lowest_c);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fourdegrees.view.chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={18} fontSize={12} className="fill-current">
        {t("experiments.fourdegrees.chart.level")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {curves.map(({ vessel, path }) => (
        <path
          key={vessel}
          d={path}
          fill="none"
          stroke={vessel === setup.vessel ? hue(WATER_HUE) : "currentColor"}
          strokeOpacity={vessel === setup.vessel ? 1 : 0.45}
          strokeWidth={vessel === setup.vessel ? 3 : 1}
        />
      ))}
      {setup.vessel === "lab" &&
        dots.map(([c, mm]) => (
          <circle key={c} data-testid="reading" cx={chartX(c)} cy={chartY(least + mm)} r={2.5} fill={hue(DOT_HUE)} />
        ))}
      {shown.level_mm <= CHART.high ? (
        <circle
          data-testid="now"
          cx={chartX(setup.temp_c)}
          cy={chartY(shown.level_mm)}
          r={6}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeWidth={2.5}
        />
      ) : (
        <path d={`M${CHART.left},${CHART.top - 8} l-6,10 h12 z`} className="fill-current" />
      )}
      {[40, 60, 80, 100].map((mm) => (
        <text key={mm} x={CHART.left - 10} y={chartY(mm) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      {[0, 2, 4, 6, 8, 10, 12].map((c) => (
        <text key={c} x={chartX(c)} y={CHART.base + 20} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 42} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.fourdegrees.chart.temperature")}
      </text>
    </svg>
  );
}

/** The two packings in their own units: neighbours `step` apart in both, drawn as balls that touch. */
const PACK = { width: 360, height: 208, y: 82, radius: 72, step: 26 } as const;

/** Places round a molecule at the origin, `step` apart, in a flat honeycomb (three neighbours) or tightly packed (six). */
function placesOf(open: boolean) {
  const { step, radius } = PACK;
  const row = (Math.sqrt(3) / 2) * step;
  const places: { x: number; y: number; far: number }[] = [];
  for (let j = -4; j <= 4; j++) {
    for (let i = -6; i <= 6; i++) {
      // A honeycomb is the tight packing with every third place empty, among them one beside the middle.
      if (open && (((i - j) % 3) + 3) % 3 === 1) continue;
      const [x, y] = [step * (i + j / 2), row * j];
      const far = Math.hypot(x, y);
      if (far < radius - step / 4) places.push({ x, y, far });
    }
  }
  return places;
}

/** Ice and the same molecules packed tightly: the middle one filled darkest, its neighbours coloured. */
export function LatticeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [, tight] = packing();
  const sides = [
    { key: "ice", x: 92, density: ICE_KG_M3, places: placesOf(true) },
    { key: "tight", x: 268, density: tight, places: placesOf(false) },
  ];
  return (
    <svg
      viewBox={`0 0 ${PACK.width} ${PACK.height}`}
      role="img"
      aria-label={t("experiments.fourdegrees.view.lattice")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {sides.map(({ key, x: middle, density, places }) => (
        <g key={key}>
          {places.map(({ x, y, far }) => (
            <circle
              key={`${x} ${y}`}
              cx={middle + x}
              cy={PACK.y + y}
              r={PACK.step / 2 - 0.75}
              fill={far < 1.1 * PACK.step ? hue(far === 0 ? DOT_HUE : WATER_HUE) : "var(--bg-surface)"}
              stroke="currentColor"
            />
          ))}
          <text x={middle} y={178} fontSize={12} textAnchor="middle" className="fill-current">
            {t(`experiments.fourdegrees.lattice.${key}`)}
          </text>
          <text x={middle} y={196} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(density, 0, locale)}${NBSP}kg/m³`}
          </text>
        </g>
      ))}
    </svg>
  );
}

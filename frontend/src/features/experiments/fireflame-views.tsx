/**
 * The drawings of the flame's page: `FlameView`, `HoleChart`.
 *
 * Apart from `fireflame-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `fireflame-sections.tsx` the text below it, and this file the drawings.
 * Every speed, width and place of the flame is the port's (`simulate/fireflame.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DAVY_PER_INCH,
  DAVY_WIRE_INCH,
  HOLES_MM,
  INCH_MM,
  LIMITS_PCT,
  MEASURED,
  METHANE_PCT,
  ROOM_MM,
  burningCmS,
  gauzeOpeningMm,
  quenchMm,
  type FlameFigures,
  type Setup,
} from "./simulate/fireflame";
import { STAGE, VIEW_FRAME } from "./stage";

/** A methane flame's blue, the warm burnt gas behind it and the unburnt gas, the same in both themes. */
const FLAME = "rgb(58 124 255)";
const BURNT = "rgb(255 150 50)";
const FRESH = "rgb(90 170 200)";

/** The scene: the gas in the lamp and in the mine, the net between them, in the drawing's units. */
const SCENE = { width: 520, height: 262, left: 10, right: 510, top: 30, foot: 206, labels: 224, scale: 246 } as const;
const PX_MM = (SCENE.right - SCENE.left) / (2 * ROOM_MM);
const NET_X = SCENE.left + ROOM_MM * PX_MM;
const MIDDLE = (SCENE.top + SCENE.foot) / 2;
const WIRE_R = 1.5;
/** How far the flame bulges ahead in its middle, and the scale's length in millimetres. */
const BULGE = 14;
const SCALE_MM = 10;

/** The wires' places across the drawing: a hole in the middle, the others beside it, true to scale. */
function wires(holeMm: number): number[] {
  const pitch = (holeMm + DAVY_WIRE_INCH * INCH_MM) * PX_MM;
  const half = Math.floor((SCENE.foot - MIDDLE) / pitch + 0.5);
  return Array.from({ length: half }, (_, k) => (k + 0.5) * pitch).flatMap((away) => [MIDDLE - away, MIDDLE + away]);
}

/** The flame's face at `x`: a line that bulges ahead, flat where the net holds it. */
function face(x: number): string {
  const bulge = Math.min(BULGE, x - SCENE.left, Math.abs(NET_X - x));
  return `${x - bulge},${SCENE.top} Q${x + bulge},${MIDDLE} ${x - bulge},${SCENE.foot}`;
}

/** The gas on both sides, burnt behind the flame, and the flame as long as it runs. */
function Gas({ setup, shown }: { setup: Setup; shown: FlameFigures }) {
  const x = SCENE.left + shown.front_mm * PX_MM;
  const height = SCENE.foot - SCENE.top;
  const burning = shown.speed_cm_s !== null && setup.passed_s < shown.end_s;
  return (
    <g>
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.right - SCENE.left}
        height={height}
        fill={FRESH}
        fillOpacity={0.18}
      />
      {shown.front_mm > 0 && (
        <path
          data-testid="burnt"
          d={`M${SCENE.left},${SCENE.top} L${burning ? face(x) : `${x},${SCENE.top} L${x},${SCENE.foot}`} L${SCENE.left},${SCENE.foot} Z`}
          fill={BURNT}
          fillOpacity={0.35}
        />
      )}
      {burning && shown.front_mm > 0 && <path d={`M${face(x)}`} fill="none" stroke={FLAME} strokeWidth={5} />}
      <path
        d={`M${SCENE.left + 14},${MIDDLE + 12} q-10,-10 0,-30 q10,20 0,30 Z`}
        fill={BURNT}
        stroke="currentColor"
        strokeWidth={0.8}
      />
    </g>
  );
}

/** The gas cut through: the lamp on the left, the mine on the right, the net's wires between them. */
export function FlameView({ setup, shown }: { setup: Setup; shown: FlameFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.fireflame.scene.${key}`);
  const outcome = shown.quench_mm === null ? "none" : shown.passes ? "passes" : "holds";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fireflame.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.left} y={20} fontSize={14} fontWeight={600} className="fill-current">
        {s(outcome)}
      </text>
      <Gas setup={setup} shown={shown} />
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.right - SCENE.left}
        height={SCENE.foot - SCENE.top}
        fill="none"
        stroke="currentColor"
      />
      <g data-testid="net" fill="currentColor">
        {wires(setup.hole_mm).map((y) => (
          <circle key={y} cx={NET_X} cy={y} r={WIRE_R} />
        ))}
      </g>
      {[
        { key: "lamp", x: (SCENE.left + NET_X) / 2 },
        { key: "net", x: NET_X },
        { key: "mine", x: (SCENE.right + NET_X) / 2 },
      ].map(({ key, x }) => (
        <text key={key} x={x} y={SCENE.labels} fontSize={14} textAnchor="middle" className="fill-current">
          {s(key)}
        </text>
      ))}
      <path
        d={`M${SCENE.left},${SCENE.scale - 4} v8 m0,-4 h${SCALE_MM * PX_MM} m0,-4 v8`}
        fill="none"
        stroke="currentColor"
      />
      <text x={SCENE.left + SCALE_MM * PX_MM + 8} y={SCENE.scale + 5} fontSize={13} className="fill-current">
        {`${formatNumber(SCALE_MM, 0, locale)} mm`}
      </text>
    </svg>
  );
}

/** The chart's frame in its own units. */
const CHART = { width: 320, height: 208, left: 28, right: 308, top: 26, base: 168 } as const;
const chartX = (pct: number) =>
  CHART.left + ((pct - METHANE_PCT[0]) / (METHANE_PCT[1] - METHANE_PCT[0])) * (CHART.right - CHART.left);
const chartY = (mm: number) => CHART.base - (mm / HOLES_MM[1]) * (CHART.base - CHART.top);

/** The widest hole that stops the flame, over the mixture, as far as the chart is high. */
const EDGE = Array.from({ length: 201 }, (_, k) => LIMITS_PCT[0] + (k / 200) * (LIMITS_PCT[1] - LIMITS_PCT[0]))
  .map((pct) => ({ pct, mm: quenchMm(burningCmS(pct) ?? NaN) }))
  .filter(({ mm }) => mm <= HOLES_MM[1]);

/** Which hole stops the flame in which mixture: the model's edge, Hayashi's measured holes, Davy's gauze. */
export function HoleChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fireflame.chart.${key}`);
  const davy = chartY(gauzeOpeningMm(DAVY_PER_INCH, DAVY_WIRE_INCH));
  const edge = EDGE.map(({ pct, mm }) => `${chartX(pct).toFixed(1)},${chartY(mm).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fireflame.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={15} fontSize={11} className="fill-current">
        {c("hole")}
      </text>
      <polygon points={edge} fill={BURNT} fillOpacity={0.25} />
      <polyline points={edge} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      {LIMITS_PCT.map((pct) => (
        <line
          key={pct}
          x1={chartX(pct)}
          y1={CHART.top}
          x2={chartX(pct)}
          y2={CHART.base}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeDasharray="3 4"
        />
      ))}
      <line x1={CHART.left} y1={davy} x2={CHART.right} y2={davy} stroke={hue(2)} strokeWidth={1.8} />
      <text x={chartX(9.8)} y={davy - 4} fontSize={11} textAnchor="middle" className="fill-current">
        {c("davy")}
      </text>
      {MEASURED.map(([pct, mm]) => (
        <circle
          key={pct}
          cx={chartX(pct)}
          cy={chartY(mm)}
          r={3.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
        />
      ))}
      <text x={chartX(9.8)} y={chartY(7.2)} fontSize={11} textAnchor="middle" className="fill-current">
        {c("through")}
      </text>
      <text x={chartX(9.8)} y={chartY(2.2)} fontSize={11} textAnchor="middle" className="fill-current">
        {c("held")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 2, 4, 6, 8].map((mm) => (
        <text key={mm} x={CHART.left - 6} y={chartY(mm) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      {[5, 10, 15].map((pct) => (
        <text key={pct} x={chartX(pct)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(pct, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 30} fontSize={11} textAnchor="end" className="fill-current">
        {c("methane")}
      </text>
    </svg>
  );
}

/**
 * The drawings of the forking vessel's page: `ForkView`, `CostChart`, `DragView`.
 *
 * Apart from `vessels-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `vessels-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/vessels.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BEST_DRAG_PA, vessel, WIDTH_MM, type Vessel, type VesselsFigures } from "./simulate/vessels";
import { STAGE, VIEW_FRAME } from "./stage";

/** The fork's three vessels, in the order they are drawn and named. */
export const PARTS = ["trunk", "upper", "lower"] as const;
export type Part = (typeof PARTS)[number];

/** The scene in its own units: units a millimetre of width, the wall's thickness, and each vessel's middle line. */
const SCENE = { width: 560, height: 260, perMm: 28, wall: 4 };
const LINES: Record<Part, { from: [number, number]; to: [number, number] }> = {
  trunk: { from: [-4, 130], to: [230, 130] },
  upper: { from: [230, 130], to: [566, 61] },
  lower: { from: [230, 130], to: [566, 199] },
};
/** The dots: how far apart, their size, the lanes across a vessel as shares of its radius, and the thinnest vessel
 *  (in the scene's units) with more than the middle one. */
const DOTS = { apart: 40, r: 2.4, lanes: [-0.75, -0.4, 0, 0.4, 0.75], thin: 14 };
const BLOOD_HUE = 4;
/** The wall's colour, and the cost curves': the pushing, dear in a narrow vessel, the keeping, dear in a wide one. */
const WAY_HUE = { narrow: 3, wide: 2, best: 0 } as const;
const SUM_HUE = 1;

/** The blood in one vessel: dots in lanes, in the middle twice as fast as the mean, slower towards the wall. */
function Blood({ part, width, travelled }: { part: Part; width: number; travelled: number }) {
  const hue = useChartHue();
  const { from, to } = LINES[part];
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const lanes = width < DOTS.thin ? [0] : DOTS.lanes;
  const count = Math.floor(long / DOTS.apart);
  // A whole number of spaces, so a dot that leaves at one end is one that comes in at the other.
  const apart = long / count;
  return (
    <g fill={hue(BLOOD_HUE)}>
      {lanes.flatMap((lane, l) =>
        Array.from({ length: count }, (_, k) => {
          const along = ((k + l * 0.38) * apart + travelled * 2 * (1 - lane * lane)) % long;
          const off = (lane * width) / 2;
          const [x, y] = [from[0] + along * ux - off * uy, from[1] + along * uy + off * ux];
          return <circle key={`${lane}-${k}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r={Math.min(DOTS.r, width * 0.3)} />;
        }),
      )}
    </g>
  );
}

/**
 * The fork: the trunk from the left, its two branches to the right, each as wide as set; the wall ochre where the
 * vessel is too narrow, blue where too wide, green where it is cheapest; dots that run with the blood, each vessel's
 * by the way it has gone (`travelled`, in the scene's units); and at each vessel its width and the drag on its wall,
 * the chosen one's in bold.
 */
export function ForkView({
  shown,
  travelled,
  chosen,
}: {
  shown: VesselsFigures;
  travelled: Record<Part, number>;
  chosen?: Part;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = (part: Part) => shown[part].width_mm * SCENE.perMm;
  const line = (part: Part, width: number, stroke: string) => {
    const { from, to } = LINES[part];
    return (
      <line
        key={part}
        x1={from[0]}
        y1={from[1]}
        x2={to[0]}
        y2={to[1]}
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
      />
    );
  };
  const words = (part: Part) =>
    t("experiments.vessels.scene.label", {
      width: formatNumber(shown[part].width_mm, 2, locale),
      drag: formatNumber(shown[part].drag_pa, 2, locale),
    });
  const weight = (part: Part) => (part === chosen ? 700 : 400);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.vessels.view_fork")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PARTS.map((part) => line(part, wide(part) + 2 * SCENE.wall, hue(WAY_HUE[shown[part].way])))}
      {PARTS.map((part) => line(part, wide(part), "var(--bg-surface-2)"))}
      {/* One group's opacity, so that the blood is no darker where the vessels meet. */}
      <g opacity={0.22}>{PARTS.map((part) => line(part, wide(part), hue(BLOOD_HUE)))}</g>
      {PARTS.map((part) => (
        <Blood key={part} part={part} width={wide(part)} travelled={travelled[part]} />
      ))}
      <g fontSize={13} className="fill-current">
        <text x={10} y={76} fontWeight={weight("trunk")}>
          {words("trunk")}
        </text>
        <text x={SCENE.width - 10} y={16} textAnchor="end" fontWeight={weight("upper")}>
          {words("upper")}
        </text>
        <text x={SCENE.width - 10} y={SCENE.height - 6} textAnchor="end" fontWeight={weight("lower")}>
          {words("lower")}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units; the legend's three places; how many times the least cost it shows. */
const CHART = { width: 320, height: 196, left: 36, right: 306, top: 34, base: 164, legend: [36, 126, 216], most: 4 };

/** What a centimetre of the chosen vessel costs over its width, for the flow it carries: the pushing, the keeping and
 *  their sum, and a dot for the width set, at the top edge where it costs more than the chart shows. */
export function CostChart({ flow, shown }: { flow: number; shown: Vessel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const last = Math.min(WIDTH_MM[1], Math.max(2.2 * shown.best_mm, 1.05 * shown.width_mm));
  const top = CHART.most * shown.least_uw;
  const x = (mm: number) => CHART.left + (mm / last) * (CHART.right - CHART.left);
  const y = (cost: number) => CHART.base - (Math.min(cost, top) / top) * (CHART.base - CHART.top);
  const curve = useMemo(
    () => Array.from({ length: 161 }, (_, k) => vessel(flow, (last * (k + 8)) / 168)),
    [flow, last],
  );
  const lines = [
    { key: "push", of: (v: Vessel) => v.push_uw, color: hue(WAY_HUE.narrow) },
    { key: "keep", of: (v: Vessel) => v.keep_uw, color: hue(WAY_HUE.wide) },
    { key: "sum", of: (v: Vessel) => v.cost_uw, color: hue(SUM_HUE) },
  ];
  const ticks = [0.5, 1, 1.5, 2, 2.5].filter((mm) => mm <= last);
  const word = (key: string) => t(`experiments.vessels.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.vessels.view_cost")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {lines.map(({ key, of, color }) => (
        <polyline
          key={key}
          points={curve
            .filter((v) => of(v) <= top)
            .map((v) => `${x(v.width_mm).toFixed(1)},${y(of(v)).toFixed(1)}`)
            .join(" ")}
          fill="none"
          stroke={color}
          strokeWidth={2}
        />
      ))}
      <circle cx={x(shown.width_mm)} cy={y(shown.cost_uw)} r={4.5} fill={hue(SUM_HUE)} />
      <g fontSize={9} className="fill-current">
        <text x={4} y={11}>
          {word("up")}
        </text>
        {lines.map(({ key, color }, k) => (
          <g key={key}>
            <line x1={CHART.legend[k]} y1={22} x2={CHART.legend[k] + 12} y2={22} stroke={color} strokeWidth={2.5} />
            <text x={CHART.legend[k] + 16} y={25}>
              {word(key)}
            </text>
          </g>
        ))}
        <text x={CHART.left - 4} y={CHART.top + 7} textAnchor="end">
          {formatNumber(top, 0, locale)}
        </text>
        <text x={CHART.left - 4} y={CHART.base} textAnchor="end">
          0
        </text>
        {ticks.map((mm) => (
          <text key={mm} x={x(mm)} y={CHART.base + 12} textAnchor="middle">
            {formatNumber(mm, 1, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {word("along")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units, its widths in mm and its highest drag, Pa, and its two flows, mL/min: the
 *  page's trunk and a half of it. */
const TRICK = { width: 320, height: 190, left: 30, right: 308, top: 28, base: 156, from: 0.5, to: 1.7, most: 5 };
const FLOWS = [
  { key: "whole", flow: 2.5 },
  { key: "half", flow: 1.25 },
] as const;

/** The drag on the wall over the width, for a trunk and for a branch with half its flow: two curves, one dashed line at
 *  the cheapest drag, and each curve's cheapest width where it crosses the line. */
export function DragView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (mm: number) => TRICK.left + ((mm - TRICK.from) / (TRICK.to - TRICK.from)) * (TRICK.right - TRICK.left);
  const y = (pa: number) => TRICK.base - (pa / TRICK.most) * (TRICK.base - TRICK.top);
  const word = (key: string) => t(`experiments.vessels.drag.${key}`);
  const widths = Array.from({ length: 121 }, (_, k) => TRICK.from + ((TRICK.to - TRICK.from) * k) / 120);
  const line = y(BEST_DRAG_PA);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.vessels.view_drag")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line
        x1={TRICK.left}
        y1={line}
        x2={TRICK.right}
        y2={line}
        stroke={hue(WAY_HUE.best)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {FLOWS.map(({ key, flow }) => {
        const curve = widths.map((mm) => vessel(flow, mm)).filter((v) => v.drag_pa <= TRICK.most);
        const best = curve[0].best_mm;
        return (
          <g key={key}>
            <polyline
              points={curve.map((v) => `${x(v.width_mm).toFixed(1)},${y(v.drag_pa).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(BLOOD_HUE)}
              strokeOpacity={key === "whole" ? 1 : 0.55}
              strokeWidth={2.5}
            />
            <circle cx={x(best)} cy={line} r={4.5} fill={hue(WAY_HUE.best)} />
            <line x1={x(best)} y1={line + 5} x2={x(best)} y2={TRICK.base} stroke={hue(WAY_HUE.best)} />
            <text x={x(best)} y={TRICK.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
              {formatNumber(best, 2, locale)}
            </text>
          </g>
        );
      })}
      <g fontSize={9} className="fill-current">
        <text x={4} y={12}>
          {word("up")}
        </text>
        <text x={TRICK.left - 4} y={line + 3} textAnchor="end">
          {formatNumber(BEST_DRAG_PA, 1, locale)}
        </text>
        <text x={TRICK.right} y={TRICK.top + 16} textAnchor="end">
          {word("narrow")}
        </text>
        <text x={TRICK.right} y={line + 11} textAnchor="end">
          {word("wide")}
        </text>
        <text x={TRICK.right} y={TRICK.height - 6} textAnchor="end">
          {word("along")}
        </text>
      </g>
    </svg>
  );
}

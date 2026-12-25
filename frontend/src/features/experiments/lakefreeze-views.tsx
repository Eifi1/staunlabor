/**
 * The drawings of the lake that freezes from the top: `LakeView`, `IceChart`, `DensityChart`.
 *
 * Apart from `lakefreeze-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `lakefreeze-sections.tsx` the text below it. Every number drawn
 * is the port's (`simulate/lakefreeze.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DAYS, DENSEST_C, densityKgM3, figures, type Lake, type LakeFigures } from "./simulate/lakefreeze";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const SINK_HUE = 1;

/** The lake in its own units: its walls, the water's level and the bottom; the words stand beside it. */
const SCENE = { width: 560, height: 300, left: 128, right: 428, level: 62, bottom: 272 };
/** Below this much open water, in the scene's units, no fish and no eddy is drawn. */
const ROOM = 24;
const FISH = [
  { x: 190, at: 0.86, left: false },
  { x: 285, at: 0.6, left: true },
  { x: 370, at: 0.8, left: false },
] as const;
const FLAKES = 9;

/** Warmer water is drawn darker: 0 °C pale, the lake's start at its darkest. */
const shade = (tempC: number) => 0.14 + 0.05 * tempC;

function Fish({ x, y, left }: { x: number; y: number; left: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${left ? -1 : 1},1)`} className="fill-current">
      <ellipse rx={12} ry={5} />
      <path d="M-10,0 L-19,-6 L-19,6 Z" />
    </g>
  );
}

/** Two eddies over the depth that is being stirred. */
function Eddies({ from, to }: { from: number; to: number }) {
  const ry = (to - from) / 2 - 5;
  const cy = (from + to) / 2;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.7}>
      {[SCENE.left + 78, SCENE.right - 78].map((cx, i) => (
        <g key={cx}>
          <ellipse cx={cx} cy={cy} rx={58} ry={ry} />
          {/* The heads: down at the outer side, up at the inner. */}
          <path
            d={`M${cx - 63},${cy - 4} l5,7 l5,-7`}
            transform={i ? `translate(${2 * cx},0) scale(-1,1)` : undefined}
          />
          <path
            d={`M${cx + 53},${cy + 4} l5,-7 l5,7`}
            transform={i ? `translate(${2 * cx},0) scale(-1,1)` : undefined}
          />
        </g>
      ))}
    </g>
  );
}

/** Ice on its way down, where ice sinks. */
function Flakes({ days, from, to }: { days: number; from: number; to: number }) {
  return (
    <g className="fill-current">
      {Array.from({ length: FLAKES }, (_, k) => {
        const way = (k * 0.382 + days * 0.6) % 1;
        const x = SCENE.left + 18 + (k * (SCENE.right - SCENE.left - 40)) / (FLAKES - 1);
        return <rect key={k} x={x} y={from + way * Math.max(0, to - from - 5)} width={7} height={4} />;
      })}
    </g>
  );
}

/** Where water and ice stand, in the scene's units. Ice takes more room than its water: the lake rises. */
function levels(lake: Lake, shown: LakeFigures) {
  const scale = (SCENE.bottom - SCENE.level) / lake.depth_m;
  const open = SCENE.level + scale * lake.depth_m * shown.frozen;
  const thick = scale * shown.ice_m;
  const floats = lake.world !== "sinks";
  return {
    /** The water's own upper and lower edge. */
    water: floats
      ? [open, SCENE.bottom]
      : [SCENE.bottom - thick - scale * lake.depth_m * (1 - shown.frozen), SCENE.bottom - thick],
    ice: floats ? [open - thick, open] : [SCENE.bottom - thick, SCENE.bottom],
    skin: SCENE.level + scale * lake.stir_m,
  };
}

/**
 * The lake cut open: warmer water darker, the ice hatched where it lies; at the left the water's
 * temperature at the top and at the bottom, at the right the ice's thickness and the lake's depth.
 */
export function LakeView({ lake, shown, days }: { lake: Lake; shown: LakeFigures; days: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.lakefreeze.view.${key}`, o);
  const { water, ice, skin } = levels(lake, shown);
  const layered = shown.deep_c !== shown.top_c;
  // The cold skin ends where the wind's stirring did, or at the ice once that is thicker.
  const split = layered ? Math.max(water[0], Math.min(skin, water[1])) : water[0];
  const wide = SCENE.right - SCENE.left;
  const open = water[1] - water[0];
  const stirred = shown.stage === "mixing" ? SCENE.bottom : shown.stage === "skin" ? skin : water[0];
  const degrees = (c: number) => `${formatNumber(c, 1, locale)} °C`;
  const iceY = lake.world === "sinks" ? Math.min(246, (ice[0] + ice[1]) / 2 + 5) : SCENE.level + 5;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={v("lake")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <pattern id="lakefreeze-ice" width={9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={9} height={9} fill="var(--bg-surface-2)" />
          <line x1={0} y1={0} x2={0} y2={9} stroke="currentColor" strokeOpacity={0.55} strokeWidth={2} />
        </pattern>
      </defs>
      <text x={(SCENE.left + SCENE.right) / 2} y={24} fontSize={14} textAnchor="middle" className="fill-current">
        {v("air", { temp: degrees(lake.air_c) })}
      </text>
      {open > 0.5 && (
        <>
          <rect
            x={SCENE.left}
            y={water[0]}
            width={wide}
            height={split - water[0]}
            fill={hue(WATER_HUE)}
            fillOpacity={shade(shown.top_c)}
          />
          <rect
            x={SCENE.left}
            y={split}
            width={wide}
            height={water[1] - split}
            fill={hue(WATER_HUE)}
            fillOpacity={shade(shown.deep_c)}
          />
          <line x1={SCENE.left} y1={water[0]} x2={SCENE.right} y2={water[0]} stroke={hue(WATER_HUE)} strokeWidth={2} />
        </>
      )}
      {stirred - water[0] > ROOM && <Eddies from={water[0]} to={stirred} />}
      {(shown.stage === "chilling" || shown.stage === "filling") && open > ROOM && (
        <Flakes days={days} from={water[0]} to={water[1]} />
      )}
      {shown.ice_m > 0 && (
        <rect
          x={SCENE.left}
          y={ice[0]}
          width={wide}
          height={ice[1] - ice[0]}
          fill="url(#lakefreeze-ice)"
          stroke="currentColor"
        />
      )}
      {water[1] - split > ROOM &&
        FISH.map(({ x, at, left }, k) => (
          <Fish
            key={x}
            x={x + 8 * Math.sin(days * 0.8 + 2 * k)}
            y={split + (water[1] - split) * at - (at > 0.7 ? 4 : 0)}
            left={left}
          />
        ))}
      <path
        d={`M${SCENE.left},40 V${SCENE.bottom} H${SCENE.right} V40`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      {open > 0.5 && (
        <g fontSize={14} textAnchor="end" className="fill-current">
          <text x={SCENE.left - 8} y={water[0] + 14}>
            {degrees(shown.top_c)}
          </text>
          {open > 44 && (
            <text x={SCENE.left - 8} y={water[1] - 6}>
              {degrees(shown.deep_c)}
            </text>
          )}
        </g>
      )}
      {shown.ice_m > 0 && (
        <text x={SCENE.right + 8} y={iceY} fontSize={14} className="fill-current">
          {v("ice", { m: formatNumber(shown.ice_m, 2, locale) })}
        </text>
      )}
      <text x={SCENE.right + 8} y={SCENE.bottom} fontSize={14} className="fill-current">
        {v("deep", { m: formatNumber(lake.depth_m, 1, locale) })}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 340, height: 210, left: 46, right: 330, top: 42, base: 176 };
const STEPS = 120;

/** The ice over the winter's days: floating, and as it would be if it sank; the day shown marked. */
export function IceChart({ lake, days }: { lake: Lake; days: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.lakefreeze.chart.${key}`);
  const curves = useMemo(() => {
    const floats: Lake = { ...lake, world: lake.world === "plain" ? "plain" : "real" };
    const sinks: Lake = { ...lake, world: "sinks" };
    return ([floats, sinks] as const).map((l) => ({
      lake: l,
      ice: Array.from({ length: STEPS + 1 }, (_, i) => figures(l, (DAYS[1] * i) / STEPS).ice_m),
    }));
  }, [lake]);
  const most = 1.05 * Math.max(...curves.map(({ ice }) => ice[STEPS]));
  const x = (d: number) => CHART.left + (d / DAYS[1]) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / most) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={c("view")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line x1={x(days)} y1={CHART.top} x2={x(days)} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      {curves.map(({ lake: l, ice }, k) => (
        <g key={l.world}>
          <polyline
            points={ice.map((m, i) => `${x((DAYS[1] * i) / STEPS).toFixed(1)},${y(m).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(k ? SINK_HUE : WATER_HUE)}
            strokeWidth={2.5}
          />
          <circle cx={x(days)} cy={y(figures(l, days).ice_m)} r={4} fill={hue(k ? SINK_HUE : WATER_HUE)} />
          <line
            x1={8 + 166 * k}
            y1={12}
            x2={26 + 166 * k}
            y2={12}
            stroke={hue(k ? SINK_HUE : WATER_HUE)}
            strokeWidth={3}
          />
          <text x={31 + 166 * k} y={15} fontSize={10} className="fill-current">
            {c(k ? "sinks" : "floats")}
          </text>
        </g>
      ))}
      <g fontSize={10} className="fill-current">
        <text x={8} y={33}>
          {c("up")}
        </text>
        <text x={CHART.left - 5} y={CHART.top + 8} textAnchor="end">
          {formatNumber(most, most < 1 ? 2 : 1, locale)}
        </text>
        {[0, 30, 60, 90, 120].map((d) => (
          <text key={d} x={x(d)} y={CHART.base + 13} textAnchor={d === DAYS[1] ? "end" : "middle"}>
            {formatNumber(d, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}

/** The density chart's range: °C, kg/m³. */
const DENSITY = { to: 10, low: 999.65, high: 1000 };

/** How heavy a cubic metre of water is from 0 to 10 °C, its peak, and what cooling does on either side of it. */
export function DensityChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string) => t(`experiments.lakefreeze.density.${key}`);
  const x = (c: number) => CHART.left + (c / DENSITY.to) * (CHART.right - CHART.left);
  const y = (rho: number) =>
    CHART.base - ((rho - DENSITY.low) / (DENSITY.high - DENSITY.low)) * (CHART.base - CHART.top);
  const curve = Array.from({ length: 51 }, (_, i) => (DENSITY.to * i) / 50);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={d("view")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line
        x1={x(DENSEST_C)}
        y1={CHART.top}
        x2={x(DENSEST_C)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <polyline
        points={curve.map((c) => `${x(c).toFixed(1)},${y(densityKgM3(c)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WATER_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x(DENSEST_C)} cy={y(densityKgM3(DENSEST_C))} r={4.5} fill={hue(WATER_HUE)} />
      <g fontSize={10} className="fill-current">
        <text x={8} y={18}>
          {d("up")}
        </text>
        <text x={(x(0) + x(DENSEST_C)) / 2} y={CHART.base - 10} fontSize={9} textAnchor="middle">
          {d("stays")}
        </text>
        <text x={x(DENSEST_C) + 14} y={CHART.base - 10}>
          {d("goes_down")}
        </text>
        {[999.7, 999.8, 999.9, 1000].map((rho) => (
          <text key={rho} x={CHART.left - 4} y={y(rho) + 4} fontSize={9} textAnchor="end">
            {formatNumber(rho, 1, locale)}
          </text>
        ))}
        {[0, 2, 4, 6, 8, 10].map((c) => (
          <text key={c} x={x(c)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(c, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {d("along")}
        </text>
      </g>
    </svg>
  );
}

/**
 * The drawings of the ice cube that sinks: `GlassView` (an ordinary cube and the reader's, side by side in one glass),
 * `ScaleView` (which densities ice and water can have, and where the two are now) and `StepsView` (what freezing takes away
 * and what the neutrons put on).
 *
 * Apart from `heavywater-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `heavywater-sections.tsx` the text below it. Every number drawn is the port's (`simulate/heavywater.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  DEPTH_M,
  EDGE_M,
  figures,
  HEAVY_ICE_KG_M3,
  HEAVY_WATER_KG_M3,
  ICE_KG_M3,
  WATER_KG_M3,
  type Glass,
  type HeavywaterFigures,
} from "./simulate/heavywater";
import { STAGE, VIEW_FRAME } from "./stage";

/** Ice and water as they look, the same by day and night; heavy water is dyed green, or nobody could tell them apart. */
const ICE = "#dcecf5";
const WATER = "#5b9fcf";
const DYE = "#2f9e6b";
const INK = "#222022";

/** The glass in its own units: 1600 to a metre. */
const SCENE = { width: 360, height: 300 };
const GLASS = { left: 34, right: 326, rim: 48, surface: 66, scale: 1600, ordinary: 100, own: 260 };
const FLOOR = GLASS.surface + DEPTH_M * GLASS.scale;
const EDGE = EDGE_M * GLASS.scale;

function Cube({ x, depth, dyed }: { x: number; depth: number; dyed: number }) {
  const place = {
    x: x - EDGE / 2,
    y: GLASS.surface + depth * GLASS.scale - EDGE / 2,
    width: EDGE,
    height: EDGE,
    rx: 5,
  };
  return (
    <g>
      <rect {...place} fill={ICE} />
      <rect {...place} fill={DYE} fillOpacity={0.7 * dyed} stroke={INK} strokeWidth={1.5} />
    </g>
  );
}

/** The glass with both cubes: the ordinary one at rest, the reader's with its middle `depth` metres deep. */
export function GlassView({ glass, shown, depth }: { glass: Glass; shown: HeavywaterFigures; depth: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const words = (key: string) => t(`experiments.heavywater.drawn.${key}`);
  const kg = (value: number) => `${formatNumber(value, 1, locale)} kg/m³`;
  const ordinary = figures({ cube_pct: 0, glass_pct: glass.glass_pct });
  const water = {
    x: GLASS.left,
    y: GLASS.surface,
    width: GLASS.right - GLASS.left,
    height: FLOOR - GLASS.surface,
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.heavywater.view_glass")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect {...water} fill={WATER} fillOpacity={0.3} />
      <rect {...water} fill={DYE} fillOpacity={(0.4 * glass.glass_pct) / 100} />
      <Cube x={GLASS.ordinary} depth={EDGE_M * (ordinary.submerged_pct / 100 - 0.5)} dyed={0} />
      <Cube x={GLASS.own} depth={depth} dyed={glass.cube_pct / 100} />
      <line
        x1={GLASS.left}
        x2={GLASS.right}
        y1={GLASS.surface}
        y2={GLASS.surface}
        stroke="currentColor"
        strokeWidth={1}
      />
      <path
        d={`M${GLASS.left},${GLASS.rim} V${FLOOR} H${GLASS.right} V${GLASS.rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={GLASS.ordinary} y={18}>
          {words("ordinary")}
        </text>
        <text x={GLASS.ordinary} y={34}>
          {kg(ordinary.cube_kg_m3)}
        </text>
        <text x={GLASS.own} y={18} fontWeight={600}>
          {words("own")}
        </text>
        <text x={GLASS.own} y={34} fontWeight={600}>
          {kg(shown.cube_kg_m3)}
        </text>
        <text x={SCENE.width / 2} y={FLOOR + 24} fontSize={13}>
          {`${words("water")}: ${kg(shown.glass_kg_m3)}`}
        </text>
      </g>
    </svg>
  );
}

/** The scale in its own units: 900 to 1120 kg/m³, the ice's bar above the water's. */
const SCALE = { width: 360, height: 142, left: 16, right: 344, least: 900, most: 1120, ice: 38, water: 86, axis: 108 };
const TICKS = [900, 950, 1000, 1050, 1100] as const;

/** Every density ice and water can have by their share of heavy water; where the bars overlap, ice can sink. */
export function ScaleView({ shown }: { shown: HeavywaterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, least, most, ice, water, axis } = SCALE;
  const words = (key: string) => t(`experiments.heavywater.drawn.${key}`);
  const x = (kg: number) => left + ((kg - least) / (most - least)) * (right - left);
  const bars = [
    { key: "ice", y: ice, from: ICE_KG_M3, to: HEAVY_ICE_KG_M3, at: shown.cube_kg_m3, fill: ICE },
    { key: "water", y: water, from: WATER_KG_M3, to: HEAVY_WATER_KG_M3, at: shown.glass_kg_m3, fill: WATER },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCALE.width} ${SCALE.height}`}
      role="img"
      aria-label={t("experiments.heavywater.view_scale")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(({ key, y, from, to, fill }) => (
        <rect key={key} x={x(from)} y={y - 6} width={x(to) - x(from)} height={12} rx={3} fill={fill} stroke={INK} />
      ))}
      <line
        x1={x(shown.glass_kg_m3)}
        x2={x(shown.glass_kg_m3)}
        y1={ice - 12}
        y2={water}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {bars.map(({ key, y, at }) => (
        <circle key={key} cx={x(at)} cy={y} r={6} fill={DYE} stroke={INK} strokeWidth={1.5} />
      ))}
      <line x1={left} x2={right} y1={axis} y2={axis} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={12} className="fill-current">
        {bars.map(({ key, y, at }) => (
          <text key={key} x={left} y={y - 18}>
            {`${words(key)}: ${formatNumber(at, 1, locale)}`}
          </text>
        ))}
        {TICKS.map((kg, i) => (
          <g key={kg}>
            <line x1={x(kg)} x2={x(kg)} y1={axis} y2={axis + 5} stroke="currentColor" />
            <text x={x(kg)} y={axis + 20} textAnchor={i === 0 ? "start" : "middle"}>
              {formatNumber(kg, 0, locale)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

/** The two steps in their own units: a unit to a kg/m³. */
const STEPS = { width: 360, height: 204, foot: 170, least: 900, xs: [60, 180, 300] };

/** From water to ice and on to heavy ice: down by freezing, up by the neutrons, past the water's own density. */
export function StepsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const words = (key: string) => t(`experiments.heavywater.drawn.${key}`);
  const y = (kg: number) => STEPS.foot - (kg - STEPS.least);
  const [first, second, third] = STEPS.xs;
  const level = y(WATER_KG_M3);
  const points = [
    { key: "water", x: first, kg: WATER_KG_M3, label: level - 12 },
    { key: "ice", x: second, kg: ICE_KG_M3, label: y(ICE_KG_M3) + 20 },
    { key: "heavy_ice", x: third, kg: HEAVY_ICE_KG_M3, label: y(HEAVY_ICE_KG_M3) - 12 },
  ];
  const change = (to: number, from: number) => {
    const percent = 100 * (to / from - 1);
    return `${percent < 0 ? "−" : "+"}${formatNumber(Math.abs(percent), 1, locale)} %`;
  };
  return (
    <svg
      viewBox={`0 0 ${STEPS.width} ${STEPS.height}`}
      role="img"
      aria-label={t("experiments.heavywater.view_steps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={first} x2={344} y1={level} y2={level} stroke="currentColor" strokeDasharray="5 4" />
      <polyline
        points={points.map((point) => `${point.x},${y(point.kg)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {points.map((point, i) => (
        <circle
          key={point.key}
          cx={point.x}
          cy={y(point.kg)}
          r={8}
          fill={[WATER, ICE, DYE][i]}
          stroke={INK}
          strokeWidth={1.5}
        />
      ))}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {points.map((point) => (
          <g key={point.key}>
            <text x={point.x} y={point.label}>
              {formatNumber(point.kg, 1, locale)}
            </text>
            <text x={point.x} y={STEPS.height - 10}>
              {words(point.key)}
            </text>
          </g>
        ))}
        <text x={136} y={102} textAnchor="start" fontWeight={600}>
          {change(ICE_KG_M3, WATER_KG_M3)}
        </text>
        <text x={222} y={92} textAnchor="end" fontWeight={600}>
          {change(HEAVY_ICE_KG_M3, ICE_KG_M3)}
        </text>
      </g>
    </svg>
  );
}

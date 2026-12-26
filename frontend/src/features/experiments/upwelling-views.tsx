/**
 * The drawings of the page of the wind along the coast: `SceneView`, `MapView`, `SpiralView`.
 *
 * Apart from `upwelling-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `upwelling-sections.tsx` the text below it. The layers, the front and the floats are the port's
 * (`simulate/upwelling.ts`); the arrows only say which way, and the captions say so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, layerM, spiral, waterKm, type Coast } from "./simulate/upwelling";
import { STAGE, VIEW_FRAME } from "./stage";

const COLD_HUE = 0;
const WARM_HUE = 1;
const WATER_HUE = 2;

/** An arrow from one point to another, its head at the end. */
function Arrow({
  from,
  to,
  color = "currentColor",
  width = 2,
  head = 7,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  color?: string;
  width?: number;
  head?: number;
}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 1) return null;
  const size = Math.min(head, long);
  const turn = (Math.atan2(dy, dx) * 180) / Math.PI;
  const shaft = (long - size) / long;
  return (
    <g>
      <line
        x1={from[0]}
        y1={from[1]}
        x2={from[0] + dx * shaft}
        y2={from[1] + dy * shaft}
        stroke={color}
        strokeWidth={width}
      />
      <path
        d={`M ${-size} ${-size * 0.6} L 0 0 L ${-size} ${size * 0.6} Z`}
        transform={`translate(${to[0].toFixed(1)},${to[1].toFixed(1)}) rotate(${turn.toFixed(1)})`}
        style={{ fill: color }}
      />
    </g>
  );
}

/** The section in its own units: 150 km of sea, 120 m deep, the coast at the right. */
const SCENE = { width: 420, height: 262, left: 46, coast: 386, top: 98, floor: 234, km: 150, m: 120 };
const STEP_KM = 1.5;
/** Where the floats lie before the wind, km off the coast. */
const FLOATS_KM = [10, 40, 70, 100] as const;

const sceneX = (km: number) => SCENE.coast - (km / SCENE.km) * (SCENE.coast - SCENE.left);
const sceneY = (m: number) => SCENE.top + (Math.min(m, SCENE.m) / SCENE.m) * (SCENE.floor - SCENE.top);

/** The line between warm and cold water from the picture's edge to the coast, the front among its points. */
function between(coast: Coast, days: number, frontKm: number): string {
  const places = Array.from({ length: SCENE.km / STEP_KM + 1 }, (_, i) => i * STEP_KM);
  if (frontKm > 0 && frontKm < SCENE.km) places.push(frontKm);
  return places
    .sort((a, b) => b - a)
    .map((km) => `${sceneX(km).toFixed(1)} ${sceneY(layerM(coast, days, km)).toFixed(1)}`)
    .join(" L ");
}

/** The wind as one sees it looking north: a cross where it blows away, a dot where it comes towards the eye. */
function WindSign({ north }: { north: boolean }) {
  return (
    <g stroke="currentColor" strokeWidth={1.5}>
      <circle cx={18} cy={15} r={8} fill="none" />
      {north ? (
        <path d="M 12.4 9.4 L 23.6 20.6 M 23.6 9.4 L 12.4 20.6" />
      ) : (
        <circle cx={18} cy={15} r={2.2} className="fill-current" stroke="none" />
      )}
    </g>
  );
}

/** The ticks of the section: the depth at the left, the distance from the coast below. */
function SceneTicks() {
  const { t } = useTranslation();
  const text = { fontSize: 12, className: "fill-current" };
  return (
    <>
      {[0, 50, 100].map((m) => (
        <text key={m} x={SCENE.left - 4} y={sceneY(m) + 4} textAnchor="end" {...text}>
          {`${m}\u00a0m`}
        </text>
      ))}
      {[50, 100, 150].map((km) => (
        <text key={km} x={sceneX(km)} y={SCENE.height - 9} textAnchor="middle" {...text}>
          {`${km}\u00a0km`}
        </text>
      ))}
      <text x={SCENE.coast} y={SCENE.height - 9} textAnchor="middle" {...text}>
        {t("experiments.upwelling.view.coast")}
      </text>
    </>
  );
}

/**
 * The sea off the coast cut from west to east, looking north: the warm layer over the cold water, floats that go with
 * the warm water, and the strip where the cold water has reached the surface.
 */
export function SceneView({ coast, days }: { coast: Coast; days: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.upwelling.view.${key}`, values);
  const shown = figures(coast, days);
  const north = coast.wind_m_s > 0;
  const line = between(coast, days, shown.front_km);
  const { left, coast: shore, top, floor } = SCENE;
  const strip = Math.min(shown.front_km, SCENE.km);
  const text = { fontSize: 12, className: "fill-current" };
  const far = layerM(coast, days, 125);
  const near = sceneY(layerM(coast, days, 6)) + 14;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.upwelling.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M ${line} L ${shore} ${floor} L ${left} ${floor} Z`} fill={hue(COLD_HUE)} fillOpacity={0.4} />
      <path d={`M ${line} L ${shore} ${top} L ${left} ${top} Z`} fill={hue(WARM_HUE)} fillOpacity={0.35} />
      <path d={`M ${line}`} fill="none" stroke="currentColor" strokeWidth={1.2} strokeOpacity={0.7} />
      <line x1={left} y1={top} x2={shore} y2={top} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M ${shore} ${floor} V ${top - 6} L ${shore + 14} ${top - 14} H ${SCENE.width} V ${floor} Z`}
        className="fill-current"
        fillOpacity={0.4}
      />
      <SceneTicks />
      <WindSign north={north} />
      <text x={32} y={19} {...text}>
        {w(north ? "wind_north" : "wind_south", { wind: formatNumber(Math.abs(coast.wind_m_s), 1, locale) })}
      </text>
      <text x={10} y={41} fontSize={14} fontWeight={600} className="fill-current">
        {w("day", { day: formatNumber(days, 1, locale) })}
      </text>
      <Arrow
        from={shown.offshore ? [132, 60] : [72, 60]}
        to={shown.offshore ? [72, 60] : [132, 60]}
        color={hue(WATER_HUE)}
        width={3}
        head={10}
      />
      <text x={142} y={64} {...text}>
        {w("flow", { flow: formatNumber(shown.transport_m2_s, 1, locale) })}
      </text>
      {strip > 0 && (
        <>
          <path
            d={`M ${sceneX(strip)} ${top - 5} V ${top - 11} H ${shore} V ${top - 5}`}
            fill="none"
            stroke="currentColor"
          />
          <text x={shore} y={top - 15} textAnchor="end" {...text}>
            {w("strip", { front: formatNumber(shown.front_km, 1, locale) })}
          </text>
        </>
      )}
      {shown.offshore && days > 0 && near < floor - 24 && (
        <Arrow from={[sceneX(46), floor - 12]} to={[sceneX(6), near]} color={hue(COLD_HUE)} width={3} head={10} />
      )}
      {FLOATS_KM.map((start) => {
        const km = waterKm(coast, days, start);
        return km > SCENE.km ? null : (
          <circle
            key={start}
            cx={sceneX(km)}
            cy={top}
            r={4.5}
            stroke="currentColor"
            strokeWidth={1.5}
            fill={hue(WATER_HUE)}
          />
        );
      })}
      {far > 16 && (
        <text x={left + 6} y={top + 17} {...text}>
          {w("warm")}
        </text>
      )}
      {far < 104 && (
        <text x={left + 6} y={floor - 7} {...text}>
          {w("cold")}
        </text>
      )}
    </svg>
  );
}

/** The map in its own units: the same 150 km of sea, north at the top. */
const MAP = { width: 320, height: 200, coast: 236, km: 150, wind: [130, 100] as const };

/** The same coast from above: the wind along it, the water at right angles, the strip of cold water. */
export function MapView({ coast, days }: { coast: Coast; days: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.upwelling.view.${key}`);
  const shown = figures(coast, days);
  const strip = (Math.min(shown.front_km, MAP.km) / MAP.km) * MAP.coast;
  const [x, y] = MAP.wind;
  const up = coast.wind_m_s > 0 ? -1 : 1;
  const side = shown.offshore ? -1 : 1;
  const text = { fontSize: 11, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.upwelling.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={MAP.coast - strip} height={MAP.height} fill={hue(WARM_HUE)} fillOpacity={0.35} />
      <rect x={MAP.coast - strip} width={strip} height={MAP.height} fill={hue(COLD_HUE)} fillOpacity={0.4} />
      <rect
        x={MAP.coast}
        width={MAP.width - MAP.coast}
        height={MAP.height}
        className="fill-current"
        fillOpacity={0.25}
      />
      <line x1={MAP.coast} y1={0} x2={MAP.coast} y2={MAP.height} stroke="currentColor" strokeWidth={1.5} />
      <path d={`M ${x + 11 * side} ${y} v ${11 * up} h ${-11 * side}`} fill="none" stroke="currentColor" />
      <Arrow from={[x, y]} to={[x, y + 66 * up]} width={3} head={10} />
      <Arrow from={[x, y]} to={[x + 92 * side, y]} color={hue(WATER_HUE)} width={5} head={14} />
      <text x={x - 10 * side} y={y + 50 * up + 4} textAnchor={side < 0 ? "start" : "end"} {...text}>
        {w("wind")}
      </text>
      <text x={x + 50 * side} y={y - 14 * up + (up < 0 ? 6 : 0)} textAnchor="middle" {...text}>
        {w("water")}
      </text>
      <Arrow from={[290, 38]} to={[290, 14]} width={1.5} />
      <text x={290} y={52} textAnchor="middle" {...text}>
        {w("north")}
      </text>
      <text x={MAP.coast + 8} y={MAP.height - 10} {...text}>
        {w("land")}
      </text>
      <text x={8} y={MAP.height - 10} {...text}>
        {w("sea")}
      </text>
    </svg>
  );
}

/** The spiral in its own units: the arrows' foot for water that goes to the left, the surface's arrow and the sum's. */
const SPIRAL = { width: 320, height: 186, foot: 204, y: 124, surface: 92, sum: 140 };
/** The layers drawn, each a tenth of the depth the wind reaches below the last. */
const LAYERS = Array.from({ length: 11 }, (_, i) => i / 10);

/**
 * Ekman's spiral from above, the wind up the page: the arrows of the layers, the longest the surface's, each shorter and
 * turned further, and what they carry together, at right angles to the wind.
 */
export function SpiralView({ coast }: { coast: Coast }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.upwelling.view.${key}`);
  const side = coast.latitude_deg < 0 ? -1 : 1;
  const foot = side < 0 ? SPIRAL.foot : SPIRAL.width - SPIRAL.foot;
  const tip = (depth: number): readonly [number, number] => {
    const [along, across] = spiral(depth);
    return [foot + side * across * SPIRAL.surface, SPIRAL.y - along * SPIRAL.surface];
  };
  const [topX, topY] = tip(0);
  const text = { fontSize: 11, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${SPIRAL.width} ${SPIRAL.height}`}
      role="img"
      aria-label={t("experiments.upwelling.view_spiral")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g opacity={0.4}>
        <Arrow
          from={[foot, SPIRAL.y]}
          to={[foot + side * SPIRAL.sum, SPIRAL.y]}
          color={hue(WATER_HUE)}
          width={12}
          head={24}
        />
      </g>
      <Arrow from={[foot, SPIRAL.y]} to={[foot, 22]} width={3} head={10} />
      {LAYERS.map((depth) => (
        <Arrow
          key={depth}
          from={[foot, SPIRAL.y]}
          to={tip(depth)}
          color={hue(depth === 0 ? WARM_HUE : COLD_HUE)}
          width={depth === 0 ? 2.5 : 1.5}
        />
      ))}
      <text x={foot - 8 * side} y={32} textAnchor={side < 0 ? "start" : "end"} {...text}>
        {w("wind")}
      </text>
      <text x={topX + 4 * side} y={topY - 5} textAnchor={side < 0 ? "end" : "start"} {...text}>
        {w("surface")}
      </text>
      <text x={foot + (side * SPIRAL.sum) / 2} y={SPIRAL.y + 38} textAnchor="middle" {...text}>
        {w("together")}
      </text>
    </svg>
  );
}

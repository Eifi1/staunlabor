/**
 * The drawings of the vessel exhibit's page: `VesselView`.
 *
 * Apart from `vessel-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `vessel-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, jetRange, type DrainingVessel } from "./simulate/vessel";
import { STAGE, VIEW_FRAME } from "./stage";

export const WATER_HUE = 0;

/** How wide the drawing reaches: past the farthest a jet of this build can land. */
function reachM(vessel: DrainingVessel): number {
  const farthest = Math.max(
    figures(vessel).farthest_m,
    ...vessel.holes_m.map((y) => jetRange(vessel, vessel.fill_m, y)),
  );
  return Math.max(0.6, farthest * 1.08);
}

/** The tube on its stand over the basin, cut open at the front: the water, the
 *  plugs and the jets. A hole's plug is pulled or put back with a click on it. */
export function VesselView({
  vessel,
  level,
  opened,
  onToggle,
}: {
  vessel: DrainingVessel;
  level: number;
  opened: readonly boolean[];
  onToggle?: (hole: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const water = hue(WATER_HUE);
  const d = vessel.diameter_m;
  const s = vessel.stand_m;
  const wall = 0.006;
  const reach = reachM(vessel);
  const left = -d - wall - 0.1;
  const top = s + vessel.height_m + 0.06;
  const bottom = 0.09;
  const ticks = Array.from({ length: Math.floor(reach / 0.1) + 1 }, (_, k) => k / 10);
  return (
    <svg
      viewBox={`${left} ${-top} ${reach - left} ${top + bottom}`}
      role="img"
      aria-label={t("experiments.vessel.view")}
      className={`${STAGE.wide} ${VIEW_FRAME}`}
    >
      {/* The basin: its floor, a rim at each end, and the ruler along it from the wall. */}
      <path
        d={`M ${left + 0.03} ${-0.05} V 0 H ${reach - 0.02} V ${-0.05}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {ticks.map((x) => (
        <line
          key={x}
          x1={x}
          y1={0}
          x2={x}
          y2={Math.round(x * 10) % 5 === 0 ? 0.03 : 0.015}
          stroke="currentColor"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {ticks
        .filter((x) => x > 0 && Math.round(x * 10) % 5 === 0)
        .map((x) => (
          <text key={`label-${x}`} x={x} y={0.07} fontSize={0.045} textAnchor="middle" fill="currentColor">
            {formatNumber(x, 1, locale)} m
          </text>
        ))}
      {/* The stand. */}
      <rect x={-d - wall} y={-s} width={d + 2 * wall} height={s} className="fill-current" fillOpacity={0.18} />
      {/* The water, and the level it was filled to. */}
      <rect x={-d} y={-(s + level)} width={d} height={level} fill={water} opacity={0.45} />
      <line
        x1={-d}
        y1={-(s + level)}
        x2={0}
        y2={-(s + level)}
        stroke={water}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={-d - 0.05}
        y1={-(s + vessel.fill_m)}
        x2={-d - wall}
        y2={-(s + vessel.fill_m)}
        stroke="currentColor"
        strokeDasharray="3 2"
        vectorEffect="non-scaling-stroke"
      />
      {/* The tube's walls and bottom. */}
      <path
        d={`M ${-d - wall} ${-(s + vessel.height_m)} V ${-s} H ${wall} V ${-(s + vessel.height_m)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {vessel.holes_m.map((y, i) => {
        const at = s + y;
        const range = opened[i] ? jetRange(vessel, level, y) : 0;
        return (
          <g key={y}>
            {range > 0 && (
              <>
                {/* A level throw is a parabola: the quadratic Bézier with its control above the landing's middle. */}
                <path
                  d={`M ${wall} ${-at} Q ${wall + range / 2} ${-at} ${wall + range} 0`}
                  fill="none"
                  stroke={water}
                  strokeWidth={Math.max(1.5, Math.min(4, vessel.hole_diameter_m * 400))}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <ellipse cx={wall + range} cy={-0.004} rx={0.03} ry={0.008} fill={water} opacity={0.6} />
              </>
            )}
            {opened[i] ? (
              <circle cx={wall} cy={-at} r={0.006} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={0.003} />
            ) : (
              <rect x={wall} y={-at - 0.008} width={0.022} height={0.016} rx={0.003} className="fill-current" />
            )}
            {onToggle && (
              <circle
                cx={wall + 0.01}
                cy={-at}
                r={0.045}
                fill="transparent"
                className="cursor-pointer"
                onClick={() => onToggle(i)}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

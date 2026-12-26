/**
 * The drawings of the page of the Earth as a snowball: `GlobeView`, `LoopChart`, `EdgeChart`.
 *
 * Apart from `snowball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `snowball-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/snowball.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  balancePct,
  EDGE_C,
  edgeC,
  figures,
  GAS_W_M2,
  SUN_PCT,
  type SnowballFigures,
  type World,
} from "./simulate/snowball";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const LINE_HUE = 0;
const WARM_HUE = 1;
/** The globe's own colours, the same by day and by night: open sea, and ice. */
const SEA = "#2b6ca3";
const WHITE = "#f3f8fc";

const sineOf = (degrees: number) => Math.sin((degrees * Math.PI) / 180);

/** The globe in its own units: seen from above the equator, so a line of latitude is a level line at the height `R·sin φ`. */
const GLOBE = { width: 360, height: 238, x: 196, y: 122, r: 88, label: 292 } as const;
const RAYS = [-56, -28, 0, 28, 56] as const;

/** One polar cap down to `line`, as the part of the disc above a level line; `up` is −1 for the north, 1 for the south. */
function Cap({ line, up }: { line: number; up: 1 | -1 }) {
  const { x, y, r } = GLOBE;
  const level = y + up * r * line;
  const half = r * Math.sqrt(1 - line * line);
  return (
    <path
      data-testid="cap"
      d={`M${(x - half).toFixed(2)},${level.toFixed(2)} A${r},${r} 0 0 ${up < 0 ? 1 : 0} ${(x + half).toFixed(2)},${level.toFixed(2)} Z`}
      fill={WHITE}
    />
  );
}

/** The northern edge's latitude, written beside the globe with a line to it; clear of the equator's naught below. */
function EdgeLabel({ line, says }: { line: number; says: string }) {
  const { x, y, r, label } = GLOBE;
  const level = y - r * line;
  const at = y - Math.max(r * line, 20);
  return (
    <g>
      <line
        x1={x + r * Math.sqrt(1 - line * line) + 2}
        y1={level}
        x2={label - 4}
        y2={at}
        stroke="currentColor"
        strokeWidth={1}
      />
      <text x={label} y={at + 4} fontSize={13} className="fill-current">
        {says}
      </text>
    </g>
  );
}

/**
 * The Earth from the side with its two white caps, the Sun at the left and, round the globe, the greenhouse's veil, thicker the more
 * heat it holds back.
 */
export function GlobeView({ world, line, shown }: { world: World; line: number; shown: SnowballFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, x, y, r, label } = GLOBE;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.snowball.scene.${key}`, values);
  const bright = (world.sun_pct - SUN_PCT[0]) / (SUN_PCT[1] - SUN_PCT[0]);
  const veil = (world.gas_w_m2 - GAS_W_M2[0]) / (GAS_W_M2[1] - GAS_W_M2[0]);
  const plus = world.gas_w_m2 > 0 ? "+" : "";
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.snowball.view_globe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={-14} cy={y} r={52} fill={hue(WARM_HUE)} fillOpacity={0.35 + 0.65 * bright} />
      {RAYS.map((dy) => (
        <line
          key={dy}
          x1={52}
          y1={y + dy}
          x2={96}
          y2={y + dy}
          stroke={hue(WARM_HUE)}
          strokeWidth={1 + 4 * bright}
          strokeLinecap="round"
        />
      ))}
      <circle
        data-testid="veil"
        cx={x}
        cy={y}
        r={r + 4}
        fill="none"
        stroke={hue(WARM_HUE)}
        strokeOpacity={0.15 + 0.6 * veil}
        strokeWidth={1 + 6 * veil}
      />
      <circle cx={x} cy={y} r={r} fill={SEA} />
      {line < 1 && (
        <>
          <Cap line={line} up={-1} />
          <Cap line={line} up={1} />
        </>
      )}
      <line x1={x - r} y1={y} x2={x + r} y2={y} stroke="#8aa4b8" strokeWidth={1} strokeDasharray="4 4" />
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={1} />
      <text x={label} y={y + 4} fontSize={12} className="fill-current">
        0°
      </text>
      {line > 0 && line < 1 && <EdgeLabel line={line} says={`${formatNumber(shown.latitude_deg, 1, locale)}°`} />}
      <g fontSize={13} className="fill-current">
        <text x={8} y={20}>
          {s("mean", { mean: formatNumber(shown.mean_c, 1, locale) })}
        </text>
        <text x={8} y={210}>
          {s("sun")}
        </text>
        <text x={8} y={227}>
          {`${formatNumber(world.sun_pct, 1, locale)}${NBSP}%`}
        </text>
        <text x={width - 8} y={210} textAnchor="end">
          {s("gas")}
        </text>
        <text x={width - 8} y={227} textAnchor="end">
          {`${plus}${formatNumber(world.gas_w_m2, 1, locale)}${NBSP}W/m²`}
        </text>
      </g>
    </svg>
  );
}

const LOOP = { width: 360, height: 250, left: 44, right: 346, top: 38, base: 196 } as const;
const SUNS = [90, 100, 110, 120, 130] as const;
const LATITUDES = [0, 30, 60, 90] as const;
/** The latitudes at which the curve is worked out, half a degree apart. */
const HALF_DEGREES = Array.from({ length: 181 }, (_, k) => k / 2);

/**
 * Where the ice's edge can stand still, for every strength of the Sun: at the pole, on the curve's upper part or at the equator.
 * The dashed part is no resting place: the least change drives the edge away from it. The dot is the globe above.
 */
export function LoopChart({ world, shown }: { world: World; shown: SnowballFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = LOOP;
  const c = (key: string) => t(`experiments.snowball.loop.${key}`);
  const x = (pct: number) => left + ((pct - SUN_PCT[0]) / (SUN_PCT[1] - SUN_PCT[0])) * (right - left);
  const y = (degrees: number) => base - (degrees / 90) * (base - top);
  const inside = (pct: number) => Math.min(SUN_PCT[1], Math.max(SUN_PCT[0], pct));
  const curve = (from: number, to: number) =>
    [from, ...HALF_DEGREES.filter((degrees) => degrees > from && degrees < to), to]
      .map((degrees) => ({ degrees, pct: balancePct(world.gas_w_m2, Math.min(1, sineOf(degrees))) }))
      .filter(({ pct }) => pct >= SUN_PCT[0] && pct <= SUN_PCT[1])
      .map(({ degrees, pct }) => `${x(pct).toFixed(1)},${y(degrees).toFixed(1)}`)
      .join(" ");
  const line = { fill: "none", stroke: hue(LINE_HUE), strokeWidth: 3 } as const;
  return (
    <svg
      viewBox={`0 0 ${LOOP.width} ${LOOP.height}`}
      role="img"
      aria-label={t("experiments.snowball.view_loop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top - 6} V${base} H${right}`} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <g fontSize={12} className="fill-current">
        <text x={8} y={18}>
          {c("latitude")}
        </text>
        {LATITUDES.map((degrees) => (
          <text key={degrees} x={left - 7} y={y(degrees) + 4} textAnchor="end">
            {`${degrees}°`}
          </text>
        ))}
        {SUNS.map((pct) => (
          <g key={pct}>
            <line x1={x(pct)} y1={base} x2={x(pct)} y2={base + 4} stroke="currentColor" strokeWidth={1.2} />
            <text x={x(pct)} y={base + 18} textAnchor="middle">
              {pct}
            </text>
          </g>
        ))}
        <text x={right} y={base + 40} textAnchor="end">
          {c("sun")}
        </text>
      </g>
      {shown.thaw_pct > SUN_PCT[0] && (
        <line data-testid="frozen" x1={left} y1={base} x2={x(inside(shown.thaw_pct))} y2={base} {...line} />
      )}
      {shown.bare_pct < SUN_PCT[1] && (
        <line data-testid="bare" x1={x(inside(shown.bare_pct))} y1={top} x2={right} y2={top} {...line} />
      )}
      <polyline points={curve(shown.tip_deg, 90)} {...line} />
      <polyline points={curve(0, shown.tip_deg)} {...line} strokeWidth={2} strokeDasharray="5 5" />
      <g fontSize={12} className="fill-current">
        {shown.thaw_pct > 127 && (
          <text x={x(122)} y={base - 8} textAnchor="middle">
            {c("frozen")}
          </text>
        )}
        <text x={x(125)} y={top + 18} textAnchor="middle">
          {c("bare")}
        </text>
      </g>
      <circle
        data-testid="now"
        cx={x(world.sun_pct)}
        cy={y(shown.latitude_deg)}
        r={6}
        fill={hue(WARM_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <title>{`${formatNumber(world.sun_pct, 1, locale)}${NBSP}%, ${formatNumber(shown.latitude_deg, 1, locale)}°`}</title>
      </circle>
    </svg>
  );
}

const TRICK = { width: 360, height: 250, left: 44, right: 346, top: 38, base: 196, low: -25, high: 0 } as const;
const TEMPERATURES = [0, -10, -20] as const;
const TODAY: World = { sun_pct: 100, gas_w_m2: 0 };
const DIM: World = { sun_pct: 94, gas_w_m2: 0 };

/**
 * How cold it is just at the ice's edge, wherever the edge stands, for today's Sun and for one at 94 percent. Ice grows where a curve
 * lies below the line at −10 °C.
 */
export function EdgeChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, low, high } = TRICK;
  const c = (key: string) => t(`experiments.snowball.edge.${key}`);
  const x = (degrees: number) => right - (degrees / 90) * (right - left);
  const y = (celsius: number) => base - ((celsius - low) / (high - low)) * (base - top);
  const today = figures(TODAY, sineOf(70));
  const tip = sineOf(today.tip_deg);
  const cap = figures(TODAY, today.rest_line).latitude_deg;
  const curve = (world: World) =>
    HALF_DEGREES.map((degrees) => {
      const celsius = edgeC(world, Math.min(1, sineOf(degrees)));
      return `${x(degrees).toFixed(1)},${y(celsius).toFixed(1)}`;
    }).join(" ");
  const sun = (world: World) => t("experiments.snowball.edge.sun", { pct: formatNumber(world.sun_pct, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.snowball.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top - 6} V${base} H${right}`} fill="none" stroke="currentColor" strokeWidth={1.2} />
      <line
        x1={left}
        y1={y(EDGE_C)}
        x2={right}
        y2={y(EDGE_C)}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeDasharray="5 4"
      />
      <polyline points={curve(TODAY)} fill="none" stroke={hue(WARM_HUE)} strokeWidth={3} />
      <polyline points={curve(DIM)} fill="none" stroke={hue(LINE_HUE)} strokeWidth={3} />
      <circle cx={x(cap)} cy={y(EDGE_C)} r={5} fill={hue(WARM_HUE)} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={12} className="fill-current">
        <text x={8} y={18}>
          {c("celsius")}
        </text>
        {TEMPERATURES.map((celsius) => (
          <text key={celsius} x={left - 7} y={y(celsius) + 4} textAnchor="end">
            {formatNumber(celsius, 0, locale)}
          </text>
        ))}
        <text x={x(today.tip_deg)} y={y(edgeC(TODAY, tip)) - 9} textAnchor="middle">
          {sun(TODAY)}
        </text>
        <text x={x(today.tip_deg)} y={y(edgeC(DIM, tip)) + 20} textAnchor="middle">
          {sun(DIM)}
        </text>
        {LATITUDES.map((degrees) => (
          <text key={degrees} x={x(degrees)} y={base + 18} textAnchor="middle">
            {`${degrees}°`}
          </text>
        ))}
        <text x={right} y={base + 40} textAnchor="end">
          {c("latitude")}
        </text>
      </g>
    </svg>
  );
}

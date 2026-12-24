/**
 * The drawings of the walk down in fog: `MapView`, `HeightChart`, `DataView`,
 * `TrickView`.
 *
 * Apart from `descent-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `descent-sections.tsx`
 * the text below it, `descent-contours.ts` the contour lines, and this file
 * the drawings. Every place and height drawn is the port's
 * (`simulate/descent.ts`).
 */

import { useId, useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { contours } from "./descent-contours";
import {
  FLAT,
  HEIGHTS_M,
  MASSES_KG,
  MIDDLE_M,
  TENTH_M,
  WINDOWS,
  along,
  bottoms,
  height,
  type Land,
  type Point,
  type Setup,
} from "./simulate/descent";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the land, red for the walker and the errors. */
const LAND_HUE = 2;
const WALK_HUE = 4;

/** The map in its own units, and how far the walker sees in the fog. */
const MAP = { width: 560, height: 560 * FLAT, sight: 46 };
/** A path of more steps than this is drawn without a dot at every one. */
const MOST_DOTS = 250;

const mapX = (land: Land, x: number) => {
  const [cx, , half] = WINDOWS[land];
  return ((x - cx + half) / (2 * half)) * MAP.width;
};
const mapY = (land: Land, y: number) => {
  const [, cy, half] = WINDOWS[land];
  return MAP.height - ((y - cy + FLAT * half) / (2 * half)) * MAP.width;
};
/** A place far outside is drawn no further than this, which an SVG still takes. */
const kept = (v: number) => Math.min(1e5, Math.max(-1e5, v));

/** The land from above: the lower, the bluer (in the dark, where blue is the lighter, too); a cross at each lowest place. */
function Terrain({ land, stretch }: { land: Land; stretch: number }) {
  const hue = useChartHue();
  const lines = useMemo(() => contours(land, stretch, MAP.width), [land, stretch]);
  return (
    <g>
      {lines.map(({ level, d }) => (
        <path
          key={level}
          d={d}
          fill={hue(LAND_HUE)}
          fillOpacity={1 / lines.length}
          stroke={hue(LAND_HUE)}
          strokeOpacity={0.6}
          strokeWidth={1}
        />
      ))}
      {bottoms(land).map(([x, y]) => (
        <path
          key={x}
          d={`M${mapX(land, x) - 6} ${mapY(land, y)}h12M${mapX(land, x)} ${mapY(land, y) - 6}v12`}
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
    </g>
  );
}

/** The fog over everything but what lies close about the walker. */
function Fog({ x, y }: { x: number; y: number }) {
  const id = useId().replace(/:/g, "");
  // A little beyond the map: ending at its edge, the fog let the edge's contour line through.
  const over = { x: -4, y: -4, width: MAP.width + 8, height: MAP.height + 8 };
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-sight`}>
          <stop offset="55%" stopColor="black" />
          <stop offset="100%" stopColor="white" />
        </radialGradient>
        <mask id={`${id}-fog`} maskUnits="userSpaceOnUse" {...over}>
          <rect {...over} fill="white" />
          <circle cx={x} cy={y} r={MAP.sight} fill={`url(#${id}-sight)`} />
        </mask>
      </defs>
      <rect {...over} fill="var(--bg-surface-2)" mask={`url(#${id}-fog)`} />
      <rect {...over} fill="currentColor" fillOpacity={0.14} mask={`url(#${id}-fog)`} />
    </g>
  );
}

/**
 * The map: the land with its contour lines, in fog but for a disc round the
 * walker or clear; the way so far with the start as a ring, the walker, and
 * dashed the next step. A press sets the start.
 */
export function MapView({
  setup,
  path,
  shown,
  fog,
  onPlace,
}: {
  setup: Setup;
  path: readonly Point[];
  /** How many steps of the path are done. */
  shown: number;
  fog: boolean;
  onPlace?: (x: number, y: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { land } = setup;
  const places = useMemo(() => path.map(([x, y]) => [kept(mapX(land, x)), kept(mapY(land, y))] as const), [land, path]);
  const done = places.slice(0, shown + 1);
  const [x, y] = done[done.length - 1];
  const next = places[shown + 1];
  const press = (e: MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!p || !onPlace) return;
    const [cx, cy, half] = WINDOWS[land];
    onPlace(cx + half * ((2 * p[0]) / MAP.width - 1), cy + half * (FLAT - (2 * p[1]) / MAP.width));
  };
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.descent.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onPlace ? "cursor-crosshair" : ""}`}
      onClick={onPlace && press}
    >
      <Terrain land={land} stretch={setup.stretch} />
      {fog && <Fog x={x} y={y} />}
      <polyline
        points={done.map((p) => p.map((v) => v.toFixed(1)).join()).join(" ")}
        fill="none"
        stroke={hue(WALK_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {done.length <= MOST_DOTS &&
        done.map(([px, py], k) => <circle key={k} cx={px} cy={py} r={2.4} fill={hue(WALK_HUE)} />)}
      <circle cx={places[0][0]} cy={places[0][1]} r={9} fill="none" stroke="currentColor" strokeWidth={2} />
      {next && (
        <line x1={x} y1={y} x2={next[0]} y2={next[1]} stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />
      )}
      <circle cx={x} cy={y} r={6} fill={hue(WALK_HUE)} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The chart under the map, in its own units. */
const CHART = { width: 320, height: 190, left: 44, right: 310, top: 14, base: 162 };
/** The lowest power of ten drawn. */
const FLOOR = -6;

/** The land's height above its deepest place over the steps, on a logarithmic scale. */
export function HeightChart({ setup, path, shown }: { setup: Setup; path: readonly Point[]; shown: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { land, stretch } = setup;
  const powers = useMemo(() => {
    const low = height(land, stretch, ...bottoms(land)[0]);
    return path.map(([x, y]) => Math.log10(Math.max(10 ** FLOOR, height(land, stretch, x, y) - low)));
  }, [land, stretch, path]);
  const top = powers.reduce((most, p) => Math.max(most, 2 * Math.ceil(p / 2)), 2);
  const last = Math.max(10, path.length - 1);
  const xAt = (n: number) => CHART.left + (n / last) * (CHART.right - CHART.left);
  const yAt = (power: number) => CHART.base - ((power - FLOOR) / (top - FLOOR)) * (CHART.base - CHART.top);
  const every = top - FLOOR > 12 ? 4 : 2;
  const lines = Array.from({ length: Math.floor((top - FLOOR) / every) + 1 }, (_, k) => FLOOR + every * k);
  const now = Math.min(shown, powers.length - 1);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.descent.view_height")}
      className={VIEW_FRAME}
      data-no-dock
    >
      {lines.map((power) => (
        <g key={power}>
          <line x1={CHART.left} y1={yAt(power)} x2={CHART.right} y2={yAt(power)} stroke="currentColor" opacity={0.2} />
          <text x={CHART.left - 6} y={yAt(power) + 4} fontSize={11} textAnchor="end" className="fill-current">
            10
            <tspan dy={-4} fontSize={8}>
              {formatNumber(power, 0, locale)}
            </tspan>
          </text>
        </g>
      ))}
      {[0, last].map((n) => (
        <text
          key={n}
          x={xAt(n)}
          y={CHART.base + 15}
          fontSize={11}
          textAnchor={n === 0 ? "middle" : "end"}
          className="fill-current"
        >
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <polyline
        points={powers
          .slice(0, now + 1)
          .map((p, n) => `${xAt(n).toFixed(1)},${yAt(p).toFixed(1)}`)
          .join(" ")}
        fill="none"
        stroke={hue(WALK_HUE)}
        strokeWidth={2}
      />
      <circle cx={xAt(now)} cy={yAt(powers[now])} r={4} fill={hue(WALK_HUE)} stroke="currentColor" />
    </svg>
  );
}

/** The heights and the masses the fifteen points are drawn between. */
const HEIGHT_M = { from: 1.45, to: 1.85, ticks: [1.5, 1.6, 1.7, 1.8] } as const;
const MASS_KG = { from: 0, to: 100, ticks: [0, 25, 50, 75, 100] } as const;
const tallX = (m: number) =>
  CHART.left + ((m - HEIGHT_M.from) / (HEIGHT_M.to - HEIGHT_M.from)) * (CHART.right - CHART.left);
const massY = (kg: number) =>
  CHART.base - ((kg - MASS_KG.from) / (MASS_KG.to - MASS_KG.from)) * (CHART.base - CHART.top);

/** The fifteen points, the line the walker's place stands for, and by how much it misses each. */
export function DataView({ at }: { at: Point }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId().replace(/:/g, "");
  const says = (m: number) => kept(at[0] + (at[1] * (m - MIDDLE_M)) / TENTH_M);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.descent.view_data")}
      className={VIEW_FRAME}
      data-no-dock
    >
      <clipPath id={id}>
        <rect x={CHART.left} y={CHART.top - 4} width={CHART.right - CHART.left} height={CHART.base - CHART.top + 8} />
      </clipPath>
      {MASS_KG.ticks.map((kg) => (
        <g key={kg}>
          <line x1={CHART.left} y1={massY(kg)} x2={CHART.right} y2={massY(kg)} stroke="currentColor" opacity={0.2} />
          <text x={CHART.left - 6} y={massY(kg) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(kg, 0, locale)}
          </text>
        </g>
      ))}
      {HEIGHT_M.ticks.map((m) => (
        <text key={m} x={tallX(m)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(m, 1, locale)}
        </text>
      ))}
      <g clipPath={`url(#${id})`}>
        {HEIGHTS_M.map((m, k) => (
          <line
            key={m}
            x1={tallX(m)}
            y1={massY(MASSES_KG[k])}
            x2={tallX(m)}
            y2={massY(says(m))}
            stroke={hue(WALK_HUE)}
            strokeOpacity={0.5}
          />
        ))}
        <line
          x1={tallX(HEIGHT_M.from)}
          y1={massY(says(HEIGHT_M.from))}
          x2={tallX(HEIGHT_M.to)}
          y2={massY(says(HEIGHT_M.to))}
          stroke={hue(WALK_HUE)}
          strokeWidth={2.4}
        />
      </g>
      {HEIGHTS_M.map((m, k) => (
        <circle key={m} cx={tallX(m)} cy={massY(MASSES_KG[k])} r={3} fill={hue(LAND_HUE)} stroke="currentColor" />
      ))}
    </svg>
  );
}

/** Three parabolas side by side: a panel's width, its curve's middle, half width and height. */
const TRICK = { width: 560, height: 182, panel: 560 / 3, half: 74, top: 14, foot: 128, steps: 9 };
/** The step size times the curvature, and where each walk begins. */
const WALKS = [
  { key: "short", turn: 0.4, from: -1 },
  { key: "long", turn: 1.9, from: -1 },
  { key: "over", turn: 2.1, from: -0.4 },
] as const;

/** The same slope walked with short, long and too long steps: down, from side to side inwards, and outwards. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const place = (panel: number, x: number) =>
    [TRICK.panel * (panel + 0.5) + TRICK.half * x, TRICK.foot - (TRICK.foot - TRICK.top) * x * x] as const;
  const curve = Array.from({ length: 41 }, (_, k) => -1.05 + (2.1 * k) / 40);
  const draw = (panel: number, xs: readonly number[]) =>
    xs
      .map((x) =>
        place(panel, x)
          .map((v) => v.toFixed(1))
          .join(),
      )
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.descent.view_trick")}
      className={VIEW_FRAME}
    >
      {WALKS.map(({ key, turn, from }, panel) => {
        const xs = Array.from({ length: TRICK.steps + 1 }, (_, n) => along(from, turn, 1, n));
        const [sx, sy] = place(panel, from);
        const middle = TRICK.panel * (panel + 0.5);
        return (
          <g key={key}>
            <polyline points={draw(panel, curve)} fill="none" stroke={hue(LAND_HUE)} strokeWidth={2} />
            <polyline points={draw(panel, xs)} fill="none" stroke={hue(WALK_HUE)} strokeWidth={1.4} />
            {xs.map((x, n) => {
              const [px, py] = place(panel, x);
              return <circle key={n} cx={px} cy={py} r={3} fill={hue(WALK_HUE)} />;
            })}
            <circle cx={sx} cy={sy} r={7} fill="none" stroke="currentColor" strokeWidth={2} />
            <text x={middle} y={151} fontSize={16} textAnchor="middle" className="fill-current">
              {`ηλ = ${formatNumber(turn, 1, locale)}`}
            </text>
            <text x={middle} y={172} fontSize={16} textAnchor="middle" className="fill-current">
              {t(`experiments.descent.trick.${key}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

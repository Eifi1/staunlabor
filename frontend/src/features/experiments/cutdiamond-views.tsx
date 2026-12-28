/**
 * The drawings of the cut diamond's page: `StoneView` and `CurveChart`.
 *
 * Apart from `cutdiamond-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `cutdiamond-sections.tsx` the text below it, and this file the drawings. Every ray and every share drawn is the port's
 * (`simulate/cutdiamond.ts`), to scale; only the lengths of the rays outside the stone are free.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  facets,
  indexAt,
  marked,
  meanFront,
  PAVILION_DEG,
  RED_NM,
  SODIUM_NM,
  trace,
  VIOLET_NM,
  type Path,
  type Setup,
  type Stone,
} from "./simulate/cutdiamond";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three colours each ray is followed in, and how they are drawn. */
const COLOURS = [
  { nm: RED_NM, ink: "rgb(225,60,50)" },
  { nm: SODIUM_NM, ink: "rgb(225,170,30)" },
  { nm: VIOLET_NM, ink: "rgb(135,85,235)" },
] as const;
const YELLOW = 1;
/** The rays drawn beside the marked one: how many enter each of the three crown facets, the table first. */
const DRAWN = [6, 3, 3] as const;
/** What is fainter than this is not drawn. */
const FAINT = 0.03;

const SCENE = { width: 360, height: 300, middle: 180, girdle: 150, stone: 170 } as const;
/** Behind a number that lies on lines. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

const across = (x: number) => SCENE.middle + SCENE.stone * x;
const down = (y: number) => SCENE.girdle - SCENE.stone * y;

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 360 ${height}`} role="img" aria-label={label} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      {children}
    </svg>
  );
}

/** One ray, white till it leaves: in from the lamp, its way in the stone fading as light is lost, and outside its three colours. */
function Ray({ paths, tilt, strong = false }: { paths: Path[]; tilt: number; strong?: boolean }) {
  const way = paths[YELLOW];
  const width = strong ? 2.5 : 1;
  const inside: { x1: number; y1: number; x2: number; y2: number; light: number }[] = [];
  let light = 1 - way.gloss;
  let from: { x: number; y: number } = way;
  for (const hit of way.hits) {
    if (light < FAINT) break;
    inside.push({ x1: from.x, y1: from.y, x2: hit.x, y2: hit.y, light });
    light -= hit.leaves;
    from = hit;
  }
  return (
    <g strokeWidth={width} strokeLinecap="round">
      <line
        x1={across(way.x) + 200 * Math.sin(tilt)}
        y1={down(way.y) - 200 * Math.cos(tilt)}
        x2={across(way.x)}
        y2={down(way.y)}
        stroke="currentColor"
        strokeOpacity={strong ? 1 : 0.45}
      />
      {inside.map((piece, i) => (
        <line
          key={i}
          x1={across(piece.x1)}
          y1={down(piece.y1)}
          x2={across(piece.x2)}
          y2={down(piece.y2)}
          stroke="currentColor"
          strokeOpacity={(strong ? 1 : 0.45) * piece.light}
        />
      ))}
      {COLOURS.map(({ ink }, c) =>
        paths[c].hits
          .filter((hit) => hit.leaves >= FAINT)
          .map((hit, i) => (
            <line
              key={`${ink} ${i}`}
              x1={across(hit.x)}
              y1={down(hit.y)}
              x2={across(hit.x) + 400 * hit.out_x}
              y2={down(hit.y) - 400 * hit.out_y}
              stroke={ink}
              strokeOpacity={Math.min(1, 0.15 + hit.leaves)}
            />
          )),
      )}
    </g>
  );
}

/** How far apart two numbers must be to be read, and how high a line of them is. */
const APART = 46;
const LINE = 16;

/** The angles to the facets' normals at which the marked ray meets its first two, written outside the stone and clear of each other. */
function HitAngles({ setup }: { setup: Setup }) {
  const locale = useLocale();
  const sides = facets(setup.pavilion_deg);
  const places = marked(setup, SODIUM_NM)
    .hits.slice(0, 2)
    .map((hit) => {
      const side = sides[hit.facet];
      return { x: across(hit.x) + 22 * side.nx, y: down(hit.y) - 16 * side.ny + 5, deg: hit.angle_deg };
    });
  const [first, second] = places;
  // Both near the point: each moves aside by half of what is missing.
  const missing = Math.abs(first.y - second.y) < LINE ? Math.max(0, APART - Math.abs(first.x - second.x)) / 2 : 0;
  const aside = first.x < second.x ? [-missing, missing] : [missing, -missing];
  return (
    <g textAnchor="middle" fontSize={14} fontWeight={700} className="fill-current">
      {places.map(({ x, y, deg }, i) => (
        <text key={i} x={x + aside[i]} y={y} {...HALO}>
          {`${formatNumber(deg, 1, locale)}°`}
        </text>
      ))}
    </g>
  );
}

/** The stone in section, the lamp's light on it, and where every ray goes. */
export function StoneView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const sides = facets(setup.pavilion_deg);
  const tilt = (setup.light_deg * Math.PI) / 180;
  const corners = [
    [sides[0].x1, sides[0].y1],
    [sides[0].x2, sides[0].y2],
    [0.5, 0],
    [sides[3].x1, sides[3].y1],
    [-0.5, 0],
  ];
  return (
    <Frame label={t("experiments.cutdiamond.view_stone")} height={SCENE.height}>
      <polygon
        points={corners.map(([x, y]) => `${across(x).toFixed(1)},${down(y).toFixed(1)}`).join(" ")}
        fill="rgb(120,180,220)"
        fillOpacity={0.22}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {DRAWN.flatMap((count, facet) =>
        Array.from({ length: count }, (_, i) => (
          <Ray
            key={`${facet} ${i}`}
            tilt={tilt}
            paths={COLOURS.map(({ nm }) =>
              trace(sides, setup.light_deg, indexAt(setup.stone, nm), facet, (i + 0.5) / count),
            )}
          />
        )),
      )}
      <Ray tilt={tilt} paths={COLOURS.map(({ nm }) => marked(setup, nm))} strong />
      <HitAngles setup={setup} />
    </Frame>
  );
}

const CHART = { left: 44, right: 340, top: 74, foot: 210, height: 260 } as const;
/** The chart ends at 80 %: no cut of the three stones gets there. */
const TOP = 0.8;
const TOLKOWSKY_DEG = 40.75;
const at = (deg: number) =>
  CHART.left + ((CHART.right - CHART.left) * (deg - PAVILION_DEG[0])) / (PAVILION_DEG[1] - PAVILION_DEG[0]);
const up = (share: number) => CHART.foot - ((CHART.foot - CHART.top) * share) / TOP;

/** One stone's curve, a point a degree. */
function Curve({ stone, ink, dash }: { stone: Stone; ink: string; dash?: string }) {
  const points = useMemo(
    () =>
      Array.from({ length: PAVILION_DEG[1] - PAVILION_DEG[0] + 1 }, (_, i) => PAVILION_DEG[0] + i)
        .map((deg) => `${at(deg).toFixed(1)},${up(meanFront(stone, deg)).toFixed(1)}`)
        .join(" "),
    [stone],
  );
  return <polyline points={points} fill="none" stroke={ink} strokeWidth={2.5} strokeDasharray={dash} />;
}

function Axes({ name }: { name: string }) {
  const locale = useLocale();
  return (
    <g fontSize={13} className="fill-current">
      {[0, 0.2, 0.4, 0.6, 0.8].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={up(share)}
            x2={CHART.right}
            y2={up(share)}
            stroke="currentColor"
            strokeOpacity={share ? 0.2 : 1}
          />
          <text x={CHART.left - 6} y={up(share) + 4} textAnchor="end">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      {[30, 35, 40, 45, 50, 55].map((deg) => (
        <g key={deg}>
          <line x1={at(deg)} y1={CHART.foot} x2={at(deg)} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={at(deg)} y={CHART.foot + 19} textAnchor="middle">
            {deg}
          </text>
        </g>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
        {name}
      </text>
    </g>
  );
}

/** The light back at the front over the pavilion's angle, all lamps near the vertical together: the chosen stone's, and dashed another's. */
export function CurveChart({ stone, pavilionDeg }: { stone: Stone; pavilionDeg: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.cutdiamond.curve.${key}`);
  const other: Stone = stone === "diamond" ? "glass" : "diamond";
  const here = useMemo(() => meanFront(stone, pavilionDeg), [stone, pavilionDeg]);
  const legend = [
    { stone, y: 39, ink: hue(0), dash: undefined },
    { stone: other, y: 58, ink: hue(1), dash: "5 4" },
  ];
  return (
    <Frame label={t("experiments.cutdiamond.view_curve")} height={CHART.height}>
      <text x={12} y={20} fontSize={13} className="fill-current">
        {c("up")}
      </text>
      {legend.map((entry) => (
        <g key={entry.stone}>
          <line
            x1={12}
            y1={entry.y - 4}
            x2={36}
            y2={entry.y - 4}
            stroke={entry.ink}
            strokeWidth={2.5}
            strokeDasharray={entry.dash}
          />
          <text x={43} y={entry.y} fontSize={13} className="fill-current">
            {t(`experiments.cutdiamond.stones.${entry.stone}`)}
          </text>
        </g>
      ))}
      <Axes name={c("axis")} />
      <line
        x1={at(TOLKOWSKY_DEG)}
        y1={CHART.top}
        x2={at(TOLKOWSKY_DEG)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <text x={at(TOLKOWSKY_DEG) + 6} y={CHART.foot - 7} fontSize={13} className="fill-current" {...HALO}>
        {c("tolkowsky")}
      </text>
      {legend.map((entry) => (
        <Curve key={entry.stone} stone={entry.stone} ink={entry.ink} dash={entry.dash} />
      ))}
      <circle cx={at(pavilionDeg)} cy={up(here)} r={6} fill={hue(0)} stroke="currentColor" strokeWidth={1.5} />
    </Frame>
  );
}

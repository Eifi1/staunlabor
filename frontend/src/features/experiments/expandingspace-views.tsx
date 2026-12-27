/**
 * The drawings of the stars that were too faint: `SupernovaView`, how bright a supernova should look and how bright it does,
 * over the chart of all 31 points; `UniverseMap`, which universes the points allow; and `GrowthChart`, how two universes grew.
 *
 * Apart from `expandingspace-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `expandingspace-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/expandingspace.ts`).
 */

import { useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  agoGyr,
  ALLOWED,
  gaps,
  HARDLY,
  lightPct,
  measured,
  spans,
  type Setup,
  type Span,
} from "./simulate/expandingspace";
import { STAGE, VIEW_FRAME } from "./stage";

const MODEL_HUE = 0;
const POINT_HUE = 1;
const PLAIN_HUE = 3;

/** The night the two stars shine in, in light and dark alike. */
const NIGHT = { sky: "#0b1020", star: "#ffe9b8", words: "#ffffff" };
/** The strip with the two stars, and the chart below it: light upwards from half to twice the empty universe's. */
const SKY = { height: 68, centre: 34, expected: 40, seen: 240, words: 40, radius: 20 };
const LIGHT = { width: 400, height: 326, left: 44, right: 390, top: 100, base: 280, least: 50, most: 200 };
const REDSHIFTS = { least: 0.009, most: 1.5 };

const lightX = (z: number) =>
  LIGHT.left +
  (Math.log(z / REDSHIFTS.least) / Math.log(REDSHIFTS.most / REDSHIFTS.least)) * (LIGHT.right - LIGHT.left);
const lightY = (percent: number) =>
  LIGHT.base - (Math.log(percent / LIGHT.least) / Math.log(LIGHT.most / LIGHT.least)) * (LIGHT.base - LIGHT.top);

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** One of the two stars: its area is its light. */
function Star({ x, percent, word }: { x: number; percent: number; word: string }) {
  const locale = useLocale();
  const radius = SKY.radius * Math.sqrt(percent / 100);
  return (
    <g>
      <circle cx={x} cy={SKY.centre} r={radius} fill={NIGHT.star} />
      <text x={x + SKY.words} y={SKY.centre - 4} fontSize={14} fill={NIGHT.words}>
        {word}
      </text>
      <text x={x + SKY.words} y={SKY.centre + 15} fontSize={14} fontWeight={600} fill={NIGHT.words}>
        {`${formatNumber(percent, 0, locale)}\u00a0%`}
      </text>
    </g>
  );
}

/**
 * Above, the supernova at the point looked at as bright as this universe would show it, and as it was measured. Below, the
 * light of all 31 points against the empty universe's, with this universe's curve. A tap looks at the nearest point.
 */
export function SupernovaView({ setup, onPoint }: { setup: Setup; onPoint?: (point: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.expandingspace.scene.${key}`);
  const { matter, dark, point } = setup;
  const model = useMemo(() => gaps(matter, dark), [matter, dark]);
  const points = measured();
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!at || !onPoint || at[1] < SKY.height) return;
    const far = (k: number) => Math.abs(lightX(points[k].z) - at[0]);
    onPoint(points.reduce((best, _, k) => (far(k) < far(best) ? k : best), 0));
  };
  return (
    <svg
      viewBox={`0 0 ${LIGHT.width} ${LIGHT.height}`}
      role="img"
      aria-label={t("experiments.expandingspace.view_light")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onPoint ? "cursor-pointer" : ""}`}
      onClick={onPoint ? pick : undefined}
    >
      <rect width={LIGHT.width} height={SKY.height} fill={NIGHT.sky} />
      <Star x={SKY.expected} percent={lightPct(model[point])} word={words("expected")} />
      <Star x={SKY.seen} percent={lightPct(points[point].gap)} word={words("measured")} />
      <text x={8} y={88} fontSize={14} className="fill-current">
        {words("light")}
      </text>
      <line x1={LIGHT.left} y1={LIGHT.top} x2={LIGHT.left} y2={LIGHT.base} stroke="currentColor" />
      <line x1={LIGHT.left} y1={LIGHT.base} x2={LIGHT.right} y2={LIGHT.base} stroke="currentColor" />
      {[50, 70, 100, 140, 200].map((percent) => (
        <g key={percent}>
          <line
            x1={LIGHT.left}
            x2={LIGHT.right}
            y1={lightY(percent)}
            y2={lightY(percent)}
            stroke="currentColor"
            strokeDasharray={percent === 100 ? "5 4" : undefined}
            opacity={percent === 100 ? 0.9 : 0.15}
          />
          <text x={LIGHT.left - 6} y={lightY(percent) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(percent, 0, locale)}
          </text>
        </g>
      ))}
      {[0.01, 0.03, 0.1, 0.3, 1].map((z) => (
        <g key={z}>
          <line x1={lightX(z)} x2={lightX(z)} y1={LIGHT.base} y2={LIGHT.base + 5} stroke="currentColor" />
          <text x={lightX(z)} y={LIGHT.base + 19} fontSize={14} textAnchor="middle" className="fill-current">
            {formatNumber(z, z < 0.1 ? 2 : z < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={LIGHT.right} y={LIGHT.height - 8} fontSize={14} textAnchor="end" className="fill-current">
        {words("redshift")}
      </text>
      {points.map(({ z, gap, error }, k) => (
        <g key={z} stroke={hue(POINT_HUE)} fill={hue(POINT_HUE)}>
          <line
            x1={lightX(z)}
            x2={lightX(z)}
            y1={lightY(lightPct(gap - error))}
            y2={lightY(lightPct(gap + error))}
            strokeWidth={1.5}
          />
          <circle cx={lightX(z)} cy={lightY(lightPct(gap))} r={3.5} />
          {k === point && (
            <circle
              cx={lightX(z)}
              cy={lightY(lightPct(gap))}
              r={8}
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth={2}
            />
          )}
        </g>
      ))}
      <polyline
        points={line(points.map(({ z }, k) => [lightX(z), lightY(lightPct(model[k]))]))}
        fill="none"
        stroke={hue(MODEL_HUE)}
        strokeWidth={3}
      />
    </svg>
  );
}

const MAP = { width: 400, height: 356, left: 52, right: 384, top: 34, base: 304 };
const mapX = (matter: number) => MAP.left + matter * (MAP.right - MAP.left);
const mapY = (dark: number) => MAP.base - dark * (MAP.base - MAP.top);

/** The allowed universes as one closed line: up along the most dark energy, back along the least. */
const outline = (region: readonly Span[]) =>
  line([
    ...region.map(({ matter, most }): [number, number] => [mapX(matter), mapY(most)]),
    ...[...region].reverse().map(({ matter, least }): [number, number] => [mapX(matter), mapY(least)]),
  ]);

/** All universes at once, matter to the right and dark energy up: the ones the points allow, the line above which growth
 *  speeds up, and the reader's. A tap goes to the universe there. */
export function UniverseMap({
  setup,
  onUniverse,
}: {
  setup: Setup;
  onUniverse: (matter: number, dark: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.expandingspace.map.${key}`);
  const regions = useMemo(() => [HARDLY, ALLOWED].map((above) => outline(spans(above))), []);
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!at) return;
    const share = (value: number) => Math.round(100 * Math.min(1, Math.max(0, value))) / 100;
    onUniverse(share((at[0] - MAP.left) / (MAP.right - MAP.left)), share((MAP.base - at[1]) / (MAP.base - MAP.top)));
  };
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.expandingspace.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} cursor-pointer select-none`}
      onClick={pick}
      data-no-dock
    >
      <text x={8} y={19} fontSize={14} className="fill-current">
        {words("dark")}
      </text>
      <rect
        x={MAP.left}
        y={MAP.top}
        width={MAP.right - MAP.left}
        height={MAP.base - MAP.top}
        fill="none"
        stroke="currentColor"
        opacity={0.5}
      />
      <polygon points={regions[0]} fill={hue(POINT_HUE)} fillOpacity={0.25} />
      <polygon points={regions[1]} fill={hue(POINT_HUE)} fillOpacity={0.55} />
      <line x1={mapX(0)} y1={mapY(1)} x2={mapX(1)} y2={mapY(0)} stroke="currentColor" opacity={0.5} />
      <line
        x1={mapX(0)}
        y1={mapY(0)}
        x2={mapX(1)}
        y2={mapY(0.5)}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text x={mapX(0.98)} y={mapY(0.68)} fontSize={14} textAnchor="end" className="fill-current">
        {words("faster")}
      </text>
      <text x={mapX(0.8)} y={mapY(0.06)} fontSize={14} textAnchor="end" className="fill-current">
        {words("slower")}
      </text>
      {[0, 50, 100].map((percent) => (
        <g key={percent}>
          <text x={MAP.left - 6} y={mapY(percent / 100) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(percent, 0, locale)}
          </text>
          <text x={mapX(percent / 100)} y={MAP.base + 18} fontSize={14} textAnchor="middle" className="fill-current">
            {formatNumber(percent, 0, locale)}
          </text>
        </g>
      ))}
      <text x={MAP.right} y={MAP.height - 10} fontSize={14} textAnchor="end" className="fill-current">
        {words("matter")}
      </text>
      <circle
        cx={mapX(setup.matter)}
        cy={mapY(setup.dark)}
        r={7}
        fill={hue(MODEL_HUE)}
        stroke="var(--text-primary)"
        strokeWidth={2}
      />
    </svg>
  );
}

const GROWTH = { width: 400, height: 324, left: 40, right: 390, top: 54, base: 276, past: 14, ahead: 14, most: 2.5 };
/** The two universes compared, and the size at which both are asked for the time. */
const UNIVERSES = [
  { key: "matter", matter: 1, dark: 0, hue: PLAIN_HUE },
  { key: "dark", matter: 0.3, dark: 0.7, hue: MODEL_HUE },
] as const;
const HALF = 0.5;
const SIZES = 90;

/** The size of all distances over time, today's as one, in a universe of matter alone and in one with dark energy. */
export function GrowthChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.expandingspace.growth.${key}`);
  const x = (gyr: number) =>
    GROWTH.left + ((gyr + GROWTH.past) / (GROWTH.past + GROWTH.ahead)) * (GROWTH.right - GROWTH.left);
  const y = (size: number) => GROWTH.base - (size / GROWTH.most) * (GROWTH.base - GROWTH.top);
  const curves = useMemo(
    () =>
      UNIVERSES.map(({ matter, dark }) => {
        const gyr = (size: number) => -agoGyr(1 / size - 1, matter, dark);
        const way = Array.from({ length: SIZES }, (_, k) => {
          const size = 0.02 + (k / (SIZES - 1)) * (GROWTH.most - 0.02);
          return [gyr(size), size] as const;
        });
        return { half: gyr(HALF), way: way.filter(([time]) => time <= GROWTH.ahead) };
      }),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${GROWTH.width} ${GROWTH.height}`}
      role="img"
      aria-label={t("experiments.expandingspace.view_growth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {UNIVERSES.map(({ key, hue: colour }, k) => (
        <g key={key}>
          <line x1={10} x2={32} y1={15 + 20 * k} y2={15 + 20 * k} stroke={hue(colour)} strokeWidth={3} />
          <text x={40} y={20 + 20 * k} fontSize={14} className="fill-current">
            {words(key)}
          </text>
        </g>
      ))}
      <line x1={GROWTH.left} y1={GROWTH.top} x2={GROWTH.left} y2={GROWTH.base} stroke="currentColor" />
      <line x1={GROWTH.left} y1={GROWTH.base} x2={GROWTH.right} y2={GROWTH.base} stroke="currentColor" />
      {[HALF, 1, 2].map((size) => (
        <g key={size}>
          <line
            x1={GROWTH.left}
            x2={GROWTH.right}
            y1={y(size)}
            y2={y(size)}
            stroke="currentColor"
            strokeDasharray={size === HALF ? "5 4" : undefined}
            opacity={size === HALF ? 0.8 : 0.15}
          />
          <text x={GROWTH.left - 6} y={y(size) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(size, size === HALF ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {[-10, 0, 10].map((gyr) => (
        <g key={gyr}>
          <line x1={x(gyr)} x2={x(gyr)} y1={GROWTH.base} y2={GROWTH.base + 5} stroke="currentColor" />
          <text x={x(gyr)} y={GROWTH.base + 19} fontSize={14} textAnchor="middle" className="fill-current">
            {gyr === 0 ? words("today") : formatNumber(gyr, 0, locale)}
          </text>
        </g>
      ))}
      <text x={GROWTH.right} y={GROWTH.height - 7} fontSize={14} textAnchor="end" className="fill-current">
        {words("time")}
      </text>
      {curves.map(({ half, way }, k) => (
        <g key={UNIVERSES[k].key} stroke={hue(UNIVERSES[k].hue)}>
          <polyline points={line(way.map(([gyr, size]) => [x(gyr), y(size)]))} fill="none" strokeWidth={3} />
          <circle cx={x(half)} cy={y(HALF)} r={5} fill={hue(UNIVERSES[k].hue)} />
        </g>
      ))}
    </svg>
  );
}

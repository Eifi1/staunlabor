/**
 * The drawings of the winter car's page: `RoadView`, `TripChart`.
 *
 * Apart from `winterrange-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `winterrange-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/winterrange.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { current, figures, SUMMER_C, type Current, type Drive } from "./simulate/winterrange";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** What the current goes into, from the bottom of a stack to its top, in the order of the colours. */
const PARTS = ["tyres", "air", "aux", "holding", "warming"] as const;

const kwhOf = (c: Current) => [c.tyres_kwh, c.air_kwh, c.aux_kwh, c.holding_kwh, c.warming_kwh];

/** The two ways and the two stacks in their own units; `start` and `goal`: the cars' noses at naught and at the summer's reach. */
const ROAD = { width: 360, height: 344, left: 16, right: 344, start: 66, goal: 344 } as const;
/** Where each lane's words, and each stack's, begin. */
const LANES = { summer: 20, winter: 98 } as const;
const STACKS = { title: 184, summer: 205, winter: 244, high: 14, legend: 288 } as const;
/** The car as it is drawn, 38 long, and how much larger it stands on the road. */
const CAR = { nose: 19, scale: 1.3 } as const;
/** Trips are marked on the road only where their marks stand so far apart. */
const LEAST_MARK = 4;

/** A car from the side with its battery in the floor, filled as far as it still is. */
function Car({ x, y, charge, colour }: { x: number; y: number; charge: number; colour: string }) {
  return (
    <g transform={`translate(${(x - CAR.nose * CAR.scale).toFixed(1)} ${y}) scale(${CAR.scale})`}>
      <path
        d="M-19,-5 L-19,-11 Q-18,-14 -13,-15 L-8,-22 L6,-22 L12,-15 Q19,-14 19,-9 L19,-5 Z"
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.3}
      />
      <rect x={-13} y={-13} width={26} height={5} fill="none" stroke="currentColor" strokeWidth={0.8} />
      <rect data-testid="charge" x={-13} y={-13} width={26 * charge} height={5} fill={colour} />
      <circle cx={-11} cy={-4} r={4} className="fill-current" />
      <circle cx={11} cy={-4} r={4} className="fill-current" />
    </g>
  );
}

/** One lane: its weather, how far the car has come, the road with a mark after every trip, the car. */
function Lane({
  top,
  name,
  gone,
  reach,
  longest,
  trip,
  colour,
}: {
  top: number;
  name: string;
  gone: number;
  reach: number;
  longest: number;
  trip?: number;
  colour: string;
}) {
  const locale = useLocale();
  const x = (km: number) => ROAD.start + (km / longest) * (ROAD.goal - ROAD.start);
  const road = top + 44;
  const marks = trip && x(trip) - x(0) >= LEAST_MARK ? Math.floor(gone / trip + 1e-9) : 0;
  return (
    <g>
      <text x={ROAD.left} y={top} fontSize={14} className="fill-current">
        {name}
      </text>
      <text x={ROAD.right} y={top} fontSize={14} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
        {`${formatNumber(gone, 0, locale)}${NBSP}km`}
      </text>
      <line x1={ROAD.left} y1={road} x2={ROAD.right} y2={road} stroke="currentColor" strokeOpacity={0.3} />
      <line x1={ROAD.left} y1={road} x2={x(gone)} y2={road} stroke={colour} strokeWidth={3} />
      {Array.from({ length: marks }, (_, k) => (
        <line
          key={k}
          data-testid="trip"
          x1={x((k + 1) * (trip ?? 0))}
          y1={road + 2}
          x2={x((k + 1) * (trip ?? 0))}
          y2={road + 9}
          stroke="currentColor"
        />
      ))}
      <Car x={x(gone)} y={road - 1} charge={1 - gone / reach} colour={colour} />
    </g>
  );
}

/** One stack lying down: what 100 km take, part by part. */
function Stack({ top, name, of, longest }: { top: number; name: string; of: Current; longest: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const wide = kwhOf(of).map((kwh) => (kwh / longest) * (ROAD.right - ROAD.left));
  return (
    <g>
      <text x={ROAD.left} y={top} fontSize={13} className="fill-current">
        {name}
      </text>
      <text x={ROAD.right} y={top} fontSize={13} fontWeight={600} textAnchor="end" fill="var(--text-primary)">
        {`${formatNumber(of.total_kwh, 1, locale)}${NBSP}kWh`}
      </text>
      {PARTS.map((part, k) => (
        <rect
          key={part}
          x={ROAD.left + wide.slice(0, k).reduce((all, w) => all + w, 0)}
          y={top + 5}
          width={wide[k]}
          height={STACKS.high}
          fill={hue(k)}
        />
      ))}
    </g>
  );
}

/** The colours' names, two in a row. */
function Legend({ top }: { top: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g fontSize={12.5} className="fill-current">
      {PARTS.map((part, k) => {
        const x = ROAD.left + (k % 2) * 170;
        const y = top + Math.floor(k / 2) * 19;
        return (
          <g key={part}>
            <rect x={x} y={y - 10} width={11} height={11} fill={hue(k)} />
            <text x={x + 17} y={y}>
              {t(`experiments.winterrange.scene.${part}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * Two equal cars with equal batteries, one on a summer's day, one in the cold: how far each has come once both have driven `driven`
 * kilometres or stand with an empty battery; under them where the current for 100 km goes.
 */
export function RoadView({ setup, driven = Infinity }: { setup: Drive; driven?: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(setup);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.winterrange.scene.${key}`, values);
  const degrees = (c: number) => formatNumber(c, 0, locale);
  const longest = Math.max(f.summer_km, f.range_km);
  const most = Math.max(f.summer.total_kwh, f.now.total_kwh);
  const winter = s("outside", { temperature: degrees(setup.outside_c) });
  const summer = s("summer", { temperature: degrees(SUMMER_C) });
  return (
    <svg
      viewBox={`0 0 ${ROAD.width} ${ROAD.height}`}
      role="img"
      aria-label={t("experiments.winterrange.view_road")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lane
        top={LANES.summer}
        name={summer}
        gone={Math.min(driven, f.summer_km)}
        reach={f.summer_km}
        longest={longest}
        colour={hue(1)}
      />
      <Lane
        top={LANES.winter}
        name={winter}
        gone={Math.min(driven, f.range_km)}
        reach={f.range_km}
        longest={longest}
        trip={setup.trip_km}
        colour={hue(3)}
      />
      <text x={ROAD.left} y={STACKS.title} fontSize={13} fontWeight={600} fill="var(--text-primary)">
        {s("per_100")}
      </text>
      <Stack top={STACKS.summer} name={summer} of={f.summer} longest={most} />
      <Stack top={STACKS.winter} name={winter} of={f.now} longest={most} />
      <Legend top={STACKS.legend + 12} />
    </svg>
  );
}

/** The chart in its own units: the trip's length along, on tenfold steps, what 100 km take up. */
const CHART = { width: 360, height: 316, left: 40, right: 344, top: 34, base: 216 } as const;
const TRIPS = { least: 2, most: 200, ticks: [2, 5, 10, 20, 50, 100, 200] } as const;
const POINTS = 80;

const along = (km: number) =>
  CHART.left + (Math.log(km / TRIPS.least) / Math.log(TRIPS.most / TRIPS.least)) * (CHART.right - CHART.left);

/** What 100 km take, by the length of a trip: by the kilometre and by the hour the same on every trip, warming up only on short ones. */
export function TripChart({ setup }: { setup: Drive }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.winterrange.chart.${key}`);
  const lengths = Array.from(
    { length: POINTS + 1 },
    (_, k) => TRIPS.least * (TRIPS.most / TRIPS.least) ** (k / POINTS),
  );
  const stacks = lengths.map((trip_km) => kwhOf(current({ ...setup, trip_km })));
  const summer = figures(setup).summer.total_kwh;
  const top = Math.max(summer, ...stacks.map((parts) => parts.reduce((all, p) => all + p, 0))) * 1.08;
  const up = (kwh: number) => CHART.base - (kwh / top) * (CHART.base - CHART.top);
  /** The upper edge of the first `parts` layers at the k-th length. */
  const edge = (k: number, parts: number) => {
    const below = stacks[k].slice(0, parts).reduce((all, p) => all + p, 0);
    return `${along(lengths[k]).toFixed(1)},${up(below).toFixed(1)}`;
  };
  const every = lengths.map((_, k) => k);
  const step = top > 25 ? 10 : 5;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
  const here = along(Math.min(TRIPS.most, Math.max(TRIPS.least, setup.trip_km)));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.winterrange.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PARTS.map((part, layer) => (
        <polygon
          key={part}
          points={[...every.map((k) => edge(k, layer + 1)), ...[...every].reverse().map((k) => edge(k, layer))].join(
            " ",
          )}
          fill={hue(layer)}
          fillOpacity={0.75}
        />
      ))}
      <line
        x1={CHART.left}
        y1={up(summer)}
        x2={CHART.right}
        y2={up(summer)}
        stroke="var(--text-primary)"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <line x1={here} y1={CHART.top} x2={here} y2={CHART.base} stroke="var(--text-primary)" strokeWidth={1.5} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={12.5} className="fill-current">
        <text x={8} y={18}>
          {c("up")}
        </text>
        {ticks.map((kwh) => (
          <text key={kwh} x={CHART.left - 6} y={up(kwh) + 4} textAnchor="end">
            {formatNumber(kwh, 0, locale)}
          </text>
        ))}
        {TRIPS.ticks.map((km) => (
          <text key={km} x={along(km)} y={CHART.base + 16} textAnchor={km === TRIPS.most ? "end" : "middle"}>
            {formatNumber(km, 0, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 34} textAnchor="middle">
          {c("along")}
        </text>
      </g>
      <Legend top={CHART.base + 54} />
    </svg>
  );
}

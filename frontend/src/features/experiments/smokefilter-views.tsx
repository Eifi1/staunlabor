/**
 * The drawings of the chimney that catches the smoke: `LaneView` (the lane between the plates and the chimney behind it), `LaneChart`
 * (the smoke left in the gas along the plates) and `SizeChart` (how much gets through, over the grains' size).
 *
 * Apart from `smokefilter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `smokefilter-sections.tsx` the text below it. How many grains go missing and where is the port's (`simulate/smokefilter.ts`); how
 * they wander and how fast they cross the drawing is a sketch, and the caption says so.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, GRAIN_UM, leftAfter, PLATES_M, type Setup } from "./simulate/smokefilter";
import { STAGE, VIEW_FRAME } from "./stage";

/** Smoke against the sky, the same by day and night. */
const AIR = "#d5e2ea";
const SMOKE = "#2b2a2c";
const STONE = "#a39a90";
const METAL = "#66727c";
const GLOW = "#7c4ddb";
const SPARK = "#c2410c";

type Point = readonly [number, number];

/** The scene in its own units: the sky over the ground, the lane seen from above, the chimney at its end. */
const SCENE = { width: 360, height: 298, ground: 142 } as const;
const LANE = { left: 16, right: 288, top: 190, base: 262 } as const;
const MIDDLE = (LANE.top + LANE.base) / 2;
const CHIMNEY = { x: 292, width: 36, top: 96, base: 276 } as const;
const WIRES = Array.from({ length: 7 }, (_, k) => LANE.left + 28 + 36 * k);
/** Grains in a lane full of smoke, puffs over the chimney, and the seconds a grain takes across the drawing. */
const GRAINS = 150;
const PUFFS = 9;
export const CROSSING_S = 5;
/** The thickest a layer of caught dust is drawn. */
const LAYER = 9;

const part = (v: number) => v - Math.floor(v);
const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));

/** The share still in the gas after so much of the plates, were the wires on. */
const stillIn = (setup: Setup, along: number) =>
  leftAfter({ ...setup, on: true }, within(0, 1, along) * setup.plates_m);

/** How much of the smoke comes out `crossings` after the switch was thrown: what it was before, until the lane has been crossed. */
function comesOut(setup: Setup, crossings: number): number {
  const through = stillIn(setup, 1);
  const [before, after] = setup.on ? [1, through] : [through, 1];
  return before + (after - before) * within(0, 1, (crossings - 0.95) * 10);
}

/** One grain on its way: it stays in sight until its lot is above the share still in the gas, and nears a plate before that. */
function Grain({ k, setup, clock, crossings }: { k: number; setup: Setup; clock: number; crossings: number }) {
  const way = part(k * 0.61803398875) + clock / CROSSING_S;
  const along = part(way);
  const lot = part(k * 0.7548776662 + Math.floor(way) * 0.569840291 + 0.5);
  const treated = setup.on ? Math.min(along, crossings) : Math.max(0, along - crossings);
  const gone = (1 - stillIn(setup, treated)) / (1 - lot);
  if (gone >= 1) return null;
  const free = MIDDLE + (part(k * 0.41421356) - 0.5) * 58 + 3 * Math.sin(clock * 2 + k);
  const plate = k % 2 === 0 ? LANE.top + 3 : LANE.base - 3;
  return (
    <circle
      cx={LANE.left + along * (LANE.right - LANE.left)}
      cy={within(LANE.top + 3, LANE.base - 3, free + (plate - free) * gone ** 6)}
      r={1.9 + 0.8 * Math.log10(setup.grain_um)}
      fill={SMOKE}
    />
  );
}

/** The dust on both plates: thickest where most is caught, bare as long as the wires are off. */
function Layers({ setup, crossings }: { setup: Setup; crossings: number }) {
  if (!setup.on) return null;
  const steps = 34;
  const share = (k: number) => stillIn(setup, k / steps);
  const caught = Array.from({ length: steps }, (_, k) => (k / steps > crossings ? 0 : share(k) - share(k + 1)));
  const most = Math.max(...caught);
  if (most <= 0) return null;
  const wide = (LANE.right - LANE.left) / steps;
  const edge = (from: number, side: number) =>
    `M${LANE.left},${from}` +
    caught.map((c, k) => `L${LANE.left + (k + 0.5) * wide},${(from + (side * LAYER * c) / most).toFixed(1)}`).join("") +
    `L${LANE.right},${from}Z`;
  return <path d={edge(LANE.top, 1) + edge(LANE.base, -1)} fill={SMOKE} fillOpacity={0.75} />;
}

function Plume({ setup, clock, crossings }: { setup: Setup; clock: number; crossings: number }) {
  return Array.from({ length: PUFFS }, (_, k) => {
    const age = part((k + clock * 1.6) / PUFFS);
    const dark = comesOut(setup, crossings - age);
    return (
      <circle
        key={k}
        cx={CHIMNEY.x + CHIMNEY.width / 2 - 225 * age}
        cy={CHIMNEY.top - 5 - 58 * age ** 0.7}
        r={9 + 17 * age}
        fill={SMOKE}
        fillOpacity={0.8 * dark * (1 - age)}
      />
    );
  });
}

/** The wires in the lane's middle: a glow round each while they give off ions, a still zigzag to the plate where it sparks. */
function Wires({ state }: { state: string }) {
  return WIRES.map((x, k) => (
    <g key={x}>
      {state === "works" && <circle cx={x} cy={MIDDLE} r={8} fill={GLOW} fillOpacity={0.35} />}
      {state === "sparks" && k % 3 === 0 && (
        <path
          d={`M${x},${MIDDLE}l6,10l-9,6l8,8l-5,12`}
          fill="none"
          stroke={SPARK}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      )}
      <circle cx={x} cy={MIDDLE} r={3} fill={METAL} />
    </g>
  ));
}

/** The lane from above and the chimney from the side, `crossings` after the switch was last thrown. */
export function LaneView({ setup, clock, crossings }: { setup: Setup; clock: number; crossings: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const d = (key: string, o?: Record<string, string>) => t(`experiments.smokefilter.drawn.${key}`, o);
  const out = 100 * comesOut(setup, crossings);
  const { state } = figures(setup);
  const plate = { x: LANE.left, width: LANE.right - LANE.left, height: 6, fill: METAL };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.smokefilter.view_lane")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.ground} fill={AIR} />
      <Plume setup={setup} clock={clock} crossings={crossings} />
      <rect
        x={CHIMNEY.x}
        y={CHIMNEY.top}
        width={CHIMNEY.width}
        height={CHIMNEY.base - CHIMNEY.top}
        fill={STONE}
        stroke={METAL}
      />
      <rect x={LANE.left} y={LANE.top} width={CHIMNEY.x - LANE.left} height={LANE.base - LANE.top} fill={AIR} />
      <Wires state={state} />
      {Array.from({ length: GRAINS }, (_, k) => (
        <Grain key={k} k={k} setup={setup} clock={clock} crossings={crossings} />
      ))}
      <Layers setup={setup} crossings={crossings} />
      <rect {...plate} y={LANE.top - 6} />
      <rect {...plate} y={LANE.base} />
      <g fontSize={12}>
        <text x={12} y={124} fontWeight={600} fill={SMOKE}>
          {out < 0.1 ? d("out_least") : d("out", { share: formatNumber(out, 1, locale) })}
        </text>
        <g textAnchor="middle" className="fill-current">
          <text x={152} y={171}>
            {setup.on ? d("wires", { kv: formatNumber(setup.kilovolts, 0, locale) }) : d("wires_off")}
          </text>
          <text x={152} y={286}>
            {d("plates", { metres: formatNumber(setup.plates_m, 0, locale) })}
          </text>
        </g>
      </g>
    </svg>
  );
}

/** One entry under a chart: the line as it is drawn and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

/** A chart's frame in its own units. */
const FRAME = { width: 340, height: 214, left: 36, right: 324, top: 26, base: 170 } as const;
const METRES = [0, 5, 10, 15, 20] as const;
const SIZES = [0.1, 0.3, 1, 3, 10] as const;
const ALL = [0, 25, 50, 75, 100] as const;
const SOME = [0, 10, 20, 30] as const;

const up = (ticks: readonly number[], v: number) =>
  FRAME.base - (v / ticks[ticks.length - 1]) * (FRAME.base - FRAME.top);
const atMetre = (m: number) => FRAME.left + (m / PLATES_M[1]) * (FRAME.right - FRAME.left);
const atSize = (um: number) =>
  FRAME.left + (Math.log(um / GRAIN_UM[0]) / Math.log(GRAIN_UM[1] / GRAIN_UM[0])) * (FRAME.right - FRAME.left);
const line = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A chart with its axes and their names: `across` are its ticks, `at` where each stands. */
function Chart({
  across,
  at,
  upward,
  label,
  names,
  children,
}: {
  across: readonly number[];
  at: (v: number) => number;
  upward: readonly number[];
  label: string;
  names: readonly [string, string];
  children: ReactNode;
}) {
  const locale = useLocale();
  const { left, right, top, base, width, height } = FRAME;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
        {upward.map((v) => (
          <text key={v} x={left - 5} y={up(upward, v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {across.map((v) => (
          <g key={v}>
            <path d={`M${at(v)},${base}v4`} stroke="currentColor" />
            <text x={at(v)} y={base + 16} textAnchor="middle">
              {formatNumber(v, v < 1 && v > 0 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {names[1]}
        </text>
        <text x={right} y={height - 8} textAnchor="end">
          {names[0]}
        </text>
      </g>
      {children}
    </svg>
  );
}

/** The smoke still in the gas, metre by metre, as far as the plates reach. */
export function LaneChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.smokefilter.chart.${key}`);
  const points = Array.from({ length: 81 }, (_, k): Point => {
    const metres = Math.min(setup.plates_m, (k / 80) * setup.plates_m);
    return [atMetre(metres), up(ALL, 100 * leftAfter(setup, metres))];
  });
  const [x, y] = points[points.length - 1];
  return (
    <Chart
      across={METRES}
      at={atMetre}
      upward={ALL}
      label={t("experiments.smokefilter.view_left")}
      names={[c("metres"), c("left")]}
    >
      <polyline points={line(points)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
      <circle cx={x} cy={y} r={5} fill={hue(0)} />
    </Chart>
  );
}

/** How much gets through over the grains' size: the page's plates, and plates twice as long. */
export function SizeChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.smokefilter.chart.${key}`);
  const curve = (plates_m: number) =>
    line(
      Array.from({ length: 81 }, (_, k): Point => {
        const grain_um = within(...GRAIN_UM, GRAIN_UM[0] * (GRAIN_UM[1] / GRAIN_UM[0]) ** (k / 80));
        return [atSize(grain_um), up(SOME, 100 * leftAfter({ ...start, on: true, grain_um, plates_m }, plates_m))];
      }),
    );
  return (
    <>
      <Chart
        across={SIZES}
        at={atSize}
        upward={SOME}
        label={t("experiments.smokefilter.view_size")}
        names={[c("size"), c("through")]}
      >
        <polyline points={curve(start.plates_m)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
        <polyline
          points={curve(2 * start.plates_m)}
          fill="none"
          stroke={hue(1)}
          strokeWidth={2.4}
          strokeDasharray="9 3"
        />
      </Chart>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(0)}>{c("short")}</Key>
        <Key stroke={hue(1)} dash="9 3">
          {c("long")}
        </Key>
      </p>
    </>
  );
}

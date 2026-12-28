/**
 * The drawings of the block tower's page: `NightView` and `HoldChart`, and how a duration is written.
 *
 * Apart from `blocktower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `blocktower-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/blocktower.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BLOCKS, CELL_WH_KG, figures, NIGHT_H, type Setup } from "./simulate/blocktower";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A duration in hours, minutes or seconds, whichever reads best. */
export function spanOf(hours: number): { value: number; digits: number; unit: string } {
  if (hours >= 1) return { value: hours, digits: 1, unit: "h" };
  const minutes = 60 * hours;
  if (minutes >= 1) return { value: minutes, digits: minutes < 10 ? 1 : 0, unit: "min" };
  return { value: 60 * minutes, digits: 1, unit: "s" };
}

/** How many decimals a quantity takes: three digits or so. */
export const digitsOf = (value: number) => (value < 10 ? 2 : value < 100 ? 1 : 0);

/**
 * The night in its own units: the night's line at the top; at the right the crane, the blocks up on their platform and, on the
 * `ground`, those that are down; the houses at the left.
 */
const NIGHT = { width: 360, height: 270, left: 16, right: 344, line: 32, ground: 240, platform: 122 } as const;
/** The stacks: small squares, twenty in a row. */
const STACK = { x: 212, columns: 20, size: 6 } as const;
/** The crane's beam and mast, and the block on its rope. */
const CRANE = { beam: 52, end: 180, mast: 340, rope: 190, block: { width: 14, height: 10 } } as const;
/** The houses: where each stands, and how wide it is. */
const HOUSES = [14, 42, 70, 98, 126] as const;
const HOUSE = 24;
/** The colour of a lit window, the same in the light and the dark appearance. */
const LAMP = "#facc15";

const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** So many blocks in rows from the bottom up, standing on `base`. */
function Stack({ count, base, colour, testId }: { count: number; base: number; colour: string; testId: string }) {
  return (
    <g data-testid={testId} fill={colour}>
      {Array.from({ length: Math.min(count, BLOCKS[1]) }, (_, k) => (
        <rect
          key={k}
          x={STACK.x + (k % STACK.columns) * STACK.size + 0.5}
          y={base - (Math.floor(k / STACK.columns) + 1) * STACK.size + 0.5}
          width={STACK.size - 1}
          height={STACK.size - 1}
        />
      ))}
    </g>
  );
}

function House({ x, lit }: { x: number; lit: boolean }) {
  const top = NIGHT.ground - 20;
  return (
    <g>
      <path d={`M${x},${NIGHT.ground} V${top} l${HOUSE / 2},-12 l${HOUSE / 2},12 V${NIGHT.ground} Z`} {...LINE} />
      <rect
        data-testid="window"
        data-lit={lit}
        x={x + 7}
        y={top + 3}
        width={10}
        height={9}
        fill={lit ? LAMP : "currentColor"}
        fillOpacity={lit ? 1 : 0.25}
      />
    </g>
  );
}

/** The crane, the platform and how far down it is from there to the ground. */
function Crane({ lift }: { lift: string }) {
  const { ground, platform } = NIGHT;
  const end = STACK.x + STACK.columns * STACK.size;
  const at = 172;
  return (
    <g>
      <path
        d={`M${CRANE.end},${CRANE.beam} H${CRANE.mast + 4} M${CRANE.mast},${CRANE.beam - 6} V${ground}`}
        {...LINE}
      />
      <path d={`M${STACK.x - 2},${ground} V${platform + 1} H${end + 2} V${ground}`} {...LINE} />
      <path
        d={`M${at},${platform} V${ground} M${at - 4},${platform} h8 M${at - 4},${ground - 1} h8`}
        {...LINE}
        strokeWidth={1}
      />
      <text x={at - 6} y={(platform + ground) / 2 + 4} fontSize={13} textAnchor="end" fill="var(--text-primary)">
        {lift}
      </text>
    </g>
  );
}

/** The village's night: one block after the other sinks and lights the windows, until the last is down or the morning has come. */
export function NightView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.blocktower.scene.${key}`, values);
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const shown = figures(setup);
  const up = setup.blocks - shown.down;
  const left = Math.max(0, up - shown.sunk) * shown.back_kwh;
  const along = (hour: number) => NIGHT.left + ((NIGHT.right - NIGHT.left) * hour) / NIGHT_H;
  const bottom = NIGHT.platform + (NIGHT.ground - NIGHT.platform) * shown.sunk;
  const { width, height } = CRANE.block;
  return (
    <svg
      viewBox={`0 0 ${NIGHT.width} ${NIGHT.height}`}
      role="img"
      aria-label={t("experiments.blocktower.view_night")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={NIGHT.left} y={22} fontSize={13} className="fill-current">
        {s("hour", { hour: n(setup.hour, 1), night: n(NIGHT_H) })}
      </text>
      <path d={`M${NIGHT.left},${NIGHT.line} H${NIGHT.right}`} {...LINE} strokeOpacity={0.3} />
      <path data-testid="gone" d={`M${NIGHT.left},${NIGHT.line} H${along(setup.hour)}`} {...LINE} />
      {shown.lasts_h < NIGHT_H - 1e-9 && (
        <path
          data-testid="out"
          d={`M${along(shown.lasts_h)},${NIGHT.line - 6} v12`}
          {...LINE}
          stroke="var(--text-primary)"
        />
      )}
      <text x={NIGHT.left} y={78} fontSize={13} className="fill-current">
        {s("left")}
      </text>
      <text x={NIGHT.left} y={98} fontSize={15} fontWeight={600} fill="var(--text-primary)">
        {`${n(left, digitsOf(left))}${NBSP}kWh`}
      </text>
      <Crane lift={`${n(setup.lift_m)}${NBSP}m`} />
      <Stack count={up > 0 ? up - 1 : 0} base={NIGHT.platform} colour={hue(0)} testId="up" />
      <Stack count={shown.down} base={NIGHT.ground} colour={hue(0)} testId="down" />
      {up > 0 && (
        <g>
          <path d={`M${CRANE.rope},${CRANE.beam} V${bottom - height}`} {...LINE} strokeWidth={1.5} />
          <rect
            data-testid="sinking"
            x={CRANE.rope - width / 2}
            y={bottom - height}
            width={width}
            height={height}
            fill={hue(0)}
          />
        </g>
      )}
      {HOUSES.map((x) => (
        <House key={x} x={x} lit={shown.lit} />
      ))}
      <path d={`M8,${NIGHT.ground} H${NIGHT.width - 8}`} {...LINE} />
      <text x={14} y={258} fontSize={13} className="fill-current">
        {s("homes", { homes: n(setup.homes), power: n(shown.village_kw, digitsOf(shown.village_kw)) })}
      </text>
      <text x={NIGHT.right} y={258} fontSize={13} textAnchor="end" className="fill-current">
        {s("blocks", { up: n(up), down: n(shown.down) })}
      </text>
    </svg>
  );
}

/** The chart in its own units: how high along, what a kilogram holds up, each step a hundred times the last. */
const CHART = { width: 360, height: 290, left: 50, right: 340, top: 30, base: 238 } as const;
/** The axes' ends: 1 m to 100 km, a thousandth of a watt-hour to a thousand for each kilogram. */
const HEIGHT_M = { least: 1, most: 100_000 } as const;
const HOLDS = { least: 0.001, most: 1000 } as const;
/** The lake of Nant de Drance, in the Valais: its mean gross head, m. */
const LAKE_M = 323;

const across = (metres: number) =>
  CHART.left +
  (Math.log(metres / HEIGHT_M.least) / Math.log(HEIGHT_M.most / HEIGHT_M.least)) * (CHART.right - CHART.left);
const above = (wh: number) =>
  CHART.base - (Math.log(wh / HOLDS.least) / Math.log(HOLDS.most / HOLDS.least)) * (CHART.base - CHART.top);

function Scales() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.blocktower.chart.${key}`);
  const heights = [
    { metres: 1, text: `1${NBSP}m` },
    { metres: 100, text: `100${NBSP}m` },
    { metres: 10_000, text: `10${NBSP}km` },
  ];
  const holds = [0.01, 1, 100].map((wh) => ({ wh, text: formatNumber(wh, wh < 1 ? 2 : 0, locale) }));
  return (
    <g fontSize={13} className="fill-current">
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {holds.map(({ wh, text }) => (
        <text key={wh} x={CHART.left - 6} y={above(wh) + 4} textAnchor="end">
          {text}
        </text>
      ))}
      {heights.map(({ metres, text }) => (
        <text key={metres} x={across(metres)} y={CHART.base + 18} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={8} y={18}>
        {c("up")}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 41} textAnchor="middle">
        {c("along")}
      </text>
    </g>
  );
}

/** A spot on the weights' line, its words beside it, clear of the line: below at the right, or above at the left. */
function Spot({
  x,
  y,
  colour,
  over,
  children,
}: {
  x: number;
  y: number;
  colour: string;
  over?: boolean;
  children: ReactNode;
}) {
  return (
    <g>
      <circle cx={x} cy={y} r={6} fill={colour} stroke="var(--text-primary)" />
      <text
        x={over ? x - 9 : x + 11}
        y={over ? y - 8 : y + 15}
        fontSize={13}
        textAnchor={over ? "end" : "start"}
        fill="var(--text-primary)"
      >
        {children}
      </text>
    </g>
  );
}

/** What a kilogram holds once it is raised so high, on scales of tenfold steps, beside what a kilogram of a battery's cell holds. */
export function HoldChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values: Record<string, string>) => t(`experiments.blocktower.chart.${key}`, values);
  const n = (value: number) => formatNumber(value, 0, locale);
  const at = (lift_m: number) => figures({ ...setup, lift_m }).held_wh_kg;
  const { cell_km, held_wh_kg } = figures(setup);
  const metre = at(100) / 100;
  const cell = { x: across(1000 * cell_km), y: above(CELL_WH_KG) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.blocktower.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Scales />
      <path
        d={`M${CHART.left},${above(metre).toFixed(2)} L${CHART.right},${above(metre * HEIGHT_M.most).toFixed(2)}`}
        {...LINE}
      />
      <path d={`M${CHART.left},${cell.y.toFixed(2)} H${CHART.right}`} {...LINE} stroke={hue(1)} strokeDasharray="6 5" />
      <text x={CHART.left + 8} y={cell.y - 8} fontSize={13} fill="var(--text-primary)">
        {c("cell", { holds: n(CELL_WH_KG) })}
      </text>
      <circle cx={cell.x} cy={cell.y} r={5} fill={hue(1)} stroke="var(--text-primary)" />
      <text x={CHART.right} y={cell.y + 34} fontSize={13} textAnchor="end" fill="var(--text-primary)">
        {`${n(cell_km)}${NBSP}km`}
      </text>
      <Spot x={across(LAKE_M)} y={above(at(LAKE_M))} colour={hue(2)} over>
        {c("lake", { height: n(LAKE_M) })}
      </Spot>
      <Spot x={across(setup.lift_m)} y={above(held_wh_kg)} colour={hue(0)}>
        {c("block", { height: n(setup.lift_m) })}
      </Spot>
    </svg>
  );
}

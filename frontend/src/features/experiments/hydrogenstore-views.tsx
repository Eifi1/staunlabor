/**
 * The drawings of the page about storing wind as hydrogen: `WayView`, three kilowatt-hours as a stream that loses a branch at every
 * step, `CostChart`, a delivered kilowatt-hour's cost over the hours the store must last, `BackBars`, what the three stores give
 * back, and `BuildChart`, what they cost to build.
 *
 * The page (`hydrogenstore-page.tsx`) holds the state and the play, `hydrogenstore-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/hydrogenstore.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { compare, HOURS, PUT_IN_KWH, type HydrogenstoreFigures, type Setup, type Way } from "./simulate/hydrogenstore";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** The stores in the engine's order, each with its colour's place and its line's dashes. */
const STORES = [
  { key: "battery", hue: 0, dash: "7 4" },
  { key: "lake", hue: 2, dash: "2 4" },
  { key: "hydrogen", hue: 1, dash: undefined },
] as const;

/** The stream: px a kilowatt-hour, its left edge, its ends, the room between two branches, for the store, and where branches end. */
const STREAM = { scale: 40, left: 24, top: 34, foot: 338, gap: 18, store: 44, bend: 8, out: 196, high: 366 } as const;
const STEPS = ["rectifier", "splitting", "squeezing", "cell", "inverter"] as const;
type Step = (typeof STEPS)[number];

/** One branch: where it leaves the stream, how wide it is, the stream's right edge above it. */
interface Branch {
  key: Step;
  y: number;
  wide: number;
  right: number;
}

/** Where every branch leaves the stream, and where the hydrogen lies in its store. */
function layOut(way: Way): { branches: Branch[]; store: { top: number; foot: number; right: number } } {
  const branches: Branch[] = [];
  let y: number = STREAM.top + 10;
  let right = STREAM.left + PUT_IN_KWH * STREAM.scale;
  let store = { top: y, foot: y, right };
  for (const key of STEPS) {
    if (key === "cell") {
      store = { top: y, foot: y + STREAM.store, right };
      y += STREAM.store;
    }
    const wide = way[key] * STREAM.scale;
    branches.push({ key, y, wide, right });
    right -= wide;
    y += wide + STREAM.gap;
  }
  return { branches, store };
}

/** Where the stream has got to at a share of its way: the drawing's height, and before, in or after the store. */
export function placeOf(way: Way, share: number): "start" | "in" | "stored" | "out" | "done" {
  if (share <= 0) return "start";
  if (share >= 1) return "done";
  const y = reachedY(share);
  const { store } = layOut(way);
  if (y < store.top) return "in";
  return y < store.foot ? "stored" : "out";
}

function reachedY(share: number): number {
  return STREAM.top + Math.min(1, Math.max(0, share)) * (STREAM.foot + 12 - STREAM.top);
}

/** The stream itself: electricity down to the store, hydrogen in it, electricity again; a branch of heat at every step. */
function Stream({ way }: { way: Way }) {
  const hue = useChartHue();
  const { branches, store } = layOut(way);
  const { left, top, foot, bend, out } = STREAM;
  const back = left + way.back * STREAM.scale;
  const middle = (left + back) / 2;
  /** The stream's right edge between two heights: straight, and in steps where a branch has left. */
  const edge = (from: number, to: number) => {
    const corners = branches
      .filter(({ y }) => y >= from && y < to)
      .map(({ y, wide, right }) => `L${right},${y} L${right - wide},${y}`)
      .join(" ");
    const last = branches.filter(({ y }) => y < to).at(-1);
    return `${corners} L${last ? last.right - last.wide : left + PUT_IN_KWH * STREAM.scale},${to}`;
  };
  return (
    <>
      <path
        d={`M${left},${top} H${left + PUT_IN_KWH * STREAM.scale} ${edge(top, store.top)} H${left} Z`}
        fill={hue(4)}
      />
      <path d={`M${left},${store.top} H${store.right} V${store.foot} H${left} Z`} fill={hue(1)} />
      <path d={`M${left},${store.foot} H${store.right} ${edge(store.foot, foot)} H${left} Z`} fill={hue(4)} />
      <path d={`M${left - 6},${foot} H${back + 6} L${middle},${foot + 12} Z`} fill={hue(4)} />
      {branches.map(({ key, y, wide, right }) => (
        <path
          key={key}
          d={
            `M${right},${y} A${bend},${bend} 0 0 0 ${right + bend},${y + bend} H${out} V${y + bend + wide} ` +
            `H${right + bend} A${bend + wide},${bend + wide} 0 0 1 ${right - wide},${y} Z`
          }
          fill={hue(3)}
        />
      ))}
    </>
  );
}

/** Three kilowatt-hours of wind on their way, `share` of it behind them; what is still to come stands pale. */
export function WayView({ way, share }: { way: Way; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.hydrogenstore.${key}`, values);
  const kwh = (value: number) => `${formatNumber(value, 2, locale)}${NBSP}kWh`;
  const { branches, store } = layOut(way);
  const { left, bend, out, foot } = STREAM;
  return (
    <svg
      viewBox={`0 0 400 ${STREAM.high}`}
      role="img"
      aria-label={p("view_way")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect data-testid="reached" x={0} y={0} width={400} height={reachedY(share)} />
      </clipPath>
      <g opacity={0.25}>
        <Stream way={way} />
      </g>
      <g clipPath={`url(#${clip})`}>
        <Stream way={way} />
      </g>
      <text x={left} y={22} fontSize={14} fontWeight={600} className="fill-current">
        {p("view.wind", { energy: kwh(PUT_IN_KWH) })}
      </text>
      <text x={store.right + 10} y={(store.top + store.foot) / 2 + 4} fontSize={13} className="fill-current">
        {p("view.store", { energy: kwh(way.hydrogen) })}
      </text>
      {branches.map(({ key, y, wide }) => (
        <text key={key} x={out + 6} y={y + bend + wide / 2 + 4} fontSize={13} className="fill-current">
          <tspan fontWeight={600}>{formatNumber(way[key], 2, locale)}</tspan>
          <tspan dx={5}>{p(`view.${key}`)}</tspan>
        </text>
      ))}
      <text
        x={left + way.back * STREAM.scale + 14}
        y={foot + 10}
        fontSize={14}
        fontWeight={600}
        className="fill-current"
      >
        {p("view.back", { energy: kwh(way.back) })}
      </text>
    </svg>
  );
}

function polyline(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
}

/** The three stores' names, each beside its line, with a figure where one is given. */
function Legend({ values }: { values?: readonly string[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return STORES.map(({ key, hue: at, dash }, k) => (
    <g key={key}>
      <path d={`M10,${16 + 19 * k} h28`} stroke={hue(at)} strokeWidth={3} strokeDasharray={dash} />
      <text x={46} y={20 + 19 * k} fontSize={13} className="fill-current">
        {t(`experiments.hydrogenstore.stores.${key}`)}
      </text>
      {values && (
        <text x={388} y={20 + 19 * k} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
          {values[k]}
        </text>
      )}
    </g>
  ));
}

/** The cost's chart: hours along, ct upwards, both in steps of ten. */
const COST = { left: 56, right: 386, top: 100, base: 268, low_ct: 5, high_ct: 50_000, points: 121 } as const;
const HOUR_TICKS = [1, 10, 100, 1000] as const;
const costX = (hours: number) =>
  COST.left + (Math.log(hours / HOURS[0]) / Math.log(HOURS[1] / HOURS[0])) * (COST.right - COST.left);
const costY = (ct: number) =>
  COST.base - (Math.log(ct / COST.low_ct) / Math.log(COST.high_ct / COST.low_ct)) * (COST.base - COST.top);

/** A delivered kilowatt-hour's cost from each store over the hours it must last; the line marks the hours set. */
export function CostChart({ setup, shown }: { setup: Setup; shown: HydrogenstoreFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.hydrogenstore.${key}`);
  const curves = useMemo(() => {
    const hours = Array.from({ length: COST.points }, (_, k) =>
      Math.min(HOURS[1], HOURS[0] * (HOURS[1] / HOURS[0]) ** (k / (COST.points - 1))),
    );
    const rows = hours.map((at) => compare({ ...setup, hours: at }));
    return STORES.map((_, k) => polyline(rows.map((row, i) => [costX(hours[i]), costY(row[k].delivered_ct)])));
  }, [setup]);
  const now = [shown.battery, shown.lake, shown.hydrogen];
  return (
    <svg
      viewBox="0 0 400 312"
      role="img"
      aria-label={p("view_cost")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Legend values={now.map((store) => `${formatNumber(store.delivered_ct, 0, locale)}${NBSP}ct`)} />
      <text x={10} y={84} fontSize={13} className="fill-current">
        {p("chart.cost")}
      </text>
      {[10, 100, 1000, 10_000].map((ct) => (
        <g key={ct}>
          <path d={`M${COST.left},${costY(ct)} H${COST.right}`} stroke="currentColor" opacity={0.3} />
          <text x={COST.left - 6} y={costY(ct) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(ct, 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${COST.left},${COST.base} H${COST.right}`} stroke="currentColor" />
      <path
        data-testid="hours-set"
        d={`M${costX(setup.hours)},${COST.top} V${COST.base}`}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {STORES.map(({ key, hue: at, dash }, k) => (
        <g key={key}>
          <polyline
            points={curves[k]}
            fill="none"
            stroke={hue(at)}
            strokeWidth={3}
            strokeLinejoin="round"
            strokeDasharray={dash}
          />
          <circle cx={costX(setup.hours)} cy={costY(now[k].delivered_ct)} r={4.5} fill={hue(at)} />
        </g>
      ))}
      {HOUR_TICKS.map((hours) => (
        <text
          key={hours}
          x={costX(hours)}
          y={COST.base + 17}
          fontSize={12}
          textAnchor={hours === HOURS[1] ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(hours, 0, locale)}
        </text>
      ))}
      <text x={COST.right} y={COST.base + 36} fontSize={13} textAnchor="end" className="fill-current">
        {p("chart.hours")}
      </text>
    </svg>
  );
}

/** What of three kilowatt-hours each store gives back. */
export function BackBars({ shown }: { shown: HydrogenstoreFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.hydrogenstore.${key}`);
  const whole = 370;
  return (
    <svg
      viewBox="0 0 400 140"
      role="img"
      aria-label={p("view_back")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STORES.map(({ key, hue: at }, k) => (
        <g key={key}>
          <text x={14} y={20 + 44 * k} fontSize={13} className="fill-current">
            {p(`stores.${key}`)}
          </text>
          <text x={384} y={20 + 44 * k} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
            {`${formatNumber(PUT_IN_KWH * shown[key].round_trip, 2, locale)}${NBSP}kWh`}
          </text>
          <rect x={14} y={27 + 44 * k} width={whole} height={13} rx={2} fill="var(--bg-surface-2)" />
          <rect x={14} y={27 + 44 * k} width={whole * shown[key].round_trip} height={13} rx={2} fill={hue(at)} />
        </g>
      ))}
    </svg>
  );
}

/** The building cost's chart: hours along, dollars for a kilowatt upwards, both even. */
const BUILD = { left: 56, right: 386, top: 100, base: 268, hours: 48, most_usd: 8000 } as const;

/** What a store for one kilowatt costs to build, over the hours it must last. */
export function BuildChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const p = (key: string) => t(`experiments.hydrogenstore.${key}`);
  const x = (hours: number) => BUILD.left + (hours / BUILD.hours) * (BUILD.right - BUILD.left);
  const y = (usd: number) => BUILD.base - (usd / BUILD.most_usd) * (BUILD.base - BUILD.top);
  // Straight lines: two points each are enough.
  const [first, last] = useMemo(
    () => [compare({ ...setup, hours: 1 }), compare({ ...setup, hours: BUILD.hours })],
    [setup],
  );
  return (
    <svg
      viewBox="0 0 400 312"
      role="img"
      aria-label={p("view_build")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={BUILD.left} y={BUILD.top} width={BUILD.right - BUILD.left} height={BUILD.base - BUILD.top} />
      </clipPath>
      <Legend />
      <text x={10} y={84} fontSize={13} className="fill-current">
        {p("chart.build")}
      </text>
      {[0, 2000, 4000, 6000, 8000].map((usd) => (
        <g key={usd}>
          <path d={`M${BUILD.left},${y(usd)} H${BUILD.right}`} stroke="currentColor" opacity={0.3} />
          <text x={BUILD.left - 6} y={y(usd) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(usd, 0, locale)}
          </text>
        </g>
      ))}
      <g clipPath={`url(#${clip})`}>
        {STORES.map(({ key, hue: at, dash }, k) => (
          <path
            key={key}
            d={`M${x(1)},${y(first[k].build_usd)} L${x(BUILD.hours)},${y(last[k].build_usd)}`}
            stroke={hue(at)}
            strokeWidth={3}
            strokeDasharray={dash}
          />
        ))}
      </g>
      {[0, 12, 24, 36, 48].map((hours) => (
        <text key={hours} x={x(hours)} y={BUILD.base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(hours, 0, locale)}
        </text>
      ))}
      <text x={BUILD.right} y={BUILD.base + 36} fontSize={13} textAnchor="end" className="fill-current">
        {p("chart.hours")}
      </text>
    </svg>
  );
}

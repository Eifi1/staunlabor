/**
 * The drawings of the page about the cable reel: `ReelView`, the reel cut through with every layer in its temperature, `WarmChart`, the
 * temperatures over the time, and `BearsBars`, what the cable bears for good with none to six layers on the reel.
 *
 * The page (`cablereel-page.tsx`) holds the state and the play, `cablereel-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/cablereel.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bearsW, LASTING_C, MOST_LAYERS, SHORT_C, TURNS, type Course, type Setup } from "./simulate/cablereel";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const FRAME = `${VIEW_FRAME} ${STAGE.wide}`;

/** The cable's colour at some temperatures, °C: blue where it is cold, dark red where the model stops. */
const COLOURS: readonly [number, readonly [number, number, number]][] = [
  [0, [72, 118, 200]],
  [30, [122, 172, 196]],
  [60, [244, 190, 74]],
  [100, [224, 92, 42]],
  [SHORT_C, [138, 16, 28]],
];
const rgb = (parts: readonly number[]) => `rgb(${parts.map(Math.round).join(", ")})`;

function colourOf(celsius: number): string {
  const c = Math.min(SHORT_C, Math.max(0, celsius));
  const k = Math.max(
    1,
    COLOURS.findIndex(([at]) => c <= at),
  );
  const [low, from] = COLOURS[k - 1];
  const [high, to] = COLOURS[k];
  return rgb(from.map((part, i) => part + ((to[i] - part) * (c - low)) / (high - low)));
}

/** A temperature as the page writes it, to the tenth. */
export function celsiusText(celsius: number, locale: string): string {
  return `${formatNumber(celsius, 1, locale)}${NBSP}°C`;
}

/** A power that is still borne, rounded down to tens; the search for it ends a hair below a round number, hence the hundredth. */
export const tensOfWatts = (watts: number, locale: string) =>
  formatNumber(Math.floor((watts + 0.01) / 10) * 10, 0, locale);

/** The reel's cut in the drawing's units: the pack's left edge and foot, a turn's width; the device's box; the colours' scale. */
const REEL = { left: 26, foot: 184, turn: 17, top: 62 } as const;
const DEVICE = { x: 314, y: 98, width: 76, height: 38 } as const;
const SCALE = { left: 40, right: 360, y: 252 } as const;
const scaleX = (c: number) => SCALE.left + (c / SHORT_C) * (SCALE.right - SCALE.left);

/** The layers on the core as cut turns, each row in its colour with its temperature beside it. */
function Pack({ layers, right }: { layers: readonly number[]; right: number }) {
  const locale = useLocale();
  return layers.map((celsius, k) => {
    const y = REEL.foot - (k + 0.5) * REEL.turn;
    return (
      <g key={k}>
        {Array.from({ length: TURNS }, (_, i) => (
          <circle
            key={i}
            cx={REEL.left + (i + 0.5) * REEL.turn}
            cy={y}
            r={REEL.turn / 2 - 0.5}
            fill={colourOf(celsius)}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
        ))}
        <text x={right + 9} y={y + 4.5} fontSize={12.5} className="fill-current">
          {celsiusText(celsius, locale)}
        </text>
      </g>
    );
  });
}

/** The reel cut through its axle: the open core below, the layers on it, the cable off the reel on its way to the device. `row` holds
 *  the temperatures as the engine's course does: the cable off the reel, then the layers from the core outwards. */
export function ReelView({ setup, row, offM }: { setup: Setup; row: readonly number[]; offM: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shades = useId();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.cablereel.view.${key}`, values);
  const right = REEL.left + TURNS * REEL.turn;
  const middle = (REEL.left + right) / 2;
  const [free, ...layers] = row;
  const flange = { y: REEL.top, width: 5, height: REEL.foot - REEL.top + 20, rx: 2 };
  return (
    <svg viewBox="0 0 400 290" role="img" aria-label={t("experiments.cablereel.view_reel")} className={FRAME}>
      <text x={middle} y={42} fontSize={14} textAnchor="middle" className="fill-current">
        {p("air", { c: formatNumber(setup.room_c, 0, locale) })}
      </text>
      <path
        d={`M${right},196 H${DEVICE.x + DEVICE.width / 2} V${DEVICE.y + DEVICE.height}`}
        fill="none"
        stroke={colourOf(free)}
        strokeWidth={8}
        strokeLinejoin="round"
      />
      <rect x={REEL.left - 5} {...flange} fill="currentColor" />
      <rect x={right} {...flange} fill="currentColor" />
      <rect x={REEL.left} y={REEL.foot} width={right - REEL.left} height={5} fill="currentColor" opacity={0.7} />
      <Pack layers={layers} right={right} />
      <rect {...DEVICE} rx={6} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <text
        x={DEVICE.x + DEVICE.width / 2}
        y={DEVICE.y + 24}
        fontSize={14}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`${formatNumber(setup.watts, 0, locale)}${NBSP}W`}
      </text>
      <text x={DEVICE.x + DEVICE.width / 2} y={DEVICE.y - 9} fontSize={13} textAnchor="middle" className="fill-current">
        {p("device")}
      </text>
      {offM >= 0.5 && (
        <text x={388} y={222} fontSize={13} textAnchor="end" className="fill-current">
          {p("off", { m: formatNumber(offM, 0, locale), c: celsiusText(free, locale) })}
        </text>
      )}
      <linearGradient id={shades}>
        {COLOURS.map(([c, parts]) => (
          <stop key={c} offset={c / SHORT_C} stopColor={rgb(parts)} />
        ))}
      </linearGradient>
      <rect x={SCALE.left} y={SCALE.y - 10} width={SCALE.right - SCALE.left} height={10} fill={`url(#${shades})`} />
      {[0, LASTING_C, SHORT_C].map((c) => (
        <g key={c}>
          <path d={`M${scaleX(c)},${SCALE.y - 10} v15`} stroke="currentColor" strokeWidth={1.5} />
          <text x={scaleX(c)} y={SCALE.y + 20} fontSize={13} textAnchor="middle" className="fill-current">
            {`${c}${NBSP}°C`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart: minutes along, 0 to 160 °C upwards. */
const CHART = { left: 44, right: 386, top: 98, base: 252 } as const;
const chartY = (c: number) => CHART.base - (Math.min(c, SHORT_C) / SHORT_C) * (CHART.base - CHART.top);

/** The hottest metre, the outermost layer and the cable off the reel over the whole run; the upright line is now. */
export function WarmChart({ run, minute, row }: { run: Course; minute: number; row: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.cablereel.chart.${key}`);
  const end = run.rows.length - 1;
  const x = (at: number) => CHART.left + (at / end) * (CHART.right - CHART.left);
  const curves = useMemo(() => {
    const line = (pick: (temperatures: readonly number[]) => number) => {
      const last = run.rows.length - 1;
      const width = CHART.right - CHART.left;
      return run.rows
        .map((at, k) => `${(CHART.left + (k / last) * width).toFixed(1)},${chartY(pick(at)).toFixed(1)}`)
        .join(" ");
    };
    return {
      hottest: line((at) => Math.max(...at)),
      outer: line((at) => at[at.length - 1]),
      off: line((at) => at[0]),
    };
  }, [run]);
  const layers = row.length - 1;
  const shown = [
    // Nothing on the reel: the cable beside it is all there is. One or two layers: the outermost is the hottest, too.
    ...(layers > 0
      ? [{ key: "hottest", points: curves.hottest, c: Math.max(...row), color: hue(1), dash: undefined }]
      : []),
    ...(layers > 2 ? [{ key: "outer", points: curves.outer, c: row[layers], color: hue(2), dash: "7 4" }] : []),
    { key: "off", points: curves.off, c: row[0], color: hue(0), dash: "2 3" },
  ];
  return (
    <svg
      viewBox="0 0 400 300"
      role="img"
      aria-label={t("experiments.cablereel.view_chart")}
      data-no-dock
      className={FRAME}
    >
      {shown.map(({ key, c, color, dash }, k) => (
        <g key={key}>
          <path d={`M10,${16 + 19 * k} h28`} stroke={color} strokeWidth={3} strokeDasharray={dash} />
          <text x={46} y={20 + 19 * k} fontSize={13} className="fill-current">
            {p(key)}
          </text>
          <text x={388} y={20 + 19 * k} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
            {celsiusText(c, locale)}
          </text>
        </g>
      ))}
      <text x={10} y={84} fontSize={13} className="fill-current">
        {p("temperature")}
      </text>
      {[0, LASTING_C, SHORT_C].map((c) => (
        <g key={c}>
          <path
            d={`M${CHART.left},${chartY(c)} H${CHART.right}`}
            stroke="currentColor"
            strokeDasharray={c === LASTING_C ? "5 4" : undefined}
            opacity={c === SHORT_C ? 0.3 : 0.9}
          />
          <text x={CHART.left - 6} y={chartY(c) + 4} fontSize={12.5} textAnchor="end" className="fill-current">
            {c}
          </text>
        </g>
      ))}
      {shown.map(({ key, points, color, dash }) => (
        <polyline key={key} points={points} fill="none" stroke={color} strokeWidth={2.5} strokeDasharray={dash} />
      ))}
      <path d={`M${x(minute)},${CHART.top} V${CHART.base}`} stroke="currentColor" strokeWidth={1.5} />
      <text x={CHART.left} y={CHART.base + 18} fontSize={12.5} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.base + 18} fontSize={12.5} textAnchor="end" className="fill-current">
        {formatNumber(end, 0, locale)}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 38}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {p("time")}
      </text>
    </svg>
  );
}

/** The bars: their left edge, where 4000 W would end, the first one's top, a row's height. */
const BARS = { left: 44, most: 340, top: 56, row: 27, watts: 4000 } as const;

/** What the cable bears for good with none to six layers on the reel, in the start's air, against what the start's device draws. */
export function BearsBars({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.cablereel.bars.${key}`, values);
  const bars = useMemo(
    () => Array.from({ length: MOST_LAYERS + 1 }, (_, layers) => bearsW(layers, start.room_c)),
    [start.room_c],
  );
  const x = (watts: number) => BARS.left + (watts / BARS.watts) * (BARS.most - BARS.left);
  const foot = BARS.top + bars.length * BARS.row;
  return (
    <svg viewBox="0 0 400 256" role="img" aria-label={t("experiments.cablereel.view_bars")} className={FRAME}>
      <text x={12} y={20} fontSize={13} className="fill-current">
        {p("layers")}
      </text>
      <text x={x(start.watts)} y={44} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {p("device", { watts: formatNumber(start.watts, 0, locale) })}
      </text>
      {bars.map((watts, layers) => {
        const y = BARS.top + layers * BARS.row;
        return (
          <g key={layers}>
            <text x={30} y={y + 17} fontSize={13} textAnchor="end" className="fill-current">
              {layers}
            </text>
            <rect
              x={BARS.left}
              y={y + 3}
              width={x(watts) - BARS.left}
              height={BARS.row - 7}
              rx={2}
              fill={hue(watts >= start.watts ? 0 : 1)}
            />
            <text x={392} y={y + 17} fontSize={13} textAnchor="end" className="fill-current">
              {`${tensOfWatts(watts, locale)}${NBSP}W`}
            </text>
          </g>
        );
      })}
      <path d={`M${x(start.watts)},50 V${foot}`} stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />
    </svg>
  );
}

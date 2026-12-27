/**
 * The drawings of the candles' page: `CandlesView`, `TraceChart`, `LeapView`, `CountView`.
 *
 * Apart from `candlesync-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `candlesync-sections.tsx` the text below it, and this file the drawings. Every temperature, pulse and
 * frequency drawn is the port's (`simulate/candlesync.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { aloneHz, CANDLES, PAIR_CANDLES, settled, type Reading, type Setup } from "./simulate/candlesync";
import { STAGE, VIEW_FRAME } from "./stage";

/** The first and the second bundle's hue, in the drawing and in every chart. */
const HUES = [0, 2] as const;
const TOGETHER_HUE = 4;
const TURN_HUE = 1;

/** The table in its own units; dark in both appearances, as one looks at candles. */
const TABLE = { width: 360, height: 252, floor: 208, tall: 64, thick: 20, per: 25, middle: 180 } as const;
const ROOM = {
  ground: "#141821",
  floor: "#5b6472",
  wax: "#e8dfcc",
  back: "#b9ae98",
  wick: "#4a3b2a",
  words: "#e6e9ef",
  flame: "#f59e0b",
  core: "#fde68a",
} as const;
/** How high a flame is drawn: this and up to that much more, by the root of its warmth over the room's; the hottest that
 *  still makes it higher, times the room's temperature. */
const FLAME = { least: 22, more: 98, hottest: 13 } as const;

const flameHeight = (heat: number) =>
  FLAME.least + FLAME.more * Math.sqrt(Math.min(1, Math.max(0, heat - 1) / (FLAME.hottest - 1)));

/** A bundle's candles in rows from the front, each a candle shorter than the one before it, as they pack. */
function rowsOf(candles: number): number[] {
  const rows: number[] = [];
  let left = candles;
  for (let wide = Math.ceil((Math.sqrt(8 * candles + 1) - 1) / 2); left > 0; wide--) {
    rows.push(Math.min(wide, left));
    left -= wide;
  }
  return rows;
}

const PAIR_WIDTH = rowsOf(PAIR_CANDLES)[0] * TABLE.thick;

/** One bundle with its flame; `ribbon` ties it to its line in the chart. */
function Bundle({ at, candles, heat, ribbon }: { at: number; candles: number; heat: number; ribbon: string }) {
  const rows = rowsOf(candles);
  const top = TABLE.floor - TABLE.tall;
  const half = Math.max(8, 0.32 * rows[0] * TABLE.thick);
  const flame = (size: number) => {
    const high = flameHeight(heat) * size;
    const a = half * size;
    return `M${at},${top + 2}c${-a * 1.3},0 ${-a * 1.2},${-high * 0.45} 0,${-high}c${a * 1.2},${high * 0.55} ${a * 1.3},${high} 0,${high}Z`;
  };
  return (
    <g>
      {[...rows.keys()]
        .reverse()
        .map((row) =>
          Array.from({ length: rows[row] }, (_, k) => (
            <rect
              key={`${row}-${k}`}
              x={at + (k - rows[row] / 2) * TABLE.thick}
              y={top - 4 * row}
              width={TABLE.thick}
              height={TABLE.tall + 4 * row}
              rx={3}
              fill={row === 0 ? ROOM.wax : ROOM.back}
              stroke={ROOM.ground}
              strokeWidth={0.8}
            />
          )),
        )}
      <rect x={at - (rows[0] * TABLE.thick) / 2} y={top + 30} width={rows[0] * TABLE.thick} height={8} fill={ribbon} />
      <path d={`M${at},${top + 2}v-9`} stroke={ROOM.wick} strokeWidth={3} />
      <path d={flame(1)} fill={ROOM.flame} opacity={0.92} />
      <path d={flame(0.55)} fill={ROOM.core} />
    </g>
  );
}

/** One bundle on the table, or two with the distance between their edges under them. */
export function CandlesView({ setup, now }: { setup: Setup; now: Reading }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const gap = setup.distance_cm * TABLE.per;
  const beside = (gap + PAIR_WIDTH) / 2;
  const [left, right] = [TABLE.middle - gap / 2, TABLE.middle + gap / 2];
  const under = TABLE.floor + 14;
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t("experiments.candlesync.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={TABLE.width} height={TABLE.height} fill={ROOM.ground} />
      <path d={`M12,${TABLE.floor}H${TABLE.width - 12}`} stroke={ROOM.floor} strokeWidth={2} />
      {setup.bundles === 1 ? (
        <Bundle at={TABLE.middle} candles={setup.candles} heat={now.heat} ribbon={hue(HUES[0])} />
      ) : (
        <>
          <Bundle at={TABLE.middle - beside} candles={PAIR_CANDLES} heat={now.heat} ribbon={hue(HUES[0])} />
          <Bundle at={TABLE.middle + beside} candles={PAIR_CANDLES} heat={now.heat_second} ribbon={hue(HUES[1])} />
          <path
            d={`M${left},${under - 5}v10M${right},${under - 5}v10M${left},${under}H${right}`}
            fill="none"
            stroke={ROOM.words}
          />
          <text x={TABLE.middle} y={under + 20} fontSize={13} textAnchor="middle" fill={ROOM.words}>
            {formatNumber(setup.distance_cm, 1, locale)} cm
          </text>
        </>
      )}
    </svg>
  );
}

/** One entry under a chart: the mark as it is drawn, and its name. */
function Key({ children, stroke, dash, dot }: { children: ReactNode; stroke: string; dash?: string; dot?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 8" className="h-2 w-5" aria-hidden>
        {dot ? (
          <circle cx={10} cy={4} r={3.5} fill={stroke} />
        ) : (
          <line x1={0} y1={4} x2={20} y2={4} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
        )}
      </svg>
      {children}
    </span>
  );
}

/** A chart's frame in its own units, its axes, their numbers and names. */
const FRAME = { width: 340, height: 194, left: 34, right: 326, top: 26, base: 152 } as const;

interface Tick {
  at: number;
  text: string;
}

function Axes({ across, up, words }: { across: Tick[]; up: Tick[]; words: { across: string; up: string } }) {
  const { left, right, top, base, height } = FRAME;
  return (
    <g fontSize={11} className="fill-current">
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      {up.map(({ at, text }) => (
        <text key={text} x={left - 5} y={at + 4} textAnchor="end">
          {text}
        </text>
      ))}
      {across.map(({ at, text }) => (
        <text key={text} x={at} y={base + 15} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={4} y={13}>
        {words.up}
      </text>
      <text x={right} y={height - 7} textAnchor="end">
        {words.across}
      </text>
    </g>
  );
}

const LEGEND = "flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted";

/** A moment of the chart: the time in seconds and both flames' temperature over the room's. */
export type Sample = readonly [number, number, number];
/** How much of the past the chart shows, in seconds, and its top, times the room's temperature. */
export const WINDOW_S = 0.8;
const TRACE_TOP = 13;

/** Both flames' temperature over the last eight tenths of a second. */
export function TraceChart({ trace, pair }: { trace: readonly Sample[]; pair: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.candlesync.chart.${key}`);
  const now = trace.length > 0 ? trace[trace.length - 1][0] : 0;
  const x = (time: number) => FRAME.right - ((now - time) / WINDOW_S) * (FRAME.right - FRAME.left);
  const y = (heat: number) => FRAME.base - (Math.min(TRACE_TOP, heat) / TRACE_TOP) * (FRAME.base - FRAME.top);
  const line = (which: 1 | 2) => trace.map((s) => `${x(s[0]).toFixed(1)},${y(s[which]).toFixed(1)}`).join(" ");
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.candlesync.view_trace")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes
          across={[-0.8, -0.4, 0].map((ago) => ({ at: x(now + ago), text: formatNumber(ago, 1, locale) }))}
          up={[1, 5, 9, 13].map((heat) => ({ at: y(heat), text: formatNumber(heat, 0, locale) }))}
          words={{ across: c("seconds"), up: c("heat") }}
        />
        {pair && (
          <polyline
            points={line(2)}
            fill="none"
            stroke={hue(HUES[1])}
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeDasharray="6 3"
          />
        )}
        <polyline points={line(1)} fill="none" stroke={hue(HUES[0])} strokeWidth={2.4} strokeLinejoin="round" />
      </svg>
      {pair && (
        <p className={LEGEND}>
          <Key stroke={hue(HUES[0])}>{c("first")}</Key>
          <Key stroke={hue(HUES[1])} dash="6 3">
            {c("second")}
          </Key>
        </p>
      )}
    </>
  );
}

/** The curve's distances, a quarter of a centimetre apart, its scale in hertz, and where the leap was measured, in cm. */
const DOTS = Array.from({ length: 21 }, (_, k) => 2 + k / 4);
const LEAP = { low: 8, high: 15, from: 2, to: 7, measured: [3, 4] } as const;

/** How often two bundles pulse, over their distance: in step below the leap, in turn above it. */
export const LeapView = memo(function LeapView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.candlesync.leap.${key}`);
  const dots = useMemo(() => DOTS.map((cm) => ({ cm, ...settled(cm) })), []);
  const lone = aloneHz({ bundles: 2, candles: PAIR_CANDLES, distance_cm: 4, lag: 0.25, coupled: true }) ?? 0;
  const x = (cm: number) =>
    FRAME.left + 10 + ((cm - LEAP.from) / (LEAP.to - LEAP.from)) * (FRAME.right - FRAME.left - 20);
  const y = (hz: number) => FRAME.base - ((hz - LEAP.low) / (LEAP.high - LEAP.low)) * (FRAME.base - FRAME.top);
  const [from, to] = LEAP.measured;
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.candlesync.view_leap")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <rect
          x={x(from)}
          y={FRAME.top}
          width={x(to) - x(from)}
          height={FRAME.base - FRAME.top}
          fill="currentColor"
          opacity={0.12}
        />
        <Axes
          across={[2, 3, 4, 5, 6, 7].map((cm) => ({ at: x(cm), text: formatNumber(cm, 0, locale) }))}
          up={[8, 10, 12, 14].map((hz) => ({ at: y(hz), text: formatNumber(hz, 0, locale) }))}
          words={{ across: c("distance"), up: c("rate") }}
        />
        <path
          d={`M${FRAME.left},${y(lone)}H${FRAME.right}`}
          stroke="currentColor"
          strokeDasharray="5 4"
          opacity={0.7}
        />
        {dots.map(({ cm, hz, lag }) => (
          <circle
            key={cm}
            cx={x(cm)}
            cy={y(hz ?? LEAP.low)}
            r={4}
            fill={hue((lag ?? 0) < 0.25 ? TOGETHER_HUE : TURN_HUE)}
          />
        ))}
      </svg>
      <p className={LEGEND}>
        <Key stroke={hue(TOGETHER_HUE)} dot>
          {c("together")}
        </Key>
        <Key stroke={hue(TURN_HUE)} dot>
          {c("in_turn")}
        </Key>
        <Key stroke="currentColor" dash="5 4">
          {c("alone")}
        </Key>
      </p>
    </>
  );
});

const COUNTS = Array.from({ length: CANDLES[1] }, (_, k) => k + 1);
const COUNT_TOP = 12;

/** How often one bundle's flame pulses, over the number of its candles; the first two burn still. */
export const CountView = memo(function CountView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.candlesync.count.${key}`);
  const rates = useMemo(
    () => COUNTS.map((candles) => aloneHz({ bundles: 1, candles, distance_cm: 4, lag: 0.25, coupled: true })),
    [],
  );
  const wide = (FRAME.right - FRAME.left) / COUNTS.length;
  const x = (candles: number) => FRAME.left + (candles - 0.5) * wide;
  const y = (hz: number) => FRAME.base - (hz / COUNT_TOP) * (FRAME.base - FRAME.top);
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role="img"
      aria-label={t("experiments.candlesync.view_count")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {COUNTS.map((candles, k) => {
        const hz = rates[k];
        return hz === null ? null : (
          <rect
            key={candles}
            x={x(candles) - 0.35 * wide}
            y={y(hz)}
            width={0.7 * wide}
            height={FRAME.base - y(hz)}
            fill={hue(HUES[0])}
          />
        );
      })}
      <text x={(x(1) + x(2)) / 2} y={FRAME.base - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {c("still")}
      </text>
      <Axes
        across={COUNTS.map((candles) => ({ at: x(candles), text: formatNumber(candles, 0, locale) }))}
        up={[0, 4, 8, 12].map((hz) => ({ at: y(hz), text: formatNumber(hz, 0, locale) }))}
        words={{ across: c("candles"), up: c("rate") }}
      />
    </svg>
  );
});

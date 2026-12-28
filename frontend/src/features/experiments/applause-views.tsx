/**
 * The drawings of the applause's page: `HallView`, `NoiseChart`, `TradeView`.
 *
 * Apart from `applause-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `applause-sections.tsx` the text below it, and this file the drawings. Every hand, clap and line drawn is the
 * port's (`simulate/applause.ts`).
 */

import { memo, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HALF, KEPT_S, STEP_S, steady, type Hall, type Run } from "./simulate/applause";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hall and, right of it, the dial, in the canvas's own units, drawn twice as fine; dark in both appearances. */
const FIELD = { width: 640, height: 300, sharp: 2 } as const;
const SEATS = { left: 12, top: 12, width: 396, height: 276 } as const;
const DIAL = { x: 526, y: 150, radius: 88, scatter: 16 } as const;
const DARK = { ground: "#15131d", head: "#5d5674", hands: "#f2c79b", ring: "#4a4460", arrow: "#8fb8ff" } as const;
/** The golden section's step: it spreads the dial's dots evenly across the ring's breadth. */
const GOLDEN = 0.618034;

const NOISE_HUE = 2;
const ORDER_HUE = 4;

/** Where everyone sits: rows as wide as the hall, every other one half a seat further; and a seat's size. */
function seatsOf(count: number): { seats: [number, number][]; size: number } {
  const across = Math.ceil(Math.sqrt((count * SEATS.width) / SEATS.height));
  const rows = Math.ceil(count / across);
  const wide = SEATS.width / (across + 0.5);
  const deep = SEATS.height / rows;
  const seats = Array.from({ length: count }, (_, i): [number, number] => {
    const row = Math.floor(i / across);
    return [SEATS.left + wide * ((i % across) + 0.5 + (row % 2) / 2), SEATS.top + deep * (row + 0.5)];
  });
  return { seats, size: Math.min(wide, deep) };
}

/** Everyone in the hall: a head and, before it, two hands that meet in the clap. */
function paintHall(ctx: CanvasRenderingContext2D, run: Run, seats: [number, number][], size: number): void {
  ctx.fillStyle = DARK.head;
  ctx.beginPath();
  for (const [x, y] of seats) {
    ctx.moveTo(x + 0.17 * size, y - 0.24 * size);
    ctx.arc(x, y - 0.24 * size, 0.17 * size, 0, 2 * Math.PI);
  }
  ctx.fill();
  ctx.strokeStyle = DARK.hands;
  ctx.lineWidth = 0.14 * size;
  ctx.beginPath();
  seats.forEach(([x, y], i) => {
    const apart = size * (0.07 + 0.15 * (1 - Math.cos(run.angles[i])));
    for (const side of [-apart, apart]) {
      ctx.moveTo(x + side, y + 0.04 * size);
      ctx.lineTo(x + side, y + 0.42 * size);
    }
  });
  ctx.stroke();
}

/** Everyone as a dot on a dial that turns along at the mean pace, and the arrow as long as they agree. */
function paintDial(ctx: CanvasRenderingContext2D, run: Run): void {
  const { x, y, radius, scatter } = DIAL;
  ctx.strokeStyle = DARK.ring;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = DARK.hands;
  ctx.beginPath();
  const dot = run.angles.length > 300 ? 1.6 : 3;
  let across = 0;
  let down = 0;
  run.angles.forEach((angle, i) => {
    const at = angle - run.beat;
    across += Math.cos(at);
    down += Math.sin(at);
    const out = radius + scatter * (((i * GOLDEN) % 1) - 0.5);
    const [px, py] = [x + out * Math.cos(at), y + out * Math.sin(at)];
    ctx.moveTo(px + dot, py);
    ctx.arc(px, py, dot, 0, 2 * Math.PI);
  });
  ctx.fill();
  const reach = (radius - scatter) / run.angles.length;
  ctx.strokeStyle = DARK.arrow;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + reach * across, y + reach * down);
  ctx.stroke();
  ctx.lineCap = "butt";
}

/** The hall, everyone clapping, and the dial with everyone's place in the beat. */
export function HallView({ run }: { run: Run }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = run.angles.length;
  const { seats, size } = useMemo(() => seatsOf(count), [count]);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    ctx.setTransform(FIELD.sharp, 0, 0, FIELD.sharp, 0, 0);
    ctx.fillStyle = DARK.ground;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    paintHall(ctx, run, seats, size);
    paintDial(ctx, run);
  }, [run, seats, size]);
  return (
    <canvas
      ref={canvas}
      width={FIELD.width * FIELD.sharp}
      height={FIELD.height * FIELD.sharp}
      role="img"
      aria-label={t("experiments.applause.view_hall")}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** One entry under a chart: the line as it is drawn, and its name. */
function Key({ children, stroke }: { children: ReactNode; stroke: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 6" className="h-1.5 w-5" aria-hidden>
        <line x1={0} y1={3} x2={20} y2={3} stroke={stroke} strokeWidth={2.5} />
      </svg>
      {children}
    </span>
  );
}

const FRAME = { width: 340, height: 180, left: 32, right: 328, top: 26, base: 142 } as const;
const PERCENT = [0, 50, 100] as const;
const heightOf = (share: number) => FRAME.base - share * (FRAME.base - FRAME.top);

/** A chart's axes in per cent upwards, their numbers and names. */
function Axes({ across, words }: { across: { at: number; text: string }[]; words: { across: string; up: string } }) {
  const locale = useLocale();
  const { left, right, top, base, height } = FRAME;
  return (
    <g fontSize={10} className="fill-current">
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      {PERCENT.map((share) => (
        <text key={share} x={left - 4} y={heightOf(share / 100) + 3} textAnchor="end">
          {formatNumber(share, 0, locale)}
        </text>
      ))}
      {across.map(({ at, text }) => (
        <text key={text} x={at} y={base + 13} textAnchor="middle">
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

/** The claps are counted in twenty-fifths of a second: two steps. */
const BIN = 2;

/** The share of the hall that clapped in each twenty-fifth of a second of the last ten seconds, and the agreement. */
export function NoiseChart({ run }: { run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.applause.chart.${key}`);
  const count = run.angles.length;
  const first = run.steps - run.claps.length;
  const from = Math.max(0, run.steps * STEP_S - KEPT_S);
  const x = (time: number) => Math.max(FRAME.left, FRAME.left + ((time - from) / KEPT_S) * (FRAME.right - FRAME.left));
  const bins = new Map<number, number>();
  run.claps.forEach((many, i) => {
    const bin = Math.floor((first + i) / BIN);
    bins.set(bin, (bins.get(bin) ?? 0) + many);
  });
  const bars = [...bins]
    .map(([bin, many]) => {
      const [left, right] = [x(bin * BIN * STEP_S), x((bin + 1) * BIN * STEP_S)];
      return `M${left.toFixed(1)},${FRAME.base}V${heightOf(many / count).toFixed(1)}H${right.toFixed(1)}V${FRAME.base}Z`;
    })
    .join("");
  const line = run.orders
    .map((order, i) => `${x((first + i + 1) * STEP_S).toFixed(1)},${heightOf(order).toFixed(1)}`)
    .join(" ");
  const seconds = Array.from({ length: KEPT_S + 1 }, (_, k) => Math.ceil(from) + k).filter(
    (second) => second % 2 === 0 && second <= from + KEPT_S,
  );
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.applause.view_chart")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <path d={bars} fill={hue(NOISE_HUE)} />
        <polyline points={line} fill="none" stroke={hue(ORDER_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
        <Axes
          across={seconds.map((second) => ({ at: x(second), text: formatNumber(second, 0, locale) }))}
          words={{ across: c("time"), up: c("share") }}
        />
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(NOISE_HUE)}>{c("claps")}</Key>
        <Key stroke={hue(ORDER_HUE)}>{c("order")}</Key>
      </p>
    </>
  );
}

/** The trick's chart runs from this share of the fast pace to all of it. */
const SLOWEST = 0.4;
const SHARES = Array.from({ length: 61 }, (_, k) => SLOWEST + ((1 - SLOWEST) * k) / 60);
const shareX = (share: number) => FRAME.left + ((share - SLOWEST) / (1 - SLOWEST)) * (FRAME.right - FRAME.left);

/** Beat or noise: over the pace, the agreement a very large hall settles at and how much is clapped. */
export const TradeView = memo(function TradeView({ hall }: { hall: Hall }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.applause.trade.${key}`);
  const orderAt = (share: number) => steady((100 * hall.heed_hz) / (hall.spread_pct * hall.rate_hz * share));
  const path = (of: (share: number) => number) =>
    SHARES.map((share) => `${shareX(share).toFixed(1)},${heightOf(of(share)).toFixed(1)}`).join(" ");
  return (
    <>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        role="img"
        aria-label={t("experiments.applause.view_trade")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes
          across={[0.4, 0.6, 0.8, 1].map((share) => ({
            at: shareX(share),
            text: formatNumber(share * hall.rate_hz, 1, locale),
          }))}
          words={{ across: c("pace"), up: c("percent") }}
        />
        <polyline points={path((share) => share)} fill="none" stroke={hue(NOISE_HUE)} strokeWidth={2.4} />
        <polyline points={path(orderAt)} fill="none" stroke={hue(ORDER_HUE)} strokeWidth={2.4} />
        {[HALF, 1].map((share) => {
          const [high, low] = [share, orderAt(share)].sort((a, b) => b - a);
          return [high, low].map((value, k) => {
            const y = heightOf(value);
            // The upper number over its dot, the lower one under it, unless the axis is there.
            const under = k === 1 && y < FRAME.base - 18;
            return (
              <g key={`${share} ${k}`}>
                <circle cx={shareX(share)} cy={y} r={3.5} fill={hue(value === share ? NOISE_HUE : ORDER_HUE)} />
                <text
                  x={shareX(share) + (share === 1 ? 4 : 0)}
                  y={under ? y + 16 : y - 7}
                  fontSize={11}
                  fontWeight={600}
                  textAnchor={share === 1 ? "end" : "middle"}
                  className="fill-current"
                >
                  {formatNumber(100 * value, 0, locale)} %
                </text>
              </g>
            );
          });
        })}
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(ORDER_HUE)}>{c("order")}</Key>
        <Key stroke={hue(NOISE_HUE)}>{c("claps")}</Key>
      </p>
    </>
  );
});

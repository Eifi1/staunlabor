/**
 * The drawings of the fireflies' page: `MeadowView`, `FlashChart`, `JumpView`, `PairView`.
 *
 * Apart from `firefly-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `firefly-sections.tsx` the text below it, and this file the drawings. Every clock, flash and
 * jump drawn is the port's (`simulate/firefly.ts`).
 */

import { memo, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ALL_PCT,
  duel,
  EARLY,
  LATE,
  MEADOW,
  meadow,
  pushed,
  REMEMBERED,
  type FireflyFigures,
  type Run,
  type Swarm,
} from "./simulate/firefly";
import { STAGE, VIEW_FRAME } from "./stage";

/** The meadow in its own units, drawn twice as fine; at night in both appearances. */
const FIELD = { width: 640, height: 340, edge: 20, per: 300, sharp: 2 } as const;
const NIGHT = { ground: "#0c1410", body: "#4d5c3a", light: "#e4ff7a", mark: "#8fb8ff" } as const;
/** How long a flash glows on, in rounds: it falls to a third in a quarter of a second. */
const GLOW = 0.12;
/** Up to this many fireflies each shows its clock as a ring. */
const RINGS_TO = 10;
const RING = 13;

const LINE_HUE = 2;
const FLAT_HUE = 4;

const spotOf = (count: number) => (count > 300 ? 2.2 : count > 30 ? 4 : 6);

/** The first firefly's sight: a dashed circle, cut at the meadow's edge, and a ring around herself. */
function paintSight(ctx: CanvasRenderingContext2D, x: number, y: number, reachPct: number): void {
  ctx.strokeStyle = NIGHT.mark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(x, y, (reachPct / 100) * Math.hypot(...MEADOW) * FIELD.per, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** A firefly's clock: a ring that fills once a round, from the top. */
function paintClock(ctx: CanvasRenderingContext2D, x: number, y: number, clock: number): void {
  const top = -Math.PI / 2;
  ctx.lineWidth = 3;
  ctx.strokeStyle = NIGHT.body;
  ctx.beginPath();
  ctx.arc(x, y, RING, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = NIGHT.mark;
  ctx.beginPath();
  ctx.arc(x, y, RING, top, top + 2 * Math.PI * Math.min(1, clock));
  ctx.stroke();
}

/** The meadow at night: every firefly a dim spot that lights up as she flashes and fades. */
export function MeadowView({ run, swarm }: { run: Run; swarm: Swarm }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const places = useMemo(
    () => meadow(swarm.count).map(([x, y]) => [FIELD.edge + x * FIELD.per, FIELD.edge + y * FIELD.per] as const),
    [swarm.count],
  );
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    ctx.setTransform(FIELD.sharp, 0, 0, FIELD.sharp, 0, 0);
    ctx.fillStyle = NIGHT.ground;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (swarm.reach_pct < ALL_PCT) paintSight(ctx, ...places[0], swarm.reach_pct);
    const size = spotOf(swarm.count);
    places.forEach(([x, y], i) => {
      const light = Math.exp(-(run.time - run.lit[i]) / GLOW);
      if (swarm.count <= RINGS_TO) paintClock(ctx, x, y, run.clocks[i]);
      ctx.fillStyle = NIGHT.body;
      ctx.beginPath();
      ctx.arc(x, y, size * 0.7, 0, 2 * Math.PI);
      ctx.fill();
      if (light < 0.02) return;
      ctx.fillStyle = NIGHT.light;
      ctx.globalAlpha = 0.25 * light;
      ctx.beginPath();
      ctx.arc(x, y, size * 2.2, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = light;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }, [run, swarm, places]);
  return (
    <canvas
      ref={canvas}
      width={FIELD.width * FIELD.sharp}
      height={FIELD.height * FIELD.sharp}
      role="img"
      aria-label={t("experiments.firefly.view_meadow")}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** One entry under a chart: the line as it is drawn, and its name. */
function Key({ children, stroke, dash }: { children: ReactNode; stroke: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg viewBox="0 0 20 6" className="h-1.5 w-5" aria-hidden>
        <line x1={0} y1={3} x2={20} y2={3} stroke={stroke} strokeWidth={2.5} strokeDasharray={dash} />
      </svg>
      {children}
    </span>
  );
}

/** A chart's frame in its own units, its axes, their numbers and names. */
interface Frame {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  base: number;
}

function Axes({
  frame,
  across,
  up,
  words,
}: {
  frame: Frame;
  across: { at: number; text: string }[];
  up: { at: number; text: string }[];
  words: { across: string; up: string };
}) {
  const { left, right, top, base, height } = frame;
  return (
    <g fontSize={10} className="fill-current">
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      {up.map(({ at, text }) => (
        <text key={text} x={left - 4} y={at + 3} textAnchor="end">
          {text}
        </text>
      ))}
      {across.map(({ at, text }) => (
        <text key={text} x={at} y={base + 13} textAnchor="middle">
          {text}
        </text>
      ))}
      <text x={4} y={12}>
        {words.up}
      </text>
      <text x={right} y={height - 5} textAnchor="end">
        {words.across}
      </text>
    </g>
  );
}

const TIME: Frame = { width: 360, height: 164, left: 32, right: 350, top: 24, base: 128 };
/** The chart counts the flashes in tenths of a round, as the paper's figure does. */
const BINS = 10;

/** How many flashed in each tenth of a round, over the last twelve rounds. */
export function FlashChart({ run, count }: { run: Run; count: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.firefly.chart.${key}`);
  const from = Math.max(0, run.time - REMEMBERED);
  const x = (time: number) => TIME.left + ((time - from) / REMEMBERED) * (TIME.right - TIME.left);
  const y = (share: number) => TIME.base - Math.min(1, share) * (TIME.base - TIME.top);
  const bins = new Map<number, number>();
  for (const [time, many] of run.flashes) {
    const bin = Math.floor(time * BINS);
    bins.set(bin, (bins.get(bin) ?? 0) + many);
  }
  const rounds = Array.from({ length: REMEMBERED + 1 }, (_, k) => Math.ceil(from) + k).filter(
    (round) => round % 2 === 0 && round <= from + REMEMBERED,
  );
  return (
    <svg
      viewBox={`0 0 ${TIME.width} ${TIME.height}`}
      role="img"
      aria-label={t("experiments.firefly.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[...bins].map(([bin, many]) => {
        const left = Math.max(TIME.left, x(bin / BINS));
        const wide = x((bin + 1) / BINS) - left - 0.4;
        if (wide <= 0) return null;
        return (
          <rect
            key={bin}
            x={left}
            y={y(many / count)}
            width={wide}
            height={TIME.base - y(many / count)}
            fill={hue(LINE_HUE)}
          />
        );
      })}
      <Axes
        frame={TIME}
        across={rounds.map((round) => ({ at: x(round), text: formatNumber(round, 0, locale) }))}
        up={[0, 0.5, 1].map((share) => ({ at: y(share), text: formatNumber(100 * share, 0, locale) }))}
        words={{ across: c("rounds"), up: c("share") }}
      />
    </svg>
  );
}

const TRICK: Frame = { width: 320, height: 206, left: 34, right: 308, top: 24, base: 170 };
const trickX = (share: number) => TRICK.left + share * (TRICK.right - TRICK.left);
/** The jump chart's possible tops, in rounds: the least that holds every jump is taken. */
const TOPS = [0.1, 0.25, 0.5, 1] as const;
const POINTS = Array.from({ length: 101 }, (_, k) => k / 100);

/** How far a push moves the clock, over how much of the round has passed: this rise's and a straight one's. */
export const JumpView = memo(function JumpView({
  swarm: { push, bend },
  shown: { early, late },
}: {
  swarm: Swarm;
  shown: Pick<FireflyFigures, "early" | "late">;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.firefly.jump.${key}`);
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const jumps = POINTS.map((clock) => pushed(clock, push, bend) - clock);
  const most = Math.max(...jumps);
  const top = TOPS.find((limit) => limit >= most) ?? 1;
  const y = (jump: number) => TRICK.base - (jump / top) * (TRICK.base - TRICK.top);
  const line = (values: number[]) =>
    values.map((jump, k) => `${trickX(POINTS[k]).toFixed(1)},${y(jump).toFixed(1)}`).join(" ");
  return (
    <>
      <svg
        viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
        role="img"
        aria-label={t("experiments.firefly.view_jump")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes
          frame={TRICK}
          across={[0, 0.25, 0.5, 0.75, 1].map((share) => ({ at: trickX(share), text: n(100 * share) }))}
          up={[0, top / 2, top].map((jump) => ({ at: y(jump), text: n(100 * jump, top === 0.25 && jump ? 1 : 0) }))}
          words={{ across: c("clock"), up: c("jump") }}
        />
        <polyline
          points={line(POINTS.map((clock) => pushed(clock, push, 0) - clock))}
          fill="none"
          stroke={hue(FLAT_HUE)}
          strokeWidth={1.8}
          strokeDasharray="5 4"
        />
        <polyline points={line(jumps)} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.6} strokeLinejoin="round" />
        {[
          { clock: EARLY, jump: early },
          { clock: LATE, jump: late },
        ].map(({ clock, jump }) => {
          // Off the curve: right under it while it climbs, over it where the push ends in a flash, and to the
          // left over it where there is no room above the axis.
          const low = jump < top / 10;
          const over = low || clock + jump >= 1;
          return (
            <g key={clock}>
              <circle cx={trickX(clock)} cy={y(jump)} r={4} fill={hue(LINE_HUE)} stroke="currentColor" />
              <text
                x={trickX(clock) + (low ? -8 : 8)}
                y={y(jump) + (over ? -5 : 13)}
                fontSize={11}
                fontWeight={600}
                textAnchor={low ? "end" : "start"}
                className="fill-current"
              >
                {n(100 * jump)} %
              </text>
            </g>
          );
        })}
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(LINE_HUE)}>{c("yours")}</Key>
        <Key stroke={hue(FLAT_HUE)} dash="5 4">
          {c("straight")}
        </Key>
      </p>
    </>
  );
});

/** How many rounds of two fireflies the second chart shows, and how far from the standoff its lines start. */
const PAIR_ROUNDS = 8;
const PAIR_STARTS = [-0.3, -0.1, -0.02, 0.02, 0.1, 0.3] as const;

/** Two fireflies: the second's clock at each flash of the first, from starts on both sides of the standoff. */
export const PairView = memo(function PairView({ swarm, standoff }: { swarm: Swarm; standoff: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.firefly.pair.${key}`);
  const n = (value: number) => formatNumber(value, 0, locale);
  const x = (round: number) => trickX(round / PAIR_ROUNDS);
  const y = (clock: number) => TRICK.base - clock * (TRICK.base - TRICK.top);
  const starts = PAIR_STARTS.map((apart) => standoff + apart).filter((clock) => clock > 0 && clock < 1);
  return (
    <>
      <svg
        viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
        role="img"
        aria-label={t("experiments.firefly.view_pair")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
        data-no-dock
      >
        <Axes
          frame={TRICK}
          across={[0, 2, 4, 6, 8].map((round) => ({ at: x(round), text: n(round) }))}
          up={[0, 0.5, 1].map((clock) => ({ at: y(clock), text: n(100 * clock) }))}
          words={{ across: c("rounds"), up: c("clock") }}
        />
        <line
          x1={TRICK.left}
          y1={y(standoff)}
          x2={TRICK.right}
          y2={y(standoff)}
          stroke={hue(FLAT_HUE)}
          strokeWidth={1.8}
          strokeDasharray="5 4"
        />
        {starts.map((start) => {
          const clocks = duel(start, swarm, PAIR_ROUNDS);
          const last = clocks[clocks.length - 1];
          return (
            <g key={start}>
              <polyline
                points={clocks.map((clock, k) => `${x(k).toFixed(1)},${y(clock).toFixed(1)}`).join(" ")}
                fill="none"
                stroke={hue(LINE_HUE)}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
              {(last === 0 || last === 1) && (
                <circle cx={x(clocks.length - 1)} cy={y(last)} r={4} fill={hue(LINE_HUE)} stroke="currentColor" />
              )}
            </g>
          );
        })}
      </svg>
      <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        <Key stroke={hue(LINE_HUE)}>{c("second")}</Key>
        <Key stroke={hue(FLAT_HUE)} dash="5 4">
          {c("standoff")}
        </Key>
      </p>
    </>
  );
});

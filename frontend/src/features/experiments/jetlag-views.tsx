/**
 * The drawings of the page on jet lag: `SceneView`, `LagChart`, `CatchingView`, `ZonesView`.
 *
 * Apart from `jetlag-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `jetlag-sections.tsx` the text below it. Every hour drawn is the port's (`simulate/jetlag.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { catchingH, DAY_H, daysNeeded, figures, offH, ZONES, type Clock } from "./simulate/jetlag";
import { STAGE, VIEW_FRAME } from "./stage";

/** How many days after landing are shown. */
export const LAST_DAY = 21;
const EAST_HUE = 0;
const WEST_HUE = 1;
const NOON = 12;

/** What the inner clock shows at the place's noon, when it is `off` hours behind its habit. */
function innerTime(off: number): string {
  const day = DAY_H * 60;
  const minutes = ((Math.round((NOON - off) * 60) % day) + day) % day;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/** The scene: two heads that look the way they flew, each with the 24-hour dial of its inner clock. */
const SCENE = { width: 480, height: 264, y: 132, east: 120, west: 360, head: 84, dial: 66, hand: 44, digits: 54 };
const DIGITS = [12, 18, 24, 6] as const;

/** A place on the dial: noon at the top, the hours clockwise. */
function onDial(x: number, hour: number, radius: number) {
  const turn = ((hour - NOON) / DAY_H) * 2 * Math.PI;
  return { x: x + radius * Math.sin(turn), y: SCENE.y - radius * Math.cos(turn) };
}

function Head({ x, facing, off, title, hue }: { x: number; facing: 1 | -1; off: number; title: string; hue: string }) {
  const { t } = useTranslation();
  const { y, head, dial } = SCENE;
  const inner = onDial(x, NOON - off, SCENE.hand);
  const nose = `M${x + facing * (head - 6)},${y - 16} L${x + facing * (head + 14)},${y + 8} L${x + facing * (head - 6)},${y + 18} Z`;
  return (
    <g>
      <g fill="currentColor" opacity={0.2}>
        <circle cx={x} cy={y} r={head} />
        <path d={nose} />
        <rect x={x - 30} y={y + head - 14} width={60} height={26} />
      </g>
      <circle cx={x} cy={y} r={dial} fill="var(--bg-surface-2)" />
      {/* The place's night, 18 to 6 o'clock. */}
      <path d={`M${x + dial},${y} A${dial},${dial} 0 0 1 ${x - dial},${y} Z`} fill="currentColor" fillOpacity={0.15} />
      <circle cx={x} cy={y} r={dial} fill="none" stroke="currentColor" />
      <line x1={x} y1={y} x2={x} y2={y - SCENE.hand} stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />
      <line x1={x} y1={y} x2={inner.x} y2={inner.y} stroke={hue} strokeWidth={5} strokeLinecap="round" />
      <circle cx={x} cy={y} r={5} fill={hue} />
      <g className="fill-current" textAnchor="middle">
        {DIGITS.map((hour) => {
          const at = onDial(x, hour, SCENE.digits);
          return (
            <text key={hour} x={at.x} y={at.y + 4} fontSize={12}>
              {hour}
            </text>
          );
        })}
        <text x={x} y={24} fontSize={15} fontWeight={600}>
          {title}
        </text>
        <text x={x} y={250} fontSize={15}>
          {t("experiments.jetlag.scene.inner", { time: innerTime(off) })}
        </text>
      </g>
    </g>
  );
}

/** Both flights over the same time zones: what each traveller's inner clock shows when it is noon at the place. */
export function SceneView({ clock, day }: { clock: Clock; day: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const zones = String(clock.zones);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.jetlag.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Head
        x={SCENE.east}
        facing={1}
        off={offH(clock, clock.zones, day)}
        title={t("experiments.jetlag.scene.east", { zones })}
        hue={hue(EAST_HUE)}
      />
      <Head
        x={SCENE.west}
        facing={-1}
        off={offH(clock, -clock.zones, day)}
        title={t("experiments.jetlag.scene.west", { zones })}
        hue={hue(WEST_HUE)}
      />
      <text x={SCENE.width / 2} y={24} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.jetlag.scene.day", { day: formatNumber(day, 0, locale) })}
      </text>
    </svg>
  );
}

const PLOT = { width: 340, height: 220, left: 34, right: 328, top: 40, base: 184 };
const acrossX = (share: number) => PLOT.left + share * (PLOT.right - PLOT.left);
const upY = (share: number) => PLOT.base - share * (PLOT.base - PLOT.top);
const path = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The two axes' lines, their names and, along the top, which line is which flight. */
function PlotFrame({ up, along }: { up: string; along: string }) {
  return (
    <>
      <path
        d={`M${PLOT.left},${PLOT.top} V${PLOT.base} H${PLOT.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g fontSize={10} className="fill-current">
        <text x={6} y={14}>
          {up}
        </text>
        <text x={PLOT.right} y={PLOT.height - 8} textAnchor="end">
          {along}
        </text>
      </g>
    </>
  );
}

function FlightKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const row = (x: number, colour: string, dashes: string | undefined, name: string) => (
    <g>
      <line x1={x} y1={26} x2={x + 20} y2={26} stroke={colour} strokeWidth={2} strokeDasharray={dashes} />
      <text x={x + 25} y={29.5} fontSize={10} className="fill-current">
        {name}
      </text>
    </g>
  );
  return (
    <>
      {row(40, hue(EAST_HUE), undefined, t("experiments.jetlag.chart.east"))}
      {row(180, hue(WEST_HUE), "5 3", t("experiments.jetlag.chart.west"))}
    </>
  );
}

const SAMPLES = 84;

/** How many hours each clock is off, day by day; a clock that goes the long way ends a whole day off. */
export function LagChart({ clock, day }: { clock: Clock; day: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { period_h, pull_h, zones } = clock;
  const drawn = useMemo(() => {
    const flight = { period_h, pull_h, zones };
    const { east_long, west_long } = figures(flight);
    const low = west_long ? -DAY_H : -NOON;
    const high = east_long ? DAY_H : NOON;
    const y = (off: number) => upY((off - low) / (high - low));
    const line = (way: number) =>
      path(
        Array.from({ length: SAMPLES + 1 }, (_, i) => [
          acrossX(i / SAMPLES),
          y(offH(flight, way, (i / SAMPLES) * LAST_DAY)),
        ]),
      );
    const ticks = Array.from({ length: (high - low) / 6 + 1 }, (_, i) => low + 6 * i);
    return { y, east: line(zones), west: line(-zones), ticks, home: ticks.filter((off) => off % DAY_H === 0) };
  }, [period_h, pull_h, zones]);
  const now = acrossX(day / LAST_DAY);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.jetlag.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PlotFrame up={t("experiments.jetlag.chart.off")} along={t("experiments.jetlag.chart.days")} />
      <FlightKey />
      {drawn.home.map((off) => (
        <line
          key={off}
          x1={PLOT.left}
          y1={drawn.y(off)}
          x2={PLOT.right}
          y2={drawn.y(off)}
          stroke="currentColor"
          strokeOpacity={0.7}
        />
      ))}
      <line x1={now} y1={PLOT.top} x2={now} y2={PLOT.base} stroke="currentColor" strokeOpacity={0.5} />
      <polyline points={drawn.east} fill="none" stroke={hue(EAST_HUE)} strokeWidth={2} />
      <polyline points={drawn.west} fill="none" stroke={hue(WEST_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      <circle cx={now} cy={drawn.y(offH(clock, zones, day))} r={4.5} fill={hue(EAST_HUE)} />
      <circle cx={now} cy={drawn.y(offH(clock, -zones, day))} r={4.5} fill={hue(WEST_HUE)} />
      <g fontSize={10} className="fill-current">
        {drawn.ticks.map((off) => (
          <text key={off} x={PLOT.left - 5} y={drawn.y(off) + 3.5} textAnchor="end">
            {off < 0 ? `−${-off}` : off}
          </text>
        ))}
        {[0, 7, 14, 21].map((n) => (
          <text key={n} x={acrossX(n / LAST_DAY)} y={PLOT.base + 14} textAnchor="middle">
            {n}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The trick's first drawing reaches so many hours a day up and down. */
const REACH = 2;

/** How fast the clock is put forward or back, for every number of hours it may be off. */
export function CatchingView({ clock }: { clock: Clock }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (off: number) => acrossX((off + NOON) / DAY_H);
  const y = (rate: number) => upY((rate + REACH) / (2 * REACH));
  const turn = figures(clock).turn_h;
  const line = path(
    Array.from({ length: 97 }, (_, i) => i / 4 - NOON).map((off) => [x(off), y(catchingH(clock, off))]),
  );
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.jetlag.view_catching")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PlotFrame up={t("experiments.jetlag.catching.up")} along={t("experiments.jetlag.catching.along")} />
      <line x1={PLOT.left} y1={y(0)} x2={PLOT.right} y2={y(0)} stroke="currentColor" />
      <polyline points={line} fill="none" stroke={hue(2)} strokeWidth={2} />
      <circle cx={x(0)} cy={y(0)} r={4.5} fill={hue(2)} />
      <circle cx={x(turn)} cy={y(0)} r={4.5} fill="var(--bg-surface-2)" stroke={hue(2)} strokeWidth={2} />
      <g fontSize={10} className="fill-current">
        <text x={x(-6)} y={y(0) - 7} textAnchor="middle">
          {t("experiments.jetlag.catching.back")}
        </text>
        <text x={x(4.4)} y={y(0.73) - 7} textAnchor="middle">
          {t("experiments.jetlag.catching.forward")}
        </text>
        <text x={x(turn) - 6} y={y(0) + 15} textAnchor="end">
          {t("experiments.jetlag.catching.turn")}
        </text>
        {[-2, -1, 0, 1, 2].map((rate) => (
          <text key={rate} x={PLOT.left - 5} y={y(rate) + 3.5} textAnchor="end">
            {rate < 0 ? `−${-rate}` : rate}
          </text>
        ))}
        {[-12, -6, 0, 6, 12].map((off) => (
          <text key={off} x={x(off)} y={PLOT.base + 14} textAnchor="middle">
            {off < 0 ? `−${-off}` : off}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The days on the second drawing's upright axis. */
const MOST_DAYS = 20;

/** The days a clock needs after flights over one to twelve time zones, east and west. */
export function ZonesView({ clock }: { clock: Clock }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (zones: number) => acrossX(zones / ZONES[1]);
  const y = (days: number) => upY(days / MOST_DAYS);
  const flights = Array.from({ length: ZONES[1] + 1 }, (_, zones) => zones);
  const dots = (way: 1 | -1) =>
    flights.map((zones) => [x(zones), y(Math.min(MOST_DAYS, daysNeeded(clock, way * zones) ?? MOST_DAYS))] as const);
  const east = dots(1);
  const west = dots(-1);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.jetlag.view_zones")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PlotFrame up={t("experiments.jetlag.zones.up")} along={t("experiments.jetlag.zones.along")} />
      <FlightKey />
      <polyline points={path(east)} fill="none" stroke={hue(EAST_HUE)} strokeWidth={1.5} />
      <polyline points={path(west)} fill="none" stroke={hue(WEST_HUE)} strokeWidth={1.5} strokeDasharray="5 3" />
      {east.map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r={3.5} fill={hue(EAST_HUE)} />
      ))}
      {west.map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r={3.5} fill={hue(WEST_HUE)} />
      ))}
      <g fontSize={10} className="fill-current">
        {[0, 5, 10, 15, 20].map((days) => (
          <text key={days} x={PLOT.left - 5} y={y(days) + 3.5} textAnchor="end">
            {days}
          </text>
        ))}
        {[0, 3, 6, 9, 12].map((zones) => (
          <text key={zones} x={x(zones)} y={PLOT.base + 14} textAnchor="middle">
            {zones}
          </text>
        ))}
      </g>
    </svg>
  );
}

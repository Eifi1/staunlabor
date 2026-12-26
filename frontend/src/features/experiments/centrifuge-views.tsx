/**
 * The drawings of the page `centrifuge`: `SpinView`, the rotor from the side with its tubes swung out and, below, the tube from the
 * rack beside the one from the rotor; `ClearChart`, how much plasma is clear over the time; `HalfChart`, how long half of it takes
 * over the pull. The page (`centrifuge-page.tsx`) holds the state and the play, `centrifuge-sections.tsx` the text. The layers and
 * the tubes' slant are the port's (`simulate/centrifuge.ts`); the thin pale layer between plasma and cells is only drawn.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { clearPct, edgeMm, figures, paceMmS, shareAt, TUBE_MM, type Setup } from "./simulate/centrifuge";
import { STAGE, VIEW_FRAME } from "./stage";

const SPUN_HUE = 5;
const RACK_HUE = 0;
const PLASMA = "#e6c96a";
const CELLS = "#a5121f";
const PALE = "#fbf3dc";

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;

/** What is drawn: the setting, the seconds since the mixing, and how far a lone clump would have sunk in either tube, mm. */
export interface Scene {
  setup: Setup;
  t: number;
  spun: number;
  rack: number;
}

/** A time in the unit it is read best in: seconds up to a minute and a half, minutes, hours, and days from two on. */
export function timeParts(seconds: number): { value: number; digits: number; unit: "s" | "min" | "h" | "days" } {
  const [value, unit] =
    seconds < 1.5 * MINUTE
      ? ([seconds, "s"] as const)
      : seconds < 1.5 * HOUR
        ? ([seconds / MINUTE, "min"] as const)
        : seconds < 2 * DAY
          ? ([seconds / HOUR, "h"] as const)
          : ([seconds / DAY, "days"] as const);
  return { value, unit, digits: value === 0 || value >= 9.95 ? 0 : 1 };
}

/** The same as words, "1.5 min". */
export function useTime(): (seconds: number) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  return (seconds) => {
    const { value, unit, digits } = timeParts(seconds);
    return `${formatNumber(value, digits, locale)}\u00a0${t(`experiments.centrifuge.units.${unit}`)}`;
  };
}

/** A share in per cent as the page writes it: a digit after the point below ten. */
export const percent = (value: number, locale: string) => formatNumber(value, value < 9.95 ? 1 : 0, locale);

const SLICES = 30;
/** From this share of clear plasma on the pale line is drawn, %: earlier the plasma is hardly thicker than the line. */
const PALE_FROM = 5;

/** The blood in a tube, its bottom's middle at the origin and its length upwards: the plasma, and the cells the denser the redder. */
function Blood({ path, haematocrit, width, mm }: { path: number; haematocrit: number; width: number; mm: number }) {
  const edge = edgeMm(path, haematocrit);
  const thick = edge / SLICES;
  return (
    <g>
      <rect x={-width / 2} y={-TUBE_MM * mm} width={width} height={TUBE_MM * mm} fill={PLASMA} />
      {Array.from({ length: SLICES }, (_, i) => (
        <rect
          key={i}
          x={-width / 2}
          y={-(i + 1) * thick * mm}
          width={width}
          height={thick * mm + (i > 0 ? 0.3 : 0)}
          fill={CELLS}
          fillOpacity={0.3 + 0.7 * shareAt((i + 0.5) * thick, path, haematocrit)}
        />
      ))}
      {clearPct(path, haematocrit) >= PALE_FROM && (
        <rect x={-width / 2} y={-edge * mm - 1} width={width} height={1.4} fill={PALE} />
      )}
      <rect
        x={-width / 2}
        y={-TUBE_MM * mm - 6}
        width={width}
        height={TUBE_MM * mm + 6}
        rx={3}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      />
    </g>
  );
}

/** The rotor: the axle's middle, the hinges' height and distance from it, and a tube there, hinge to bottom. */
const ROTOR = { x: 180, hinge: 52, arm: 50, tube: 62, width: 13, mm: 0.62 };
/** The two tubes side by side: their middles, their bottom and their size. */
const PAIR = { rack: 75, spun: 285, bottom: 264, width: 32, mm: 1.25 };

function Rotor({ scene }: { scene: Scene }) {
  const { setup, spun } = scene;
  const { x, hinge, arm, tube } = ROTOR;
  const { tilt_deg } = figures(setup);
  return (
    <g>
      <path
        d={`M ${x - 28} 128 L ${x - 22} 108 L ${x + 22} 108 L ${x + 28} 128 Z`}
        fill="currentColor"
        fillOpacity={0.35}
      />
      <line x1={x} y1={hinge} x2={x} y2={108} stroke="currentColor" strokeWidth={5} />
      <line x1={x - arm} y1={hinge} x2={x + arm} y2={hinge} stroke="currentColor" strokeWidth={4} />
      {setup.rpm > 0 && (
        <g fill="none" stroke="currentColor" strokeWidth={1.8}>
          <path d={`M ${x - 14} 36 A 16 5 0 1 0 ${x + 14} 36`} />
          <path d={`M ${x + 12.5} 41.5 L ${x + 14} 36 L ${x + 19.5} 38.5`} />
        </g>
      )}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${x + side * arm} ${hinge}) rotate(${(-side * tilt_deg).toFixed(2)})`}>
          <g transform={`translate(0 ${tube})`}>
            <Blood path={spun} haematocrit={setup.haematocrit_pct} width={ROTOR.width} mm={ROTOR.mm} />
          </g>
          <circle r={3.5} fill="currentColor" />
        </g>
      ))}
    </g>
  );
}

/** The rotor above; below, side by side, the tube from the rack and the one from the rotor, and the clock between them. */
export function SpinView({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useTime();
  const { setup } = scene;
  const v = (key: string, values?: Record<string, string>) => t(`experiments.centrifuge.scene.${key}`, values);
  const { rcf } = figures(setup);
  const tubes = [
    { key: "rack", x: PAIR.rack, path: scene.rack },
    { key: "spun", x: PAIR.spun, path: scene.spun },
  ];
  return (
    <svg
      viewBox="0 0 360 296"
      role="img"
      aria-label={t("experiments.centrifuge.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Rotor scene={scene} />
      {tubes.map(({ key, x, path }) => (
        <g key={key}>
          <g transform={`translate(${x} ${PAIR.bottom})`}>
            <Blood path={path} haematocrit={setup.haematocrit_pct} width={PAIR.width} mm={PAIR.mm} />
          </g>
          <text
            x={x}
            y={PAIR.bottom - TUBE_MM * PAIR.mm - 13}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {v("clear", { p: percent(clearPct(path, setup.haematocrit_pct), locale) })}
          </text>
          <text x={x} y={PAIR.bottom + 19} fontSize={12} textAnchor="middle" className="fill-current">
            {v(key)}
          </text>
        </g>
      ))}
      <g textAnchor="middle" className="fill-current">
        <text x={ROTOR.x} y={18} fontSize={12}>
          {v("speed", { rpm: formatNumber(setup.rpm, 0, locale), rcf: formatNumber(rcf, rcf < 10 ? 1 : 0, locale) })}
        </text>
        <text x={ROTOR.x} y={208} fontSize={18} fontWeight={600}>
          {time(scene.t)}
        </text>
        <text x={ROTOR.x} y={226} fontSize={11}>
          {v("since")}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' frame. */
const CHART = { width: 320, height: 206, left: 48, right: 306, top: 46, base: 166 };

interface Mark {
  at: number;
  text: string;
}

function ChartFrame({
  label,
  title,
  axis,
  rows,
  ticks,
  lines,
  children,
}: {
  label: string;
  title: string;
  axis: string;
  rows: Mark[];
  ticks: Mark[];
  lines: { color: string; text: string }[];
  children: ReactNode;
}) {
  const { left, right, base, width, height } = CHART;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10.5} className="fill-current">
        <text x={6} y={15}>
          {title}
        </text>
        {lines.map(({ color, text }, i) => (
          <g key={text}>
            <line x1={left + i * 132} y1={28} x2={left + 16 + i * 132} y2={28} stroke={color} strokeWidth={2.5} />
            <text x={left + 21 + i * 132} y={31.5}>
              {text}
            </text>
          </g>
        ))}
        {rows.map(({ at, text }) => (
          <g key={text}>
            <line x1={left} y1={at} x2={right} y2={at} stroke="currentColor" strokeOpacity={at === base ? 1 : 0.2} />
            <text x={left - 5} y={at + 3.5} textAnchor="end">
              {text}
            </text>
          </g>
        ))}
        {ticks.map(({ at, text }) => (
          <g key={text}>
            <line x1={at} y1={base} x2={at} y2={base + 4} stroke="currentColor" />
            <text x={at} y={base + 15} textAnchor="middle">
              {text}
            </text>
          </g>
        ))}
        <text x={right} y={height - 7} textAnchor="end">
          {axis}
        </text>
      </g>
      {children}
    </svg>
  );
}

/** A place on a logarithmic axis between two ends. */
const onLog = (value: number, low: number, high: number, from: number, to: number) =>
  from + (Math.log(value / low) / Math.log(high / low)) * (to - from);

const TIMES = { low: 10, high: 60 * DAY };
const timeX = (seconds: number) => onLog(seconds, TIMES.low, TIMES.high, CHART.left, CHART.right);
const clearY = (pct: number) => CHART.base - (pct / 100) * (CHART.base - CHART.top);
const points = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const STEPS = 160;

/** The share of the plasma that is clear over the time since the mixing, for a lone clump's `pace`. */
const clearCurve = (pace: number, haematocrit: number) =>
  points(
    Array.from({ length: STEPS + 1 }, (_, i): [number, number] => {
      const seconds = TIMES.low * (TIMES.high / TIMES.low) ** (i / STEPS);
      return [timeX(seconds), clearY(clearPct(pace * seconds, haematocrit))];
    }),
  );

/** The clear plasma over the time, at the rotor's present speed and in the rack; the dots are the two tubes now. */
export function ClearChart({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { setup } = scene;
  const { rpm, radius_cm, haematocrit_pct, cells } = setup;
  const curves = useMemo(() => {
    const { pull } = figures({ rpm, radius_cm, haematocrit_pct, cells });
    return [
      { key: "rack", curve: clearCurve(paceMmS(cells, 1), haematocrit_pct) },
      { key: "spun", curve: clearCurve(paceMmS(cells, pull), haematocrit_pct) },
    ];
  }, [rpm, radius_cm, haematocrit_pct, cells]);
  const c = (key: string) => t(`experiments.centrifuge.chart.${key}`);
  const color = (key: string) => hue(key === "spun" ? SPUN_HUE : RACK_HUE);
  const u = (key: string) => t(`experiments.centrifuge.units.${key}`);
  const now = [
    { key: "rack", path: scene.rack },
    { key: "spun", path: scene.spun },
  ];
  return (
    <ChartFrame
      label={t("experiments.centrifuge.view_clear")}
      title={c("clear")}
      axis={c("time")}
      rows={[0, 25, 50, 75, 100].map((pct) => ({ at: clearY(pct), text: formatNumber(pct, 0, locale) }))}
      ticks={[
        { at: timeX(MINUTE), text: `1\u00a0${u("min")}` },
        { at: timeX(HOUR), text: `1\u00a0${u("h")}` },
        { at: timeX(DAY), text: `1\u00a0${u("day")}` },
        { at: timeX(30 * DAY), text: `30\u00a0${u("days")}` },
      ]}
      lines={["spun", "rack"].map((key) => ({ color: color(key), text: c(key) }))}
    >
      {curves.map(({ key, curve }) => (
        <polyline
          key={key}
          points={curve}
          fill="none"
          stroke={color(key)}
          strokeWidth={2.2}
          strokeDasharray={key === "rack" ? "5 3" : undefined}
        />
      ))}
      {scene.t >= TIMES.low &&
        now.map(({ key, path }) => (
          <circle
            key={key}
            cx={timeX(scene.t)}
            cy={clearY(clearPct(path, haematocrit_pct))}
            r={4.5}
            fill={color(key)}
          />
        ))}
    </ChartFrame>
  );
}

const PULLS = { low: 1, high: 5000 };
const HALVES = { low: 10, high: 30 * DAY };
const pullX = (pull: number) => onLog(pull, PULLS.low, PULLS.high, CHART.left, CHART.right);
const halfY = (seconds: number) => onLog(seconds, HALVES.low, HALVES.high, CHART.base, CHART.top);

/** How long half of the plasma takes at every pull, for `setup`'s clumps and for lone cells; the dots are the rack and the start. */
export function HalfChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useTime();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.centrifuge.half.${key}`);
  const u = (key: string) => t(`experiments.centrifuge.units.${key}`);
  const clumps = figures(setup);
  const lone = figures({ ...setup, cells: 1 });
  const lines = [
    { key: "lone", color: hue(RACK_HUE), rack: lone.rack_half_s },
    { key: "clumps", color: hue(SPUN_HUE), rack: clumps.rack_half_s },
  ];
  const dots = [
    { pull: 1, seconds: clumps.rack_half_s, dx: 4, dy: 23, anchor: "start" as const },
    { pull: clumps.pull, seconds: clumps.half_s, dx: -7, dy: 14, anchor: "end" as const },
  ];
  return (
    <ChartFrame
      label={t("experiments.centrifuge.view_half")}
      title={c("title")}
      axis={c("axis")}
      rows={[
        { at: halfY(MINUTE), text: `1\u00a0${u("min")}` },
        { at: halfY(HOUR), text: `1\u00a0${u("h")}` },
        { at: halfY(DAY), text: `1\u00a0${u("day")}` },
      ]}
      ticks={[1, 10, 100, 1000].map((pull) => ({ at: pullX(pull), text: formatNumber(pull, 0, locale) }))}
      lines={lines.map(({ key, color }) => ({ color, text: c(key) }))}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {lines.map(({ key, color, rack }) => (
        <line
          key={key}
          x1={pullX(PULLS.low)}
          y1={halfY(rack)}
          x2={pullX(PULLS.high)}
          y2={halfY(rack / PULLS.high)}
          stroke={color}
          strokeWidth={2.2}
          strokeDasharray={key === "lone" ? "5 3" : undefined}
        />
      ))}
      {dots.map(({ pull, seconds, dx, dy, anchor }) => (
        <g key={pull}>
          <circle cx={pullX(pull)} cy={halfY(seconds)} r={4.5} fill={hue(SPUN_HUE)} />
          <text
            x={pullX(pull) + dx}
            y={halfY(seconds) + dy}
            fontSize={11}
            fontWeight={600}
            textAnchor={anchor}
            className="fill-current"
          >
            {time(seconds)}
          </text>
        </g>
      ))}
    </ChartFrame>
  );
}

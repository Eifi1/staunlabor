/**
 * The drawings of the page of the push deep down: `FlightView`, `WaitChart`, `EnergyChart`.
 *
 * Apart from `oberth-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `oberth-sections.tsx` the text below it. Every number drawn is the port's (`simulate/oberth.ts`); the planet and
 * the paths are to one scale, chosen so that the whole flight fits, the probes far too large.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, figures, MOST_WAIT_MIN, PLANETS, type Account, type Setup } from "./simulate/oberth";
import { STAGE, VIEW_FRAME } from "./stage";

/** The probe fired at the closest point, the later one, and the gas wear these hues. */
export const DEEP_HUE = 0;
export const LATE_HUE = 1;
const GAS_HUE = 3;

/** The flight is shown from so long before the closest moment to so long after the later burn, s. */
const BEFORE_S = 2700;
const AFTER_S = 3600;
export const spanS = (setup: Setup): readonly [number, number] => [-BEFORE_S, 60 * setup.wait_min + AFTER_S];

const SCENE = { width: 360, height: 230, pad: 14 };
const PLANET_FILL = { earth: "#3f83bf", jupiter: "#c4946a" } as const;
/** Points of a path; close together near the planet, where it bends. */
const STEPS = 160;
/** The picture is turned so that the way out runs to the right. */
const TURN = (130 * Math.PI) / 180;

type Point = readonly [number, number];

/** Where the probe is in the picture, before scaling, km: right and down. */
function placed(setup: Setup, t: number): Point {
  const m = at(setup, t);
  const [c, s] = [Math.cos(TURN), Math.sin(TURN)];
  return [m.x_km * c + m.y_km * s, m.y_km * c - m.x_km * s];
}

interface Track {
  times: number[];
  points: Point[];
}

/** A path from one moment to another, its moments even in their cube roots. */
function track(setup: Setup, from: number, to: number): Track {
  const [low, high] = [Math.cbrt(from), Math.cbrt(to)];
  const times = Array.from({ length: STEPS + 1 }, (_, i) => (low + ((high - low) * i) / STEPS) ** 3);
  return { times, points: times.map((time) => placed(setup, time)) };
}

/** Both flights and the scale at which planet and paths fit the picture. */
function layout(setup: Setup) {
  const [from, to] = spanS(setup);
  const first = { ...setup, wait_min: 0 };
  const deep = track(first, from, to);
  const late = track(setup, from, to);
  const radius = PLANETS[setup.planet][1];
  const all: Point[] = [...deep.points, ...late.points, [-radius, -radius], [radius, radius]];
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [left, right, top, foot] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const { width, height, pad } = SCENE;
  const scale = Math.min((width - 2 * pad) / (right - left), (height - 2 * pad) / (foot - top));
  const spot = ([x, y]: Point): Point => [
    width / 2 + (x - (left + right) / 2) * scale,
    height / 2 + (y - (top + foot) / 2) * scale,
  ];
  return { first, deep, late, spot, radius: radius * scale };
}

/** The way flown up to a moment, as a line's points. */
function flown(path: Track, setup: Setup, t: number, spot: (p: Point) => Point): string {
  const points = path.points.filter((_, i) => path.times[i] < t);
  return [...points, placed(setup, t)]
    .map((p) =>
      spot(p)
        .map((v) => v.toFixed(1))
        .join(","),
    )
    .join(" ");
}

/** The planet and the two probes on their way, each with a ring where it fired. */
export function FlightView({ setup, t: moment }: { setup: Setup; t: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { first, deep, late, spot, radius } = useMemo(() => layout(setup), [setup]);
  const [cx, cy] = spot([0, 0]);
  const probes = [
    { key: "late", flight: setup, path: late, fired: 60 * setup.wait_min, colour: hue(LATE_HUE), r: 7 },
    { key: "deep", flight: first, path: deep, fired: 0, colour: hue(DEEP_HUE), r: 5 },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.oberth.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={cx} cy={cy} r={radius} fill={PLANET_FILL[setup.planet]} fillOpacity={0.55} stroke="currentColor" />
      {probes.map(({ key, flight, path, fired, colour, r }) => {
        const [x, y] = spot(placed(flight, moment));
        const [bx, by] = spot(placed(flight, fired));
        return (
          <g key={key} data-testid={`probe-${key}`}>
            <polyline
              points={flown(path, flight, moment, spot)}
              fill="none"
              stroke={colour}
              strokeWidth={key === "late" ? 4 : 2}
              strokeLinejoin="round"
            />
            {moment >= fired && (
              <circle
                data-testid={`burn-${key}`}
                cx={bx}
                cy={by}
                r={r + 2}
                fill="none"
                stroke={colour}
                strokeWidth={2}
              />
            )}
            <circle cx={x} cy={y} r={r} fill={colour} stroke="currentColor" strokeWidth={1.5} />
          </g>
        );
      })}
    </svg>
  );
}

const CHART = { width: 340, height: 226, left: 34, right: 328, top: 28, base: 184 };
/** Labels closer than this lie on each other: the later probe's stays out, its number stands in the text. */
const APART = 15;
const WAIT_STEP = 5;

/** A round step for an axis that ends there: about five lines. */
const stepFor = (end: number) => [0.5, 1, 2, 5].find((step) => end / step <= 6.5) ?? 5;

/** The speed left far away over how long one waits with the push, against the push alone. */
export function WaitChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { planet, push_km_s } = setup;
  const speeds = useMemo(
    () =>
      Array.from({ length: MOST_WAIT_MIN / WAIT_STEP + 1 }, (_, i) => {
        const wait_min = i * WAIT_STEP;
        return [wait_min, figures({ planet, push_km_s, wait_min }).late.far_km_s] as const;
      }),
    [planet, push_km_s],
  );
  const { left, right, top, base } = CHART;
  const most = 1.12 * speeds[0][1];
  const step = stepFor(most);
  const x = (wait: number) => left + (wait / MOST_WAIT_MIN) * (right - left);
  const y = (speed: number) => base - (speed / most) * (base - top);
  const shown = figures(setup);
  const late = { x: x(setup.wait_min), y: y(shown.late.far_km_s) };
  const deepY = y(shown.deep.far_km_s);
  const c = (key: string, o?: Record<string, string>) => t(`experiments.oberth.chart.${key}`, o);
  const one = (value: number) => formatNumber(value, 1, locale);
  const lines = Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.oberth.view_wait")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11.5} className="fill-current">
        {lines.map((speed) => (
          <g key={speed}>
            <line x1={left} y1={y(speed)} x2={right} y2={y(speed)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 9} y={y(speed) + 4} textAnchor="end">
              {formatNumber(speed, step < 1 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
        {[0, 60, 120, 180, 240].map((wait) => (
          <g key={wait}>
            <line x1={x(wait)} y1={base} x2={x(wait)} y2={base + 4} stroke="currentColor" />
            <text x={x(wait)} y={base + 17} textAnchor={wait === MOST_WAIT_MIN ? "end" : "middle"}>
              {formatNumber(wait, 0, locale)}
            </text>
          </g>
        ))}
        <text x={6} y={15}>
          {c("axis_speed")}
        </text>
        <text x={right} y={CHART.height - 7} textAnchor="end">
          {c("axis_wait")}
        </text>
        <text x={right - 2} y={y(push_km_s) - 6} textAnchor="end">
          {c("alone", { speed: one(push_km_s) })}
        </text>
      </g>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line
        x1={left}
        y1={y(push_km_s)}
        x2={right}
        y2={y(push_km_s)}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <polyline
        points={speeds.map(([wait, speed]) => `${x(wait).toFixed(1)},${y(speed).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LATE_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={late.x} cy={late.y} r={6} fill={hue(LATE_HUE)} stroke="currentColor" />
      <circle cx={left} cy={deepY} r={5} fill={hue(DEEP_HUE)} stroke="currentColor" />
      <g fontSize={13} fontWeight={600} className="fill-current">
        <text x={left + 9} y={deepY - 5}>
          {one(shown.deep.far_km_s)}
        </text>
        {(setup.wait_min >= 60 || late.y - deepY >= APART) && (
          <text x={late.x} y={late.y - 11} textAnchor={setup.wait_min > 200 ? "end" : "start"}>
            {one(shown.late.far_km_s)}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The three places to fire: a row's height, the line of naught, how long a megajoule is. */
const BARS = { width: 360, height: 226, zero: 158, perMj: 3.6, top: 22, row: 62, thick: 13 };

/** What a kilogram of the probe gains and what the gas of its fuel gains or loses, at three places to fire. */
export function EnergyChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(setup);
  const e = (key: string, o?: Record<string, string>) => t(`experiments.oberth.energy.${key}`, o);
  const rows: { key: string; account: Account }[] = [
    { key: "deep", account: shown.deep },
    { key: "late", account: shown.late },
    { key: "free", account: shown.free },
  ];
  const { zero, perMj, thick } = BARS;
  const bar = (value: number, y: number, colour: string) => {
    const long = Math.abs(value) * perMj;
    const back = value < 0;
    return (
      <>
        <rect x={back ? zero - long : zero} y={y} width={long} height={thick} fill={colour} />
        <text x={back ? zero - long - 5 : zero + long + 5} y={y + 11} fontSize={12} textAnchor={back ? "end" : "start"}>
          {`${value > 0 ? "+" : ""}${formatNumber(value, 1, locale)}`}
        </text>
      </>
    );
  };
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.oberth.view_energy")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current">
        {rows.map(({ key, account }, i) => {
          const y = BARS.top + i * BARS.row;
          return (
            <g key={key}>
              <text x={10} y={y - 4} fontSize={12.5} fontWeight={600}>
                {e(key, { minutes: formatNumber(setup.wait_min, 0, locale) })}
              </text>
              {bar(account.probe_mj, y + 3, hue(DEEP_HUE))}
              {bar(account.gas_mj, y + 5 + thick, hue(GAS_HUE))}
              <line x1={zero} y1={y} x2={zero} y2={y + 8 + 2 * thick} stroke="currentColor" />
            </g>
          );
        })}
        {(["probe", "gas"] as const).map((key, i) => (
          <g key={key}>
            <rect x={10 + 150 * i} y={205} width={11} height={11} fill={hue(i === 0 ? DEEP_HUE : GAS_HUE)} />
            <text x={26 + 150 * i} y={215} fontSize={12}>
              {e(key)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

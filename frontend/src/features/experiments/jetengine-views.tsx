/**
 * The drawings of what a jet engine pushes against: `EngineView` (the engine cut open, the air
 * streaming through it), `PowerView` (what becomes of the jet's power), `ThrustChart` (the push
 * over the flight speed for three fans) and `FuelChart` (the fuel for each newton over the bypass
 * ratio, with the engines of the data file).
 *
 * Apart from `jetengine-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `jetengine-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/jetengine.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BYPASS, ENGINES, figures, FUEL_KG_S, G_M_S2, type JetFigures, type Setup } from "./simulate/jetengine";
import { STAGE, VIEW_FRAME } from "./stage";

const AIR_HUE = 1;
const HOT_HUE = 2;
const PUSH_HUE = 3;
/** Letters over a line: a rim in the frame's own colour. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

// ── the engine cut open ──────────────────────────────────────────────────────

/** The scene in its own units: 50 of them a metre, so the page's fan is 1.8 m across, as the real one. */
const SCENE = { width: 480, height: 300, y: 142, front: 150, back: 330, core: 17 };
/** The picture's air runs a hundred times slower than the engine's. */
const SHOWN_PER_MS = 50 / 100;
/** Where the core's air is lit, and where all air has its last speed. */
const FLAME = { from: 226, to: 252 };
/** Air that stands still is drawn in from the picture's edge at least this fast, m/s. */
const DRAWN_IN = 60;
/** A dot sets out every so many seconds of the picture's time. */
const EVERY_S = 1 / 6;
/** Units for each m/s and each kN in the arrows. */
const PER_MS = 0.2;
const PER_KN = 1;

/** How far along, 0 to 1, with a soft start and end. */
const soft = (u: number) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};

/** When a dot of air passes each place, `STEP` units apart, in the picture's time. */
const STEP = 4;
function passing(shown: JetFigures): number[] {
  const from = Math.max(shown.in_m_s, DRAWN_IN);
  const times = [0];
  for (let x = 0; x < SCENE.width; x += STEP) {
    const speed = from + (shown.out_m_s - from) * soft((x + STEP / 2 - 60) / (SCENE.back - 60));
    times.push(times[times.length - 1] + STEP / (speed * SHOWN_PER_MS));
  }
  return times;
}

/** The dots of one row: where they are, left to right, `clock` seconds in. */
function places(times: number[], clock: number, offset: number): number[] {
  const out: number[] = [];
  let k = 0;
  for (let at = (((clock + offset) % EVERY_S) + EVERY_S) % EVERY_S; at < times[times.length - 1]; at += EVERY_S) {
    while (times[k + 1] < at) k += 1;
    out.push((k + (at - times[k]) / (times[k + 1] - times[k])) * STEP);
  }
  return out;
}

/** The rows of air at the engine, from its middle: two through the core, the rest round it. */
function rowsOf(radius: number): number[] {
  const { core } = SCENE;
  const gap = radius - core;
  const count = gap < 3 ? 0 : Math.max(1, Math.round(gap / 9));
  const round = Array.from({ length: count }, (_, j) => core + (gap * (j + 0.5)) / count);
  return [-core * 0.45, core * 0.45, ...round, ...round.map((y) => -y)];
}

/** The air as two paths of dots: cold, and lit once it is past the flame in the core. */
function Air({ shown, radius, clock }: { shown: JetFigures; radius: number; clock: number }) {
  const hue = useChartHue();
  const times = passing(shown);
  // The slower the aircraft, the wider the air is drawn in from.
  const wide = 0.5 * (1 - shown.in_m_s / shown.out_m_s);
  const cold: string[] = [];
  const hot: string[] = [];
  rowsOf(radius).forEach((row, k) => {
    const inCore = Math.abs(row) < SCENE.core;
    for (const x of places(times, clock, k * 0.37 * EVERY_S)) {
      const y = SCENE.y + row * (1 + wide * Math.max(0, 1 - x / SCENE.front) ** 2);
      (inCore && x > (FLAME.from + FLAME.to) / 2 ? hot : cold).push(`M${x.toFixed(1)},${y.toFixed(1)}h0`);
    }
  });
  return (
    <g fill="none" strokeWidth={4} strokeLinecap="round">
      <path d={cold.join("")} stroke={hue(AIR_HUE)} />
      <path d={hot.join("")} stroke={hue(HOT_HUE)} />
    </g>
  );
}

/** The engine: the core with its two bladed wheels and the flame, and round it the fan in its duct. */
function Engine({ radius }: { radius: number }) {
  const hue = useChartHue();
  const { front, back, core, y } = SCENE;
  const fan = radius - core > 1;
  const blades = (x: number, r: number) => <line key={x} x1={x} x2={x} y1={-r} y2={r} />;
  return (
    <g transform={`translate(0 ${y})`}>
      <rect
        x={FLAME.from}
        y={-core + 3}
        width={FLAME.to - FLAME.from}
        height={2 * core - 6}
        rx={8}
        fill={hue(HOT_HUE)}
        fillOpacity={0.35}
      />
      <g stroke="currentColor" strokeWidth={2} strokeOpacity={0.55}>
        {[182, 192, 202, 212, 266, 276, 286].map((x) => blades(x, core - 2))}
        {fan && blades(front + 14, radius)}
        <line x1={front + 14} x2={292} y1={0} y2={0} />
      </g>
      <path
        d={`M${front},0 Q${front + 4},-6 ${front + 16},-6 V6 Q${front + 4},6 ${front},0 Z`}
        className="fill-current"
      />
      <g stroke="currentColor" strokeWidth={5} strokeLinecap="round">
        {[-1, 1].map((side) => (
          <g key={side}>
            <line x1={front + 24} x2={back} y1={side * (core + 2)} y2={side * (core + 2)} />
            {fan && <line x1={front} x2={back - 60} y1={side * (radius + 4)} y2={side * (radius + 4)} />}
          </g>
        ))}
      </g>
    </g>
  );
}

/** A straight arrow from `x`, `length` units to the right, or to the left if negative. */
function Arrow({
  x,
  y,
  length,
  colour,
  wide = 3,
}: {
  x: number;
  y: number;
  length: number;
  colour: string;
  wide?: number;
}) {
  const way = Math.sign(length);
  const end = x + length;
  return (
    <g>
      <line x1={x} x2={end} y1={y} y2={y} stroke={colour} strokeWidth={wide} />
      <path d={`M${end},${y - wide - 2} l${way * 9},${wide + 2} l${-way * 9},${wide + 2} Z`} fill={colour} />
    </g>
  );
}

/**
 * The engine cut open, flying to the left: the air comes in at the flight speed and leaves faster,
 * two arrows as long as it is fast; below, the push as an arrow to the left. `clock` is the
 * picture's own time, in which the dots of air run.
 */
export function EngineView({ setup, shown, clock }: { setup: Setup; shown: JetFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o: Record<string, string>) => t(`experiments.jetengine.scene.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const radius = SCENE.core * Math.sqrt(1 + setup.bypass);
  const right = SCENE.width - 10;
  const outLong = shown.out_m_s * PER_MS;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.jetengine.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Air shown={shown} radius={radius} clock={clock} />
      <Engine radius={radius} />
      {shown.in_m_s > 0 && <Arrow x={10} y={27} length={shown.in_m_s * PER_MS} colour={hue(AIR_HUE)} />}
      <Arrow x={right - 9 - outLong} y={27} length={outLong} colour={hue(AIR_HUE)} />
      <Arrow x={SCENE.width / 2} y={262} length={(-shown.thrust_n / 1000) * PER_KN} colour={hue(PUSH_HUE)} wide={6} />
      <g fontSize={13} className="fill-current" {...RIM}>
        <text x={10} y={16}>
          {w("in", { speed: n(shown.in_m_s) })}
        </text>
        <text x={right} y={16} textAnchor="end">
          {w("out", { speed: n(shown.out_m_s) })}
        </text>
        <text x={SCENE.width / 2} y={288} textAnchor="middle" fontWeight={600}>
          {w("push", { push: n(shown.thrust_n / 1000) })}
        </text>
      </g>
    </svg>
  );
}

// ── the power ────────────────────────────────────────────────────────────────

const BAR = { width: 480, height: 92, left: 12, right: 468, top: 24, high: 18 };

/** The jet's power as one bar: what moves the aircraft, and what stays behind as wind. */
export function PowerView({ shown }: { shown: JetFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, watts: number) =>
    t(`experiments.jetengine.power.${key}`, { mw: formatNumber(watts / 1e6, 1, locale) });
  const { left, right, top, high } = BAR;
  const middle = left + shown.share * (right - left);
  const rows = [
    { key: "push", fill: hue(PUSH_HUE), watts: shown.push_w },
    { key: "wake", fill: hue(AIR_HUE), watts: shown.wake_w },
  ];
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${BAR.height}`}
      role="img"
      aria-label={t("experiments.jetengine.view_power")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left} y={16} fontSize={12} fontWeight={600} className="fill-current">
        {w("all", shown.jet_w)}
      </text>
      <rect x={left} y={top} width={middle - left} height={high} fill={rows[0].fill} />
      <rect x={middle} y={top} width={right - middle} height={high} fill={rows[1].fill} />
      {rows.map(({ key, fill, watts }, k) => (
        <g key={key} fontSize={12} className="fill-current">
          <rect x={left} y={top + high + 9 + 18 * k} width={10} height={10} fill={fill} />
          <text x={left + 16} y={top + high + 18 + 18 * k}>
            {w(key, watts)}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── the charts ───────────────────────────────────────────────────────────────

const CHART = { width: 440, height: 250, left: 44, right: 418, top: 26, base: 204 };
type Tick = readonly number[];

/** A chart's frame: the grid, the axes with their numbers and words. */
function Axes({
  words,
  xs,
  ys,
  x,
  y,
}: {
  words: string;
  xs: Tick;
  ys: Tick;
  x: (v: number) => number;
  y: (v: number) => number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  return (
    <g>
      {ys.map((v) => (
        <line key={v} x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.2} />
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={6} y={14}>
          {t(`experiments.jetengine.${words}.up`)}
        </text>
        <text x={right} y={base + 34} textAnchor="end">
          {t(`experiments.jetengine.${words}.along`)}
        </text>
        {ys.map((v) => (
          <text key={v} x={left - 5} y={y(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {xs.map((v) => (
          <text key={v} x={x(v)} y={base + 15} textAnchor="middle">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
      </g>
    </g>
  );
}

const steps = (count: number, most: number) => Array.from({ length: count + 1 }, (_, k) => (k * most) / count);
/** The fans in the chart of the push: none, the page's and a wide one of today. */
const FANS = [
  { bypass: 11, hue: PUSH_HUE },
  { bypass: BYPASS, hue: AIR_HUE },
  { bypass: 0, hue: HOT_HUE },
] as const;

/** The push over the flight speed, always with the page's fuel, for three bypass ratios. */
export function ThrustChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (kmH: number) => left + (kmH / 1000) * (right - left);
  const y = (kn: number) => base - (kn / 160) * (base - top);
  const line = (bypass: number) =>
    steps(50, 1000)
      .map((speed) => {
        const push = figures({ bypass, speed_km_h: speed, fuel_kg_s: FUEL_KG_S }).thrust_n / 1000;
        return `${x(speed).toFixed(1)},${y(push).toFixed(1)}`;
      })
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.jetengine.view_thrust")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes words="thrust" xs={[0, 200, 400, 600, 800, 1000]} ys={[0, 40, 80, 120, 160]} x={x} y={y} />
      {FANS.map((fan, k) => (
        <g key={fan.bypass}>
          <polyline points={line(fan.bypass)} fill="none" stroke={hue(fan.hue)} strokeWidth={2.6} />
          <line x1={262} x2={280} y1={38 + 16 * k} y2={38 + 16 * k} stroke={hue(fan.hue)} strokeWidth={3} />
          <text x={286} y={42 + 16 * k} fontSize={11} className="fill-current" {...RIM}>
            {t(`experiments.jetengine.thrust.${fan.bypass === 0 ? "bare" : "fan"}`, {
              ratio: formatNumber(fan.bypass, 0, locale),
            })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Grams for each kilonewton and second in a pound an hour for each pound-force. */
const PER_SFC_LB = 1e6 / 3600 / G_M_S2;

/** The fuel for each newton at take-off over the bypass ratio: the model's line and the data file's engines. */
export function FuelChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (bypass: number) => left + (bypass / 8) * (right - left);
  const y = (sfc: number) => base - (sfc / 25) * (base - top);
  const line = steps(64, 8)
    .map((bypass) => {
      const { sfc_g_kn_s } = figures({ bypass, speed_km_h: 0, fuel_kg_s: FUEL_KG_S });
      return `${x(bypass).toFixed(1)},${y(sfc_g_kn_s).toFixed(1)}`;
    })
    .join(" ");
  const entries = [
    { key: "model", mark: <line x1={-9} x2={9} stroke={hue(AIR_HUE)} strokeWidth={3} /> },
    { key: "page", mark: <circle r={5} fill={hue(PUSH_HUE)} /> },
    { key: "others", mark: <circle r={4.5} fill="none" stroke="currentColor" strokeWidth={1.8} /> },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.jetengine.view_fuel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes words="fuel" xs={[0, 2, 4, 6, 8]} ys={[0, 5, 10, 15, 20, 25]} x={x} y={y} />
      <polyline points={line} fill="none" stroke={hue(AIR_HUE)} strokeWidth={2.6} />
      {ENGINES.slice(1).map(([name, bypass, sfc]) => (
        <circle
          key={name}
          cx={x(bypass)}
          cy={y(sfc * PER_SFC_LB)}
          r={4.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
      ))}
      <circle cx={x(ENGINES[0][1])} cy={y(ENGINES[0][2] * PER_SFC_LB)} r={5} fill={hue(PUSH_HUE)} />
      {entries.map(({ key, mark }, k) => (
        <g key={key} transform={`translate(212 ${38 + 16 * k})`}>
          {mark}
          <text x={15} y={4} fontSize={11} className="fill-current" {...RIM}>
            {t(`experiments.jetengine.fuel.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

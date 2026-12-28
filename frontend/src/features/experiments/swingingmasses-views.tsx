/**
 * The drawings of the light weight that holds up the heavy one: `PulleysView`, `HeightChart`, `PullChart`, `BalanceChart`.
 *
 * The page (`swingingmasses-page.tsx`) holds the state and the play, `swingingmasses-sections.tsx` the text below it, and this file
 * the drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/swingingmasses.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  at,
  balance,
  figures,
  LIGHT_G,
  ROPE_M,
  run,
  type Moment,
  type Run,
  type Setup,
} from "./simulate/swingingmasses";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 1;
const HEAVY_HUE = 0;
const PULL_HUE = 2;

/** The scene in its own units: the light weight's pulley and the heavy one's, and how long a metre is drawn. */
const SCENE = { width: 560, height: 476, light: 268, heavy: 468, y: 152, metre: 250 };
/** The pulleys and the light weight as drawn; the pulleys are larger than the model's, which are points. */
const PULLEY_R = 9;
const LIGHT_R = 11;
/** The light weight's trail takes a point each time it has come this far, m: a smooth curve, and few enough points. */
const TRAIL_M = 0.02;

/** Where the light weight is in the drawing: let go at the left. */
const placeOf = ({ string_m: r, angle_rad: angle }: Moment) => ({
  x: SCENE.light - SCENE.metre * r * Math.sin(angle),
  y: SCENE.y + SCENE.metre * r * Math.cos(angle),
});

const pointOf = (m: Moment) => {
  const { x, y } = placeOf(m);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
};

/** The run's trail, thinned: each point with its time. */
function useTrail(shown: Run) {
  return useMemo(() => {
    const points: { t: number; text: string }[] = [];
    let from = { x: Number.NEGATIVE_INFINITY, y: 0 };
    for (const m of shown.moments) {
      const here = placeOf(m);
      if (Math.hypot(here.x - from.x, here.y - from.y) < TRAIL_M * SCENE.metre) continue;
      from = here;
      points.push({ t: m.t_s, text: pointOf(m) });
    }
    return points;
  }, [shown]);
}

/** A pulley on the beam above, its middle at `x`. */
function Pulley({ x }: { x: number }) {
  return (
    <g>
      <circle cx={x} cy={SCENE.y} r={PULLEY_R} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      <circle cx={x} cy={SCENE.y} r={2.5} fill="currentColor" />
    </g>
  );
}

/** The heavy weight on its string, a block whose volume goes with its mass, and how far it is from where it began. */
function Heavy({ setup, string }: { setup: Setup; string: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const x = SCENE.heavy;
  const y = SCENE.y + SCENE.metre * (ROPE_M - string);
  const start = SCENE.y + SCENE.metre * (ROPE_M - setup.string_m);
  const half = LIGHT_R * Math.cbrt(setup.heavy_g / LIGHT_G);
  const cm = Math.round(100 * (string - setup.string_m)) || 0;
  const sign = cm > 0 ? "+" : "";
  return (
    <g>
      <line x1={x} y1={SCENE.y} x2={x} y2={y} stroke="currentColor" strokeWidth={1.5} />
      <line
        x1={x - 60}
        y1={start}
        x2={x + 20}
        y2={start}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      <rect x={x - half} y={y - half} width={2 * half} height={2 * half} rx={3} fill={hue(HEAVY_HUE)} />
      <text x={x + 24} y={y - 7} fontSize={17} className="fill-current tabular-nums">
        {`${sign}${formatNumber(cm, 0, locale)}\u00a0cm`}
      </text>
    </g>
  );
}

/**
 * The two pulleys from the front: at the left the light weight with the way it has come, at the right the heavy one and, dashed, the
 * height it began at. Lengths of string to scale; pulleys and weights are drawn larger.
 */
export function PulleysView({ setup, shown, clock }: { setup: Setup; shown: Run; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const trail = useTrail(shown);
  const now = at(shown, clock);
  const light = placeOf(now);
  const way = [...trail.filter((p) => p.t <= now.t_s).map((p) => p.text), pointOf(now)].join(" ");
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.swingingmasses.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Heavy setup={setup} string={now.string_m} />
      <polyline points={way} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={1.6} strokeOpacity={0.6} />
      <path
        d={`M${light.x},${light.y} L${SCENE.light},${SCENE.y} M${SCENE.light},${SCENE.y - PULLEY_R} H${SCENE.heavy}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <Pulley x={SCENE.light} />
      <Pulley x={SCENE.heavy} />
      <circle cx={light.x} cy={light.y} r={LIGHT_R} fill={hue(LIGHT_HUE)} />
    </svg>
  );
}

/** The charts' frame, in their own units; the words of the lines stand above it. */
const CHART = { width: 320, height: 220, left: 40, right: 308, top: 56, base: 186 };

/** The lines' names above a chart, one under the other, each with a piece of its line. */
function Names({ lines }: { lines: readonly { name: string; colour: string; dashed?: boolean }[] }) {
  return (
    <g>
      {lines.map(({ name, colour, dashed }, i) => (
        <g key={name}>
          <line
            x1={6}
            y1={9 + 13 * i}
            x2={26}
            y2={9 + 13 * i}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
          />
          <text x={32} y={12.5 + 13 * i} fontSize={10.5} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

type Mark = { at: number; text: string };

/** A chart's two axes with their marks, and what the lower one counts. */
function Axes({ marks, below, unit }: { marks: readonly Mark[]; below: readonly Mark[]; unit: string }) {
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {marks.map(({ at: y, text }) => (
        <g key={text}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 5} y={y + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {below.map(({ at: x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 15} fontSize={10.5} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 28} fontSize={10.5} textAnchor="end" className="fill-current">
        {unit}
      </text>
    </g>
  );
}

/** Marks for a span of seconds: up to seven of them, at round numbers, with the decimals these need. */
function secondsOf(span: number, x: (s: number) => number, locale: string): Mark[] {
  const step = [0.1, 0.2, 0.5, 1, 2, 5].find((s) => span / s <= 6) ?? 5;
  return Array.from({ length: Math.floor(span / step + 1e-9) + 1 }, (_, k) => ({
    at: x(k * step),
    text: formatNumber(k * step, step < 1 ? 1 : 0, locale),
  }));
}

/** How many pieces a chart's line has. */
const PIECES = 300;

/**
 * The heavy weight's height over its start in time, and dashed the same weight if the light one only hung straight down. A line marks
 * the moment in the picture.
 */
export function HeightChart({ setup, shown, clock }: { setup: Setup; shown: Run; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = shown.moments[shown.moments.length - 1].t_s;
  const x = (s: number) => CHART.left + (s / span) * (CHART.right - CHART.left);
  /** With the light weight only hanging, the string to it is pulled in from `room` metres in `hanging` seconds. */
  const { hanging_s: hanging, room_m: room } = useMemo(() => figures(setup, shown), [setup, shown]);
  const { heights, top, bottom } = useMemo(() => {
    const all = Array.from({ length: PIECES + 1 }, (_, k) => {
      const s = (k / PIECES) * span;
      return { s, cm: 100 * (at(shown, s).string_m - setup.string_m) };
    });
    const cms = shown.moments.map((m) => 100 * (m.string_m - setup.string_m));
    const up = cms.reduce((most, cm) => Math.max(most, cm), 0);
    const down = cms.reduce((least, cm) => Math.min(least, cm), 0);
    return { heights: all, top: 10 * Math.ceil((up + 2) / 10), bottom: 10 * Math.floor((down - 2) / 10) };
  }, [setup, shown, span]);
  const y = (cm: number) => CHART.base - ((cm - bottom) / (top - bottom)) * (CHART.base - CHART.top);
  /** Even speeding up: the way grows with the time's square. Down to the chart's foot or the run's end. */
  const sunk = (s: number) => 100 * room * (s / hanging) ** 2;
  const down = Math.min(hanging * Math.sqrt(Math.min(1, -bottom / (100 * room))), span);
  const falls = Array.from({ length: 41 }, (_, k) => (k / 40) * down);
  const words = "experiments.swingingmasses.chart";
  const now = x(Math.min(Math.max(clock, 0), span));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.swingingmasses.view_height")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.heavy`), colour: hue(HEAVY_HUE) },
          { name: t(`${words}.hanging`), colour: hue(LIGHT_HUE), dashed: true },
        ]}
      />
      <text x={4} y={CHART.top - 9} fontSize={10.5} className="fill-current">
        {t(`${words}.height`)}
      </text>
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeDasharray="2 3" />
      <Axes
        marks={[...(top >= 20 ? [top] : []), 0, bottom].map((cm) => ({ at: y(cm), text: formatNumber(cm, 0, locale) }))}
        below={secondsOf(span, x, locale)}
        unit={t(`${words}.time`)}
      />
      <polyline
        points={falls.map((s) => `${x(s).toFixed(1)},${y(-sunk(s)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LIGHT_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <polyline
        points={heights.map(({ s, cm }) => `${x(s).toFixed(1)},${y(cm).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(HEAVY_HUE)}
        strokeWidth={2.2}
      />
      <line x1={now} y1={CHART.top} x2={now} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The trick's first chart: the seconds it shows, two swings to and fro, and its highest pull, in weights of the light one. */
const PULLS = { span: 2.7, highest: 4 };

/**
 * The string's pull in time, in weights of the light one, over two swings to and fro; dashed the heavy weight and, dotted, the light
 * one: above the dashed line the heavy weight is pulled up, below it it gives way.
 */
export function PullChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const pulls = useMemo(() => {
    const shown = run(setup);
    return Array.from({ length: PIECES + 1 }, (_, k) => {
      const s = (k / PIECES) * PULLS.span;
      return { s, pull: at(shown, s).pull };
    });
  }, [setup]);
  const x = (s: number) => CHART.left + (s / PULLS.span) * (CHART.right - CHART.left);
  const y = (pull: number) => CHART.base - (pull / PULLS.highest) * (CHART.base - CHART.top);
  const weight = y(setup.heavy_g / LIGHT_G);
  const words = "experiments.swingingmasses.chart";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.swingingmasses.view_pull")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.pull`), colour: hue(PULL_HUE) },
          { name: t(`${words}.heavy_weight`), colour: hue(HEAVY_HUE), dashed: true },
          { name: t(`${words}.light_weight`), colour: hue(LIGHT_HUE), dashed: true },
        ]}
      />
      <Axes
        marks={[0, 1, 2, 3, 4].map((n) => ({ at: y(n), text: formatNumber(n, 0, locale) }))}
        below={secondsOf(PULLS.span, x, locale)}
        unit={t(`${words}.time`)}
      />
      {[
        { at: weight, colour: hue(HEAVY_HUE) },
        { at: y(1), colour: hue(LIGHT_HUE) },
      ].map((line) => (
        <line
          key={line.colour}
          x1={CHART.left}
          y1={line.at}
          x2={CHART.right}
          y2={line.at}
          stroke={line.colour}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      ))}
      <polyline
        points={pulls.map(({ s, pull }) => `${x(s).toFixed(1)},${y(pull).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(PULL_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}

/** The trick's second chart: angles of release, degrees, and the heavy weight, g. */
const BALANCE = { widest: 120, step: 10, lowest: 100, highest: 220 };

/** Which heavy weight balances a light one of 100 g let go at each angle, with a dot at the page's own 90°. */
export function BalanceChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const balances = useMemo(
    () =>
      Array.from({ length: BALANCE.widest / BALANCE.step + 1 }, (_, k) => {
        const degrees = k * BALANCE.step;
        return { degrees, grams: LIGHT_G * balance(degrees) };
      }),
    [],
  );
  const x = (degrees: number) => CHART.left + (degrees / BALANCE.widest) * (CHART.right - CHART.left);
  const y = (grams: number) =>
    CHART.base - ((grams - BALANCE.lowest) / (BALANCE.highest - BALANCE.lowest)) * (CHART.base - CHART.top);
  const level = balances[90 / BALANCE.step];
  const words = "experiments.swingingmasses.chart";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.swingingmasses.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names lines={[{ name: t(`${words}.balance`), colour: hue(HEAVY_HUE) }]} />
      <text x={4} y={CHART.top - 9} fontSize={10.5} className="fill-current">
        {t(`${words}.grams`)}
      </text>
      <Axes
        marks={[100, 150, 200].map((g) => ({ at: y(g), text: formatNumber(g, 0, locale) }))}
        below={[0, 30, 60, 90, 120].map((d) => ({ at: x(d), text: `${formatNumber(d, 0, locale)}°` }))}
        unit={t(`${words}.angle`)}
      />
      <polyline
        points={balances.map(({ degrees, grams }) => `${x(degrees).toFixed(1)},${y(grams).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(HEAVY_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x(level.degrees)} cy={y(level.grams)} r={4.5} fill={hue(HEAVY_HUE)} />
      <text x={x(level.degrees) - 9} y={y(level.grams) - 5} fontSize={11} textAnchor="end" className="fill-current">
        {`${formatNumber(level.grams, 0, locale)}\u00a0g`}
      </text>
    </svg>
  );
}

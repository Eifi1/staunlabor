/**
 * The drawings of the ignition coil's page: `CoilScene` (battery, switch, the coil's two windings on their iron, the spark gap),
 * `FillingChart` (the current growing while the switch is closed), `VoltageChart` (the voltage at the gap in the microseconds
 * after the switch opened) and `BreakChart` (the highest voltage over how long the break takes).
 *
 * Apart from `ignition-page.tsx` (the size limits): the page holds the state and the play, `ignition-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/ignition.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BATTERY_V, BREAK_US, CLOSED_MS, brokenV, figures, fillingV, grownA, type Setup } from "./simulate/ignition";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
const path = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Words that may cross a line stand on a rim of the drawing's ground. */
const RIM = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** A voltage in words: whole volts below a thousand, kilovolts from there. */
export function voltage(volts: number, locale: string, digits = 1): string {
  return Math.round(volts) < 1000
    ? `${formatNumber(volts, 0, locale)}\u00a0V`
    : `${formatNumber(volts / 1000, digits, locale)}\u00a0kV`;
}

/** The round's parts: up to `FILL` the coil fills, up to `SWING` the voltage swings, then the drawing holds its end. */
const FILL = 0.45;
const SWING = 0.75;

/** What the drawing shows at `phase` of the round. */
interface Moment {
  closed: boolean;
  /** Through the switch. */
  amps: number;
  /** How strongly the iron is coloured, 0 to 1. */
  field: number;
  volts: number;
  sparks: boolean;
  held: boolean;
}

function momentAt(s: Setup, phase: number): Moment {
  const { amps, peak_v, peak_us, swing_us, spark_us } = figures(s);
  if (phase < FILL) {
    const t = (s.closed_ms * phase) / FILL;
    const now = grownA(t);
    return {
      closed: true,
      amps: now,
      field: (now / amps) ** 2,
      volts: fillingV(s.turns, t),
      sparks: false,
      held: false,
    };
  }
  const held = phase >= SWING;
  const t = held ? swing_us : (swing_us * (phase - FILL)) / (SWING - FILL);
  const volts = Math.max(0, brokenV(s, t));
  const sparks = spark_us !== null && t >= spark_us;
  return {
    closed: false,
    amps: held ? 0 : amps * Math.max(0, 1 - t / s.break_us),
    field: sparks || t >= peak_us ? 0 : 1 - (volts / peak_v) ** 2,
    volts,
    sparks,
    held,
  };
}

const SCENE = { width: 360, height: 222, gapX: 290, gapY: 120, perMm: 5, ball: 11 } as const;

/** Battery, switch with its capacitor, and the wires to the primary winding. */
function PrimarySide({ closed }: { closed: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ignition.scene.${key}`);
  return (
    <g stroke="currentColor" fill="none" strokeWidth={2}>
      <polyline points="30,112 30,50 72,50" />
      <polyline points="104,50 140,50 140,70" />
      <polyline points="140,172 140,190 30,190 30,122" />
      <line x1={16} y1={112} x2={44} y2={112} />
      <line x1={22} y1={122} x2={38} y2={122} strokeWidth={5} />
      <line
        x1={72}
        y1={50}
        x2={closed ? 104 : 100}
        y2={closed ? 50 : 34}
        strokeWidth={3.5}
        data-testid={closed ? "switch-closed" : "switch-open"}
      />
      <circle cx={72} cy={50} r={3} fill="currentColor" />
      <circle cx={104} cy={50} r={3} fill="currentColor" />
      <polyline points="60,50 60,70 84,70" strokeWidth={1.4} />
      <polyline points="116,50 116,70 92,70" strokeWidth={1.4} />
      <line x1={84} y1={62} x2={84} y2={78} />
      <line x1={92} y1={62} x2={92} y2={78} />
      <g stroke="none" className="fill-current" fontSize={11}>
        <text x={88} y={91} textAnchor="middle">
          {p("capacitor")}
        </text>
        <text x={50} y={113}>
          {p("battery")}
        </text>
        <text x={50} y={127}>{`${BATTERY_V}\u00a0V`}</text>
      </g>
    </g>
  );
}

/** Both windings on their iron, coloured as strongly as it is magnetised, and the wires to the gap. */
function Coil({ field, colour }: { field: number; colour: string }) {
  const { gapX } = SCENE;
  return (
    <g stroke="currentColor" fill="none">
      <rect
        x={156}
        y={58}
        width={16}
        height={126}
        rx={2}
        fill={colour}
        fillOpacity={0.75 * field}
        strokeOpacity={0.6}
      />
      <path d={`M140 70${" a8.5 8.5 0 0 1 0 17".repeat(6)}`} strokeWidth={3} />
      <path d={`M186 70${" a3 3 0 0 0 0 6".repeat(17)}`} strokeWidth={1.4} />
      <polyline points={`186,70 186,40 ${gapX},40`} strokeWidth={1.6} />
      <polyline points={`186,172 186,200 ${gapX},200`} strokeWidth={1.6} />
    </g>
  );
}

/** The two balls facing each other (between points the engine's 3 kV/mm would not hold), and the spark between them. */
function Gap({ mm, sparks, colour }: { mm: number; sparks: boolean; colour: string }) {
  const locale = useLocale();
  const { gapX, gapY, perMm, ball } = SCENE;
  const half = (perMm * mm) / 2;
  const [top, foot] = [gapY - half, gapY + half];
  const zigzag = [0, 4, -5, 5, -3, 0].map((aside, i): Point => [gapX + aside, top + ((foot - top) * i) / 5]);
  return (
    <g stroke="currentColor">
      <line x1={gapX} y1={40} x2={gapX} y2={top - 2 * ball} strokeWidth={1.6} />
      <line x1={gapX} y1={200} x2={gapX} y2={foot + 2 * ball} strokeWidth={1.6} />
      <circle cx={gapX} cy={top - ball} r={ball} stroke="none" fill="currentColor" />
      <circle cx={gapX} cy={foot + ball} r={ball} stroke="none" fill="currentColor" />
      {sparks && (
        <g fill="none" strokeLinejoin="round" strokeLinecap="round" data-testid="spark">
          <polyline points={path(zigzag)} stroke={colour} strokeOpacity={0.35} strokeWidth={8} />
          <polyline points={path(zigzag)} stroke={colour} strokeWidth={2.6} />
        </g>
      )}
      <text x={gapX + ball + 4} y={gapY + 4} fontSize={12} stroke="none" className="fill-current">
        {`${formatNumber(mm, 1, locale)}\u00a0mm`}
      </text>
    </g>
  );
}

/** The whole circuit at `phase` of the round, 0 to 1. */
export function CoilScene({ setup, phase }: { setup: Setup; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = momentAt(setup, phase);
  const { peak_v, needed_v } = figures(setup);
  const p = (key: string, value?: string) => t(`experiments.ignition.scene.${key}`, { v: value });
  const shown = now.sparks
    ? p("spark", voltage(needed_v, locale))
    : now.held
      ? p("most", voltage(peak_v, locale))
      : voltage(now.volts, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ignition.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PrimarySide closed={now.closed} />
      <Coil field={now.field} colour={hue(0)} />
      <Gap mm={setup.gap_mm} sparks={now.sparks} colour={hue(1)} />
      <g fontSize={12} className="fill-current">
        <text x={88} y={24} textAnchor="middle">
          {p(now.closed ? "closed" : "open")}
        </text>
        <text x={85} y={182} textAnchor="middle">{`${formatNumber(now.amps, 1, locale)}\u00a0A`}</text>
        <text x={350} y={24} textAnchor="end">
          {shown}
        </text>
        <text x={164} y={217} textAnchor="middle">
          {p("turns", formatNumber(setup.turns, 0, locale))}
        </text>
      </g>
    </svg>
  );
}

const PLOT = { width: 360, height: 190, left: 36, right: 348, top: 32, foot: 148 } as const;

/** Round steps from naught up to `most`, five at the most. */
function ticks(most: number): number[] {
  const ten = 10 ** Math.floor(Math.log10(most));
  const step = [0.2, 0.5, 1, 2, 5].map((n) => n * ten).find((s) => most / s < 5) ?? ten;
  return Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
}

/** A chart's frame: what is drawn upwards and along, the lines and their numbers; the curves are its children. */
function Plot({
  label,
  up,
  along,
  rows,
  columns,
  children,
}: {
  label: string;
  up: string;
  along: string;
  rows: readonly { at: number; name: string }[];
  columns: readonly { at: number; name: string }[];
  children: ReactNode;
}) {
  const { width, height, left, right, foot } = PLOT;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <g fontSize={11.5} className="fill-current">
        <text x={8} y={17}>
          {up}
        </text>
        <text x={(left + right) / 2} y={foot + 33} textAnchor="middle">
          {along}
        </text>
      </g>
      {rows.map(({ at, name }) => (
        <g key={name}>
          <line x1={left} y1={at} x2={right} y2={at} stroke="currentColor" strokeOpacity={at === foot ? 0.6 : 0.2} />
          <text x={left - 5} y={at + 4} fontSize={11} textAnchor="end" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      {columns.map(({ at, name }) => (
        <text key={name} x={at} y={foot + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {name}
        </text>
      ))}
      {children}
    </svg>
  );
}

const upwards = (most: number) => (value: number) => PLOT.foot - ((PLOT.foot - PLOT.top) * value) / most;
const across = (most: number) => (value: number) => PLOT.left + ((PLOT.right - PLOT.left) * value) / most;

/** The current growing towards the battery's most, and where it is broken off. */
export function FillingChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(0);
  const [x, y] = [across(CLOSED_MS[1]), upwards(4)];
  const course = (from: number, to: number) =>
    Array.from({ length: 61 }, (_, k): Point => {
      const at = from + ((to - from) * k) / 60;
      return [x(at), y(grownA(at))];
    });
  const { closed_ms } = setup;
  const amps = grownA(closed_ms);
  const late = closed_ms > 11;
  return (
    <Plot
      label={t("experiments.ignition.view_filling")}
      up={t("experiments.ignition.chart.amps")}
      along={t("experiments.ignition.chart.ms")}
      rows={[0, 1, 2, 3, 4].map((v) => ({ at: y(v), name: formatNumber(v, 0, locale) }))}
      columns={[0, 5, 10, 15].map((v) => ({ at: x(v), name: formatNumber(v, 0, locale) }))}
    >
      <polyline
        points={path(course(closed_ms, CLOSED_MS[1]))}
        fill="none"
        stroke="currentColor"
        strokeDasharray="6 4"
        strokeOpacity={0.6}
      />
      <polyline points={path(course(0, closed_ms))} fill="none" stroke={colour} strokeWidth={2.8} />
      <line x1={x(closed_ms)} y1={y(amps)} x2={x(closed_ms)} y2={PLOT.foot} stroke={colour} strokeDasharray="2 3" />
      <circle cx={x(closed_ms)} cy={y(amps)} r={4.5} fill={colour} />
      <text
        x={x(closed_ms) + (late ? -8 : 8)}
        y={Math.min(y(amps) + 18, PLOT.foot - 6)}
        fontSize={12}
        textAnchor={late ? "end" : "start"}
        className="fill-current"
      >
        {`${formatNumber(amps, 1, locale)}\u00a0A`}
      </text>
    </Plot>
  );
}

/** The voltage the gap needs, as a dashed line with its words: above it at the right, or under it at the left. */
function Needed({ at, text, under = false }: { at: number; text: string; under?: boolean }) {
  return (
    <>
      <line
        x1={PLOT.left}
        y1={at}
        x2={PLOT.right}
        y2={at}
        stroke="currentColor"
        strokeWidth={1.8}
        strokeDasharray="6 4"
      />
      <text
        x={under ? PLOT.left + 6 : PLOT.right - 2}
        y={under ? at + 16 : at - 6}
        fontSize={12}
        textAnchor={under ? "start" : "end"}
        className="fill-current"
        {...RIM}
      >
        {text}
      </text>
    </>
  );
}

/** The first swing of the voltage at the gap: drawn through up to the spark, dashed where the spark cuts it off. */
export function VoltageChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { peak_v, needed_v, swing_us, spark_us } = figures(setup);
  const most = (1.12 * Math.max(peak_v, needed_v)) / 1000;
  const [x, y] = [across(swing_us), upwards(most)];
  const course = (from: number, to: number) =>
    Array.from({ length: 81 }, (_, k): Point => {
      const at = Math.min(swing_us, from + ((to - from) * k) / 80);
      return [x(at), y(Math.max(0, brokenV(setup, at)) / 1000)];
    });
  const end = spark_us ?? swing_us;
  return (
    <Plot
      label={t("experiments.ignition.view_voltage")}
      up={t("experiments.ignition.chart.kv")}
      along={t("experiments.ignition.chart.us")}
      rows={ticks(most).map((v) => ({ at: y(v), name: formatNumber(v, 0, locale) }))}
      columns={ticks(swing_us).map((v) => ({ at: x(v), name: formatNumber(v, 0, locale) }))}
    >
      {spark_us !== null && (
        <polyline
          points={path(course(spark_us, swing_us))}
          fill="none"
          stroke="currentColor"
          strokeDasharray="3 4"
          strokeOpacity={0.6}
        />
      )}
      <polyline points={path(course(0, end))} fill="none" stroke={hue(0)} strokeWidth={2.8} />
      <Needed
        at={y(needed_v / 1000)}
        text={t("experiments.ignition.chart.needs", {
          mm: formatNumber(setup.gap_mm, 1, locale),
          v: voltage(needed_v, locale),
        })}
      />
      {spark_us !== null && (
        <>
          <line x1={x(end)} y1={y(needed_v / 1000)} x2={x(end)} y2={PLOT.foot} stroke={hue(1)} strokeWidth={2.4} />
          <circle cx={x(end)} cy={y(needed_v / 1000)} r={4.5} fill={hue(1)} />
        </>
      )}
    </Plot>
  );
}

const DECADES = [
  [1, "1\u00a0µs"],
  [10, "10\u00a0µs"],
  [100, "100\u00a0µs"],
  [1000, "1\u00a0ms"],
  [10000, "10\u00a0ms"],
] as const;

/** The highest voltage over how long the break takes, in powers of ten, all else as in `setup`. */
export function BreakChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(0);
  const { left, right } = PLOT;
  const x = (us: number) => left + 12 + ((right - left - 30) * Math.log10(us)) / Math.log10(BREAK_US[1]);
  const y = upwards(30);
  const course = Array.from({ length: 121 }, (_, k): Point => {
    const break_us = Math.min(BREAK_US[1], BREAK_US[1] ** (k / 120));
    return [x(break_us), y(figures({ ...setup, break_us }).peak_v / 1000)];
  });
  const { needed_v } = figures(setup);
  return (
    <Plot
      label={t("experiments.ignition.view_break")}
      up={t("experiments.ignition.chart.peak_kv")}
      along={t("experiments.ignition.chart.break")}
      rows={[0, 10, 20, 30].map((v) => ({ at: y(v), name: formatNumber(v, 0, locale) }))}
      columns={DECADES.map(([us, name]) => ({ at: x(us), name }))}
    >
      <polyline points={path(course)} fill="none" stroke={colour} strokeWidth={2.8} />
      <Needed
        under
        at={y(needed_v / 1000)}
        text={t("experiments.ignition.chart.needs", {
          mm: formatNumber(setup.gap_mm, 1, locale),
          v: voltage(needed_v, locale),
        })}
      />
    </Plot>
  );
}

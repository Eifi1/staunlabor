/**
 * The drawings of the page of the wire that gives itself up: `SceneView`, `TimesChart`, and the time as they write it.
 *
 * Apart from `fuse-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fuse-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/fuse.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css } from "./simulate/colour";
import {
  figures,
  LASTING_C,
  LEAST_A,
  MELTS_C,
  MOST_A,
  ROOM_C,
  SHORT_C,
  temperatures,
  type CableSize,
  type Setup,
} from "./simulate/fuse";
import { DRAPER_K, screen } from "./simulate/glow";
import { STAGE, VIEW_FRAME } from "./stage";

/** The wire, the cable and where the play is wear these hues, in both drawings. */
const WIRE_HUE = 1;
const CABLE_HUE = 0;
const NOW_HUE = 3;
const COPPER = "#b87333";
const KELVIN = 273.15;

const share = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** A time with the unit that suits it, two digits: 10 ms, 1.2 s, 2.6 min. */
export function timeText(seconds: number, locale: string): string {
  if (seconds < 0.0995) return `${formatSig(1000 * seconds, locale, 2)}\u00a0ms`;
  if (seconds < 99.5) return `${formatSig(seconds, locale, 2)}\u00a0s`;
  return `${formatSig(seconds / 60, locale, 2)}\u00a0min`;
}

/** The scene in its own units, narrow so that its words are read on a phone. */
const SCENE = { width: 360, height: 288, left: 20, right: 340 };
/** The copper of both is drawn to one scale. */
const PX_PER_MM = 12;
const WIRE_Y = 48;
const CABLE_Y = 166;

/** How far a temperature has come from the room to its limit: a bar, its ends in words. */
function HeatBar({
  y,
  celsius,
  limit,
  hue,
  tick,
}: {
  y: number;
  celsius: number;
  limit: number;
  hue: string;
  tick?: number;
}) {
  const locale = useLocale();
  const { left, right } = SCENE;
  const x = (c: number) => left + share(c, ROOM_C, limit) * (right - left);
  const word = (c: number) => `${formatNumber(c, 0, locale)}\u00a0°C`;
  return (
    <>
      <rect x={left} y={y} width={x(celsius) - left} height={10} fill={hue} />
      <rect x={left} y={y} width={right - left} height={10} fill="none" stroke="currentColor" />
      <g className="fill-current" fontSize={11}>
        <text x={left} y={y + 23}>
          {word(ROOM_C)}
        </text>
        <text x={right} y={y + 23} textAnchor="end">
          {word(limit)}
        </text>
        {tick !== undefined && (
          <>
            <line x1={x(tick)} y1={y - 3} x2={x(tick)} y2={y + 13} stroke="currentColor" strokeWidth={1.5} />
            <text x={x(tick)} y={y + 23} textAnchor="middle">
              {word(tick)}
            </text>
          </>
        )}
      </g>
    </>
  );
}

/** The wire between its two clamps: copper that begins to glow, and a gap once it has melted. */
function Wire({ mm, celsius, melted }: { mm: number; celsius: number; melted: boolean }) {
  const { left, right } = SCENE;
  const thick = mm * PX_PER_MM;
  const kelvin = celsius + KELVIN;
  const parts = melted
    ? [
        [left + 26, 150],
        [210, right - 26],
      ]
    : [[left + 26, right - 26]];
  return (
    <g data-testid="wire" data-melted={melted}>
      {parts.map(([from, to]) => (
        <g key={from}>
          <rect x={from} y={WIRE_Y - thick / 2} width={to - from} height={thick} fill={COPPER} />
          {kelvin > DRAPER_K && (
            <rect
              x={from}
              y={WIRE_Y - thick / 2}
              width={to - from}
              height={thick}
              fill={css(screen({ temperature_k: kelvin, law: "planck" }))}
              fillOpacity={share(kelvin, DRAPER_K, MELTS_C + KELVIN)}
            />
          )}
        </g>
      ))}
      {melted &&
        [150, 210].map((x) => (
          <circle key={x} cx={x} cy={WIRE_Y} r={thick / 2 + 2} fill={COPPER} stroke="currentColor" />
        ))}
      {[left, right - 26].map((x) => (
        <rect key={x} x={x} y={WIRE_Y - 14} width={26} height={28} rx={3} className="fill-current" fillOpacity={0.6} />
      ))}
    </g>
  );
}

/** The cable's core: copper in its insulation, which wears the heat's colour as it nears its limit. */
function Cable({ mm2, celsius }: { mm2: CableSize; celsius: number }) {
  const hue = useChartHue();
  const { left, right } = SCENE;
  const copper = 2 * Math.sqrt(mm2 / Math.PI) * PX_PER_MM;
  const outer = copper + 16;
  return (
    <g data-testid="cable">
      <rect x={left} y={CABLE_Y - copper / 2} width={right - left} height={copper} fill={COPPER} />
      <rect
        x={left + 34}
        y={CABLE_Y - outer / 2}
        width={right - left - 68}
        height={outer}
        rx={4}
        fill="var(--bg-surface-2)"
      />
      <rect
        x={left + 34}
        y={CABLE_Y - outer / 2}
        width={right - left - 68}
        height={outer}
        rx={4}
        fill={hue(NOW_HUE)}
        fillOpacity={0.1 + 0.9 * share(celsius, ROOM_C, SHORT_C)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </g>
  );
}

/** The wire of the fuse above, the cable's core behind it below, and how far each is on the way to its limit. */
export function SceneView({
  setup,
  seconds,
  on,
  melted,
}: {
  setup: Setup;
  seconds: number;
  on: boolean;
  melted: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [wire, cable] = on ? temperatures(setup, seconds) : [ROOM_C, ROOM_C];
  const { left, right } = SCENE;
  const s = (key: string) => t(`experiments.fuse.scene.${key}`);
  const heat = (c: number) => `${formatNumber(c, 0, locale)}\u00a0°C`;
  const rows: [number, string, string][] = [
    [22, s("wire"), heat(wire)],
    [130, s("cable"), heat(cable)],
    [270, `${formatNumber(on && !melted ? setup.current_a : 0, 0, locale)}\u00a0A`, timeText(on ? seconds : 0, locale)],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fuse.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(([y, name, value]) => (
        <g key={y} className="fill-current" fontSize={13.5}>
          <text x={left} y={y}>
            {name}
          </text>
          <text x={right} y={y} textAnchor="end" fontWeight={600}>
            {value}
          </text>
        </g>
      ))}
      <Wire mm={setup.wire_mm} celsius={wire} melted={melted} />
      <HeatBar y={72} celsius={wire} limit={MELTS_C} hue={hue(WIRE_HUE)} />
      <Cable mm2={setup.cable_mm2} celsius={cable} />
      <HeatBar y={200} celsius={cable} limit={SHORT_C} hue={hue(CABLE_HUE)} tick={LASTING_C} />
    </svg>
  );
}

/** Above the plot stand the curves' names, so that no curve runs through them. */
const CHART = { width: 340, height: 268, left: 52, right: 322, top: 50, base: 224 };
const AMPS = [5, 10, 20, 50, 100, 200, 500, 1000] as const;
/** The times the chart runs over, s, and the ones it names. */
const SHORTEST_S = 1e-4;
const LONGEST_S = 1000;
const TIMES: readonly [number, string][] = [
  [0.0001, "ms"],
  [0.001, "ms"],
  [0.01, "ms"],
  [0.1, "s"],
  [1, "s"],
  [10, "s"],
  [100, "s"],
  [1000, "s"],
];
const STEPS = 160;

const across = (amps: number) =>
  CHART.left + (Math.log(amps / LEAST_A) / Math.log(MOST_A / LEAST_A)) * (CHART.right - CHART.left);
const up = (seconds: number) =>
  CHART.base -
  share(Math.log(Math.max(seconds, SHORTEST_S)), Math.log(SHORTEST_S), Math.log(LONGEST_S)) * (CHART.base - CHART.top);

/** A curve over all currents: the time to one end, from the least current that ever gets there. */
function curve(setup: Setup, ends: "melt_s" | "cable_s"): string {
  const least = figures(setup)[ends === "melt_s" ? "wire_bears_a" : "cable_bears_a"];
  // Close over the least current the time falls steeply: the points stand denser there.
  return Array.from({ length: STEPS + 1 }, (_, i) => least * (MOST_A / least) ** ((i / STEPS) ** 3))
    .flatMap((amps) => {
      const seconds = figures({ ...setup, current_a: Math.min(MOST_A, amps) })[ends];
      return seconds !== null && seconds <= LONGEST_S ? [`${across(amps).toFixed(1)},${up(seconds).toFixed(1)}`] : [];
    })
    .join(" ");
}

function ChartFrame({ label, children }: { label: string; children: ReactNode }) {
  const locale = useLocale();
  const { t } = useTranslation();
  const { left, right, top, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {TIMES.map(([seconds, unit]) => (
          <g key={seconds}>
            <line x1={left} y1={up(seconds)} x2={right} y2={up(seconds)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 5} y={up(seconds) + 4} textAnchor="end">
              {`${formatSig(unit === "ms" ? 1000 * seconds : seconds, locale)}\u00a0${unit}`}
            </text>
          </g>
        ))}
        {AMPS.map((amps) => (
          <g key={amps}>
            <line x1={across(amps)} y1={base} x2={across(amps)} y2={base + 4} stroke="currentColor" />
            <text x={across(amps)} y={base + 16} textAnchor="middle">
              {formatNumber(amps, 0, locale)}
            </text>
          </g>
        ))}
        <text x={6} y={14}>
          {t("experiments.fuse.chart.axis_time")}
        </text>
        <text x={right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.fuse.chart.axis_current")}
        </text>
      </g>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {children}
    </svg>
  );
}

/** One curve's name, above the plot on the right. */
function Key({ row, colour, dash, children }: { row: number; colour: string; dash?: string; children: ReactNode }) {
  const y = 14 + 14 * row;
  return (
    <>
      <line x1={204} y1={y - 4} x2={222} y2={y - 4} stroke={colour} strokeWidth={2.6} strokeDasharray={dash} />
      <text x={227} y={y} fontSize={11} className="fill-current">
        {children}
      </text>
    </>
  );
}

/** How long each bears a current, both on logarithmic scales: a curve for every wire, the cable's dashed, and the play's
 *  current with how long it has flowed. */
export function TimesChart({
  setup,
  wires,
  label,
  seconds,
}: {
  setup: Setup;
  /** The wires' diameters, mm. */
  wires: readonly number[];
  label: string;
  /** How long the current has flowed; nothing is marked without it. */
  seconds?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cable_mm2 } = setup;
  const wireKey = wires.join(" ");
  const lines = useMemo(() => {
    const at = (wire_mm: number): Setup => ({ wire_mm, cable_mm2, current_a: LEAST_A });
    const each = wireKey.split(" ").map(Number);
    return { wires: each.map((mm) => curve(at(mm), "melt_s")), cable: curve(at(each[0]), "cable_s") };
  }, [cable_mm2, wireKey]);
  const x = across(setup.current_a);
  return (
    <ChartFrame label={label}>
      {seconds !== undefined && (
        <line
          x1={x}
          y1={CHART.top}
          x2={x}
          y2={CHART.base}
          stroke={hue(NOW_HUE)}
          strokeWidth={1.5}
          strokeOpacity={0.6}
        />
      )}
      <polyline points={lines.cable} fill="none" stroke={hue(CABLE_HUE)} strokeWidth={2.4} strokeDasharray="6 4" />
      {lines.wires.map((points, i) => (
        <polyline key={wires[i]} points={points} fill="none" stroke={hue(WIRE_HUE + i)} strokeWidth={2.4} />
      ))}
      {wires.map((mm, i) => (
        <Key key={mm} row={i} colour={hue(WIRE_HUE + i)}>
          {t("experiments.fuse.chart.wire", { mm: formatSig(mm, locale) })}
        </Key>
      ))}
      <Key row={wires.length} colour={hue(CABLE_HUE)} dash="6 4">
        {t("experiments.fuse.chart.cable", { mm2: formatSig(cable_mm2, locale) })}
      </Key>
      {seconds !== undefined && seconds > 0 && (
        <circle data-testid="now" cx={x} cy={up(seconds)} r={5} fill={hue(NOW_HUE)} stroke="currentColor" />
      )}
    </ChartFrame>
  );
}

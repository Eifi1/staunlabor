/**
 * The drawings of the page of the capacitor that is full in seconds: `SceneView`, `EnergyChart`, `LayerView`, and the time
 * as they write it.
 *
 * Apart from `supercapacitor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `supercapacitor-sections.tsx` the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/supercapacitor.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CELLS, figures, LEAST_W, moment, MOST_W, type Setup } from "./simulate/supercapacitor";
import { STAGE, VIEW_FRAME } from "./stage";

/** The capacitor, the battery and where the play is wear these hues, in both drawings. */
const CAP_HUE = 0;
const BATTERY_HUE = 1;
const NOW_HUE = 3;

/** A time in the unit that suits it: seconds, minutes from a minute and a half on, hours from an hour and a half on. */
export function timeParts(seconds: number): { value: number; unit: string; digits: number } {
  const [value, unit] =
    seconds < 99.5 ? [seconds, "s"] : seconds < 5400 ? [seconds / 60, "min"] : [seconds / 3600, "h"];
  return { value, unit, digits: value < 9.95 ? 1 : 0 };
}

export function timeText(seconds: number, locale: string): string {
  const { value, unit, digits } = timeParts(seconds);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

/** The scene in its own units, narrow so that its words are read on a phone: the capacitor's middle on the left, the
 *  battery's on the right, the charger between them. Both stores to one scale, 0.8 to a millimetre. */
const SCENE = { width: 360, height: 262, cap: 80, battery: 286, middle: 178 };
const BODY = { top: 50, height: 110 };
const CAN_WIDTH = 48;
const CELL = { width: 15, height: 52, gap: 3, step: 18, row: 58 };

/** One body with what is in it, filled from below. */
function Body({
  x,
  y,
  width,
  height,
  level,
  hue,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  level: number;
  hue: string;
}) {
  return (
    <>
      <rect x={x + width / 2 - width / 6} y={y - 4} width={width / 3} height={4} className="fill-current" />
      <rect x={x} y={y + height * (1 - level)} width={width} height={height * level} fill={hue} fillOpacity={0.75} />
      <rect x={x} y={y} width={width} height={height} rx={3} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </>
  );
}

/** A store's name and weight above it, its level, voltage and time below. */
function Words({
  x,
  name,
  mass,
  level,
  volt,
  ready,
}: {
  x: number;
  name: string;
  mass: string;
  level: number;
  volt: number;
  ready: string;
}) {
  const locale = useLocale();
  return (
    <g textAnchor="middle" fontSize={12} className="fill-current">
      <text x={x} y={16}>
        {name}
      </text>
      <text x={x} y={32} fontSize={11}>
        {mass}
      </text>
      <text x={x} y={181} fontSize={16} fontWeight={600}>
        {`${formatNumber(100 * level, 0, locale)}\u00a0%`}
      </text>
      <text x={x} y={199}>{`${formatNumber(volt, 2, locale)}\u00a0V`}</text>
      <text x={x} y={217} fontWeight={600}>
        {ready}
      </text>
    </g>
  );
}

/** The line between the box in the middle and a store, its arrow the way the energy goes; dashed where nothing flows. */
function Line({ from, to, flows }: { from: number; to: number; flows: boolean }) {
  const y = 107;
  const back = from < to ? -7 : 7;
  return (
    <g stroke="currentColor" fill="none" strokeWidth={2}>
      <line x1={from} y1={y} x2={to} y2={y} strokeDasharray={flows ? undefined : "3 4"} />
      {flows && <polyline points={`${to + back},${y - 5} ${to},${y} ${to + back},${y + 5}`} />}
    </g>
  );
}

/** Both stores at one line, how full each is and what its terminals show, so long after the start. */
export function SceneView({ setup, seconds, on }: { setup: Setup; seconds: number; on: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.supercapacitor.${key}`);
  const now = moment(setup, seconds);
  const shown = useMemo(() => figures(setup), [setup]);
  const fill = setup.task === "fill";
  const { cap, battery, middle } = SCENE;
  const box = { left: middle - 30, right: middle + 30 };
  const capDone = on && seconds >= shown.cap_s;
  const batteryDone = on && shown.battery_s !== null && seconds >= shown.battery_s;
  /** Where a line ends on the box's side and on the store's, the way the energy goes. */
  const way = (atBox: number, atStore: number) => (fill ? { from: atBox, to: atStore } : { from: atStore, to: atBox });
  const cells = Array.from({ length: CELLS }, (_, i) => ({
    x: battery - (5 * CELL.step - CELL.gap) / 2 + (i % 5) * CELL.step,
    y: BODY.top + Math.floor(i / 5) * CELL.row,
  }));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={p("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Body
        x={cap - CAN_WIDTH / 2}
        y={BODY.top}
        width={CAN_WIDTH}
        height={BODY.height}
        level={now.cap_level}
        hue={hue(CAP_HUE)}
      />
      {cells.map(({ x, y }) => (
        <Body
          key={`${x} ${y}`}
          x={x}
          y={y}
          width={CELL.width}
          height={CELL.height}
          level={now.battery_level}
          hue={hue(BATTERY_HUE)}
        />
      ))}
      <Line {...way(box.left - 3, cap + CAN_WIDTH / 2 + 4)} flows={on && !capDone} />
      <Line {...way(box.right + 3, battery - 48)} flows={on && !batteryDone && shown.battery_s !== null} />
      <rect x={box.left} y={90} width={60} height={34} rx={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <g textAnchor="middle" fontSize={12} className="fill-current">
        <text x={middle} y={82} fontSize={11}>
          {p(fill ? "scene.charger" : "scene.load")}
        </text>
        <text x={middle} y={111}>{`${formatNumber(setup.power_w, 0, locale)}\u00a0W`}</text>
        <text data-testid="clock" x={SCENE.width / 2} y={248} fontSize={16} fontWeight={600}>
          {timeText(seconds, locale)}
        </text>
      </g>
      <Words
        x={cap}
        name={p("scene.cap")}
        mass={p("scene.cap_mass")}
        level={now.cap_level}
        volt={now.cap_v}
        ready={capDone ? `✓ ${timeText(shown.cap_s, locale)}` : ""}
      />
      <Words
        x={battery}
        name={p("scene.battery")}
        mass={p("scene.battery_mass")}
        level={now.battery_level}
        volt={now.battery_v}
        ready={batteryDone && shown.battery_s !== null ? `✓ ${timeText(shown.battery_s, locale)}` : ""}
      />
    </svg>
  );
}

const CHART = { width: 360, height: 252, left: 40, right: 316, top: 38, base: 208 };
const LEAST_WH = 1;
const MOST_WH = 200;
const POWERS = [10, 100, 1000] as const;
const ENERGIES = [1, 10, 100] as const;
/** The slanting lines: how long the energy lasts along each, s. */
const TIMES = [36_000, 3600, 600, 60, 10] as const;
const STEPS = 60;

const across = (watt: number) =>
  CHART.left + (Math.log(watt / LEAST_W) / Math.log(MOST_W / LEAST_W)) * (CHART.right - CHART.left);
const up = (wh: number) =>
  CHART.base - (Math.log(wh / LEAST_WH) / Math.log(MOST_WH / LEAST_WH)) * (CHART.base - CHART.top);

/** A store's curve over the power, up to the most it gives. */
function curve(gives: "cap_wh" | "battery_wh", most: number): string {
  return Array.from({ length: STEPS + 1 }, (_, i) => Math.min(most, LEAST_W * (most / LEAST_W) ** (i / STEPS)))
    .map((power_w) => `${across(power_w).toFixed(1)},${up(figures({ task: "drain", power_w })[gives]).toFixed(1)}`)
    .join(" ");
}

/** A line along which the energy lasts equally long, with its time where it leaves the chart, above or on the right. */
function TimeLine({ seconds }: { seconds: number }) {
  const locale = useLocale();
  const watt = (wh: number) => (wh * 3600) / seconds;
  const from = Math.max(LEAST_W, watt(LEAST_WH));
  const to = Math.min(MOST_W, watt(MOST_WH));
  const wh = (power: number) => (power * seconds) / 3600;
  const above = to < MOST_W;
  return (
    <>
      <line
        x1={across(from)}
        y1={up(wh(from))}
        x2={across(to)}
        y2={up(wh(to))}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeDasharray="3 3"
      />
      <text
        x={above ? across(to) : CHART.right + 5}
        y={above ? CHART.top - 5 : up(wh(to)) + 4}
        textAnchor={above ? "middle" : "start"}
      >
        {timeText(seconds, locale).replace(/[.,]0(?=\u00a0)/, "")}
      </text>
    </>
  );
}

/** The chart's axes, their marks and the slanting lines. */
function ChartFrame({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.supercapacitor.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {ENERGIES.map((wh) => (
          <g key={wh}>
            <line x1={left} y1={up(wh)} x2={right} y2={up(wh)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 5} y={up(wh) + 4} textAnchor="end">
              {formatNumber(wh, 0, locale)}
            </text>
          </g>
        ))}
        {POWERS.map((watt) => (
          <g key={watt}>
            <line x1={across(watt)} y1={base} x2={across(watt)} y2={base + 4} stroke="currentColor" />
            <text x={across(watt)} y={base + 16} textAnchor="middle">
              {formatNumber(watt, 0, locale)}
            </text>
          </g>
        ))}
        {TIMES.map((seconds) => (
          <TimeLine key={seconds} seconds={seconds} />
        ))}
        <text x={6} y={14}>
          {t("experiments.supercapacitor.chart.energy")}
        </text>
        <text x={right} y={CHART.height - 8} textAnchor="end">
          {t("experiments.supercapacitor.chart.power")}
        </text>
      </g>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {children}
    </svg>
  );
}

/** A curve's name, on a ground of its own where a slanting line passes behind it. */
function Name({ y, children }: { y: number; children: ReactNode }) {
  return (
    <text
      x={CHART.left + 8}
      y={y}
      fontSize={12}
      fontWeight={600}
      className="fill-current"
      stroke="var(--bg-surface-2)"
      strokeWidth={5}
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** What each store gives at which power (a Ragone plot), both axes logarithmic, and the play's power on it. */
export function EnergyChart({ power }: { power: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { shown, lines } = useMemo(() => {
    const at = figures({ task: "drain", power_w: power });
    return { shown: at, lines: { cap: curve("cap_wh", MOST_W), battery: curve("battery_wh", at.battery_most_w) } };
  }, [power]);
  const x = across(power);
  const dots = [
    { key: "cap", wh: shown.cap_wh, colour: hue(CAP_HUE) },
    { key: "battery", wh: shown.battery_wh, colour: hue(BATTERY_HUE) },
  ];
  return (
    <ChartFrame>
      <line x1={x} y1={CHART.top} x2={x} y2={CHART.base} stroke={hue(NOW_HUE)} strokeWidth={1.5} strokeOpacity={0.7} />
      <polyline points={lines.cap} fill="none" stroke={hue(CAP_HUE)} strokeWidth={2.6} />
      <polyline points={lines.battery} fill="none" stroke={hue(BATTERY_HUE)} strokeWidth={2.6} />
      {dots
        .filter(({ wh }) => wh > 0)
        .map(({ key, wh, colour }) => (
          <circle key={key} data-testid={`gives-${key}`} cx={x} cy={up(wh)} r={5} fill={colour} stroke="currentColor" />
        ))}
      <Name y={up(LEAST_WH * 3.4)}>{t("experiments.supercapacitor.chart.cap")}</Name>
      <Name y={up(48)}>{t("experiments.supercapacitor.chart.battery")}</Name>
    </ChartFrame>
  );
}

/** The two charged surfaces and their ions, not to scale: the carbon ends at `carbon`, its ions stand at `ions`. */
const LAYER = { width: 360, height: 196, top: 30, base: 150, carbon: 74, ions: 90 };
const ROWS = [46, 68, 90, 112, 134] as const;
/** Ions on their own in the middle: x, y, charge. */
const LOOSE = [
  [138, 60, "+"],
  [152, 118, "−"],
  [212, 74, "−"],
  [224, 130, "+"],
] as const;

function Ion({ x, y, sign }: { x: number; y: number; sign: string }) {
  const hue = useChartHue();
  return (
    <>
      <circle
        cx={x}
        cy={y}
        r={9}
        fill={hue(sign === "+" ? NOW_HUE : CAP_HUE)}
        fillOpacity={0.3}
        stroke="currentColor"
      />
      <text x={x} y={y + 4.5} textAnchor="middle" fontSize={13} className="fill-current">
        {sign}
      </text>
    </>
  );
}

/** What makes the gap so small: before each charged carbon surface a layer of ions of the other charge. */
export function LayerView() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.supercapacitor.${key}`);
  const { width, height, top, base, carbon, ions } = LAYER;
  const sides = [
    { key: "left", mirror: (x: number) => x, inside: "−", outside: "+" },
    { key: "right", mirror: (x: number) => width - x, inside: "+", outside: "−" },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={p("view_layer")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {sides.map(({ key, mirror, inside, outside }) => (
        <g key={key}>
          <rect
            x={Math.min(mirror(8), mirror(carbon))}
            y={top}
            width={carbon - 8}
            height={base - top}
            className="fill-current"
            fillOpacity={0.25}
          />
          <g textAnchor="middle" className="fill-current">
            {ROWS.map((y) => (
              <text key={y} x={mirror(carbon - 9)} y={y + 5} fontSize={15} fontWeight={600}>
                {inside}
              </text>
            ))}
            <text x={mirror(41)} y={20} fontSize={12}>
              {p("layer.carbon")}
            </text>
          </g>
          {ROWS.map((y) => (
            <Ion key={y} x={mirror(ions)} y={y} sign={outside} />
          ))}
        </g>
      ))}
      {LOOSE.map(([x, y, sign]) => (
        <Ion key={x} x={x} y={y} sign={sign} />
      ))}
      <line x1={width / 2} y1={top} x2={width / 2} y2={base} stroke="currentColor" strokeDasharray="4 4" />
      <g stroke="currentColor">
        <line x1={carbon - 9} y1={base + 4} x2={carbon - 9} y2={base + 16} />
        <line x1={ions} y1={base + 4} x2={ions} y2={base + 16} />
        <line x1={carbon - 9} y1={base + 10} x2={ions} y2={base + 10} />
      </g>
      <g fontSize={12} className="fill-current">
        <text x={width / 2} y={20} textAnchor="middle">
          {p("layer.liquid")}
        </text>
        <text x={carbon - 9} y={base + 33}>
          {p("layer.gap")}
        </text>
      </g>
    </svg>
  );
}

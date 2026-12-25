/**
 * The drawings of the page of the Peltier module: `SceneView`, `HeatView`, `CurrentChart`, `PricesView`.
 *
 * Apart from `peltier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `peltier-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/peltier.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST_A, plates, prices, ROOM_C, SHEET_A, type PeltierFigures, type Setup } from "./simulate/peltier";
import { STAGE, VIEW_FRAME } from "./stage";

/** What is cold, warm, the load and the electricity wear these hues, in every drawing. */
const LOAD_HUE = 0;
const HOT_HUE = 1;
const COLD_HUE = 2;
const WORK_HUE = 4;
const COPPER = "#b87333";

const share = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** A temperature in whole degrees, never "−0". */
export const wholeC = (celsius: number, locale: string) => formatNumber(Math.round(celsius) + 0, 0, locale);

/** The scene in its own units, narrow so that its words are read on a phone. */
const SCENE = { width: 360, height: 290, left: 20, right: 340 };
const PLATE = { left: 46, width: 268, tall: 16 };
const TOP_Y = 32;
const LEGS = { top: 48, base: 150, width: 28, first: 60, step: 42.4 };
/** The carriers in a leg: how many, how far apart, and where the first stands. */
const CARRIERS = { each: 3, apart: 25, from: 63, radius: 5.5 };
const LEG_NUMBERS = [0, 1, 2, 3, 4, 5] as const;
const legX = (n: number) => LEGS.first + n * LEGS.step;

/** A ceramic plate that wears its temperature: the colder or the warmer than the room, the fuller its colour. */
function Plate({ y, celsius, name }: { y: number; celsius: number; name: string }) {
  const hue = useChartHue();
  const box = { x: PLATE.left, y, width: PLATE.width, height: PLATE.tall, rx: 2 };
  const colder = celsius < ROOM_C;
  return (
    <g data-testid={name}>
      <rect {...box} fill="var(--bg-surface-2)" />
      <rect
        {...box}
        fill={hue(colder ? COLD_HUE : HOT_HUE)}
        fillOpacity={0.9 * share(Math.abs(celsius - ROOM_C), 0, colder ? 45 : 75)}
        stroke="currentColor"
      />
    </g>
  );
}

/** The legs between the plates, joined by copper in one long row, and the carriers that wander down in all of them. */
function Legs({ phase }: { phase: number }) {
  const hue = useChartHue();
  const { top, base, width } = LEGS;
  const bridge = (from: number, to: number, y: number) => (
    <rect key={`${from} ${y}`} x={from} y={y} width={to - from} height={7} fill={COPPER} />
  );
  return (
    <>
      {LEG_NUMBERS.map((n) => {
        const holes = n % 2 === 1;
        const x = legX(n);
        const middle = x + width / 2;
        return (
          <g key={n}>
            <rect
              x={x}
              y={top}
              width={width}
              height={base - top}
              fill={hue(holes ? WORK_HUE : LOAD_HUE)}
              fillOpacity={0.3}
            />
            {Array.from({ length: CARRIERS.each }, (_, k) => {
              const y = CARRIERS.from + ((phase + k * CARRIERS.apart) % (CARRIERS.each * CARRIERS.apart));
              return (
                <g key={k} stroke="currentColor" strokeWidth={1.4}>
                  <circle cx={middle} cy={y} r={CARRIERS.radius} fill="var(--bg-surface-2)" />
                  <line x1={middle - 3} y1={y} x2={middle + 3} y2={y} />
                  {holes && <line x1={middle} y1={y - 3} x2={middle} y2={y + 3} />}
                </g>
              );
            })}
          </g>
        );
      })}
      {[0, 2, 4].map((n) => bridge(legX(n), legX(n + 1) + width, top))}
      {[1, 3].map((n) => bridge(legX(n), legX(n + 1) + width, base - 7))}
      {bridge(PLATE.left - 26, legX(0) + width, base - 7)}
      {bridge(legX(5), PLATE.left + PLATE.width + 26, base - 7)}
    </>
  );
}

/** The module between its cold plate and the heat sink, and in words how warm each is and what goes in and out. */
export function SceneView({ setup, shown, phase }: { setup: Setup; shown: PeltierFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right } = SCENE;
  const s = (key: string) => t(`experiments.peltier.scene.${key}`);
  // Whole watts, never "−0": the module that supplies some tenths of one shows 0 here, the figure beside it says how much.
  const watts = (w: number) => `${formatNumber(Math.round(w) + 0, 0, locale)}\u00a0W`;
  const rows: [number, string, string][] = [
    [22, s("cold"), `${wholeC(shown.cold_c, locale)}\u00a0°C`],
    [218, s("hot"), `${wholeC(shown.hot_c, locale)}\u00a0°C`],
    [239, s("current"), `${formatNumber(setup.current_a, 1, locale)}\u00a0A`],
    [260, s("drawn"), watts(shown.drawn_w)],
    [281, s("given"), watts(shown.given_w)],
  ];
  const under = LEGS.base + PLATE.tall;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.peltier.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(([y, name, value]) => (
        <g key={y} className="fill-current" fontSize={13}>
          <text x={left} y={y}>
            {name}
          </text>
          <text x={right} y={y} textAnchor="end" fontWeight={600}>
            {value}
          </text>
        </g>
      ))}
      <Legs phase={phase} />
      <Plate y={TOP_Y} celsius={shown.cold_c} name="cold" />
      <Plate y={LEGS.base} celsius={shown.hot_c} name="hot" />
      <g className="fill-current" fillOpacity={0.45}>
        <rect x={PLATE.left} y={under} width={PLATE.width} height={6} />
        {Array.from({ length: 14 }, (_, n) => (
          <rect key={n} x={PLATE.left + n * 20.3} y={under + 6} width={4} height={26} />
        ))}
      </g>
    </svg>
  );
}

/** The plate's heat: a bar for what leaves it, one as long for what comes to it, and a line for each part. */
const HEAT = { width: 360, height: 186, left: 20, right: 340, most: 180, tall: 18, out: 24, into: 72 };

export function HeatView({ setup, shown }: { setup: Setup; shown: PeltierFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.peltier.heat.${key}`);
  const back = Math.max(0, shown.leak_w);
  const away = Math.max(0, -shown.leak_w);
  const length = (w: number) => share(w, 0, HEAT.most) * (HEAT.right - HEAT.left);
  const parts = [
    { key: "lifted", watts: shown.lifted_w, from: 0, y: HEAT.out, fill: hue(COLD_HUE) },
    { key: "load", watts: setup.load_w, from: 0, y: HEAT.into, fill: hue(LOAD_HUE) },
    { key: "heating", watts: shown.heating_w, from: setup.load_w, y: HEAT.into, fill: hue(WORK_HUE) },
    away > 0
      ? { key: "away", watts: away, from: shown.lifted_w, y: HEAT.out, fill: hue(HOT_HUE) }
      : { key: "back", watts: back, from: setup.load_w + shown.heating_w, y: HEAT.into, fill: hue(HOT_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${HEAT.width} ${HEAT.height}`}
      role="img"
      aria-label={t("experiments.peltier.view_heat")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={12.5} fontWeight={600}>
        <text x={HEAT.left} y={HEAT.out - 7}>
          {s("out")}
        </text>
        <text x={HEAT.left} y={HEAT.into - 7}>
          {s("into")}
        </text>
      </g>
      {parts.map(({ key, watts, from, y, fill }, n) => {
        const line = 112 + 20 * n;
        return (
          <g key={key} data-testid={`heat-${key}`} data-watts={watts.toFixed(1)}>
            <rect x={HEAT.left + length(from)} y={y} width={length(watts)} height={HEAT.tall} fill={fill} />
            <rect x={HEAT.left} y={line - 10} width={11} height={11} fill={fill} />
            <g className="fill-current" fontSize={12.5}>
              <text x={HEAT.left + 18} y={line}>
                {s(key)}
              </text>
              <text x={HEAT.right} y={line} textAnchor="end">
                {`${formatNumber(watts, 1, locale)}\u00a0W`}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** Above the plot stand the curves' names, so that no curve runs through them. */
const CHART = { width: 340, height: 262, left: 58, right: 324, top: 44, base: 218 };
const DEGREES = [-50, -25, 0, 25, 50, 75, 100] as const;
const [LOWEST_C, HIGHEST_C] = [DEGREES[0], 100];
const AMPS = [0, 2, 4, 6, 8, 10] as const;
const STEPS = 100;

const across = (amps: number) => CHART.left + (amps / MOST_A) * (CHART.right - CHART.left);
const up = (celsius: number) => CHART.base - share(celsius, LOWEST_C, HIGHEST_C) * (CHART.base - CHART.top);

function Key({ row, colour, dash, children }: { row: number; colour: string; dash?: string; children: ReactNode }) {
  const y = 15 + 16 * row;
  return (
    <>
      <line x1={118} y1={y - 4} x2={138} y2={y - 4} stroke={colour} strokeWidth={2.6} strokeDasharray={dash} />
      <text x={144} y={y} fontSize={11.5} className="fill-current">
        {children}
      </text>
    </>
  );
}

/** Both plates' temperatures over the current, for the load and the heat sink set; a ring at the coldest point, a dot at
 *  the play's current. What lies above 100 °C is left out. */
export function CurrentChart({ setup, shown }: { setup: Setup; shown: PeltierFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const lines = useMemo(() => {
    const points = Array.from({ length: STEPS + 1 }, (_, i) => {
      const amps = (i / STEPS) * MOST_A;
      return [amps, ...plates(setup, amps)] as const;
    });
    const drawn = (which: 1 | 2) =>
      points
        .filter((point) => point[which] <= HIGHEST_C)
        .map((point) => `${across(point[0]).toFixed(1)},${up(point[which]).toFixed(1)}`)
        .join(" ");
    return { cold: drawn(1), hot: drawn(2) };
  }, [setup]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.peltier.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11.5} className="fill-current">
        {DEGREES.map((c) => (
          <g key={c}>
            <line
              x1={left}
              y1={up(c)}
              x2={right}
              y2={up(c)}
              stroke="currentColor"
              strokeOpacity={c === ROOM_C ? 0.8 : 0.15}
            />
            <text x={left - 6} y={up(c) + 4} textAnchor="end">
              {`${formatNumber(c, 0, locale)}\u00a0°C`}
            </text>
          </g>
        ))}
        {AMPS.map((amps) => (
          <g key={amps}>
            <line x1={across(amps)} y1={base} x2={across(amps)} y2={base + 4} stroke="currentColor" />
            <text x={across(amps)} y={base + 17} textAnchor="middle">
              {formatNumber(amps, 0, locale)}
            </text>
          </g>
        ))}
        <text x={right} y={CHART.height - 8} textAnchor="end">
          {t("experiments.peltier.chart.axis_current")}
        </text>
      </g>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <Key row={0} colour={hue(COLD_HUE)}>
        {t("experiments.peltier.chart.cold")}
      </Key>
      <Key row={1} colour={hue(HOT_HUE)} dash="6 4">
        {t("experiments.peltier.chart.hot")}
      </Key>
      <polyline points={lines.hot} fill="none" stroke={hue(HOT_HUE)} strokeWidth={2.4} strokeDasharray="6 4" />
      <polyline points={lines.cold} fill="none" stroke={hue(COLD_HUE)} strokeWidth={2.8} />
      <circle
        cx={across(shown.best_a)}
        cy={up(shown.best_c)}
        r={8}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <circle
        data-testid="now"
        cx={across(setup.current_a)}
        cy={up(shown.cold_c)}
        r={4.5}
        fill={hue(COLD_HUE)}
        stroke="currentColor"
      />
    </svg>
  );
}

/** What 10 W of cold cost in electricity, three ways: a bar for each. */
const PRICES = { width: 360, height: 158, left: 20, right: 340, most: 20, step: 48 };

export function PricesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const cost = useMemo(() => prices(), []);
  const moduleAt = (amps: number) =>
    t("experiments.peltier.prices.module", { amps: `${formatNumber(amps, 1, locale)}\u00a0A` });
  const bars: [string, string, number][] = [
    ["gentle", moduleAt(cost.gentle_a), cost.gentle_w],
    ["full", moduleAt(SHEET_A), cost.full_w],
    ["compressor", t("experiments.peltier.prices.compressor"), cost.compressor_w],
  ];
  return (
    <svg
      viewBox={`0 0 ${PRICES.width} ${PRICES.height}`}
      role="img"
      aria-label={t("experiments.peltier.view_prices")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(([key, name, watts], n) => (
        <g key={key} className="fill-current" fontSize={12.5}>
          <text x={PRICES.left} y={22 + n * PRICES.step}>
            {name}
          </text>
          <text x={PRICES.right} y={22 + n * PRICES.step} textAnchor="end" fontWeight={600}>
            {`${formatNumber(watts, 1, locale)}\u00a0W`}
          </text>
          <rect
            x={PRICES.left}
            y={29 + n * PRICES.step}
            width={share(watts, 0, PRICES.most) * (PRICES.right - PRICES.left)}
            height={14}
            fill={hue(WORK_HUE)}
          />
        </g>
      ))}
    </svg>
  );
}

/**
 * The drawings of the catalyst's page: `ChannelView`, `HeatChart`, `AirChart`, `HillView`.
 *
 * Apart from `catalyst-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `catalyst-sections.tsx` the text below it, and this file the drawings.
 * What is converted, where in the channel and at which heat, is the port's (`simulate/catalyst.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BARE_BARRIER_CAL,
  CALORIE,
  COATED_BARRIER_J,
  COLDEST_C,
  HOTTEST_C,
  LEANEST,
  RICHEST,
  converted,
  type CatalystFigures,
  type Setup,
} from "./simulate/catalyst";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: carbon monoxide's curve and way, nitric oxide's, the oxygen in a molecule, the coating. */
const CO_HUE = 1;
const NO_HUE = 2;
const OXYGEN_HUE = 3;
const COAT_HUE = 4;

/** The scene: the block with five of its channels, cut open lengthwise. */
const SCENE = { width: 560, height: 236, left: 130, right: 430, top: 44, lane: 27, lanes: 5 } as const;
const BLOCK_BOTTOM = SCENE.top + SCENE.lanes * SCENE.lane;
/** How many groups of molecules are under way, and how much of the drawing's width one crosses in a second. */
const GROUPS = 40;
const SPEED = 0.16;
/** Half the distance between the two atoms of a molecule, and an atom's size. */
const BOND = 3.4;
const ATOM = 4;

const part = (v: number) => v - Math.floor(v);

/** One molecule: its atoms from left to right, `O` in the oxygen's colour, `N` in the nitrogen's, `C` dark. */
function Molecule({ x, y, atoms }: { x: number; y: number; atoms: string }) {
  const hue = useChartHue();
  const colour = { O: hue(OXYGEN_HUE), N: hue(NO_HUE), C: "currentColor" };
  return (
    <>
      {[...atoms].map((atom, i) => (
        <circle
          key={i}
          cx={x + (2 * i - atoms.length + 1) * BOND}
          cy={y}
          r={ATOM}
          fill={colour[atom as keyof typeof colour]}
          stroke="currentColor"
          strokeWidth={0.7}
        />
      ))}
    </>
  );
}

/**
 * The groups of molecules at `clock`: every other one a CO, which becomes CO₂, or two NO, which become
 * one N₂. Each has a lot of its own, new on every passage: it is converted where the part converted by
 * then exceeds it, so that as many come out changed as the engine says.
 */
function Flow({ setup, clock }: { setup: Setup; clock: number }) {
  return (
    <g>
      {Array.from({ length: GROUPS }, (_, i) => {
        const ran = part(i * 0.618034) + clock * SPEED;
        const lot = part(i * 0.754878 + Math.floor(ran) * 0.56984 + 0.31);
        const x = 14 + part(ran) * (SCENE.width - 28);
        const y = SCENE.top + SCENE.lane * ((i % SCENE.lanes) + 0.5);
        const way = Math.min(1, Math.max(0, (x - SCENE.left) / (SCENE.right - SCENE.left)));
        const done = converted(setup, way);
        if (i % 2 === 0) return <Molecule key={i} x={x} y={y} atoms={done.co > lot ? "OCO" : "CO"} />;
        if (done.no > lot) return <Molecule key={i} x={x} y={y} atoms="NN" />;
        return (
          <g key={i}>
            <Molecule x={x - 4} y={y - 4.8} atoms="NO" />
            <Molecule x={x + 4} y={y + 4.8} atoms="ON" />
          </g>
        );
      })}
    </g>
  );
}

/** What goes in and what comes out, each molecule beside its name. */
function SceneLegend() {
  const items = [
    { x: 24, atoms: "CO", name: "CO" },
    { x: 80, atoms: "NO", name: "NO" },
    { x: 440, atoms: "OCO", name: "CO₂" },
    { x: 510, atoms: "NN", name: "N₂" },
  ];
  return (
    <g fontSize={13} className="fill-current">
      {items.map(({ x, atoms, name }) => (
        <g key={name}>
          <Molecule x={x} y={BLOCK_BOTTOM + 22} atoms={atoms} />
          <text x={x + 6.5 * atoms.length} y={BLOCK_BOTTOM + 26.5}>
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Exhaust from left to right through five channels of the honeycomb, the walls glowing with their heat. */
export function ChannelView({ setup, shown, clock }: { setup: Setup; shown: CatalystFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.catalyst.scene.${key}`, o);
  const percent = (value: number) => formatNumber(100 * value, 0, locale);
  const heat = (setup.temperature_c - COLDEST_C) / (HOTTEST_C - COLDEST_C);
  const coated = setup.wall === "coated";
  const width = SCENE.right - SCENE.left;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.catalyst.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={width}
        height={BLOCK_BOTTOM - SCENE.top}
        fill={hue(CO_HUE)}
        fillOpacity={0.45 * heat}
      />
      {Array.from({ length: SCENE.lanes + 1 }, (_, i) => (
        <g key={i}>
          <rect
            x={SCENE.left}
            y={SCENE.top + i * SCENE.lane - 2.5}
            width={width}
            height={5}
            fill={coated ? hue(COAT_HUE) : "none"}
          />
          <line
            x1={SCENE.left}
            y1={SCENE.top + i * SCENE.lane}
            x2={SCENE.right}
            y2={SCENE.top + i * SCENE.lane}
            stroke="currentColor"
            strokeWidth={2}
          />
        </g>
      ))}
      <Flow setup={setup} clock={clock} />
      <SceneLegend />
      <g fontSize={13} className="fill-current">
        <text x={10} y={23}>
          {w("state", {
            degrees: formatNumber(setup.temperature_c, 0, locale),
            air: formatNumber(setup.air_ratio, 3, locale),
          })}
        </text>
        <text x={SCENE.width - 10} y={23} textAnchor="end" fontWeight={600}>
          {w("out", { co: percent(shown.converted_co), no: percent(shown.converted_no) })}
        </text>
        <text x={(SCENE.left + SCENE.right) / 2} y={BLOCK_BOTTOM + 26.5} textAnchor="middle">
          {w(setup.wall)}
        </text>
        <text x={10} y={SCENE.height - 6}>
          {w("in")}
        </text>
        <text x={SCENE.width - 10} y={SCENE.height - 6} textAnchor="end">
          {w("leaves")}
        </text>
      </g>
    </svg>
  );
}

/** Both charts' frame, in its own units. */
const CHART = { width: 340, height: 206, left: 34, right: 326, top: 24, base: 146 } as const;
const STEPS = 120;
const LEGEND_Y = CHART.height - 9;

const across = (value: number, from: number, to: number) =>
  CHART.left + ((value - from) / (to - from)) * (CHART.right - CHART.left);
const up = (share: number) => CHART.base - share * (CHART.base - CHART.top);

function curve(from: number, to: number, height: (value: number) => number): string {
  return Array.from({ length: STEPS + 1 }, (_, i) => from + (i / STEPS) * (to - from))
    .map((value) => `${across(value, from, to).toFixed(1)},${up(height(value)).toFixed(1)}`)
    .join(" ");
}

/** The axes with 0, 50 and 100 %, the ticks along the foot and both axes' words. */
function Axes({ label, foot, ticks }: { label: string; foot: string; ticks: { x: number; text: string }[] }) {
  return (
    <>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {label}
        </text>
        {[0, 50, 100].map((percent) => (
          <text key={percent} x={CHART.left - 8} y={up(percent / 100) + 3} textAnchor="end">
            {percent}
          </text>
        ))}
        {ticks.map(({ x, text }) => (
          <text key={text} x={x} y={CHART.base + 17} textAnchor="middle">
            {text}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 31} textAnchor="end">
          {foot}
        </text>
      </g>
    </>
  );
}

/** How much of the CO is gone at each temperature, with the coating and without; the ring is the reader's. */
export function HeatChart({ setup, shown }: { setup: Setup; shown: CatalystFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.catalyst.heat.${key}`);
  const at = (wall: Setup["wall"]) => (temperature_c: number) => converted({ ...setup, temperature_c, wall }).co;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.catalyst.view_heat")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        label={w("axis")}
        foot={w("foot")}
        ticks={[100, 300, 500, 700, 900].map((degrees) => ({
          x: across(degrees, COLDEST_C, HOTTEST_C),
          text: String(degrees),
        }))}
      />
      <polyline points={curve(COLDEST_C, HOTTEST_C, at("coated"))} fill="none" stroke={hue(CO_HUE)} strokeWidth={2.5} />
      <polyline
        points={curve(COLDEST_C, HOTTEST_C, at("bare"))}
        fill="none"
        stroke={hue(CO_HUE)}
        strokeWidth={2.5}
        strokeDasharray="5 4"
      />
      <circle
        cx={across(setup.temperature_c, COLDEST_C, HOTTEST_C)}
        cy={up(shown.converted_co)}
        r={6}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={10} className="fill-current">
        <line x1={34} y1={LEGEND_Y - 3} x2={56} y2={LEGEND_Y - 3} stroke={hue(CO_HUE)} strokeWidth={2.5} />
        <text x={61} y={LEGEND_Y}>
          {w("coated")}
        </text>
        <line
          x1={186}
          y1={LEGEND_Y - 3}
          x2={208}
          y2={LEGEND_Y - 3}
          stroke={hue(CO_HUE)}
          strokeWidth={2.5}
          strokeDasharray="5 4"
        />
        <text x={213} y={LEGEND_Y}>
          {w("bare")}
        </text>
      </g>
    </svg>
  );
}

/** What is converted of either gas at each mixture, at the reader's heat: the two meet only near λ = 1. */
export function AirChart({ setup, shown }: { setup: Setup; shown: CatalystFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.catalyst.mix.${key}`);
  const at = (gas: "co" | "no") => (air_ratio: number) => converted({ ...setup, air_ratio })[gas];
  const here = across(setup.air_ratio, RICHEST, LEANEST);
  const rings = [
    { key: "co", y: up(shown.converted_co), colour: hue(CO_HUE) },
    { key: "no", y: up(shown.converted_no), colour: hue(NO_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.catalyst.view_mix")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        label={w("axis")}
        foot={w("foot")}
        ticks={[0.98, 0.99, 1, 1.01, 1.02].map((air) => ({
          x: across(air, RICHEST, LEANEST),
          text: formatNumber(air, 2, locale),
        }))}
      />
      <line
        x1={here}
        y1={CHART.top}
        x2={here}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="2 3"
      />
      <polyline points={curve(RICHEST, LEANEST, at("co"))} fill="none" stroke={hue(CO_HUE)} strokeWidth={2.5} />
      <polyline points={curve(RICHEST, LEANEST, at("no"))} fill="none" stroke={hue(NO_HUE)} strokeWidth={2.5} />
      {rings.map(({ key, y, colour }) => (
        <circle key={key} cx={here} cy={y} r={4.5} fill={colour} stroke="currentColor" />
      ))}
      <g fontSize={10} className="fill-current">
        <line x1={34} y1={LEGEND_Y - 3} x2={56} y2={LEGEND_Y - 3} stroke={hue(CO_HUE)} strokeWidth={2.5} />
        <text x={61} y={LEGEND_Y}>
          {w("co")}
        </text>
        <line x1={186} y1={LEGEND_Y - 3} x2={208} y2={LEGEND_Y - 3} stroke={hue(NO_HUE)} strokeWidth={2.5} />
        <text x={213} y={LEGEND_Y}>
          {w("no")}
        </text>
      </g>
    </svg>
  );
}

/** The two hills: where the way starts and ends, its top, and the heights' scale, kJ/mol to a unit. */
const HILL = { width: 340, height: 190, left: 40, right: 300, top: 170, start: 134, end: 166, scale: 1.65 } as const;

/** The way over the hill in the bare gas and over the lower one on the coating, their heights to scale. */
export function HillView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.catalyst.hill.${key}`, o);
  const hills = [
    { key: "bare", height: (BARE_BARRIER_CAL * CALORIE) / 1000, colour: "currentColor", dash: "5 4" },
    { key: "coated", height: COATED_BARRIER_J / 1000, colour: hue(COAT_HUE), dash: undefined },
  ];
  const peak = (height: number) => HILL.start - height / HILL.scale;
  return (
    <svg
      viewBox={`0 0 ${HILL.width} ${HILL.height}`}
      role="img"
      aria-label={t("experiments.catalyst.view_hill")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {hills.map(({ key, height, colour, dash }) => (
        <path
          key={key}
          d={`M 12 ${HILL.start} H ${HILL.left} C ${HILL.left + 65} ${HILL.start}, ${HILL.top - 55} ${peak(height)}, ${HILL.top} ${peak(height)} S ${HILL.right - 65} ${HILL.end}, ${HILL.right} ${HILL.end} H 328`}
          fill="none"
          stroke={colour}
          strokeWidth={2.5}
          strokeDasharray={dash}
        />
      ))}
      <g fontSize={11} className="fill-current">
        {hills.map(({ key, height }) => (
          <text key={key} x={HILL.top} y={peak(height) + (key === "bare" ? -7 : 52)} textAnchor="middle">
            {w(key, { height: formatNumber(height, 0, locale) })}
          </text>
        ))}
        <text x={12} y={HILL.start + 16}>
          {w("start")}
        </text>
        <text x={328} y={HILL.end + 16} textAnchor="end">
          {w("end")}
        </text>
      </g>
    </svg>
  );
}

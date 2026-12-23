/**
 * The drawings of the page on zinc and rust: `DropView` (the scratched sheet under its drop,
 * cut open), `LossChart` (what iron and zinc lose along the drop) and `TafelChart` (which
 * metal gives how much at which potential).
 *
 * Apart from `rust-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `rust-sections.tsx` the text below it. Every depth and
 * rate drawn is the port's (`simulate/rust.ts`); how many dots there are and how fast they
 * go is the drawing's.
 */

import { Fragment, useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  aloneV,
  CELLS,
  COAT_M,
  DAY_S,
  depthM,
  DROP_M,
  givenAM2,
  limitAM2,
  SHEET_M,
  YEAR_S,
  type Coat,
  type RustFigures,
  type Sheet,
} from "./simulate/rust";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: the sheet's top, the scales along and down it (depths five times as large), the drop. */
const SCENE = { width: 560, height: 296, middle: 280, top: 186, perMm: 24, perMmDown: 120, drop: 120, foot: 284 };
const SHEET_PX = SHEET_M * 1000 * SCENE.perMmDown;
const COAT_PX = COAT_M * 1000 * SCENE.perMmDown;
const HALF_PX = (DROP_M / 2) * 1000 * SCENE.perMm;
const ELECTRON_HUE = 0;
const ZINC_HUE = 4;
const IRON_HUE = 1;
const INK = "#1f2937";
const STEEL = "#8b94a3";
const RUST = "#b4531a";
const WATER = "#7dd3fc";
const COATING: Record<Coat, string> = { none: STEEL, zinc: "#cbd5e1", tin: "#e7dcae" };
const SYMBOL: Record<Coat, string> = { none: "", zinc: "Zn", tin: "Sn" };

/** What iron and zinc give along half the drop, A/m² (the port's `losses`). */
interface Lines {
  iron: number[];
  zinc: number[];
}

/** Where cell `k` of the half drop lies, mm from the scratch's middle. */
const mmOf = (k: number) => ((k + 0.5) * (DROP_M / 2) * 1000) / CELLS;
const round = (v: number) => Math.round(v * 10) / 10;

/** A line over the whole drop from its right half: left side mirrored. */
function mirrored(points: [number, number][]): string {
  const left = points.map(([x, y]): [number, number] => [2 * SCENE.middle - x, y]).reverse();
  return [...left, ...points].map(([x, y]) => `${round(x)},${round(y)}`).join(" ");
}

/** The sheet with what is gone from it: the iron's hollow in the scratch, the coat thinner at its edges. */
function SheetBody({ sheet, lines }: { sheet: Sheet; lines: Lines }) {
  const { middle, top, perMm, perMmDown, width } = SCENE;
  const seconds = sheet.days * DAY_S;
  const edge = sheet.coat === "none" ? HALF_PX : (sheet.scratch_mm / 2) * perMm;
  const deep = (metal: "iron" | "zinc", current: number, most: number) =>
    Math.min(most, depthM(metal, current, seconds) * 1000 * perMmDown);
  const iron = lines.iron
    .map((i, k): [number, number] => [middle + mmOf(k) * perMm, top + deep("iron", i, SHEET_PX)])
    .filter(([x]) => x < edge + middle);
  const last = iron[iron.length - 1];
  const hollow: [number, number][] = [...iron, [middle + edge, last[1]], [middle + edge, top]];
  const coat = lines.zinc
    .map((i, k): [number, number] => [middle + mmOf(k) * perMm, top - COAT_PX + deep("zinc", i, COAT_PX)])
    .filter(([x]) => x > middle + edge);
  const line = mirrored(hollow);
  return (
    <g>
      <polygon
        points={`0,${top} ${line} ${width},${top} ${width},${top + SHEET_PX} 0,${top + SHEET_PX}`}
        fill={STEEL}
      />
      {sheet.coat !== "none" &&
        [1, -1].map((side) => {
          const at = (x: number) => (side > 0 ? x : 2 * middle - x);
          const outer: [number, number][] = [
            [middle + edge, top],
            [middle + edge, coat[0]?.[1] ?? top - COAT_PX],
            ...coat,
            [middle + HALF_PX, top - COAT_PX],
            [side > 0 ? width : 2 * middle, top - COAT_PX],
            [side > 0 ? width : 2 * middle, top],
          ];
          return (
            <polygon
              key={side}
              points={outer.map(([x, y]) => `${round(at(x))},${round(y)}`).join(" ")}
              fill={COATING[sheet.coat]}
              stroke={INK}
              strokeWidth={0.6}
            />
          );
        })}
      <polyline
        points={line}
        fill="none"
        stroke={RUST}
        strokeWidth={3}
        strokeOpacity={last[1] - top > 0.5 ? 1 : 0}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** Dots on the move: oxygen down to the metal, ions up from what dissolves, electrons in the sheet. */
function Movers({ sheet, phase }: { sheet: Sheet; phase: number }) {
  const hue = useChartHue();
  const { middle, top, perMm } = SCENE;
  const { coat } = sheet;
  const edge = (sheet.scratch_mm / 2) * perMm;
  const share = (k: number, of: number) => (((phase + k / of) % 1) + 1) % 1;
  const sides = [1, -1] as const;
  const from = coat === "zinc" ? edge + 78 : Math.min(8, edge / 2);
  const to = coat === "zinc" ? edge / 4 : edge + 78;
  const giver = coat === "zinc" ? edge + 14 : coat === "tin" ? edge / 2 : 60;
  return (
    <g>
      {[-190, -110, -38, 38, 110, 190].map((x, k) => (
        <g key={x} transform={`translate(${middle + x} ${top - 74 + 56 * share(k * 5, 7)})`}>
          <circle cx={-3} r={3.4} fill="#ffffff" stroke={INK} strokeWidth={0.8} />
          <circle cx={3} r={3.4} fill="#ffffff" stroke={INK} strokeWidth={0.8} />
        </g>
      ))}
      {sides.flatMap((side) =>
        [0, 1].map((k) => {
          const p = share(k, 2);
          return (
            <circle
              key={`${side}${k}`}
              cx={middle + side * (giver + 10 * p)}
              cy={top - COAT_PX - 4 - 34 * p}
              r={4}
              fill={coat === "zinc" ? hue(ZINC_HUE) : RUST}
              fillOpacity={1 - 0.6 * p}
              stroke={INK}
              strokeWidth={0.6}
            />
          );
        }),
      )}
      {coat !== "none" &&
        sides.flatMap((side) =>
          [0, 1, 2, 3].map((k) => (
            <circle
              key={`e${side}${k}`}
              cx={middle + side * (from + (to - from) * share(k, 4))}
              cy={top + SHEET_PX + 9}
              r={3}
              fill={hue(ELECTRON_HUE)}
            />
          )),
        )}
    </g>
  );
}

/** The words on the scene: the metals, what moves, and at the foot what is gone. */
function SceneWords({ sheet, shown }: { sheet: Sheet; shown: RustFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { middle, top, width, foot } = SCENE;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const lost = [`Fe −${n(shown.iron_mm, 3)} mm`];
  if (sheet.coat === "zinc") lost.push(`Zn −${n(shown.zinc_mm, 3)} mm`);
  const legendAt = 20;
  return (
    <g fontSize={13} className="fill-current">
      {sheet.coat !== "none" && (
        <>
          {/* Above the drop's shoulder, with a line down to the coat: beside the coat the drop is in the way. */}
          <text x={10} y={46}>
            {`${SYMBOL[sheet.coat]}, ${t(`experiments.rust.coats.${sheet.coat}`)}`}
          </text>
          <line x1={18} y1={52} x2={18} y2={top - COAT_PX / 2} stroke="currentColor" strokeWidth={0.8} />
        </>
      )}
      <text x={10} y={top + SHEET_PX / 2 + 5} fill={INK}>
        {`Fe, ${t("experiments.rust.play.sheet")}`}
      </text>
      <text x={middle} y={legendAt} textAnchor="middle">
        {t(`experiments.rust.waters.${sheet.water}`)}
      </text>
      <text x={14} y={foot}>
        {t("experiments.rust.play.days", { days: n(Math.floor(sheet.days), 0) })}
      </text>
      <text x={width - 14} y={foot} textAnchor="end">
        {lost.join(" · ")}
      </text>
    </g>
  );
}

/** What each dot is, beside the drop's shoulders where nothing else stands. */
function Key({ coat }: { coat: Coat }) {
  const hue = useChartHue();
  const { width } = SCENE;
  const rows = [
    { name: "O₂", fill: "#ffffff" },
    { name: coat === "zinc" ? "Zn²⁺" : "Fe²⁺", fill: coat === "zinc" ? hue(ZINC_HUE) : RUST },
    ...(coat === "none" ? [] : [{ name: "e⁻", fill: hue(ELECTRON_HUE) }]),
  ];
  return (
    <g fontSize={13} className="fill-current">
      {rows.map(({ name, fill }, k) => (
        <Fragment key={name}>
          <circle cx={width - 56} cy={18 + 19 * k} r={4.5} fill={fill} stroke="currentColor" strokeWidth={0.8} />
          <text x={width - 46} y={22.5 + 19 * k}>
            {name}
          </text>
        </Fragment>
      ))}
    </g>
  );
}

/**
 * The sheet under its drop, cut open: oxygen on its way down to the metal, ions leaving what
 * dissolves, electrons in the sheet from the metal that gives to the one that only takes;
 * the hollow in the iron and the worn coat to one scale, depths five times as large as widths.
 */
export function DropView({
  sheet,
  shown,
  lines,
  phase,
}: {
  sheet: Sheet;
  shown: RustFigures;
  lines: Lines;
  /** How far the dots have come, in rounds. */
  phase: number;
}) {
  const { t } = useTranslation();
  const clip = useId();
  const { middle, top, drop, width, height } = SCENE;
  const rim = `M${middle - HALF_PX},${top - COAT_PX} C${middle - HALF_PX + 26},${top - drop} ${middle - 150},${top - drop - 14} ${middle},${top - drop - 14} S${middle + HALF_PX - 26},${top - drop} ${middle + HALF_PX},${top - COAT_PX}`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.rust.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={middle - HALF_PX} y={0} width={2 * HALF_PX} height={top + SHEET_PX} />
      </clipPath>
      {/* The water fills what is gone from the sheet, too. */}
      <path
        d={`${rim} L${middle + HALF_PX},${top + SHEET_PX} L${middle - HALF_PX},${top + SHEET_PX} Z`}
        fill={WATER}
        fillOpacity={0.45}
        stroke="currentColor"
        strokeOpacity={0.4}
        clipPath={`url(#${clip})`}
      />
      <SheetBody sheet={sheet} lines={lines} />
      <Movers sheet={sheet} phase={phase} />
      <SceneWords sheet={sheet} shown={shown} />
      <Key coat={sheet.coat} />
    </svg>
  );
}

const CHART = { width: 340, height: 190, left: 40, right: 326, top: 30, base: 150 };

/** The least of 1, 2 or 5 times a power of ten that holds `v`. */
function roofOf(v: number): number {
  const power = 10 ** Math.floor(Math.log10(v));
  return power * ([1, 2, 5].find((m) => m * power >= v) ?? 10);
}

/** What the iron in the scratch and the zinc beside it lose along the drop, mm in a year;
 *  dashed what bare iron would lose. */
export function LossChart({ sheet, shown, lines }: { sheet: Sheet; shown: RustFigures; lines: Lines }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const roof = roofOf(1.05 * Math.max(shown.iron_mm_year, shown.zinc_mm_year, shown.bare_mm_year));
  const half = (DROP_M / 2) * 1000;
  const x = (mm: number) => (CHART.left + CHART.right) / 2 + (mm / half) * ((CHART.right - CHART.left) / 2);
  const y = (mm: number) => CHART.base - (mm / roof) * (CHART.base - CHART.top);
  const year = (metal: "iron" | "zinc", current: number) => 1000 * depthM(metal, current, YEAR_S);
  const c = (key: string) => t(`experiments.rust.chart.${key}`);
  const lineOf = (metal: "iron" | "zinc") =>
    lines[metal].map((i, k) => [mmOf(k), year(metal, i)] as const).filter(([, v]) => v > 0);
  /** From the very middle, where both halves meet: a cell's own place is half a cell beside it. */
  const joined = (points: (readonly [number, number])[]) =>
    points[0]?.[0] === mmOf(0) ? [[0, points[0][1]] as const, ...points] : points;
  const path = (points: (readonly [number, number])[], side: number) =>
    joined(points)
      .map(([mm, v], k) => `${k ? "L" : "M"}${round(x(side * mm))},${round(y(v))}`)
      .join(" ");
  const digits = roof < 1 ? 1 : 0;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rust.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock=""
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(shown.bare_mm_year)}
        x2={CHART.right}
        y2={y(shown.bare_mm_year)}
        stroke={hue(IRON_HUE)}
        strokeDasharray="5 4"
        strokeOpacity={0.8}
      />
      {([1, -1] as const).map((side) => (
        <Fragment key={side}>
          <path d={path(lineOf("zinc"), side)} fill="none" stroke={hue(ZINC_HUE)} strokeWidth={2.2} />
          <path d={path(lineOf("iron"), side)} fill="none" stroke={hue(IRON_HUE)} strokeWidth={2.6} />
        </Fragment>
      ))}
      <g fontSize={10} className="fill-current">
        <text x={6} y={14}>
          {c("axis_loss")}
        </text>
        {[0, roof].map((v) => (
          <text key={v} x={CHART.left - 5} y={y(v) + 3.5} textAnchor="end">
            {formatNumber(v, v ? digits : 0, locale)}
          </text>
        ))}
        {[-half, -half / 2, 0, half / 2, half].map((mm) => (
          <text key={mm} x={x(mm)} y={CHART.base + 13} textAnchor="middle">
            {formatNumber(Math.abs(mm), 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("axis_along")}
        </text>
      </g>
      <Keys
        x={CHART.width - 8}
        rows={[
          { name: c("iron"), hue: IRON_HUE },
          ...(sheet.coat === "zinc" ? [{ name: c("zinc"), hue: ZINC_HUE }] : []),
        ]}
      />
    </svg>
  );
}

/** A row of names with their lines, from the right end of a chart's head. */
function Keys({ x, rows }: { x: number; rows: { name: string; hue: number }[] }) {
  const hue = useChartHue();
  return (
    <g fontSize={10} className="fill-current">
      {rows.map((row, k) => (
        <Fragment key={row.name}>
          <line x1={x - 14} x2={x} y1={10.5 + 12 * k} y2={10.5 + 12 * k} stroke={hue(row.hue)} strokeWidth={2.4} />
          <text x={x - 18} y={14 + 12 * k} textAnchor="end">
            {row.name}
          </text>
        </Fragment>
      ))}
    </g>
  );
}

/** The trick's chart: potentials upwards, currents along, a tenfold a step. */
const TAFEL = { width: 360, height: 250, left: 44, right: 346, top: 30, base: 206, lowV: -1.1, highV: -0.5 };
const DECADES = { least: -7, most: 1 };

/**
 * What iron and zinc give at each potential, and what the oxygen takes: alone each metal
 * rests where its line meets the oxygen's; joined to zinc, the iron is held at zinc's
 * potential and gives what its own line says there.
 */
export function TafelChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (current: number) =>
    TAFEL.left + ((Math.log10(current) - DECADES.least) / (DECADES.most - DECADES.least)) * (TAFEL.right - TAFEL.left);
  const y = (v: number) => TAFEL.base - ((v - TAFEL.lowV) / (TAFEL.highV - TAFEL.lowV)) * (TAFEL.base - TAFEL.top);
  const limit = limitAM2();
  const [ironV, zincV] = [aloneV("iron"), aloneV("zinc")];
  const beside = givenAM2("iron", zincV);
  const c = (key: string) => t(`experiments.rust.trick.${key}`);
  /** A metal's line from the chart's left end, or its foot, to its head's current. */
  const line = (metal: "iron" | "zinc", from: number, to: number) => (
    <line
      x1={x(givenAM2(metal, from))}
      y1={y(from)}
      x2={x(givenAM2(metal, to))}
      y2={y(to)}
      stroke={hue(metal === "iron" ? IRON_HUE : ZINC_HUE)}
      strokeWidth={2.4}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${TAFEL.width} ${TAFEL.height}`}
      role="img"
      aria-label={t("experiments.rust.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TAFEL.left} y1={TAFEL.base} x2={TAFEL.right} y2={TAFEL.base} stroke="currentColor" />
      <line x1={TAFEL.left} y1={TAFEL.top} x2={TAFEL.left} y2={TAFEL.base} stroke="currentColor" />
      <line
        x1={x(limit)}
        y1={TAFEL.top}
        x2={x(limit)}
        y2={TAFEL.base}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeDasharray="5 4"
      />
      {line("iron", -1.05, -0.6)}
      {line("zinc", -1.095, -0.965)}
      <line x1={x(beside)} y1={y(zincV)} x2={x(limit)} y2={y(zincV)} stroke="currentColor" strokeOpacity={0.45} />
      <circle cx={x(limit)} cy={y(ironV)} r={5} fill={hue(IRON_HUE)} stroke="currentColor" />
      <circle cx={x(limit)} cy={y(zincV)} r={5} fill={hue(ZINC_HUE)} stroke="currentColor" />
      <circle cx={x(beside)} cy={y(zincV)} r={5} fill="var(--bg-surface)" stroke={hue(IRON_HUE)} strokeWidth={2.4} />
      <g fontSize={10} className="fill-current">
        <text x={6} y={14}>
          {c("axis_potential")}
        </text>
        <text x={x(limit)} y={20} textAnchor="middle">
          {c("oxygen")}
        </text>
        <text x={x(limit) - 10} y={y(ironV) - 5} textAnchor="end">
          {c("alone")}
        </text>
        <text x={x(beside) + 26} y={y(zincV) - 4}>
          {c("beside")}
        </text>
        <text x={x(limit) - 8} y={y(zincV) + 15} textAnchor="end">
          {c("zinc")}
        </text>
        {[-0.6, -0.8, -1.0].map((v) => (
          <text key={v} x={TAFEL.left - 5} y={y(v) + 3.5} textAnchor="end">
            {formatNumber(v, 1, locale)}
          </text>
        ))}
        {[-6, -4, -2, 0].map((power) => (
          <text key={power} x={x(10 ** power)} y={TAFEL.base + 13} textAnchor="middle">
            {power ? `10${{ "-6": "⁻⁶", "-4": "⁻⁴", "-2": "⁻²" }[String(power)]}` : "1"}
          </text>
        ))}
        <text x={TAFEL.right} y={TAFEL.height - 12} textAnchor="end">
          {c("axis_current")}
        </text>
      </g>
    </svg>
  );
}

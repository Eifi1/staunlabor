/**
 * The drawings of the cell's page: `SceneView` (the cell cut through, coloured by its oxygen, beside the way's time and the
 * stock's on one scale), `DepthChart` (the oxygen over the depth) and `TrickView` (both times over the width); and how a length
 * and a time are written (`lengthText`, `timeText`).
 *
 * Apart from `cellsize-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cellsize-sections.tsx` the text. Every number drawn is the port's (`simulate/cellsize.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DIAMETER_UM, pressureMmhg, type Cell, type CellFigures } from "./simulate/cellsize";
import { STAGE, VIEW_FRAME } from "./stage";

/** Blood with oxygen in it, the same in both themes. */
const OXYGEN = "rgb(214 69 65)";
const DAY = 86_400;
const YEAR = 365.25 * DAY;

/** A length's unit and how many µm it has: µm under a millimetre, mm under a centimetre, cm above. */
const lengthUnit = (um: number): readonly [string, number] =>
  um < 1000 ? ["µm", 1] : um < 10_000 ? ["mm", 1000] : ["cm", 10_000];

/** Two or three figures of a number: a digit after the point under ten. */
const twoFigures = (value: number, locale: string) => formatNumber(value, value > 0 && value < 9.95 ? 1 : 0, locale);

export function lengthText(um: number, locale: string): string {
  const [unit, size] = lengthUnit(um);
  return `${twoFigures(um / size, locale)}\u00a0${unit}`;
}

/** How a number of days or years is said: `experiments.cellsize.time.*`. */
export type Say = (key: string, values: Record<string, string>) => string;

/** Seconds in the unit that suits them, microseconds to years. */
export function timeText(seconds: number, locale: string, say: Say): string {
  if (seconds >= 2 * YEAR) return say("time.years", { n: twoFigures(seconds / YEAR, locale) });
  if (seconds >= 2 * DAY) return say("time.days", { n: twoFigures(seconds / DAY, locale) });
  const [value, unit] =
    seconds < 1e-3
      ? [seconds * 1e6, "µs"]
      : seconds < 1
        ? [seconds * 1000, "ms"]
        : seconds < 120
          ? [seconds, "s"]
          : seconds < 7200
            ? [seconds / 60, "min"]
            : [seconds / 3600, "h"];
  return `${twoFigures(value, locale)}\u00a0${unit}`;
}

/** The page's words and the two ways a value is written. */
export function useCellWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.cellsize.${key}`, values);
  return {
    say,
    locale,
    time: (seconds: number) => timeText(seconds, locale, say),
    length: (um: number) => lengthText(um, locale),
  };
}

/** Moments named on every time axis, s. */
const TICKS = [
  { s: 1e-3, name: "1\u00a0ms" },
  { s: 1, name: "1\u00a0s" },
  { s: 60, name: "1\u00a0min" },
  { s: 3600, name: "1\u00a0h" },
  { s: DAY, name: "1\u00a0d" },
] as const;
/** The time axes' ends, as powers of ten of a second: 10 µs and some four months. */
const TIME_FROM = -5;
const TIME_TO = 7;
/** Where a time lies on an axis, naught to one. */
const timeShare = (s: number) => Math.min(1, Math.max(0, (Math.log10(s) - TIME_FROM) / (TIME_TO - TIME_FROM)));

/** The scene in its own units: the cell left, always drawn the same size, the two times right. */
const SCENE = { width: 400, height: 250, x: 98, y: 128, r: 82, from: 206, long: 180 } as const;
/** Steps of colour from the surface to where the oxygen ends. */
const SHADES = 16;
/** The least the core is drawn with its words in it. */
const ROOM = 56;

/** The shades of oxygen, from the middle (0) to the surface (1). */
function shadesOf(cell: Cell, f: CellFigures): { at: number; strength: number }[] {
  const half = cell.diameter_um / 2;
  return Array.from({ length: SHADES + 1 }, (_, i) => {
    const depth = Math.min(half, f.rim_um * (1 - i / SHADES));
    return { at: 1 - depth / half, strength: pressureMmhg(cell, depth, f.rim_um) / cell.outside_mmhg };
  });
}

/** The cell cut through: a disc for the ball and the thread, a bar for the sheet. */
function CutCell({ cell, f }: { cell: Cell; f: CellFigures }) {
  const { say } = useCellWords();
  const id = useId();
  const shades = shadesOf(cell, f);
  const { x, y, r } = SCENE;
  const core = r * (1 - f.rim_um / (cell.diameter_um / 2));
  const stop = (at: number, strength: number, key: string) => (
    <stop key={key} offset={at} stopColor={OXYGEN} stopOpacity={0.9 * strength} />
  );
  const outline = { fill: `url(#${id})`, stroke: OXYGEN, strokeWidth: 2 } as const;
  const edge = { fill: "none", stroke: "currentColor", strokeDasharray: "4 3" } as const;
  return (
    <g>
      {cell.shape === "sheet" ? (
        <>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {[...shades].reverse().map(({ at, strength }, i) => stop((1 - at) / 2, strength, `up${i}`))}
            {shades.map(({ at, strength }, i) => stop((1 + at) / 2, strength, `down${i}`))}
          </linearGradient>
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill="var(--bg-surface)" />
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={`url(#${id})`} />
          {/* Only its two faces have a rim: it goes on to both sides. */}
          {[y - r, y + r].map((side) => (
            <line key={side} x1={x - r} y1={side} x2={x + r} y2={side} stroke={OXYGEN} strokeWidth={2} />
          ))}
          {core > 0 &&
            [y - core, y + core].map((side) => <line key={side} x1={x - r} y1={side} x2={x + r} y2={side} {...edge} />)}
        </>
      ) : (
        <>
          <radialGradient id={id}>{shades.map(({ at, strength }, i) => stop(at, strength, `${i}`))}</radialGradient>
          <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" />
          <circle cx={x} cy={y} r={r} {...outline} />
          {core > 0 && <circle cx={x} cy={y} r={core} {...edge} />}
        </>
      )}
      {core > ROOM && (
        <text x={x} y={y + 4} fontSize={12} textAnchor="middle" className="fill-current">
          {say("scene.core")}
        </text>
      )}
    </g>
  );
}

/** One time as a bar on the common scale, its words above it. */
function TimeBar({ y, seconds, words, colour }: { y: number; seconds: number; words: string; colour: string }) {
  return (
    <g>
      <text x={SCENE.from} y={y - 7} fontSize={12} fontWeight={600} className="fill-current">
        {words}
      </text>
      <rect
        x={SCENE.from}
        y={y}
        width={Math.max(2, timeShare(seconds) * SCENE.long)}
        height={14}
        rx={2}
        fill={colour}
      />
    </g>
  );
}

/**
 * The cell cut through, always drawn the same size, the redder the more oxygen; right how long the oxygen's way to the middle
 * takes and how long the oxygen in the cell lasts, on one scale of powers of ten.
 */
export function SceneView({ cell, f }: { cell: Cell; f: CellFigures }) {
  const { say, locale, time, length } = useCellWords();
  const hue = useChartHue();
  const axis = 194;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SCENE.x} y={26} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {say(`scene.${cell.shape}`, { size: length(cell.diameter_um) })}
      </text>
      <CutCell cell={cell} f={f} />
      <text x={SCENE.x} y={236} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {say("scene.fed", { share: shareText(f.fed, locale) })}
      </text>
      <TimeBar y={92} seconds={f.way_s} words={say("scene.way", { time: time(f.way_s) })} colour={hue(0)} />
      <TimeBar y={148} seconds={f.stock_s} words={say("scene.stock", { time: time(f.stock_s) })} colour={hue(1)} />
      <line x1={SCENE.from} y1={axis} x2={SCENE.from + SCENE.long} y2={axis} stroke="currentColor" />
      {TICKS.map(({ s, name }) => {
        const x = SCENE.from + timeShare(s) * SCENE.long;
        return (
          <g key={name}>
            <line x1={x} y1={axis} x2={x} y2={axis + 5} stroke="currentColor" />
            <text x={x} y={axis + 18} fontSize={11} textAnchor="middle" className="fill-current">
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A share in per cent: whole, hundredths where little is left, and 100 only where not a two-thousandth starves. */
export function shareText(share: number, locale: string): string {
  if (share >= 0.9995) return formatNumber(100, 0, locale);
  const percent = 100 * share;
  return formatNumber(Math.min(percent, 99.9), percent < 1 ? 2 : percent < 10 || percent > 99 ? 1 : 0, locale);
}

/** The charts' frame in their own units. */
const CHART = { width: 330, height: 220, left: 42, right: 312, top: 46, base: 178 } as const;
const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const up = (share: number) => CHART.base - share * (CHART.base - CHART.top);

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

interface Tick {
  at: number;
  name: string;
}

/** Both axes with their figures and what stands along the lower one. */
function Axes({ xs, ys, along }: { xs: readonly Tick[]; ys: readonly Tick[]; along: string }) {
  return (
    <g className="fill-current" fontSize={10.5}>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ys.map(({ at, name }) => (
        <text key={at} x={CHART.left - 5} y={up(at) + 3.5} textAnchor="end">
          {name}
        </text>
      ))}
      {xs.map(({ at, name }) => (
        <text key={at} x={across(at)} y={CHART.base + 14} textAnchor="middle">
          {name}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 32} textAnchor="middle">
        {along}
      </text>
    </g>
  );
}

const SAMPLES = 80;

/** The oxygen's pressure from the surface inwards: to the middle, or to twice as deep as it gets in a cell with a core. */
export function DepthChart({ cell, f }: { cell: Cell; f: CellFigures }) {
  const { say, locale } = useCellWords();
  const hue = useChartHue();
  const deepest = Math.min(cell.diameter_um / 2, 2 * f.rim_um);
  const [unit, size] = lengthUnit(deepest);
  const line = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    // The share first: (deepest * i) / SAMPLES can end a rounding below the middle, where the pressure is not defined.
    const pressure = pressureMmhg(cell, deepest * (i / SAMPLES), f.rim_um);
    return [across(i / SAMPLES), up(pressure / cell.outside_mmhg)] as const;
  });
  const n = (value: number) => formatNumber(value, 0, locale);
  const depthOf = (value: number) => (value < 1 ? formatNumber(value, 2, locale) : twoFigures(value, locale));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_depth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={24} fontSize={10.5} className="fill-current">
        {say("depth.up")}
      </text>
      <Axes
        xs={[0, 0.5, 1].map((at) => ({ at, name: at === 0 ? "0" : depthOf((at * deepest) / size) }))}
        ys={[0, 0.5, 1].map((at) => ({ at, name: n(at * cell.outside_mmhg) }))}
        along={say("depth.along", { unit })}
      />
      <polyline points={points(line)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
    </svg>
  );
}

const WIDTHS = [
  { um: 1, name: "1\u00a0µm" },
  { um: 10, name: "10" },
  { um: 100, name: "100" },
  { um: 1000, name: "1\u00a0mm" },
  { um: 10_000, name: "1\u00a0cm" },
  { um: 100_000, name: "10" },
] as const;
const widthShare = (um: number) => Math.log10(um / DIAMETER_UM[0]) / Math.log10(DIAMETER_UM[1] / DIAMETER_UM[0]);

/** A line's name above the chart, beside a piece of it. */
function Key({ row, name, colour, dash }: { row: number; name: string; colour: string; dash?: string }) {
  const y = 10 + 13 * row;
  return (
    <g>
      <line x1={64} y1={y} x2={82} y2={y} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={88} y={y + 3.5} fontSize={10.5} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/**
 * How long the way to the middle takes over the cell's width, both in powers of ten, against how long the oxygen lasts: the
 * first climbs with the square, the second stays; where they cross the cell is as wide as it can be. The dot is the page's cell.
 */
export function TrickView({ cell, f }: { cell: Cell; f: CellFigures }) {
  const { say, length } = useCellWords();
  const hue = useChartHue();
  // Both ways grow with the square of the width, so each is a straight line here, drawn as far as the axis has times.
  const lineOf = (seconds: number) => {
    const at = (s: number) => cell.diameter_um * Math.sqrt(s / seconds);
    const from = Math.max(DIAMETER_UM[0], at(10 ** TIME_FROM));
    const to = Math.min(DIAMETER_UM[1], at(10 ** TIME_TO));
    return points(
      [from, to].map((um) => [across(widthShare(um)), up(timeShare(seconds * (um / cell.diameter_um) ** 2))]),
    );
  };
  const [crossX, crossY] = [across(widthShare(f.widest_um)), up(timeShare(f.stock_s))];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("trick.way")} colour={hue(0)} />
      <Key row={1} name={say("trick.protein")} colour={hue(2)} dash="2 3" />
      <Key row={2} name={say("trick.stock")} colour={hue(1)} dash="6 3" />
      <Axes
        xs={WIDTHS.map(({ um, name }) => ({ at: widthShare(um), name }))}
        ys={TICKS.map(({ s, name }) => ({ at: timeShare(s), name }))}
        along={say("trick.along")}
      />
      <polyline points={lineOf(f.protein_s)} fill="none" stroke={hue(2)} strokeWidth={2} strokeDasharray="2 3" />
      <polyline points={lineOf(f.way_s)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <line
        x1={CHART.left}
        y1={crossY}
        x2={CHART.right}
        y2={crossY}
        stroke={hue(1)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <line x1={crossX} y1={crossY} x2={crossX} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
      <text x={crossX + 6} y={CHART.base - 7} fontSize={11} fontWeight={600} className="fill-current">
        {length(f.widest_um)}
      </text>
      <circle
        cx={across(widthShare(cell.diameter_um))}
        cy={up(timeShare(f.way_s))}
        r={4.5}
        fill={hue(0)}
        stroke="currentColor"
      />
    </svg>
  );
}

/**
 * The drawings of the page of the trapped electrons: `SceneView`, `WaitChart`, and a time in words.
 *
 * Apart from `flashmemory-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `flashmemory-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/flashmemory.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, SIZE_NM, waitS, WINDOW_V, YEAR_S, type Cell, type Phase } from "./simulate/flashmemory";
import { STAGE, VIEW_FRAME } from "./stage";

const ELECTRON_HUE = 0;
const PLATE_HUE = 1;
const THIN_HUE = 3;
const DAY_S = 86400;

/** The units a short time is written in: up to how many seconds, the unit, and how many of it make a second. */
const SHORT: readonly [number, string, number][] = [
  [0.9995e-9, "ps", 1e12],
  [0.9995e-6, "ns", 1e9],
  [0.9995e-3, "µs", 1e6],
  [0.9995, "ms", 1e3],
  [99.5, "s", 1],
  [99.5 * 60, "min", 1 / 60],
  [48 * 3600, "h", 1 / 3600],
];

/** A time as a number and the unit that suits it: 95 ns, 264 µs, 109 days, 5.5 and "· 10¹² years". */
export function timeParts(
  seconds: number,
  t: (key: string) => string,
): { value: number; digits: number; unit: string } {
  const sized = (value: number, unit: string) => ({ value, digits: value < 9.95 ? 1 : 0, unit });
  const short = SHORT.find(([most]) => seconds < most);
  if (short) return sized(seconds * short[2], short[1]);
  if (seconds < 2 * YEAR_S) return sized(seconds / DAY_S, t("experiments.flashmemory.time.days"));
  const years = seconds / YEAR_S;
  const word = t("experiments.flashmemory.time.years");
  if (years < 99_500) return sized(years, word);
  const { mantissa, exponent } = splitPowerOfTen(years, { digits: 1 });
  return { value: mantissa, digits: 1, unit: `·\u00a010${superscriptNumber(exponent)}\u00a0${word}` };
}

/** The same in one piece. */
export function timeText(seconds: number, locale: string, t: (key: string) => string): string {
  const { value, digits, unit } = timeParts(seconds, t);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

/** The scene in its own units, narrow so that its words are read on a phone: the names on the left, the cell on the right. */
const SCENE = { width: 360, height: 316, left: 12, right: 348, middle: 236 };
const PLATE = { y: 40, height: 22 };
const ISLAND = { y: 84, height: 62 };
const PX_PER_NM = { across: 2.4, wall: 4 };
const SILICON_BASE = 216;
const LADDER = { y: 282, left: 24, right: 336 };

/** The electrons on the island, evenly spread: one path of dots, however many there are. */
function electronsPath(held: number, most: number, width: number): { d: string; dot: number } {
  const inner = { width: width - 6, height: ISLAND.height - 6 };
  const pitch = Math.sqrt((inner.width * inner.height) / most);
  const columns = Math.max(1, Math.round(inner.width / pitch));
  const rows = Math.ceil(most / columns);
  const left = SCENE.middle - inner.width / 2;
  const d = Array.from({ length: held }, (_, i) => {
    const x = left + ((i % columns) + 0.5) * (inner.width / columns);
    // From the wall upwards, as they come in.
    const y = ISLAND.y + ISLAND.height - 3 - (Math.floor(i / columns) + 0.5) * (inner.height / rows);
    return `M${x.toFixed(1)},${y.toFixed(1)}h0`;
  }).join("");
  return { d, dot: 0.72 * Math.min(inner.width / columns, inner.height / rows) };
}

/** Which way the electrons go through the wall: up onto the island, down off it. */
function Arrows({ phase, wall, half }: { phase: Phase; wall: number; half: number }) {
  const top = ISLAND.y + ISLAND.height;
  const [from, to] = phase === "write" ? [top + wall + 16, top - 2] : [top - 8, top + wall + 14];
  const tip = phase === "write" ? 6 : -6;
  return (
    <g stroke="currentColor" strokeWidth={2} fill="none" data-testid="arrows">
      {[-0.5, 0.5].map((side) => {
        const x = SCENE.middle + side * half;
        return <path key={side} d={`M${x},${from}V${to}M${x - 4},${to + tip}L${x},${to}L${x + 4},${to + tip}`} />;
      })}
    </g>
  );
}

/** What the transistor's switching voltage has moved to, and the levels it is told apart by. */
function Ladder({ cell, held, most }: { cell: Cell; held: number; most: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, y } = LADDER;
  const steps = 2 ** cell.bits - 1;
  const at = (share: number) => left + share * (right - left);
  const x = at(held / most);
  return (
    <g>
      <line x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeWidth={1.5} />
      {Array.from({ length: steps }, (_, i) => (
        <line
          key={i}
          x1={at((i + 0.5) / steps)}
          y1={y - 11}
          x2={at((i + 0.5) / steps)}
          y2={y + 5}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="3 3"
        />
      ))}
      <g className="fill-current" fontSize={11} textAnchor="middle">
        {Array.from({ length: steps + 1 }, (_, i) => (
          <text key={i} x={at(i / steps)} y={y + 16}>
            {formatNumber(i, 0, locale)}
          </text>
        ))}
      </g>
      <path data-testid="shift" d={`M${x},${y - 1}l-5,-10h10z`} fill={hue(ELECTRON_HUE)} stroke="currentColor" />
      <g className="fill-current" fontSize={11}>
        <text x={left - 12} y={y + 30}>
          {`0\u00a0V`}
        </text>
        <text x={(left + right) / 2} y={y + 30} textAnchor="middle">
          {t("experiments.flashmemory.scene.switches")}
        </text>
        <text x={right + 12} y={y + 30} textAnchor="end">
          {`+${formatNumber(WINDOW_V, 0, locale)}\u00a0V`}
        </text>
      </g>
    </g>
  );
}

/** One cell in section: the plate, the island in its glass with every electron on it, the wall, the silicon; below, the level
 *  that is read. */
export function SceneView({
  cell,
  most,
  held,
  level,
  phase,
  moving,
  clock,
}: {
  cell: Cell;
  /** The electrons of a full island, those on it now, and the level that is read. */
  most: number;
  held: number;
  level: number;
  phase: Phase | null;
  /** Whether the voltage is on, or the time running. */
  moving: boolean;
  /** How long the phase has lasted, in words. */
  clock: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.flashmemory.scene.${key}`, o);
  const width = cell.size_nm * PX_PER_NM.across;
  const wall = cell.wall_nm * PX_PER_NM.wall;
  const top = ISLAND.y + ISLAND.height;
  const glass = SIZE_NM[1] * PX_PER_NM.across;
  const { d, dot } = useMemo(() => electronsPath(held, most, width), [held, most, width]);
  const on = moving && (phase === "write" || phase === "erase");
  const volts = on ? (phase === "write" ? cell.volts : -cell.volts) : 0;
  const names: [number, string][] = [
    [PLATE.y + 15, s("plate")],
    [ISLAND.y + ISLAND.height / 2 + 4, s("island")],
    [top + wall / 2 + 4, s("wall", { nm: formatSig(cell.wall_nm, locale) })],
    [(top + wall + SILICON_BASE) / 2 + 6, s("silicon")],
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flashmemory.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={13}>
        <text x={SCENE.left} y={24}>
          {clock}
        </text>
        <text x={SCENE.right} y={24} textAnchor="end" fontWeight={600}>
          {`${formatNumber(volts, Number.isInteger(volts) ? 0 : 1, locale)}\u00a0V`}
        </text>
        {names.map(([y, name]) => (
          <text key={name} x={SCENE.left} y={y} fontSize={11.5}>
            {name}
          </text>
        ))}
      </g>
      <rect
        x={SCENE.middle - glass / 2 - 4}
        y={PLATE.y + PLATE.height}
        width={glass + 8}
        height={top + wall - PLATE.y - PLATE.height}
        fill="currentColor"
        fillOpacity={0.12}
      />
      <rect
        x={SCENE.middle - width / 2}
        y={PLATE.y}
        width={width}
        height={PLATE.height}
        fill={on ? hue(PLATE_HUE) : "var(--bg-surface-2)"}
        stroke="currentColor"
      />
      <rect
        x={SCENE.middle - glass / 2 - 4}
        y={top + wall}
        width={glass + 8}
        height={SILICON_BASE - top - wall}
        fill="currentColor"
        fillOpacity={0.35}
      />
      <rect
        x={SCENE.middle - width / 2}
        y={ISLAND.y}
        width={width}
        height={ISLAND.height}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path
        data-testid="electrons"
        data-held={held}
        d={d}
        stroke={hue(ELECTRON_HUE)}
        strokeWidth={dot}
        strokeLinecap="round"
        fill="none"
      />
      {on && phase && <Arrows phase={phase} wall={wall} half={width / 2} />}
      <text x={SCENE.left} y={246} className="fill-current" fontSize={13}>
        {s("read")}
      </text>
      <text x={SCENE.right} y={246} textAnchor="end" className="fill-current" fontSize={13} fontWeight={600}>
        {formatNumber(level, 0, locale)}
      </text>
      <Ladder cell={cell} held={held} most={most} />
    </svg>
  );
}

/** The chart: an electron's wait over the voltage on the wall, from a picosecond to 10³⁰ s. */
const CHART = { width: 340, height: 300, left: 74, right: 324, top: 46, base: 252 };
const POWERS = { least: -12, most: 30 } as const;
const MOST_V = 14;
/** Where the curves begin, V: at naught nothing drives an electron. */
const LEAST_V = 0.4;
/** The wall that is too thin, nm, beside the page's. */
const THIN_NM = 4.5;
const POINTS = 140;

const across = (volts: number) => CHART.left + (volts / MOST_V) * (CHART.right - CHART.left);
const up = (seconds: number) =>
  CHART.base - ((Math.log10(seconds) - POWERS.least) / (POWERS.most - POWERS.least)) * (CHART.base - CHART.top);

const curve = (wallNm: number, sizeNm: number) =>
  Array.from({ length: POINTS + 1 }, (_, i) => LEAST_V + ((MOST_V - LEAST_V) * i) / POINTS)
    .map((volts) => `${across(volts).toFixed(1)},${up(waitS(wallNm, sizeNm, volts)).toFixed(1)}`)
    .join(" ");

/** How long one electron takes through the wall on average, over the voltage on it, on a scale of powers of ten: the page's
 *  wall with its two moments, and a thin one dashed. */
export function WaitChart({ cell }: { cell: Cell }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const shown = useMemo(() => figures(cell), [cell]);
  const lines = useMemo(
    () => [curve(cell.wall_nm, cell.size_nm), curve(THIN_NM, cell.size_nm)],
    [cell.wall_nm, cell.size_nm],
  );
  const c = (key: string, o?: Record<string, string>) => t(`experiments.flashmemory.chart.${key}`, o);
  const { left, right, top, base } = CHART;
  const ticks: [number, string][] = [
    [1e-9, `1\u00a0ns`],
    [1, `1\u00a0s`],
    [YEAR_S, c("year")],
    ...[9, 18].map((power): [number, string] => [
      10 ** power * YEAR_S,
      `10${superscriptNumber(power)}\u00a0${t("experiments.flashmemory.time.years")}`,
    ]),
  ];
  const points: [number, number, string][] = [
    [shown.rest_v, shown.out_s, c("rest")],
    [shown.write_v, shown.in_s, c("write")],
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.flashmemory.view_wait")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={left} y={top} width={right - left} height={base - top} />
      </clipPath>
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {c("axis_wait")}
        </text>
        {ticks.map(([seconds, name]) => (
          <g key={name}>
            <line x1={left} y1={up(seconds)} x2={right} y2={up(seconds)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 5} y={up(seconds) + 4} textAnchor="end">
              {name}
            </text>
          </g>
        ))}
        {[0, 2, 4, 6, 8, 10, 12, 14].map((volts) => (
          <g key={volts}>
            <line x1={across(volts)} y1={base} x2={across(volts)} y2={base + 4} stroke="currentColor" />
            <text x={across(volts)} y={base + 17} textAnchor="middle">
              {formatNumber(volts, 0, locale)}
            </text>
          </g>
        ))}
        <text x={right} y={CHART.height - 9} textAnchor="end">
          {c("axis_volts")}
        </text>
        {[cell.wall_nm, THIN_NM].map((nm, i) => (
          <g key={nm}>
            <line
              x1={left + 6 + 112 * i}
              y1={32}
              x2={left + 26 + 112 * i}
              y2={32}
              stroke={hue(i ? THIN_HUE : ELECTRON_HUE)}
              strokeWidth={2.6}
              strokeDasharray={i ? "6 4" : undefined}
            />
            <text x={left + 31 + 112 * i} y={36}>
              {c("wall", { nm: formatSig(nm, locale) })}
            </text>
          </g>
        ))}
      </g>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <g clipPath={`url(#${clip})`} fill="none" strokeWidth={2.4}>
        <polyline points={lines[1]} stroke={hue(THIN_HUE)} strokeDasharray="6 4" />
        <polyline points={lines[0]} stroke={hue(ELECTRON_HUE)} />
      </g>
      {points.map(([volts, seconds, name]) => (
        <g key={name}>
          <circle cx={across(volts)} cy={up(seconds)} r={4.5} fill={hue(ELECTRON_HUE)} stroke="currentColor" />
          <text x={across(volts) + 8} y={up(seconds) - 7} fontSize={11} fontWeight={600} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

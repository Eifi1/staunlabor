/**
 * The drawings of the jar's page: `JarView`, the jar with every sweet in it,
 * and `GuessesView`, the crowd's guesses counted on a logarithmic axis.
 *
 * Apart from `guess-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `guess-sections.tsx` the
 * text below it, and this file the drawings. The jar and its sweets are the
 * site's own few shapes, schematic: the sweets lie flat in rows, all of them
 * in sight, so the count drawn is the jar's count exactly.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Middles } from "./simulate/guess";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the middles and of the reader's guess, in the drawing and the legend. */
export const MEDIAN_HUE = 1;
export const MEAN_HUE = 2;
export const GEOMETRIC_HUE = 3;
export const READER_HUE = 4;
/** The sweets' colours: the first six of the palette. */
const SWEET_HUES = 6;

/** The jar's drawing: its box, the inside the sweets fill, and how full. */
const JAR = { width: 240, height: 300, left: 34, right: 206, top: 62, bottom: 284, fill: 0.86 } as const;

/** A sweet: its centre and colour. */
interface Sweet {
  x: number;
  y: number;
  hue: number;
}

/** A small integer hash, the same on every visit: which colour a sweet is and
 *  how the top layer settles. Drawn, not computed. */
function hash(i: number): number {
  let h = Math.imul(i + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** The places of a hexagonal packing of spacing `d` inside the jar, from the
 *  bottom up. */
function places(d: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const rowHeight = (d * Math.sqrt(3)) / 2;
  for (let row = 0, y = JAR.bottom - d / 2; y > JAR.top + d / 2; row++, y -= rowHeight) {
    for (let x = JAR.left + d / 2 + (row % 2) * (d / 2); x < JAR.right - d / 2; x += d) out.push({ x, y });
  }
  return out;
}

/**
 * Exactly `count` sweets in the jar: the spacing found that fills the jar to
 * about `JAR.fill` of its height, then the places from the bottom up, the top
 * layer uneven, as poured sweets settle.
 */
export function sweetsOf(count: number): { sweets: Sweet[]; radius: number } {
  const area = (JAR.right - JAR.left) * (JAR.bottom - JAR.top) * JAR.fill;
  let d = Math.sqrt(area / (count * (Math.sqrt(3) / 2)));
  let found = places(d);
  while (found.length < count) {
    d *= 0.99;
    found = places(d);
  }
  const settled = found
    .map((p, i) => ({ ...p, key: p.y - hash(i) * d * 2.5 }))
    .sort((a, b) => b.key - a.key)
    .slice(0, count);
  return {
    sweets: settled.map((p, i) => ({ x: p.x, y: p.y, hue: Math.floor(hash(i + count) * SWEET_HUES) })),
    radius: d * 0.46,
  };
}

/** One path of circles per colour: thousands of sweets as six elements. */
function circlesPath(sweets: Sweet[], hue: number, r: number): string {
  return sweets
    .filter((s) => s.hue === hue)
    .map((s) => `M${(s.x - r).toFixed(2)} ${s.y.toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`)
    .join("");
}

/** The jar seen from the side, full of sweets, each drawn. */
export function JarView({ count }: { count: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const paths = useMemo(() => {
    const { sweets, radius } = sweetsOf(count);
    return Array.from({ length: SWEET_HUES }, (_, k) => circlesPath(sweets, k, radius));
  }, [count]);
  const { left, right, top, bottom } = JAR;
  return (
    <svg
      viewBox={`0 0 ${JAR.width} ${JAR.height}`}
      role="img"
      aria-label={t("experiments.guess.jar_view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The lid and the neck. */}
      <rect x={left + 22} y={18} width={right - left - 44} height={20} rx={4} fill="currentColor" fillOpacity={0.35} />
      <path
        d={`M ${left + 26} 38 L ${left + 26} 46 Q ${left - 6} 48 ${left - 6} ${top + 14} L ${left - 6} ${bottom - 10}
            Q ${left - 6} ${bottom + 8} ${left + 14} ${bottom + 8} L ${right - 14} ${bottom + 8}
            Q ${right + 6} ${bottom + 8} ${right + 6} ${bottom - 10} L ${right + 6} ${top + 14}
            Q ${right + 6} 48 ${right - 26} 46 L ${right - 26} 38`}
        fill="currentColor"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {paths.map((d, k) => (
        <path key={k} d={d} fill={hue(k)} fillOpacity={0.92} />
      ))}
      {/* The glass's sheen over the sweets. */}
      <path
        d={`M ${left + 6} ${top + 24} L ${left + 6} ${bottom - 24}`}
        stroke="var(--bg-surface)"
        strokeOpacity={0.55}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The histogram's drawing: its box, the plot's edges and the bins per decade. */
const PLOT = { width: 320, height: 176, left: 14, right: 306, top: 14, bottom: 146, perDecade: 20 } as const;

/** The decades the axis spans: every value inside, at least one decade. */
function decades(values: readonly number[]): [number, number] {
  const logs = values.map(Math.log10);
  const lo = Math.floor(Math.min(...logs));
  const hi = Math.max(lo + 1, Math.ceil(Math.max(...logs) + 1e-9));
  return [lo, hi];
}

/** The guesses counted in bins of `1/perDecade` of a decade between `lo` and `hi`. */
function binned(guesses: readonly number[], lo: number, hi: number): number[] {
  const counts = new Array<number>((hi - lo) * PLOT.perDecade).fill(0);
  for (const g of guesses) {
    const i = Math.floor((Math.log10(g) - lo) * PLOT.perDecade);
    counts[Math.min(counts.length - 1, Math.max(0, i))] += 1;
  }
  return counts;
}

/** A vertical mark across the plot at the value `v`. */
function Mark({ x, color, dash, width = 2 }: { x: number; color: string; dash?: string; width?: number }) {
  return (
    <line
      x1={x}
      x2={x}
      y1={PLOT.top - 6}
      y2={PLOT.bottom}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      vectorEffect="non-scaling-stroke"
    />
  );
}

/**
 * The crowd's guesses as a histogram on a logarithmic axis, twenty bins a
 * decade, the decades labelled; across it the median, the mean and the
 * geometric mean, the reader's guess and, once the answer is out, the jar's
 * count. The legend is the page's, beside the drawing.
 */
export function GuessesView({
  guesses,
  middles,
  guess,
  truth,
}: {
  guesses: readonly number[];
  middles: Middles | null;
  guess: number | null;
  truth: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = [...guesses, ...(guess ? [guess] : []), ...(truth ? [truth] : [])];
  const [lo, hi] = shown.length > 0 ? decades(shown) : [1, 4];
  const counts = useMemo(() => binned(guesses, lo, hi), [guesses, lo, hi]);
  const tallest = Math.max(1, ...counts);
  const xOf = (v: number) => PLOT.left + ((Math.log10(v) - lo) / (hi - lo)) * (PLOT.right - PLOT.left);
  const binWidth = (PLOT.right - PLOT.left) / counts.length;
  const height = PLOT.bottom - PLOT.top;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.guess.histogram")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {counts.map((c, i) =>
        c > 0 ? (
          <rect
            key={i}
            x={PLOT.left + i * binWidth + 0.5}
            y={PLOT.bottom - (c / tallest) * height}
            width={Math.max(0.5, binWidth - 1)}
            height={(c / tallest) * height}
            fill="currentColor"
            fillOpacity={0.35}
          />
        ) : null,
      )}
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke="currentColor" strokeWidth={1} />
      {Array.from({ length: hi - lo + 1 }, (_, k) => (
        <text
          key={k}
          x={xOf(10 ** (lo + k))}
          y={PLOT.bottom + 16}
          textAnchor="middle"
          fontSize={11}
          className="fill-current"
        >
          {formatNumber(10 ** (lo + k), 0, locale)}
        </text>
      ))}
      {truth !== null && <Mark x={xOf(truth)} color="currentColor" width={3} />}
      {middles && (
        <>
          <Mark x={xOf(middles.median)} color={hue(MEDIAN_HUE)} />
          <Mark x={xOf(middles.mean)} color={hue(MEAN_HUE)} dash="6 4" />
          <Mark x={xOf(middles.geometric)} color={hue(GEOMETRIC_HUE)} dash="2 3" />
        </>
      )}
      {guess !== null && <Mark x={xOf(guess)} color={hue(READER_HUE)} dash="1 3" width={3} />}
    </svg>
  );
}

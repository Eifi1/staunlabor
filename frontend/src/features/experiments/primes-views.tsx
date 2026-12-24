/**
 * The drawings of the sieve of primes: `TableView` (the numbers, struck out or
 * standing, which a tap takes), `EuclidView` (the product plus one as a bar,
 * divided by each prime of the list with 1 left over, and by those found with
 * nothing) and `TilesView` (31 squares laid with twos, threes and fives).
 *
 * Apart from `primes-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play. What is struck, sure and
 * missing is the port's (`simulate/primes.ts`).
 */

import { useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Missing, Sieve } from "./simulate/primes";
import { STAGE, VIEW_FRAME } from "./stage";

/** A certain prime and the ink on it: the same in light and dark mode. */
const GOLD = "#f59e0b";
const INK = "#1f2937";
/** What 2, 3, 5 and 7 strike out has a hue of its own (the palette's by index, none of them golden); the rest is grey. */
const HUES: Readonly<Record<number, number>> = { 2: 2, 3: 0, 5: 1, 7: 4 };
const LIST_HUE = 2;
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

// ── the table ────────────────────────────────────────────────────────────────

const TABLE = { width: 480, height: 400 };
/** A cell this high is easy to read: a long table is set in blocks side by side only below it. */
const EASY = 20;
/** The smallest figures drawn; in smaller cells the colour alone speaks. */
const LEAST_FONT = 8.5;

interface Layout {
  /** Rows of one block, and the columns of all of them with one between two. */
  rows: number;
  blocks: number;
  cellW: number;
  cellH: number;
  left: number;
}

function laidOut(highest: number, columns: number, blocks: number): Layout {
  const rows = Math.ceil(Math.ceil(highest / columns) / blocks);
  const across = blocks * columns + blocks - 1;
  const cellH = Math.min(TABLE.height / rows, 48);
  const cellW = Math.min(TABLE.width / across, 1.6 * cellH);
  return { rows, blocks, cellW, cellH, left: (TABLE.width - across * cellW) / 2 };
}

/** One block if its cells are easy to read, else as many as make them largest. */
function layoutOf(highest: number, columns: number): Layout {
  const size = (l: Layout) => Math.min(l.cellW, l.cellH);
  let best = laidOut(highest, columns, 1);
  for (let blocks = 2; blocks <= 12 && size(best) < EASY; blocks++) {
    const next = laidOut(highest, columns, blocks);
    if (size(next) > size(best)) best = next;
  }
  return best;
}

/** Where a number's cell begins. */
function placeOf(n: number, columns: number, l: Layout): [number, number] {
  const row = Math.floor((n - 1) / columns);
  const block = Math.floor(row / l.rows);
  const column = ((n - 1) % columns) + block * (columns + 1);
  return [l.left + column * l.cellW, (row % l.rows) * l.cellH];
}

/** The number under a point of the drawing, if there is one. */
function numberAt(x: number, y: number, highest: number, columns: number, l: Layout): number | null {
  const across = Math.floor((x - l.left) / l.cellW);
  const block = Math.floor(across / (columns + 1));
  const column = across - block * (columns + 1);
  const row = Math.floor(y / l.cellH);
  if (across < 0 || block >= l.blocks || column >= columns || row < 0 || row >= l.rows) return null;
  const n = (block * l.rows + row) * columns + column + 1;
  return n <= highest ? n : null;
}

/** How a number's cell is painted: golden once certain, in its striker's hue once struck, plain while open. */
function paintOf(n: number, shown: Sieve, latest: number | null, hue: (index: number) => string) {
  const by = shown.struck_by[n];
  // The grey stays fainter than the hues, or the pale blue of 2 would read as grey.
  if (by in HUES) return { fill: hue(HUES[by]), opacity: by === latest ? 0.6 : 0.4 };
  if (by > 0) return { fill: "currentColor", opacity: by === latest ? 0.5 : 0.18 };
  if (n > 1 && n < shown.next ** 2) return { fill: GOLD, opacity: 1 };
  return { fill: "var(--bg-surface)", opacity: n === 1 ? 0 : 1 };
}

/**
 * The numbers from 1 on, a row after the other. A click or a tap takes the
 * number under it; a keyboard has the slider and its button beside the table,
 * since a thousand stops for the tab key would be none.
 */
export function TableView({
  shown,
  columns,
  latest,
  onTake,
}: {
  shown: Sieve;
  columns: number;
  /** The number taken last: what it struck stands out. */
  latest: number | null;
  onTake?: (n: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const highest = shown.struck_by.length - 1;
  const l = layoutOf(highest, columns);
  const font = Math.min(l.cellH * 0.5, (l.cellW * 0.9) / (0.62 * String(highest).length));
  const gap = Math.min(l.cellW, l.cellH) > 14 ? 1.5 : 0.5;
  const click = (e: MouseEvent<SVGSVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    const n = p && numberAt(p[0], p[1], highest, columns, l);
    if (n && n > 1) onTake?.(n);
  };
  return (
    <svg
      ref={svg}
      viewBox={`-4 -4 ${TABLE.width + 8} ${TABLE.height + 8}`}
      role={onTake ? "group" : "img"}
      aria-label={t("experiments.primes.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onTake ? "cursor-pointer select-none" : ""}`}
      onClick={onTake ? click : undefined}
    >
      {Array.from({ length: highest }, (_, i) => i + 1).map((n) => {
        const [x, y] = placeOf(n, columns, l);
        const paint = paintOf(n, shown, latest, hue);
        const gold = paint.fill === GOLD;
        return (
          <g key={n}>
            <rect
              x={x + gap / 2}
              y={y + gap / 2}
              width={l.cellW - gap}
              height={l.cellH - gap}
              rx={gap}
              fill={paint.fill}
              fillOpacity={paint.opacity}
              stroke="currentColor"
              strokeWidth={n === latest ? 3 : 0.5}
              strokeOpacity={n === latest ? 1 : 0.3}
            />
            {font >= LEAST_FONT && (
              <text
                x={x + l.cellW / 2}
                y={y + l.cellH / 2 + font * 0.35}
                fontSize={font}
                fontWeight={gold ? 700 : 400}
                fontFamily={MONO}
                textAnchor="middle"
                fill={gold ? INK : "currentColor"}
                className={!gold && latest !== null && shown.struck_by[n] === latest ? "text-primary" : undefined}
              >
                {n}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ── Euclid's number, divided ─────────────────────────────────────────────────

const BARS = { width: 480, height: 300, top: 56, left: 176, right: 440, rest: 12, row: 46 };
/** More parts than this are drawn as one bar: their borders would fill it. */
const MOST_PARTS = 43;

/** One division of the number: so many parts alike, and 1 left over or not. */
function DivisionBar({ y, height, p, part, fill, over }: DivisionProps) {
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 0, locale);
  const across = BARS.right - BARS.left;
  const cuts = p <= MOST_PARTS ? Array.from({ length: p - 1 }, (_, i) => BARS.left + (across * (i + 1)) / p) : [];
  const font = Math.min(14, height * 0.62);
  return (
    <g>
      <text
        x={BARS.left - 8}
        y={y + height / 2 + font * 0.35}
        fontSize={font}
        textAnchor="end"
        className="fill-current"
      >
        {`${n(p)} · ${n(part)}${over ? " + 1" : ""}`}
      </text>
      <rect x={BARS.left} y={y + 2} width={across} height={height - 4} fill={fill} />
      <path d={cuts.map((x) => `M${x} ${y + 2}v${height - 4}`).join("")} stroke="var(--bg-surface)" strokeWidth={1} />
      {over && (
        <rect x={BARS.right + 3} y={y + 2} width={BARS.rest} height={height - 4} className="fill-current text-danger" />
      )}
    </g>
  );
}

interface DivisionProps {
  y: number;
  height: number;
  /** The divisor, and how often it goes. */
  p: number;
  part: number;
  fill: string;
  over: boolean;
}

/** Euclid's number for a list: the sum on top, a bar for each prime of the list, and one for each prime found. */
export function EuclidView({ primes, shown }: { primes: readonly number[]; shown: Missing }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const found = [...new Set(shown.factors)];
  const height = Math.min(BARS.row, (BARS.height - BARS.top - 8) / (primes.length + found.length));
  const sum = `${primes.join(" · ") || "1"} + 1 = ${formatNumber(shown.number, 0, locale)}`;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.primes.view_list")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text
        x={BARS.width / 2}
        y={35}
        fontSize={Math.min(24, 450 / (0.52 * sum.length))}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
      >
        {sum}
      </text>
      {primes.map((p, i) => (
        <DivisionBar
          key={p}
          y={BARS.top + i * height}
          height={height}
          p={p}
          part={shown.parts[i]}
          fill={hue(LIST_HUE)}
          over
        />
      ))}
      {found.map((p, i) => (
        <DivisionBar
          key={p}
          y={BARS.top + (primes.length + i) * height}
          height={height}
          p={p}
          part={shown.number / p}
          fill={GOLD}
          over={false}
        />
      ))}
    </svg>
  );
}

// ── the trick's tiles ────────────────────────────────────────────────────────

const TILES = { width: 480, height: 132, left: 38, unit: 14, row: 40, tall: 26, top: 10 };
const TILED = [2, 3, 5] as const;
const SQUARES = 31;

/** 31 squares three times, laid with twos, threes and fives: the last is never covered. */
export function TilesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${TILES.width} ${TILES.height}`}
      role="img"
      aria-label={t("experiments.primes.view_tiles")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TILED.map((p, r) => {
        const y = TILES.top + r * TILES.row;
        const last = TILES.left + (SQUARES - 1) * TILES.unit;
        return (
          <g key={p}>
            <text x={20} y={y + 19} fontSize={18} fontWeight={700} textAnchor="middle" className="fill-current">
              {p}
            </text>
            {Array.from({ length: (SQUARES - 1) / p }, (_, i) => (
              <rect
                key={i}
                x={TILES.left + i * p * TILES.unit + 1}
                y={y}
                width={p * TILES.unit - 2}
                height={TILES.tall}
                rx={3}
                fill={hue(HUES[p])}
                fillOpacity={0.6}
              />
            ))}
            <rect
              x={last + 1}
              y={y}
              width={TILES.unit - 2}
              height={TILES.tall}
              rx={3}
              fill="none"
              strokeWidth={2.5}
              stroke="currentColor"
              className="text-danger"
            />
          </g>
        );
      })}
    </svg>
  );
}

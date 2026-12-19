/**
 * The drawings of the split picture's page: `SheetsView`, `CountsView`, `TrickView`.
 *
 * Apart from `shares-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `shares-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every sheet drawn is the port's (`simulate/shares.ts`).
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PATTERNS, SIZE, SUB, subpixels, type SheetTest } from "./simulate/shares";
import { STAGE, VIEW_FRAME } from "./stage";

/** A sheet's side in subpixels, and where sheet 2 lies beside sheet 1 (a gap of four). */
const SIDE_SUB = SIZE * SUB;
export const BESIDE = SIDE_SUB + 4;
/** How far sheet 2 may be moved up or down, subpixels. */
export const DROP = 4;
/** The drawing in subpixels: a margin, sheet 1, room for sheet 2 beside it and above and below. */
const PAD = 3;
const TOP = PAD + DROP + 3;
const WIDTH = 2 * PAD + BESIDE + SIDE_SUB;
const HEIGHT = TOP + SIDE_SUB + DROP + PAD;
/** A light box, bright in either appearance as at the exhibit; the dots' ink, the film's edge. */
const LIGHT_BOX = "#f6f3ea";
const INK = "#14171f";
const FILM = "#5b8def";
/** The bars' colours: the picture's white pixels and its black ones. */
const LIGHT_HUE = 0;
const DARK_HUE = 3;

/** A sheet's black subpixels as one path at (x, y): a row's neighbours as one bar. */
function dotsPath(grid: readonly number[], x: number, y: number): string {
  let d = "";
  for (let r = 0; r < SIDE_SUB; r++) {
    let c = 0;
    while (c < SIDE_SUB) {
      if (!grid[r * SIDE_SUB + c]) {
        c += 1;
        continue;
      }
      let end = c + 1;
      while (end < SIDE_SUB && grid[r * SIDE_SUB + end]) end += 1;
      d += `M${x + c} ${y + r}h${end - c}v1h${c - end}z`;
      c = end;
    }
  }
  return d;
}

/** What the eye sees from afar: the drawing in blocks of 2 × 2 subpixels from sheet 1's corner,
 *  each as grey as its share of black, both sheets' dots together (a black dot stays black). */
function greys(a: readonly number[], b: readonly number[], dx: number, dy: number): [string, number][] {
  const black = new Set<number>();
  const mark = (grid: readonly number[], x0: number, y0: number) =>
    grid.forEach((v, i) => {
      if (v) black.add((y0 + Math.floor(i / SIDE_SUB)) * WIDTH + x0 + (i % SIDE_SUB));
    });
  mark(a, PAD, TOP);
  mark(b, PAD + dx, TOP + dy);
  const out: [string, number][] = [];
  for (let y = TOP - 2 * Math.ceil(DROP / 2); y < TOP + SIDE_SUB + DROP; y += SUB) {
    for (let x = PAD; x < PAD + BESIDE + SIDE_SUB; x += SUB) {
      let n = 0;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        if (black.has((y + v) * WIDTH + x + u)) n += 1;
      if (n > 0) out.push([`${x} ${y}`, n / (SUB * SUB)]);
    }
  }
  return out;
}

/**
 * The two sheets on a light box: sheet 1 fixed at the left, sheet 2, a film
 * with a blue edge, `dx` subpixels to its right and `dy` down (beside it at
 * `BESIDE`). Black dots stay black where they overlap. From afar (`far`) each
 * block of 2 × 2 subpixels is drawn as its grey. Sheet 2 is dragged by its
 * body with a mouse or a pen, and by its tab with a finger.
 */
export function SheetsView({
  first,
  second,
  dx,
  dy,
  far,
  onMove,
}: {
  first: readonly number[];
  second: readonly number[];
  dx: number;
  dy: number;
  far: boolean;
  onMove?: (dx: number, dy: number) => void;
}) {
  const { t } = useTranslation();
  const hold = useRef<{ from: [number, number]; dx: number; dy: number } | null>(null);
  const [a, b] = [subpixels(first), subpixels(second)];
  const [x2, y2] = [PAD + dx, TOP + dy];
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!hold.current || !p || !onMove) return;
    const nx = Math.round(hold.current.dx + p[0] - hold.current.from[0]);
    const ny = Math.round(hold.current.dy + p[1] - hold.current.from[1]);
    onMove(Math.min(BESIDE, Math.max(0, nx)), Math.min(DROP, Math.max(-DROP, ny)));
  };
  const grab = (e: PointerEvent<SVGElement>, body: boolean) => {
    // A finger on the sheet away from its tab scrolls the page.
    if (!onMove || (body && e.pointerType === "touch")) return;
    const svg = (e.currentTarget as SVGElement).ownerSVGElement;
    const p = svg ? svgPoint(svg, e.clientX, e.clientY) : null;
    if (!svg || !p) return;
    e.stopPropagation();
    svg.setPointerCapture?.(e.pointerId);
    hold.current = { from: p, dx, dy };
  };
  const release = () => {
    hold.current = null;
  };
  const label = (x: number, y: number, text: string) => (
    <text x={x} y={y} fontSize={2.6} fill={INK} fillOpacity={0.7}>
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t("experiments.shares.view_sheets")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      style={{ background: LIGHT_BOX }}
      shapeRendering="crispEdges"
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (hold.current) follow(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {label(PAD, TOP - DROP - 1, t("experiments.shares.play.sheet1"))}
      <rect
        x={PAD}
        y={TOP}
        width={SIDE_SUB}
        height={SIDE_SUB}
        fill="#ffffff"
        stroke={INK}
        strokeOpacity={0.25}
        strokeWidth={0.2}
      />
      {far ? (
        greys(a, b, dx, dy).map(([at, share]) => {
          const [x, y] = at.split(" ").map(Number);
          return <rect key={at} x={x} y={y} width={SUB} height={SUB} fill={INK} fillOpacity={share} />;
        })
      ) : (
        <path d={dotsPath(a, PAD, TOP)} fill={INK} />
      )}
      <g
        onPointerDown={(e: PointerEvent<SVGGElement>) => grab(e, true)}
        className={onMove ? "cursor-grab" : undefined}
        data-testid="shares-sheet2"
      >
        <rect x={x2} y={y2} width={SIDE_SUB} height={SIDE_SUB} fill={FILM} fillOpacity={0.06} />
        {!far && <path d={dotsPath(b, x2, y2)} fill={INK} />}
        <rect x={x2} y={y2} width={SIDE_SUB} height={SIDE_SUB} fill="none" stroke={FILM} strokeWidth={0.4} />
      </g>
      {label(x2 + SIDE_SUB - 9, y2 - 1, t("experiments.shares.play.sheet2"))}
      {onMove && (
        <rect
          ref={holdTouch}
          data-testid="shares-tab"
          x={x2 + SIDE_SUB - 1}
          y={y2 + SIDE_SUB / 2 - 4}
          width={3}
          height={8}
          rx={1}
          fill={FILM}
          className="cursor-grab"
          onPointerDown={(e: PointerEvent<SVGRectElement>) => grab(e, false)}
        />
      )}
    </svg>
  );
}

/** A pattern drawn small: its 2 × 2 subpixels at (x, y), `size` across, black dots on the
 *  light box's white as on the sheets, so black is black in either appearance. */
function Glyph({ pattern, x, y, size }: { pattern: readonly number[]; x: number; y: number; size: number }) {
  const half = size / 2;
  return (
    <g aria-hidden shapeRendering="crispEdges">
      <rect x={x} y={y} width={size} height={size} fill={LIGHT_BOX} />
      {pattern.map((v, i) =>
        v ? (
          <rect key={i} x={x + (i % 2) * half} y={y + Math.floor(i / 2) * half} width={half} height={half} fill={INK} />
        ) : null,
      )}
      <rect
        x={x}
        y={y}
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeWidth={0.8}
      />
    </g>
  );
}

/** The bars in their own units: six groups of two from `left` to `right`, the base line and the top. */
const BARS = { width: 360, height: 170, left: 34, right: 352, top: 14, base: 128 };
const groupX = (j: number) => BARS.left + ((j + 0.5) * (BARS.right - BARS.left)) / PATTERNS.length;
const BAR_W = 16;

/**
 * One sheet's patterns, counted on the picture's white pixels (light bars) and
 * on its black ones (dark bars), each as a share of its colour's pixels; the
 * patterns themselves under the bars; dashed, the share an even draw gives
 * (`even`, none for a sheet without chance). Bars of one height: nothing to see.
 */
export function CountsView({ test, even }: { test: SheetTest; even: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const totals = [test.light, test.dark].map((row) => row.reduce((x, y) => x + y, 0) || 1);
  const shares = [test.light.map((n) => n / totals[0]), test.dark.map((n) => n / totals[1])];
  const top = Math.max(0.25, ...shares[0], ...shares[1], even ?? 0) * 1.05;
  const y = (share: number) => BARS.base - (share / top) * (BARS.base - BARS.top);
  const ticks = top > 0.6 ? [0, 0.5, 1] : [0, 0.1, 0.2];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.shares.view_counts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((v) => (
        <g key={v}>
          <line x1={BARS.left} x2={BARS.right} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={BARS.left - 4} y={y(v) + 3} fontSize={9} textAnchor="end" fill="currentColor">
            {formatNumber(100 * v, 0, locale)} %
          </text>
        </g>
      ))}
      {PATTERNS.map((pattern, j) => (
        <g key={j}>
          {[0, 1].map((row) => (
            <rect
              key={row}
              x={groupX(j) - BAR_W + row * BAR_W}
              y={y(shares[row][j])}
              width={BAR_W - 2}
              height={BARS.base - y(shares[row][j])}
              fill={hue(row ? DARK_HUE : LIGHT_HUE)}
            />
          ))}
          <Glyph pattern={pattern} x={groupX(j) - 7} y={BARS.base + 6} size={14} />
        </g>
      ))}
      {even !== null && (
        <line
          x1={BARS.left}
          x2={BARS.right}
          y1={y(even)}
          y2={y(even)}
          stroke="currentColor"
          strokeWidth={1.2}
          strokeDasharray="5 4"
        />
      )}
      <g fontSize={9} fill="currentColor">
        <rect x={BARS.left} y={BARS.height - 12} width={9} height={9} fill={hue(LIGHT_HUE)} />
        <text x={BARS.left + 13} y={BARS.height - 4}>
          {t("experiments.shares.test.light_bars")}
        </text>
        <rect x={BARS.left + 130} y={BARS.height - 12} width={9} height={9} fill={hue(DARK_HUE)} />
        <text x={BARS.left + 143} y={BARS.height - 4}>
          {t("experiments.shares.test.dark_bars")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's table in its own units: a column per pattern, five rows. */
const TRICK = { width: 360, height: 196, left: 96, cell: 44, top: 14, row: 36, glyph: 22 };

/**
 * The six patterns as a table: sheet 1's pattern (each with a chance of 1/6),
 * sheet 2's over a white pixel (the same) and what the two show stacked (half
 * black), then sheet 2's over a black pixel (the complement) and the stack (all
 * black). Both rows of sheet 2 hold all six patterns once: alone, sheet 2 cannot
 * tell white from black.
 */
export function TrickView() {
  const { t } = useTranslation();
  const or = (p: readonly number[], q: readonly number[]) => p.map((v, i) => v | q[i]);
  const rows: [string, (k: number) => readonly number[]][] = [
    ["sheet1", (k) => PATTERNS[k]],
    ["white2", (k) => PATTERNS[k]],
    ["white_stack", (k) => or(PATTERNS[k], PATTERNS[k])],
    ["black2", (k) => PATTERNS[k ^ 1]],
    ["black_stack", (k) => or(PATTERNS[k], PATTERNS[k ^ 1])],
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.shares.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(([key, of], r) => (
        <g key={key}>
          <text x={6} y={TRICK.top + r * TRICK.row + TRICK.glyph / 2 + 3} fontSize={9.5} fill="currentColor">
            {t(`experiments.shares.trick.${key}`)}
          </text>
          {PATTERNS.map((_, k) => (
            <Glyph
              key={k}
              pattern={of(k)}
              x={TRICK.left + k * TRICK.cell}
              y={TRICK.top + r * TRICK.row}
              size={TRICK.glyph}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

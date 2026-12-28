/**
 * The drawings of the page with four pieces and a hole: `PiecesView` and `EdgeView`.
 *
 * Apart from `missingsquare-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `missingsquare-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/missingsquare.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { PuzzleFigures } from "./simulate/missingsquare";
import { STAGE, VIEW_FRAME } from "./stage";

/** The flat triangle's colour, the steep one's and the two pieces' made of squares. */
const FLAT_HUE = 0;
const STEEP_HUE = 1;
const PIECE_HUES = [2, 3] as const;
const PIECES = [0, 1] as const;

/** The view, the figure's left edge, its width and its foot; above it there is room for the smaller triangle's way over the larger one. */
const PLAN = { width: 360, height: 206, left: 10, wide: 324, foot: 178 } as const;
/** How high the smaller triangle is lifted on its way, in heights of the figure: just enough to pass over the larger one. */
const LIFT = 0.45;

type Point = readonly [number, number];

const between = (from: number, to: number, share: number) => from + (to - from) * share;
/** Slow at both ends, so that the pieces come to rest. */
const eased = (share: number) => share * share * (3 - 2 * share);

/** The unit squares' lines over the whole figure. */
function grid(shown: PuzzleFigures, unit: number): string {
  const [w, h] = [shown.wide * unit, shown.tall * unit];
  const upright = Array.from({ length: shown.wide + 1 }, (_, i) => `M${PLAN.left + i * unit},${PLAN.foot} v${-h}`);
  const level = Array.from({ length: shown.tall + 1 }, (_, i) => `M${PLAN.left},${PLAN.foot - i * unit} h${w}`);
  return [...upright, ...level].join(" ");
}

/** The two triangles and the squares on their way from one layout (`moved` 0) to the other (1). */
export function PiecesView({ shown, moved }: { shown: PuzzleFigures; moved: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const unit = PLAN.wide / shown.wide;
  const share = eased(moved);
  const x = (squares: number) => PLAN.left + squares * unit;
  const y = (squares: number) => PLAN.foot - squares * unit;
  const lift = LIFT * shown.tall * 4 * share * (1 - share);
  const flatIsSmall = shown.flat_w < shown.steep_w;
  const triangle = ([left, low]: Point, [w, h]: Point) => `M${x(left)},${y(low)} h${w * unit} v${-h * unit} z`;
  const flat = triangle(
    [between(0, shown.steep_w, share), between(0, shown.steep_h, share) + (flatIsSmall ? lift : 0)],
    [shown.flat_w, shown.flat_h],
  );
  const steep = triangle(
    [between(shown.flat_w, 0, share), between(shown.flat_h, 0, share) + (flatIsSmall ? 0 : lift)],
    [shown.steep_w, shown.steep_h],
  );
  const squares = (piece: number) =>
    shown.squares
      .filter((square) => square.piece === piece)
      .map((square) => {
        const left = between(shown.flat_w + square.full_x, shown.steep_w + square.gap_x, share);
        const low = between(square.full_y, square.gap_y, share);
        return `M${x(left)},${y(low)} h${unit} v${-unit} h${-unit} z`;
      })
      .join(" ");
  const piece = (path: string, index: number, id: string) => (
    <path
      key={id}
      d={path}
      fill={hue(index)}
      fillOpacity={0.5}
      stroke="currentColor"
      strokeWidth={0.75}
      strokeLinejoin="round"
      data-testid={id}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${PLAN.width} ${PLAN.height}`}
      role="img"
      aria-label={t("experiments.missingsquare.view_pieces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={grid(shown, unit)} fill="none" stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.35} />
      {PIECES.map((index) => piece(squares(index), PIECE_HUES[index], `squares-${index}`))}
      {piece(flat, FLAT_HUE, "flat")}
      {piece(steep, STEEP_HUE, "steep")}
      {moved === 1 && (
        <rect
          x={x(shown.steep_w + shown.hole_x)}
          y={y(shown.hole_y + 1)}
          width={unit}
          height={unit}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          data-testid="hole"
        />
      )}
      <text x={x(shown.wide / 2)} y={PLAN.foot + 18} fontSize={13} textAnchor="middle" className="fill-current">
        {shown.wide}
      </text>
      <text x={x(shown.wide) + 5} y={y(shown.tall / 2) + 4.5} fontSize={13} className="fill-current">
        {shown.tall}
      </text>
    </svg>
  );
}

/** The second drawing: the straight line's height, how far a kink is drawn from it, and where words may have their middle. */
const EDGE = { width: 360, height: 204, left: 18, wide: 324, y: 92, off: 60, foot: 194, words: [125, 235] } as const;

/** The two slanted edges against the straight line from corner to corner, heights stretched: what lies between them is the strip. */
export function EdgeView({ shown }: { shown: PuzzleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values: Record<string, string>) => t(`experiments.missingsquare.scene.${key}`, values);
  const unit = EDGE.wide / shown.wide;
  const x = (squares: number) => EDGE.left + squares * unit;
  const [low, high] = [x(shown.flat_w), x(shown.steep_w)];
  const end = x(shown.wide);
  const times = EDGE.off / (shown.off_line * unit);
  const words = (at: number) => Math.min(EDGE.words[1], Math.max(EDGE.words[0], at));
  const text = (at: number, y: number, line: string) => (
    <text x={at} y={y} fontSize={13} textAnchor="middle" className="fill-current">
      {line}
    </text>
  );
  const half = (kink: number, side: 1 | -1, index: number, id: string) => (
    <path
      d={`M${EDGE.left},${EDGE.y} L${kink},${EDGE.y + side * EDGE.off} L${end},${EDGE.y} z`}
      fill={hue(index)}
      fillOpacity={0.35}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="round"
      data-testid={id}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${EDGE.width} ${EDGE.height}`}
      role="img"
      aria-label={t("experiments.missingsquare.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {half(high, -1, STEEP_HUE, "above")}
      {half(low, 1, FLAT_HUE, "below")}
      <path
        d={`M${EDGE.left},${EDGE.y} H${end}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      {text(words(high), EDGE.y - EDGE.off - 10, w("above", { wide: String(shown.wide) }))}
      {/* Each half in the middle of its triangle: a third of the way to the kink. */}
      {text((EDGE.left + high + end) / 3, EDGE.y - EDGE.off / 3 + 3, "½")}
      {text((EDGE.left + low + end) / 3, EDGE.y + EDGE.off / 3 + 7, "½")}
      {text(words(low), EDGE.y + EDGE.off + 18, w("below", { wide: String(shown.wide) }))}
      {text(EDGE.width / 2, EDGE.foot, w("stretched", { times: formatNumber(times, 0, locale) }))}
    </svg>
  );
}

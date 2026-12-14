/**
 * The drawings of the blind spot's page: `CardRectangle`, `TestCard`, `TopView`.
 *
 * Apart from `blindspot-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the cards, `blindspot-sections.tsx`
 * the text below them, and this file the drawings. Each view's own comment
 * says what it shows.
 *
 * The rectangle and the test card are drawn at their true size, so they are
 * boxes of the page's own, not SVGs: on a phone the first SVG of "Try it"
 * sticks and shrinks as the reader scrolls, and the next one docks beside it,
 * smaller (`phone-stage.ts`); a card scaled so is no longer the size it says.
 * Only the view from above is a drawing, and it is not to scale anyway.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { radians } from "./simulate/python";
import { angleDeg, cardShortPx, covered, side, spotEdgesDeg, type BlindSpot, type Covered } from "./simulate/blindspot";
import { VIEW_FRAME } from "./stage";

/** The test card's margins, mm: the cross's middle from its edge, the margin
 *  beyond the dot, and the line past the dot as a share of the separation,
 *  which reaches beyond the spot's edge (a sixth of it from the dot, at the
 *  distance the dot vanishes) so the brain has a line to carry across. */
const CROSS_IN_MM = 11;
const MARGIN_MM = 6;
const LINE_PAST = 0.25;
/** The cross's arms and every stroke, mm: drawn no thinner than this many pixels. */
const CROSS_MM = 10;
const STROKE_MM = 1;
const THINNEST_PX = 2;
/** The rectangle's corners, mm: ID-1's are 2.88 to 3.48 mm round. */
const CORNER_MM = 3.18;

/** What the test card shows where the dot is: the dot, or a gap in a line. */
export type Target = "dot" | "gap";
export const TARGETS: readonly Target[] = ["dot", "gap"];

/** The test card's width, mm: the cross's side, the separation, the line past the dot and the margin. */
export function cardWidthMm(b: BlindSpot): number {
  return CROSS_IN_MM + b.separation_mm * (1 + LINE_PAST) + b.dot_mm / 2 + MARGIN_MM;
}

/** The largest separation whose card fits `widthMm` with a dot of `dotMm`. */
export function fittingSeparationMm(widthMm: number, dotMm: number): number {
  return (widthMm - CROSS_IN_MM - dotMm / 2 - MARGIN_MM) / (1 + LINE_PAST);
}

/**
 * The rectangle the reader matches a bank card to: its long side `px` pixels,
 * lying or upright, its corners as round as the card's. Its outer edge is the
 * card's edge (the border is drawn inside the box).
 */
export function CardRectangle({ px, mmPerPx, upright }: { px: number; mmPerPx: number; upright: boolean }) {
  const { t } = useTranslation();
  const short = cardShortPx(px);
  return (
    <div
      role="img"
      aria-label={t("experiments.blindspot.calibrate.label")}
      className="flex shrink-0 items-center justify-center border-2 border-current bg-surface-2 text-center text-caption text-primary"
      style={{
        width: upright ? short : px,
        height: upright ? px : short,
        borderRadius: CORNER_MM / mmPerPx,
      }}
    >
      <span className="px-2">{t("experiments.blindspot.calibrate.inside")}</span>
    </div>
  );
}

/** A box at `left`, `top` (px, from the card's corner) `width` × `height`, in the ink's colour. */
function Ink({
  left,
  top,
  width,
  height,
  round = false,
}: Record<"left" | "top" | "width" | "height", number> & {
  round?: boolean;
}) {
  return (
    <span className={`absolute block bg-current ${round ? "rounded-full" : ""}`} style={{ left, top, width, height }} />
  );
}

/**
 * The test card at its true size: the cross, and beside it on the open eye's
 * temple side the dot, or a line with a gap where the dot would be. Drawn in
 * the screen's measure, `mmPerPx`; mirrored for the left eye.
 */
export function TestCard({ b, mmPerPx, target }: { b: BlindSpot; mmPerPx: number; target: Target }) {
  const { t } = useTranslation();
  const px = (mm: number) => mm / mmPerPx;
  const width = px(cardWidthMm(b));
  const height = px(Math.max(b.dot_mm, CROSS_MM) + 2 * MARGIN_MM);
  const stroke = Math.max(THINNEST_PX, px(STROKE_MM));
  const middle = height / 2;
  // Distances from the cross's side, mirrored into the box for the left eye.
  const at = (fromCross: number, size: number) => (side(b.eye) > 0 ? fromCross : width - fromCross - size);
  const cross = px(CROSS_IN_MM);
  const arm = px(CROSS_MM);
  const dot = px(CROSS_IN_MM + b.separation_mm);
  const r = px(b.dot_mm / 2);
  const lineFrom = px(CROSS_IN_MM + b.separation_mm / 2);
  const lineTo = px(CROSS_IN_MM + b.separation_mm * (1 + LINE_PAST) + b.dot_mm / 2);
  return (
    <div
      role="img"
      aria-label={t(`experiments.blindspot.test.label_${target}`)}
      className="relative shrink-0 rounded-md border border-subtle bg-surface-2 text-primary"
      style={{ width, height }}
    >
      <Ink left={at(cross - arm / 2, arm)} top={middle - stroke / 2} width={arm} height={stroke} />
      <Ink left={at(cross - stroke / 2, stroke)} top={middle - arm / 2} width={stroke} height={arm} />
      {target === "dot" ? (
        <Ink left={at(dot - r, 2 * r)} top={middle - r} width={2 * r} height={2 * r} round />
      ) : (
        <>
          <Ink
            left={at(lineFrom, dot - r - lineFrom)}
            top={middle - stroke / 2}
            width={dot - r - lineFrom}
            height={stroke}
          />
          <Ink
            left={at(dot + r, lineTo - dot - r)}
            top={middle - stroke / 2}
            width={lineTo - dot - r}
            height={stroke}
          />
        </>
      )}
    </div>
  );
}

/** The view from above: the eye this big round its middle, the screen above it. */
const VIEW = 320;
const EYE = { x: VIEW / 2, y: 228, r: 38 };
const SCREEN_TOP = 34;
const SIDE_ROOM = VIEW / 2 - 14;
export const SPOT_HUE = 3;
const DOT_HUE = 0;

/** The view's scale, px a millimetre, one both ways so the angles are true:
 *  the screen at most as high as the view allows, the dot and the spot's
 *  outer edge on it within the view's side. */
function topScale(b: BlindSpot, distanceMm: number): number {
  const [, high] = spotEdgesDeg();
  const reach = Math.max(b.separation_mm + b.dot_mm / 2, distanceMm * Math.tan(radians(high)));
  return Math.min((EYE.y - SCREEN_TOP) / distanceMm, SIDE_ROOM / reach);
}

/** Where the ray from a field angle `deg` to the temple side meets the
 *  retina, past the eye's middle, on the nose's side. */
function retina(deg: number, sign: number, out = 0): [number, number] {
  const a = radians(deg);
  return [EYE.x - sign * (EYE.r + out) * Math.sin(a), EYE.y + (EYE.r + out) * Math.cos(a)];
}

const pathOf = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join("");

/** The dot on the screen as the eye takes it: hollow where it is gone. */
function dotStyle(seen: Covered, hue: string): { fill: string; stroke: string; dash?: string } {
  if (seen === "gone") return { fill: "none", stroke: hue, dash: "2 2" };
  if (seen === "partly") return { fill: hue, stroke: hue };
  return { fill: "currentColor", stroke: "currentColor" };
}

/**
 * The eye and the screen from above, the eye enlarged and the angles true:
 * the cross straight ahead and its ray to the middle of the retina; the dot
 * and the two rays from its edges through the eye's middle to the retina; the
 * optic disc there, where the nerve leaves, and the wedge of the field it
 * leaves blind, out to the screen.
 */
export function TopView({ b, distanceMm }: { b: BlindSpot; distanceMm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sign = side(b.eye);
  const k = topScale(b, distanceMm);
  const screenY = EYE.y - k * distanceMm;
  const onScreen = (mm: number) => EYE.x + sign * k * mm;
  const r = b.dot_mm / 2;
  const [low, high] = spotEdgesDeg();
  const wedge = [low, high].map((deg) => onScreen(distanceMm * Math.tan(radians(deg))));
  const disc = Array.from({ length: 13 }, (_, i) => retina(low + ((high - low) * i) / 12, sign));
  const seen = covered(b, distanceMm);
  const look = dotStyle(seen, hue(DOT_HUE));
  const edges = [b.separation_mm - r, b.separation_mm + r].map((mm) => {
    return { from: [onScreen(mm), screenY] as const, to: retina(angleDeg(mm, distanceMm), sign) };
  });
  const nerve = [retina((low + high) / 2, sign), retina((low + high) / 2, sign, 24)];
  // Labels on the nose's side, clear of the dot and the wedge on the temple's.
  const nasal = sign > 0 ? "start" : "end";
  const nasalEdge = sign > 0 ? 10 : VIEW - 10;
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.blindspot.view_top")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <path
        d={`M${EYE.x},${EYE.y}L${wedge[0]},${screenY}L${wedge[1]},${screenY}Z`}
        fill={hue(SPOT_HUE)}
        fillOpacity={0.18}
      />
      <line x1={8} y1={screenY} x2={VIEW - 8} y2={screenY} stroke="currentColor" strokeWidth={2} />
      <text x={nasalEdge} y={screenY - 8} fontSize={10} fill="currentColor" textAnchor={nasal}>
        {t("experiments.blindspot.top.screen")}
      </text>
      <text x={(wedge[0] + wedge[1]) / 2} y={screenY - 8} fontSize={10} fill={hue(SPOT_HUE)} textAnchor="middle">
        {t("experiments.blindspot.top.spot")}
      </text>
      <path
        d={pathOf([
          [EYE.x, screenY],
          [EYE.x, EYE.y + EYE.r],
        ])}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {edges.map(({ from, to }, i) => (
        <path key={i} d={pathOf([[from[0], from[1]], to])} stroke={hue(DOT_HUE)} strokeWidth={1} strokeOpacity={0.8} />
      ))}
      <path d={pathOf(nerve)} stroke={hue(SPOT_HUE)} strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" />
      <circle cx={EYE.x} cy={EYE.y} r={EYE.r} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <ellipse cx={EYE.x} cy={EYE.y - EYE.r + 4} rx={11} ry={4} fill="none" stroke="currentColor" strokeWidth={1} />
      <path d={pathOf(disc)} fill="none" stroke={hue(SPOT_HUE)} strokeWidth={4} strokeLinecap="round" />
      <path
        d={`M${EYE.x - 6},${screenY}H${EYE.x + 6}M${EYE.x},${screenY - 6}V${screenY + 6}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <circle
        cx={onScreen(b.separation_mm)}
        cy={screenY}
        r={Math.max(2.5, k * r)}
        fill={look.fill}
        stroke={look.stroke}
        strokeDasharray={look.dash}
      />
      <text x={nasalEdge} y={(screenY + EYE.y - EYE.r) / 2} fontSize={10} fill="currentColor" textAnchor={nasal}>
        {t("experiments.blindspot.top.away", { distance: formatNumber(distanceMm / 10, 1, locale) })}
      </text>
      <text
        x={nerve[1][0] - sign * 10}
        y={nerve[1][1] + 4}
        fontSize={10}
        fill="currentColor"
        textAnchor={sign > 0 ? "end" : "start"}
      >
        {t("experiments.blindspot.top.nerve")}
      </text>
      <text x={EYE.x - sign * (EYE.r + 34)} y={EYE.y - 6} fontSize={10} fill="currentColor" textAnchor="middle">
        {t("experiments.blindspot.top.nose")}
      </text>
      <text x={EYE.x + sign * (EYE.r + 34)} y={EYE.y - 6} fontSize={10} fill="currentColor" textAnchor="middle">
        {t("experiments.blindspot.top.temple")}
      </text>
    </svg>
  );
}

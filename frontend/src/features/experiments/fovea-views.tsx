/**
 * The drawings of the page on sharp seeing: `PageView` (a page of letters with the gaze on it),
 * `TestBox` (the cross and the letter at their true size) and `ThresholdView` (how high a letter has
 * to be against how far out it stands).
 *
 * Apart from `fovea-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). `TestBox` is
 * a box of the page's own and no SVG: on a phone a docked or stuck SVG is scaled (`phone-stage.ts`),
 * and a letter scaled so is no longer the size it says.
 */

import { useId, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANSTIS_LINE,
  E2_DEG,
  FOVEA_ARCMIN,
  HALF_PAGE_MM,
  LINEAR_DEG,
  judged,
  letters,
  MEASURED_ARCMIN,
  onPageMm,
  thresholdArcmin,
  type FoveaFigures,
  type Setup,
  type Verdict,
} from "./simulate/fovea";
import { STAGE, VIEW_FRAME } from "./stage";

const SIZE_HUE = 0;
const CROWD_HUE = 1;
const THUMB_HUE = 2;
const MEASURED_HUE = 3;
const MINE_HUE = 4;

/** The letters the page and the test use. */
export const GLYPHS = ["C", "D", "H", "K", "N", "O", "R", "S", "V", "Z"] as const;
/** Arial's and Helvetica's capitals are this share of the font's size high. */
const CAPITAL = 0.716;
const FONT = "Arial, Helvetica, sans-serif";

/** The page's drawing: so many units a millimetre, the page filling it. */
const SCALE = 2;
const PAGE = { width: 2 * SCALE * HALF_PAGE_MM[0], height: 2 * SCALE * HALF_PAGE_MM[1] };
const at = (x: number, y: number): [number, number] => [SCALE * (x + HALF_PAGE_MM[0]), SCALE * (y + HALF_PAGE_MM[1])];
/** The gaze's four strokes, from and to, mm from the point looked at. */
const STROKE = { from: 5, to: 9 } as const;
/** How strongly a letter too small is blurred, as a share of its height: a sign, not a picture of seeing. */
const BLUR = 0.2;
/** The growing page's small letters are some 1.5 to 4 mm high: one blur for all of them. */
const GROWN_MM = 3;

/**
 * The page of letters before resting eyes: sharp where they can be read, blurred where they are too
 * small so far out, coloured where they are large enough but their neighbours stand too near. The
 * disc is the thumb's two degrees, the dashed circles how far size and neighbours let one read. A tap
 * or a click moves the gaze there.
 */
export function PageView({
  setup,
  shown,
  onGaze,
}: {
  setup: Setup;
  shown: FoveaFigures;
  onGaze?: (x: number, y: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const blur = useId();
  const verdicts = judged(setup);
  const all = letters(setup);
  const [gx, gy] = at(setup.gaze_x_mm, setup.gaze_y_mm);
  const look = (e: MouseEvent<SVGSVGElement>) => {
    const point = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (point && onGaze) onGaze(point[0] / SCALE - HALF_PAGE_MM[0], point[1] / SCALE - HALF_PAGE_MM[1]);
  };
  const drawn = (verdict: Verdict) =>
    all.map((letter, i) => {
      if (verdicts[i] !== verdict) return null;
      const [x, y] = at(letter.x_mm, letter.y_mm);
      const height = SCALE * letter.height_mm;
      return (
        <text key={i} x={x} y={y + height / 2} fontSize={height / CAPITAL} textAnchor="middle">
          {GLYPHS[(7 * i + 3) % GLYPHS.length]}
        </text>
      );
    });
  const circles = [
    { key: "size", mm: setup.page === "even" ? shown.size_mm : null, colour: hue(SIZE_HUE) },
    { key: "crowd", mm: shown.crowd_mm, colour: hue(CROWD_HUE) },
  ];
  const height = setup.page === "even" ? setup.letter_mm : GROWN_MM;
  return (
    <svg
      viewBox={`0 0 ${PAGE.width} ${PAGE.height}`}
      role="img"
      aria-label={t(`experiments.fovea.view_${setup.page}`)}
      onClick={onGaze ? look : undefined}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onGaze ? "cursor-crosshair" : ""}`}
    >
      <filter id={blur} x="-5%" y="-5%" width="110%" height="110%">
        <feGaussianBlur stdDeviation={SCALE * height * BLUR} />
      </filter>
      <circle
        data-testid="thumb"
        cx={gx}
        cy={gy}
        r={(SCALE * shown.thumb_mm) / 2}
        fill={hue(THUMB_HUE)}
        fillOpacity={0.35}
      />
      {circles.map(({ key, mm, colour }) =>
        mm === null ? null : (
          <circle
            key={key}
            data-testid={`limit-${key}`}
            cx={gx}
            cy={gy}
            r={SCALE * mm}
            fill="none"
            stroke={colour}
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
        ),
      )}
      <g fontFamily={FONT} fontWeight={600}>
        <g data-testid="small" className="fill-current" fillOpacity={0.6} filter={`url(#${blur})`}>
          {drawn("small")}
        </g>
        <g data-testid="crowded" fill={hue(CROWD_HUE)}>
          {drawn("crowded")}
        </g>
        <g data-testid="read" className="fill-current text-primary">
          {drawn("read")}
        </g>
      </g>
      <path
        data-testid="gaze"
        d={[
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]
          .map(([dx, dy]) => {
            const [from, to] = [SCALE * STROKE.from, SCALE * STROKE.to];
            return `M${gx + dx * from},${gy + dy * from}L${gx + dx * to},${gy + dy * to}`;
          })
          .join("")}
        stroke={hue(THUMB_HUE)}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The test's box, mm: the cross's middle from its left edge, its arms, and the edge past the letter. */
const BOX = { cross: 8, arm: 6, edge: 4, lowest: 24 } as const;
/** The largest letter the test shows, in model thresholds; the box leaves room for it. */
export const LARGEST = 4;
const largestMm = (angle: number, distanceCm: number) => onPageMm((LARGEST * thresholdArcmin(angle)) / 60, distanceCm);
/** How wide the box is for a letter at `angle`, mm. */
export const boxWidthMm = (angle: number, distanceCm: number) =>
  BOX.cross + onPageMm(angle, distanceCm) + largestMm(angle, distanceCm) / 2 + BOX.edge;

/** The cross, and the letter at `angle` to its right, `heightMm` high, while it is shown; at true size. */
export function TestBox({
  angle,
  distanceCm,
  heightMm,
  letter,
  mmPerPx,
}: {
  angle: number;
  distanceCm: number;
  heightMm: number;
  letter: string | null;
  mmPerPx: number;
}) {
  const { t } = useTranslation();
  const px = (mm: number) => mm / mmPerPx;
  const height = px(Math.max(BOX.lowest, largestMm(angle, distanceCm) + 2 * BOX.edge));
  const middle = height / 2;
  const [cross, arm] = [px(BOX.cross), px(BOX.arm)];
  const stroke = Math.max(2, px(0.6));
  const font = px(heightMm) / CAPITAL;
  return (
    <div
      role="img"
      aria-label={t("experiments.fovea.view_test")}
      className="relative shrink-0 rounded-md border border-subtle bg-surface-2 text-primary"
      style={{ width: px(boxWidthMm(angle, distanceCm)), height }}
    >
      <span
        className="absolute block bg-current"
        style={{ left: cross - arm / 2, top: middle - stroke / 2, width: arm, height: stroke }}
      />
      <span
        className="absolute block bg-current"
        style={{ left: cross - stroke / 2, top: middle - arm / 2, width: stroke, height: arm }}
      />
      {letter && (
        <svg
          aria-hidden
          data-testid="flash"
          data-no-dock
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <text
            x={cross + px(onPageMm(angle, distanceCm))}
            y={middle + px(heightMm) / 2}
            fontSize={font}
            fontFamily={FONT}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {letter}
          </text>
        </svg>
      )}
    </div>
  );
}

/** One of the visitor's own results: how far out, °, and the letter he could just read, arc minutes. */
export interface Mine {
  angle: number;
  arcmin: number;
}

const CHART = { width: 400, height: 262, left: 40, right: 388, top: 80, base: 222, most: 90 } as const;
const chartX = (angle: number) => CHART.left + (angle / LINEAR_DEG) * (CHART.right - CHART.left);
const chartY = (arcmin: number) => CHART.base - (Math.min(arcmin, CHART.most) / CHART.most) * (CHART.base - CHART.top);

/** The lowest readable letter against its angle to the gaze: the page's line, Anstis's own from 4° on, the
 *  medians of 2026, and the visitor's results. One higher than the axis stands at its upper end. */
export function ThresholdView({ mine }: { mine: readonly Mine[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fovea.chart.${key}`);
  const line = ([from, to]: readonly (readonly [number, number])[]) => ({
    x1: chartX(from[0]),
    y1: chartY(from[1]),
    x2: chartX(to[0]),
    y2: chartY(to[1]),
  });
  const model = [0, LINEAR_DEG].map((angle) => [angle, thresholdArcmin(angle)] as const);
  const legend = [
    { key: "model", mark: <line x1={0} y1={-4} x2={14} y2={-4} stroke={hue(SIZE_HUE)} strokeWidth={2.5} /> },
    {
      key: "anstis",
      mark: <line x1={0} y1={-4} x2={14} y2={-4} stroke={hue(CROWD_HUE)} strokeWidth={2} strokeDasharray="4 3" />,
    },
    { key: "yu", mark: <circle cx={7} cy={-4} r={4} fill={hue(MEASURED_HUE)} /> },
    { key: "mine", mark: <path d="M3,-8L11,0M11,-8L3,0" stroke={hue(MINE_HUE)} strokeWidth={3} /> },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fovea.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {legend.map(({ key, mark }, i) => (
        <g key={key} transform={`translate(${CHART.left}, ${17 + 15 * i})`}>
          {mark}
          <text x={20} fontSize={10.5} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      {[0, 30, 60, 90].map((arcmin) => (
        <g key={arcmin}>
          <line
            x1={CHART.left}
            y1={chartY(arcmin)}
            x2={CHART.right}
            y2={chartY(arcmin)}
            stroke="currentColor"
            opacity={arcmin ? 0.25 : 1}
          />
          <text x={CHART.left - 5} y={chartY(arcmin) + 4} fontSize={10} textAnchor="end" className="fill-current">
            {`${formatNumber(arcmin, 0, locale)}′`}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20, 25, 30].map((angle) => (
        <text
          key={angle}
          x={chartX(angle)}
          y={CHART.base + 15}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(angle, 0, locale)}°`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 7} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
      <line {...line(model)} stroke={hue(SIZE_HUE)} strokeWidth={2.5} />
      <line {...line(ANSTIS_LINE)} stroke={hue(CROWD_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      {/* Where the letter has to be twice as high as straight ahead. */}
      <circle
        cx={chartX(E2_DEG)}
        cy={chartY(2 * FOVEA_ARCMIN)}
        r={4}
        fill="none"
        stroke={hue(SIZE_HUE)}
        strokeWidth={2}
      />
      {MEASURED_ARCMIN.map(([angle, arcmin]) => (
        <circle
          key={angle}
          data-testid="measured"
          cx={chartX(angle)}
          cy={chartY(arcmin)}
          r={4}
          fill={hue(MEASURED_HUE)}
        />
      ))}
      {mine.map(({ angle, arcmin }, i) => {
        const [x, y] = [chartX(angle), chartY(arcmin)];
        return (
          <path
            key={i}
            data-testid="mine"
            d={`M${x - 4},${y - 4}L${x + 4},${y + 4}M${x + 4},${y - 4}L${x - 4},${y + 4}`}
            stroke={hue(MINE_HUE)}
            strokeWidth={3}
          />
        );
      })}
    </svg>
  );
}

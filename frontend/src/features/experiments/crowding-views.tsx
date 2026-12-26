/**
 * The drawings of the page on crowding: `GazeView` (the cross, the lone letter and the one among neighbours),
 * `TrialBox` (the visitor's test) and `SpanView` (rows of letters with those free at one look).
 *
 * Apart from `crowding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). None of the three is at a
 * true size, and none has to be: the rule is about the spacing over the distance from the cross, and that ratio is the same
 * on every screen and from any seat.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOUMA,
  INWARD,
  SURVEY,
  TEST_LETTER,
  span,
  trialRatio,
  type CrowdingFigures,
  type Setup,
} from "./simulate/crowding";
import { STAGE, VIEW_FRAME } from "./stage";

const CROWD_HUE = 1;
const FREE_HUE = 0;

/** The letters the drawings and the test use. */
export const GLYPHS = ["C", "D", "H", "K", "N", "O", "R", "S", "V", "Z"] as const;
/** Arial's and Helvetica's capitals are this share of the font's size high. */
const CAPITAL = 0.716;
const FONT = "Arial, Helvetica, sans-serif";

/** One letter, its middle at (x, y), `height` high. */
function Glyph({ x, y, height, children }: { x: number; y: number; height: number; children: ReactNode }) {
  return (
    <text x={x} y={y + height / 2} fontSize={height / CAPITAL} fontFamily={FONT} fontWeight={600} textAnchor="middle">
      {children}
    </text>
  );
}

/** The cross the eyes rest on, its middle at (x, y). */
function Cross({ x, y, arm }: { x: number; y: number; arm: number }) {
  return (
    <path
      d={`M${x - arm},${y}H${x + arm}M${x},${y - arm}V${y + arm}`}
      stroke="currentColor"
      strokeWidth={arm / 3}
      className="text-primary"
    />
  );
}

/** The view: so many units a degree, what lies left of the cross, right of it, above and below, degrees. */
const VIEW = { scale: 15, left: 11.5, right: 17.5, half: 7, foot: 22 } as const;
const WIDTH = VIEW.scale * (VIEW.left + VIEW.right);
const HEIGHT = 2 * VIEW.scale * VIEW.half + VIEW.foot;
/** The letter looked for, on both sides, and its two neighbours. */
const TARGET = "R";
const FLANKERS = ["H", "K"] as const;

/**
 * The cross, the same letter alone on its left and between two neighbours on its right, as far from it. All letters are
 * drawn equally sharp, so that the reader can try it himself. The oval is the space the letter needs in the model: `b·E` along
 * the line to the cross, 0.55 of it across.
 */
export function GazeView({ setup, shown }: { setup: Setup; shown: CrowdingFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.crowding.play.${key}`);
  const [cx, cy] = [VIEW.scale * VIEW.left, VIEW.scale * VIEW.half];
  const [angle, spacing, height] = [setup.angle_deg, setup.spacing_deg, setup.letter_deg].map((d) => VIEW.scale * d);
  const [dx, dy] = setup.neighbours === "line" ? [spacing, 0] : [0, spacing];
  const colour = hue(shown.free ? FREE_HUE : CROWD_HUE);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t(`experiments.crowding.view_${setup.neighbours}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse
        data-testid="needed"
        data-free={shown.free}
        cx={cx + angle}
        cy={cy}
        rx={VIEW.scale * shown.line_deg}
        ry={VIEW.scale * shown.across_deg}
        fill={colour}
        fillOpacity={0.12}
        stroke={colour}
        strokeWidth={1.5}
        strokeDasharray="6 4"
      />
      <Cross x={cx} y={cy} arm={6} />
      <g data-testid="letters" className="fill-current text-primary">
        <Glyph x={cx - angle} y={cy} height={height}>
          {TARGET}
        </Glyph>
        <Glyph x={cx + angle} y={cy} height={height}>
          {TARGET}
        </Glyph>
        <Glyph x={cx + angle - dx} y={cy - dy} height={height}>
          {FLANKERS[0]}
        </Glyph>
        <Glyph x={cx + angle + dx} y={cy + dy} height={height}>
          {FLANKERS[1]}
        </Glyph>
      </g>
      {/* Under their letters, but never so near the cross that they meet, nor out of the view. */}
      <g fontSize={13.5} textAnchor="middle" className="fill-current">
        <text x={cx - Math.min(138, Math.max(34, angle))} y={HEIGHT - 8}>
          {v("alone")}
        </text>
        <text x={cx + Math.max(58, angle)} y={HEIGHT - 8}>
          {v("flanked")}
        </text>
      </g>
    </svg>
  );
}

/** What the test shows for its fifth of a second. */
export interface Flash {
  letter: string;
  /** The two neighbours, or none. */
  flankers: readonly string[];
  side: -1 | 1;
}

/** The test's box: the cross in the middle, the letter this far from it, and room for the outer neighbour at the widest. */
const BOX = { width: 400, height: 90, reach: 104 } as const;

/** The cross, and beside it for a moment the letter, alone or with neighbours at `step`'s spacing. */
export function TrialBox({ flash, step }: { flash: Flash | null; step: number }) {
  const { t } = useTranslation();
  const [cx, cy] = [BOX.width / 2, BOX.height / 2];
  const height = TEST_LETTER * BOX.reach;
  const spacing = trialRatio(step) * BOX.reach;
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.crowding.view_test")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Cross x={cx} y={cy} arm={7} />
      {flash && (
        <g data-testid="flash" className="fill-current text-primary">
          <Glyph x={cx + flash.side * BOX.reach} y={cy} height={height}>
            {flash.letter}
          </Glyph>
          {flash.flankers.map((letter, i) => (
            <Glyph key={i} x={cx + flash.side * BOX.reach + (i === 0 ? -spacing : spacing)} y={cy} height={height}>
              {letter}
            </Glyph>
          ))}
        </g>
      )}
    </svg>
  );
}

/** The rows: letters on either side of the middle one, a letter's cell in the small and the large print, and the lines. */
const ROW = { aside: 6, small: 15, large: 30, width: 420, label: 14, gap: 14 } as const;
const ROW_LETTERS = Array.from({ length: 2 * ROW.aside + 1 }, (_, i) => GLYPHS[(7 * i + 3) % GLYPHS.length]);

/** Rows of letters with the eyes on the middle one: those free at one look by the rule, in small and in large print, by the
 *  value of the fifty people, and by the visitor's own. */
export function SpanView({ mine }: { mine: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "rule_small", factor: BOUMA, cell: ROW.small },
    { key: "rule_large", factor: BOUMA, cell: ROW.large },
    { key: "survey", factor: SURVEY, cell: ROW.small },
    ...(mine === null ? [] : [{ key: "mine", factor: mine, cell: ROW.small }]),
  ];
  const heightOf = (cell: number) => ROW.label + cell + 2 * ROW.gap;
  const tops = rows.map((_, i) => rows.slice(0, i).reduce((sum, row) => sum + heightOf(row.cell), 6));
  const height = rows.reduce((sum, row) => sum + heightOf(row.cell), 6);
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${height}`}
      role="img"
      aria-label={t("experiments.crowding.view_rows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, factor, cell }, i) => {
        const free = (span(factor) - 1) / 2;
        const middle = ROW.width / 2;
        const y = tops[i] + ROW.label + 6 + cell / 2;
        return (
          <g key={key} data-testid={`row-${key}`}>
            <text x={middle} y={tops[i] + ROW.label} fontSize={12.5} textAnchor="middle" className="fill-current">
              {t(`experiments.crowding.sweet.rows.${key}`, {
                factor: formatNumber(factor, 2, locale),
                letters: formatNumber(2 * free + 1, 0, locale),
              })}
            </text>
            {ROW_LETTERS.map((letter, j) => {
              const k = j - ROW.aside;
              const open = Math.abs(k) <= free;
              return (
                <g
                  key={k}
                  data-free={open}
                  className={open ? "fill-current text-primary" : "fill-current"}
                  fillOpacity={open ? 1 : 0.45}
                >
                  <Glyph x={middle + k * cell} y={y} height={0.62 * cell}>
                    {letter}
                  </Glyph>
                </g>
              );
            })}
            <line
              x1={middle - (free + 0.45) * cell}
              x2={middle + (free + 0.45) * cell}
              y1={y + cell / 2 + 1}
              y2={y + cell / 2 + 1}
              stroke={hue(FREE_HUE)}
              strokeWidth={2.5}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The nearest the letter may stand to the cross with neighbours `spacing` off, in tenths of a degree. */
export const nearestAngle = (spacing: number) => Math.ceil((10 * spacing) / INWARD - 1e-6) / 10;
/** The widest the neighbours may stand with the letter `angle` from the cross, in tenths of a degree. */
export const widestSpacing = (angle: number) => Math.floor(10 * INWARD * angle + 1e-6) / 10;

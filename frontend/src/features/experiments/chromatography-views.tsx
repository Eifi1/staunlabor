/**
 * The drawings of the black pen drawn apart: `StripView` (the strip in its glass
 * with the dyes on it, beside it each dye's molecules under its bell curve) and
 * `TrickView` (two dyes' distance and their width over the water's way).
 *
 * Apart from `chromatography-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `chromatography-sections.tsx` the text below it, and this file the drawings.
 * Every place drawn is the port's (`simulate/chromatography.ts`). The colours are
 * this file's, and how much of a dye makes the paper how dark (`INK`): the engine
 * deals in places, not in shades.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PAPER_MM,
  PENS,
  START_MM,
  drawn,
  figures,
  pair,
  type Dye,
  type Spot,
  type Strip,
  type StripFigures,
} from "./simulate/chromatography";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the water's surface, a millimetre's length, the paper, the lanes. */
const SCENE = { width: 480, height: 372, foot: 344, mm: 1.9, paper: 34, wide: 76, lanes: 216, lane: 88 };
const PEAK = 64;
const yOf = (mm: number) => SCENE.foot - mm * SCENE.mm;

/** Each dye's colour on white paper, chosen so that a black pen's three multiply to nearly none, and the one its molecules are drawn in, which must stand
 *  out on a light and a dark ground. */
const COLOURS: Record<Dye, { ink: string; mark: string }> = {
  blue: { ink: "#1470d8", mark: "#3b82e0" },
  red: { ink: "#e8304f", mark: "#e8405c" },
  yellow: { ink: "#ffde3a", mark: "#c79a10" },
  turquoise: { ink: "#10aebd", mark: "#0fa3b1" },
  violet: { ink: "#8a32c9", mark: "#9a63d8" },
  orange: { ink: "#ff9a1f", mark: "#e08620" },
};
/** A dye's amount: its darkness times its spread in mm. The more it spreads, the paler. */
const INK = 6;
/** How far a spot is drawn, in standard deviations, and its shades from end to end. */
const REACH = 3.2;
const SHADES = 17;
/** A spread no eye sees: a stroke without width is drawn this thin. */
const THIN = 0.25;

/** One dye on the paper: a bar across the strip, as dark as the bell curve is high there. */
function Band({ spot, id }: { spot: Spot; id: string }) {
  const sigma = Math.max(spot.width_mm / 4, THIN);
  const stops = Array.from({ length: SHADES }, (_, i) => {
    const at = i / (SHADES - 1);
    const z = REACH * (2 * at - 1);
    return { at, shade: 1 - Math.exp(-(INK / sigma) * Math.exp((-z * z) / 2)) };
  });
  const middle = START_MM + spot.way_mm;
  return (
    <g style={{ mixBlendMode: "multiply" }}>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        {stops.map(({ at, shade }) => (
          <stop key={at} offset={at} stopColor={COLOURS[spot.dye].ink} stopOpacity={shade} />
        ))}
      </linearGradient>
      <rect
        x={SCENE.paper + 9}
        y={yOf(middle + REACH * sigma)}
        width={SCENE.wide - 18}
        height={2 * REACH * sigma * SCENE.mm}
        fill={`url(#${id})`}
        data-testid="band"
      />
    </g>
  );
}

/** The strip hanging into its glass, wet up to the water's front, the dyes laid over one another. */
function Paper({ shown }: { shown: StripFigures }) {
  const { t } = useTranslation();
  const id = useId();
  const { paper, wide, foot } = SCENE;
  const front = yOf(shown.front_mm);
  return (
    <g>
      <path
        d={`M14,232 V${foot + 18} Q14,${foot + 24} 20,${foot + 24} H124 Q130,${foot + 24} 130,${foot + 18} V232`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      <rect x={15} y={foot} width={114} height={23} rx={4} fill="#5aa7dc" fillOpacity={0.45} />
      <g style={{ isolation: "isolate" }}>
        <rect x={paper} y={yOf(PAPER_MM)} width={wide} height={PAPER_MM * SCENE.mm + 12} fill="#fdfcf7" />
        <rect x={paper} y={front} width={wide} height={foot + 12 - front} fill="#eaf1f4" />
        <line
          x1={paper}
          y1={yOf(START_MM)}
          x2={paper + wide}
          y2={yOf(START_MM)}
          stroke="#9a9a94"
          strokeWidth={0.8}
          strokeDasharray="3 3"
        />
        {shown.spots.map((spot) => (
          <Band key={spot.dye} spot={spot} id={`${id}${spot.dye}`} />
        ))}
      </g>
      <rect
        x={paper}
        y={yOf(PAPER_MM)}
        width={wide}
        height={PAPER_MM * SCENE.mm + 12}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <line x1={paper} y1={front} x2={paper + wide + 23} y2={front} stroke="#3f8fc9" strokeWidth={1.8} />
      <text x={paper + wide + 26} y={front + 4} fontSize={13} className="fill-current" data-testid="front">
        {t("experiments.chromatography.scene.water")}
      </text>
    </g>
  );
}

/** One dye's molecules, each where chance has carried it, under the formula's bell curve. */
function Lane({ strip, spot, lane, seed }: { strip: Strip; spot: Spot; lane: number; seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const x = SCENE.lanes + lane * SCENE.lane;
  const sigma = Math.max(spot.width_mm / 4, THIN);
  const middle = START_MM + spot.way_mm;
  const wide = (mm: number) => PEAK * Math.exp(-(((mm - middle) / sigma) ** 2) / 2);
  const colour = COLOURS[spot.dye].mark;
  const curve = Array.from({ length: 41 }, (_, i) => {
    const mm = middle + sigma * REACH * (i / 20 - 1);
    return `${x + wide(mm)},${yOf(mm)}`;
  });
  const dots = drawn(strip, lane, seed).map(([up, across]) => {
    const mm = START_MM + up;
    return `M${(x + 2 + across * wide(mm)).toFixed(1)},${yOf(mm).toFixed(1)}h0`;
  });
  return (
    <g>
      <text x={x} y={15} fontSize={14} fontWeight={600} className="fill-current">
        {t(`experiments.chromatography.dyes.${spot.dye}`)}
      </text>
      <text x={x} y={31} fontSize={13} className="fill-current">
        {t("experiments.chromatography.scene.rf", { rf: formatNumber(spot.rf, 2, locale) })}
      </text>
      <line x1={x} y1={yOf(PAPER_MM)} x2={x} y2={SCENE.foot} stroke="currentColor" strokeOpacity={0.35} />
      <path d={dots.join("")} stroke={colour} strokeWidth={3} strokeLinecap="round" strokeOpacity={0.75} />
      <polyline points={curve.join(" ")} fill="none" stroke={colour} strokeWidth={2} />
    </g>
  );
}

/** The way from the stroke, in mm, beside the lanes, and the water's front across them. */
function Scale({ front }: { front: number }) {
  const locale = useLocale();
  const { t } = useTranslation();
  const right = SCENE.width - 8;
  return (
    <g>
      <text x={SCENE.lanes - 6} y={31} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.chromatography.scene.scale")}
      </text>
      {[0, 50, 100].map((mm) => (
        <g key={mm}>
          <line
            x1={SCENE.lanes - 4}
            y1={yOf(START_MM + mm)}
            x2={right}
            y2={yOf(START_MM + mm)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={SCENE.lanes - 7} y={yOf(START_MM + mm) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      <line
        x1={SCENE.lanes}
        y1={yOf(front)}
        x2={right}
        y2={yOf(front)}
        stroke="#3f8fc9"
        strokeWidth={1.2}
        strokeDasharray="4 4"
      />
    </g>
  );
}

/**
 * The strip in its glass, wet up to the water's front, the pen's dyes on it as far
 * and as wide as the formula has them and laid over one another as inks are; beside
 * it, at the same height, each dye's molecules drawn by lot under its bell curve.
 */
export function StripView({ strip, shown, seed }: { strip: Strip; shown: StripFigures; seed: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.chromatography.view_strip")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Paper shown={shown} />
      <Scale front={shown.front_mm} />
      {shown.spots.map((spot, lane) => (
        <Lane key={spot.dye} strip={strip} spot={spot} lane={lane} seed={seed} />
      ))}
    </svg>
  );
}

/** The trick's chart: the water's way across, mm up. */
const CHART = { width: 420, height: 250, left: 40, right: 404, top: 28, foot: 206, way: 135, most: 30 };

/**
 * The trick: the distance of the black pen's blue and red, a straight line, and the
 * width of their spots, a curve that bends over, over the way of the water past the
 * stroke; from where the distance is one and a half widths the two are apart.
 */
export function TrickView({ strip }: { strip: Strip }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chromatography.chart.${key}`);
  const [first, second] = PENS.black;
  const xOf = (way: number) => CHART.left + (way / CHART.way) * (CHART.right - CHART.left);
  const up = (mm: number) => CHART.foot - (mm / CHART.most) * (CHART.foot - CHART.top);
  const points = Array.from({ length: 55 }, (_, i) => (i * CHART.way) / 54).map((way) => ({
    way,
    ...pair(first, second, way, strip),
  }));
  const line = (pick: (p: (typeof points)[number]) => number) =>
    points.map((p) => `${xOf(p.way)},${up(pick(p))}`).join(" ");
  const apart = figures({ ...strip, pen: "black" }).apart_mm ?? CHART.way;
  const last = points[points.length - 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chromatography.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={CHART.left - 28} y={16} fontSize={13} className="fill-current">
        mm
      </text>
      <rect
        x={xOf(apart)}
        y={CHART.top}
        width={xOf(CHART.way) - xOf(apart)}
        height={CHART.foot - CHART.top}
        className="fill-current"
        fillOpacity={0.09}
      />
      <text
        x={xOf((apart + CHART.way) / 2)}
        y={CHART.foot - 8}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {c("apart")}
      </text>
      {[0, 10, 20, 30].map((mm) => (
        <g key={mm}>
          <line
            x1={CHART.left}
            y1={up(mm)}
            x2={CHART.right}
            y2={up(mm)}
            stroke="currentColor"
            strokeOpacity={mm === 0 ? 0.7 : 0.13}
          />
          <text x={CHART.left - 6} y={up(mm) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 25, 50, 75, 100, 125].map((way) => (
        <text key={way} x={xOf(way)} y={CHART.foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
          {formatNumber(way, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.foot + 36} fontSize={13} textAnchor="end" className="fill-current">
        {c("way")}
      </text>
      <polyline points={line((p) => p.width)} fill="none" stroke={hue(1)} strokeWidth={2.6} />
      <polyline points={line((p) => p.gap)} fill="none" stroke={hue(0)} strokeWidth={2.6} />
      <text x={xOf(92)} y={up(last.gap) + 8} fontSize={14} fontWeight={600} textAnchor="end" fill={hue(0)}>
        {c("gap")}
      </text>
      <text x={xOf(8)} y={up(11.2)} fontSize={14} fontWeight={600} fill={hue(1)}>
        {c("width")}
      </text>
    </svg>
  );
}

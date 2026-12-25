/**
 * The drawings of the page of the magnet on the sun: `SpectrumView`, `ProfileChart`, `LevelsView`.
 *
 * Apart from `zeeman-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `zeeman-sections.tsx` the text below it. Every number drawn is the port's (`simulate/zeeman.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import { light, LINE_NM, shiftPm, widthPm, WINDOW_PM, type Line, type Spot } from "./simulate/zeeman";
import { STAGE, VIEW_FRAME } from "./stage";

const CURVE_HUE = 2;
const RULER_HUE = 4;
const PART_HUES = [2, 4, 1] as const;

/** Both halves of the picture stand on one scale upwards: `radius` is the spot's, the slit reaches 1.5 of it. */
const SCENE = { width: 460, height: 280, cy: 142, radius: 64, reach: 1.5 };
const SUN = { x: 10, width: 140, cx: 80 };
const SPECTRUM = { x: 172, width: 278 };
/** The dark core's share of the spot's radius (Borrero and Ichimoto, arXiv:1109.4412: about 0.4). */
const UMBRA = 0.4;
/** The spectrum inside the spot is drawn in so many bands from the middle to the edge. */
const BANDS = 16;
/** How bright the picture shows the sun, the spot's rim and its core: far less apart than they are, so the lines stay seen. */
const BRIGHT = { sun: 1, rim: 0.82, core: 0.6 } as const;

const CHART = { width: 460, height: 250, left: 34, right: 448, top: 58, base: 196 };
const CHART_POINTS = 260;

const LEVELS = { width: 460, height: 260, top: 62, low: 192, step: 22 };

/** The line's colour at the lamp's full brightness; the infrared one, which no eye sees, in grey. */
function colourOf(line: Line): string {
  const rgb = linearRgb(matching(LINE_NM[line])).map((c) => Math.max(0, c));
  const top = Math.max(...rgb);
  return top > 0 ? css(onScreen(rgb.map((c) => c / top))) : "rgb(200 200 200)";
}

/** Where a band's gradient needs a stop: close together at the three parts, each up to where it has faded. */
function stopsOf(spot: Spot): { at: number; light: number }[] {
  const [shift, width, window] = [shiftPm(spot), widthPm(spot), WINDOW_PM[spot.line]];
  const places = [-shift, 0, shift].flatMap((centre) =>
    [-2, -1.4, -1, -0.6, -0.3, 0, 0.3, 0.6, 1, 1.4, 2].map((w) => centre + w * width),
  );
  return [...new Set([-window, ...places, window])]
    .filter((pm) => Math.abs(pm) <= window)
    .sort((a, b) => a - b)
    .map((pm) => ({ at: (pm + window) / (2 * window), light: light(spot, pm) }));
}

/** Which way the field points against the line of sight, as one of five words. */
function pointsTo(angle: number): string {
  if (angle <= 20) return "towards";
  if (angle < 70) return "slant_towards";
  if (angle <= 110) return "across";
  return angle < 160 ? "slant_away" : "away";
}

/** The spectrum beside the slit: the quiet sun above and below, and the spot in bands. */
function Spectrum({ spot }: { spot: Spot }) {
  const id = useId();
  const { cy, radius, reach } = SCENE;
  const colour = colourOf(spot.line);
  const bands = useMemo(() => {
    const quiet = { from: 1, to: reach, bright: BRIGHT.sun, stops: stopsOf({ ...spot, across: reach }) };
    const inner = Array.from({ length: BANDS }, (_, k) => {
      const middle = (k + 0.5) / BANDS;
      return {
        from: k / BANDS,
        to: (k + 1) / BANDS,
        bright: middle < UMBRA ? BRIGHT.core : BRIGHT.rim,
        stops: stopsOf({ ...spot, across: middle }),
      };
    });
    return [...inner, quiet];
  }, [spot, reach]);
  return (
    <g>
      <rect
        x={SPECTRUM.x}
        y={cy - reach * radius}
        width={SPECTRUM.width}
        height={2 * reach * radius}
        fill="rgb(0 0 0)"
      />
      {bands.map(({ from, to, bright, stops }, k) => (
        <g key={from}>
          <linearGradient id={`${id}-${k}`}>
            {stops.map((stop, at) => (
              <stop key={at} offset={stop.at} stopColor={colour} stopOpacity={bright * stop.light} />
            ))}
          </linearGradient>
          {[-to, from].map((edge, side) => (
            <rect
              key={side}
              x={SPECTRUM.x}
              y={cy + edge * radius}
              width={SPECTRUM.width}
              // A hair over its own height, or the bands' edges show as thin dark lines.
              height={(to - from) * radius + (side === 0 || k === bands.length - 1 ? 0 : 0.4)}
              fill={`url(#${id}-${k})`}
            />
          ))}
        </g>
      ))}
    </g>
  );
}

/** The spot with the slit across it, and beside it what the spectrograph makes of the slit's light, row for row. */
export function SpectrumView({ spot }: { spot: Spot }) {
  const { t } = useTranslation();
  const { cy, radius, reach } = SCENE;
  const words = (key: string) => t(`experiments.zeeman.scene.${key}`);
  const [top, high] = [cy - reach * radius, 2 * reach * radius];
  const y = cy - spot.across * radius;
  // The spectrum hangs on everything but the place looked at, which only moves the mark. Whole for the memo.
  const { line, field_t, angle_deg, kelvin, motion_km_s, filter } = spot;
  const slit = useMemo(
    () => ({ line, field_t, angle_deg, kelvin, motion_km_s, filter, across: 0 }),
    [line, field_t, angle_deg, kelvin, motion_km_s, filter],
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.zeeman.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SUN.cx} y={30} fontSize={15} textAnchor="middle" className="fill-current">
        {words("sun")}
      </text>
      <text x={SPECTRUM.x + SPECTRUM.width / 2} y={30} fontSize={15} textAnchor="middle" className="fill-current">
        {words("spectrum")}
      </text>
      <rect x={SUN.x} y={top} width={SUN.width} height={high} fill="rgb(255 206 110)" />
      <circle cx={SUN.cx} cy={cy} r={radius} fill="rgb(176 108 48)" />
      <circle cx={SUN.cx} cy={cy} r={UMBRA * radius} fill="rgb(58 32 20)" />
      <rect x={SUN.cx - 3} y={top} width={6} height={high} fill="rgb(255 255 255)" fillOpacity={0.35} stroke="black" />
      <Spectrum spot={slit} />
      <circle cx={SUN.cx} cy={y} r={7} fill="none" stroke="white" strokeWidth={5} />
      <circle cx={SUN.cx} cy={y} r={7} fill="none" stroke="black" strokeWidth={2} />
      <line
        x1={SUN.cx + 8}
        y1={y}
        x2={SPECTRUM.x + SPECTRUM.width}
        y2={y}
        stroke="white"
        strokeOpacity={0.8}
        strokeDasharray="3 5"
      />
      <path d={`M${SPECTRUM.x - 1},${y} l-12,-7 v14 Z`} className="fill-current" />
      <text x={SUN.x} y={264} fontSize={15} className="fill-current">
        {`${words("field")} ${words(pointsTo(spot.angle_deg))}`}
      </text>
      <text x={SPECTRUM.x + SPECTRUM.width} y={264} fontSize={15} textAnchor="end" className="fill-current">
        {words(spot.line === "fe15648" ? "infrared" : "longer")}
      </text>
    </svg>
  );
}

/** The light along the marked row, and the reader's ruler laid on it. */
export function ProfileChart({ spot, rulerPm }: { spot: Spot; rulerPm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const window = WINDOW_PM[spot.line];
  const x = (pm: number) => left + ((pm + window) / (2 * window)) * (right - left);
  const y = (share: number) => base - share * (base - top);
  const line = useMemo(
    () =>
      Array.from({ length: CHART_POINTS + 1 }, (_, k) => {
        const along = k / CHART_POINTS;
        const share = light(spot, (2 * along - 1) * WINDOW_PM[spot.line]);
        return `${(left + along * (right - left)).toFixed(1)},${(base - share * (base - top)).toFixed(1)}`;
      }).join(" "),
    [spot, left, right, top, base],
  );
  const words = (key: string) => t(`experiments.zeeman.chart.${key}`);
  const [from, to] = [x(-rulerPm / 2), x(rulerPm / 2)];
  const tick = window > 100 ? 200 : 40;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.zeeman.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={20} fontSize={14} className="fill-current">
        {words("light")}
      </text>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {[0, 1].map((share) => (
        <text key={share} x={left - 8} y={y(share) + 5} fontSize={14} textAnchor="end" className="fill-current">
          {formatNumber(share, 0, locale)}
        </text>
      ))}
      {[-tick, 0, tick].map((pm) => (
        <g key={pm}>
          <line x1={x(pm)} y1={base} x2={x(pm)} y2={base + 5} stroke="currentColor" />
          <text x={x(pm)} y={base + 20} fontSize={14} textAnchor="middle" className="fill-current">
            {formatNumber(pm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={base + 42} fontSize={14} textAnchor="end" className="fill-current">
        {words("offset")}
      </text>
      <polyline points={line} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <g stroke={hue(RULER_HUE)} strokeWidth={2}>
        <line x1={from} y1={top - 12} x2={from} y2={base} strokeDasharray="5 4" />
        <line x1={to} y1={top - 12} x2={to} y2={base} strokeDasharray="5 4" />
        <line x1={from} y1={top - 12} x2={to} y2={top - 12} />
      </g>
      <text x={x(0)} y={top - 20} fontSize={15} textAnchor="middle" className="fill-current">
        {`${formatNumber(rulerPm, 1, locale)}\u00a0pm`}
      </text>
    </svg>
  );
}

/**
 * An iron atom's two steps, without a field and in one: the lower step falls into three, and so one jump into three. That is
 * the line at 630.2 nm, as the caption says; at 525.0 nm the upper step splits, at 1564.9 nm both.
 */
export function LevelsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { top, low, step } = LEVELS;
  const words = (key: string) => t(`experiments.zeeman.levels.${key}`);
  const columns = [
    { key: "without", cx: 118, half: 80, jumps: [{ at: 0, side: 0 }] },
    // Each lower step only as wide as its own jump, or the arrows would run through the others.
    { key: "within", cx: 342, half: 22, jumps: [-1, 0, 1].map((side) => ({ at: side, side: 54 * side })) },
  ];
  return (
    <svg
      viewBox={`0 0 ${LEVELS.width} ${LEVELS.height}`}
      role="img"
      aria-label={t("experiments.zeeman.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {columns.map(({ key, cx, half, jumps }) => (
        <g key={key}>
          <text x={cx} y={32} fontSize={16} textAnchor="middle" className="fill-current">
            {words(key)}
          </text>
          <line x1={cx - 80} y1={top} x2={cx + 80} y2={top} stroke="currentColor" strokeWidth={3} />
          {jumps.map(({ at, side }) => {
            const from = low - at * step;
            const colour = hue(PART_HUES[at + 1]);
            return (
              <g key={at}>
                <line
                  x1={cx + side - half}
                  y1={from}
                  x2={cx + side + half}
                  y2={from}
                  stroke="currentColor"
                  strokeWidth={3}
                />
                <line x1={cx + side} y1={from} x2={cx + side} y2={top + 14} stroke={colour} strokeWidth={4} />
                <path d={`M${cx + side},${top + 3} l-7,14 h14 Z`} fill={colour} />
              </g>
            );
          })}
          <text x={cx} y={246} fontSize={16} textAnchor="middle" className="fill-current">
            {words(`${key}_colours`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

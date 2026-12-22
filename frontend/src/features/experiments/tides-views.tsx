/**
 * The drawings of ebb and flow's page: `SceneView`, `HeightChart`, `MonthChart`, `TrickView`.
 *
 * Apart from `tides-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tides-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/tides.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GM_MOON,
  highs,
  hourAngles,
  partsM,
  phaseAt,
  rangeM,
  synodicMonthD,
  tidalPull,
  waterM,
  type Sky,
  type TidesFigures,
} from "./simulate/tides";
import { STAGE, VIEW_FRAME } from "./stage";

const MOON_HUE = 2;
const SUN_HUE = 4;
const SUM_HUE = 1;

/** A point `r` from the middle at `angle` counterclockwise from the sun's
 *  direction, which points left: seen from above the north pole. */
function at(cx: number, cy: number, r: number, angle: number): [number, number] {
  return [cx - r * Math.cos(angle), cy + r * Math.sin(angle)];
}

/** The scene in its own units: the earth's middle and radius, the sea's depth
 *  at rest, how many units a metre of tide is drawn, the moon's orbit as drawn. */
const SCENE = { width: 360, height: 300, cx: 196, cy: 150, earth: 62, sea: 16, perMetre: 34, orbit: 118 };
/** The night half's radius: over the land and the sea at its highest. */
const NIGHT = SCENE.earth + SCENE.sea + 24;

/** The moon, lit on the side that faces the sun (the left). */
function MoonGlyph({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} className="fill-current" fillOpacity={0.25} stroke="currentColor" />
      <path d={`M${x},${y - r} A${r},${r} 0 0 0 ${x},${y + r} Z`} fill="currentColor" fillOpacity={0.85} />
    </g>
  );
}

/** The sun at the drawing's left edge, with rays towards the earth. */
function SunGlyph({ y }: { y: number }) {
  const hue = useChartHue();
  return (
    <g aria-hidden>
      <circle cx={14} cy={y} r={11} fill={hue(SUN_HUE)} />
      {[-40, -20, 0, 20, 40].map((dy) => (
        <line
          key={dy}
          x1={32}
          y1={y + dy}
          x2={58}
          y2={y + dy}
          stroke={hue(SUN_HUE)}
          strokeOpacity={0.6}
          strokeDasharray="3 3"
        />
      ))}
    </g>
  );
}

/**
 * The earth from above the north pole, covered by sea: the water's height all
 * round the equator, the moon's and the sun's bulges together, drawn many
 * thousand times higher than they are; the night half shaded; the moon on its
 * path (not to scale), the sun to the left; the place as a dot turning with
 * the earth.
 */
export function SceneView({ sky, t, shown }: { sky: Sky; t: number; shown: TidesFigures }) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, earth, sea, perMetre, orbit } = SCENE;
  const shore = (angle: number) => earth + sea + perMetre * waterM(sky, t, angle);
  const outline = Array.from({ length: 145 }, (_, k) => {
    const angle = (k / 144) * 2 * Math.PI;
    return at(cx, cy, shore(angle), angle)
      .map((v) => v.toFixed(1))
      .join(",");
  }).join(" ");
  const alpha = phaseAt(sky, t);
  const [mx, my] = at(cx, cy, orbit, alpha);
  const place = hourAngles(sky, t)[1];
  const [px, py] = at(cx, cy, shore(place), place);
  const [lx, ly] = at(cx, cy, shore(place) + 16, place);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={tr("experiments.tides.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SunGlyph y={cy} />
      <text x={8} y={cy + 30} fontSize={11} className="fill-current">
        {tr("experiments.tides.play.sun_short")}
      </text>
      <circle cx={cx} cy={cy} r={orbit} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeDasharray="2 4" />
      {/* The sea as a ring: its outline, less the land's disc (even-odd). */}
      <path
        d={`M${outline} Z M${cx + earth},${cy} A${earth},${earth} 0 1 0 ${cx - earth},${cy} A${earth},${earth} 0 1 0 ${cx + earth},${cy} Z`}
        fillRule="evenodd"
        fill={hue(MOON_HUE)}
        fillOpacity={0.35}
        stroke={hue(MOON_HUE)}
        strokeWidth={1.5}
      />
      <circle cx={cx} cy={cy} r={earth} className="fill-current" fillOpacity={0.3} />
      <path
        d={`M${cx},${cy - NIGHT} A${NIGHT},${NIGHT} 0 0 1 ${cx},${cy + NIGHT} Z`}
        className="fill-current"
        fillOpacity={0.12}
      />
      <circle cx={cx} cy={cy} r={2.5} fill="currentColor" />
      <text x={cx + 5} y={cy - 4} fontSize={10} className="fill-current">
        N
      </text>
      {sky.bodies !== "sun" && <MoonGlyph x={mx} y={my} r={9} />}
      {sky.bodies !== "sun" && (
        <text x={mx} y={my + (my > cy ? 22 : -14)} fontSize={11} textAnchor="middle" className="fill-current">
          {tr("experiments.tides.play.moon_short")}
        </text>
      )}
      <line x1={px} y1={py} x2={lx} y2={ly} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={px} cy={py} r={4.5} fill={hue(SUM_HUE)} stroke="currentColor" />
      <text
        x={lx}
        y={ly + 4}
        fontSize={11}
        textAnchor={lx > cx ? "start" : "end"}
        className="fill-current"
        dx={lx > cx ? 3 : -3}
      >
        {tr("experiments.tides.play.place_short")}
      </text>
      <text x={SCENE.width - 6} y={SCENE.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {`${tr("experiments.tides.play.phase_short")} ${Math.round(shown.phase_deg)}°`}
      </text>
    </svg>
  );
}

/** The height chart's frame, in its own units, and the heights it spans, m. */
const CHART = { width: 320, height: 176, left: 34, right: 310, base: 150, top: 14, low: -0.35, high: 0.7 };
/** The hours the height chart spans, and how far back from now it starts. */
export const SPAN_H = 50;
const BACK_H = 12;

/** Hours as "12 h 25 min", the minutes rounded. */
export function hoursMinutes(hours: number, locale: string): string {
  const total = Math.round(hours * 60);
  return `${formatNumber(Math.floor(total / 60), 0, locale)} h ${String(total % 60).padStart(2, "0")} min`;
}

/**
 * The water at the place over two days and a bit: the sum (bold), the moon's
 * share (dashed) and the sun's (dotted); each high water marked, the time
 * from the first to the second written between them; now as a line.
 */
export function HeightChart({ sky, t }: { sky: Sky; t: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const start = Math.max(0, t - BACK_H);
  const x = (h: number) => CHART.left + ((h - start) / SPAN_H) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - ((m - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  const hours = Array.from({ length: 201 }, (_, k) => start + (k * SPAN_H) / 200);
  const parts = hours.map((h) => partsM(sky, h));
  const line = (pick: (p: [number, number]) => number) =>
    hours.map((h, k) => `${x(h).toFixed(1)},${y(pick(parts[k])).toFixed(1)}`).join(" ");
  const peaks = highs(sky, start, start + SPAN_H);
  const gap = peaks.length > 1 ? peaks[1][0] - peaks[0][0] : null;
  const ticks = [-0.2, 0, 0.2, 0.4, 0.6];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={tr("experiments.tides.view_height")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((m) => (
        <g key={m}>
          <line
            x1={CHART.left}
            y1={y(m)}
            x2={CHART.right}
            y2={y(m)}
            stroke="currentColor"
            strokeOpacity={m === 0 ? 0.6 : 0.15}
          />
          <text x={CHART.left - 4} y={y(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(m * 100, 0, locale)}
          </text>
        </g>
      ))}
      {sky.bodies !== "sun" && (
        <polyline points={line((p) => p[0])} fill="none" stroke={hue(MOON_HUE)} strokeDasharray="5 3" />
      )}
      {sky.bodies !== "moon" && (
        <polyline points={line((p) => p[1])} fill="none" stroke={hue(SUN_HUE)} strokeDasharray="1.5 2.5" />
      )}
      <polyline points={line((p) => p[0] + p[1])} fill="none" stroke={hue(SUM_HUE)} strokeWidth={2} />
      {peaks.map(([h, m]) => (
        <path key={h} d={`M${x(h)},${y(m) - 4} l-4,-7 h8 Z`} fill={hue(SUM_HUE)} />
      ))}
      {gap !== null && (
        <text
          x={(x(peaks[0][0]) + x(peaks[1][0])) / 2}
          y={CHART.top + 8}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {hoursMinutes(gap, locale)}
        </text>
      )}
      <line x1={x(t)} y1={CHART.top} x2={x(t)} y2={CHART.base} stroke="currentColor" strokeDasharray="2 2" />
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {tr("experiments.tides.chart.axis_hours", {
          from: formatNumber(start, 0, locale),
          to: formatNumber(start + SPAN_H, 0, locale),
        })}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {tr("experiments.tides.chart.axis_height")}
      </text>
    </svg>
  );
}

/** The month chart's frame, in its own units, and the ranges it spans, m. */
const MONTH = { width: 320, height: 158, left: 34, right: 310, base: 124, top: 24, most: 1.0 };

/**
 * The range from low to high water over a synodic month, from new moon on:
 * highest at new and full moon, lowest at half moon; the four phases marked
 * under the axis; where the moon stands now as a dot.
 */
export function MonthChart({ sky, shown }: { sky: Sky; shown: TidesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const month = synodicMonthD();
  const x = (d: number) => MONTH.left + (d / month) * (MONTH.right - MONTH.left);
  const y = (m: number) => MONTH.base - (Math.min(m, MONTH.most) / MONTH.most) * (MONTH.base - MONTH.top);
  const angleOf = (d: number) => (2 * Math.PI * d) / month;
  const points = Array.from({ length: 121 }, (_, k) => (k * month) / 120)
    .map((d) => `${x(d).toFixed(1)},${y(rangeM(sky, angleOf(d))).toFixed(1)}`)
    .join(" ");
  const now = (shown.phase_deg / 360) * month;
  const phases = ["new", "first", "full", "last"] as const;
  return (
    <svg
      viewBox={`0 0 ${MONTH.width} ${MONTH.height}`}
      role="img"
      aria-label={t("experiments.tides.view_month")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((m) => (
        <g key={m}>
          <line
            x1={MONTH.left}
            y1={y(m)}
            x2={MONTH.right}
            y2={y(m)}
            stroke="currentColor"
            strokeOpacity={m === 0 ? 0.6 : 0.15}
          />
          <text x={MONTH.left - 4} y={y(m) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(m * 100, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={points} fill="none" stroke={hue(SUM_HUE)} strokeWidth={2} />
      <circle cx={x(now)} cy={y(rangeM(sky, angleOf(now)))} r={4.5} fill={hue(SUM_HUE)} stroke="currentColor" />
      {phases.map((name, k) => (
        <text
          key={name}
          x={x((k * month) / 4)}
          y={MONTH.base + 13}
          fontSize={9}
          textAnchor={k === 0 ? "start" : "middle"}
          className="fill-current"
        >
          {t(`experiments.tides.chart.${name}`)}
        </text>
      ))}
      <text x={MONTH.right} y={MONTH.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tides.chart.axis_days", { days: formatNumber(month, 1, locale) })}
      </text>
      <text x={4} y={9} fontSize={9} className="fill-current">
        {t("experiments.tides.chart.axis_range")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the earth's middle and radius, the
 *  moon's place, the longest arrow. */
const TRICK = { width: 340, height: 210, cx: 130, cy: 105, r: 62, moonX: 318, arrow: 34 };

/**
 * Why there are two bulges: at twelve points of the earth the moon's pull
 * there less its pull at the earth's middle, the exact difference, drawn to
 * one scale: outwards on the near side and on the far side alike, inwards
 * across; the sea's shape it gives, dashed. The numbers are the port's.
 */
export function TrickView({ sky, shown }: { sky: Sky; shown: TidesFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r, arrow } = TRICK;
  const scale = arrow / shown.near_m_s2;
  const n = (v: number) => formatNumber(v * 1e6, 2, locale);
  const arrows = Array.from({ length: 12 }, (_, k) => {
    const angle = (k * Math.PI) / 6;
    const [out, along] = tidalPull(GM_MOON, sky.moon_km, angle);
    const [x0, y0] = [cx + r * Math.cos(angle), cy - r * Math.sin(angle)];
    const dx = scale * (out * Math.cos(angle) - along * Math.sin(angle));
    const dy = -scale * (out * Math.sin(angle) + along * Math.cos(angle));
    return { k, x0, y0, x1: x0 + dx, y1: y0 + dy };
  });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.tides.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="tides-trick" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(MOON_HUE)} />
        </marker>
      </defs>
      <ellipse
        cx={cx}
        cy={cy}
        rx={r + 22}
        ry={r - 6}
        fill="none"
        stroke={hue(MOON_HUE)}
        strokeDasharray="4 3"
        strokeOpacity={0.8}
      />
      <circle cx={cx} cy={cy} r={r} className="fill-current" fillOpacity={0.15} stroke="currentColor" />
      <circle cx={cx} cy={cy} r={2.5} fill="currentColor" />
      {arrows.map((a) => (
        <line
          key={a.k}
          x1={a.x0}
          y1={a.y0}
          x2={a.x1}
          y2={a.y1}
          stroke={hue(MOON_HUE)}
          strokeWidth={2.2}
          markerEnd="url(#tides-trick)"
        />
      ))}
      <MoonGlyph x={TRICK.moonX} y={cy} r={10} />
      <text x={TRICK.moonX} y={cy + 26} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.tides.play.moon_short")}
      </text>
      {/* Beyond the arrows' tips on the line, clear of the slanting ones beside them. */}
      <text x={cx + r + arrow + 6} y={cy + 4} fontSize={10} className="fill-current">
        {`+${n(shown.near_m_s2)}`}
      </text>
      <text x={cx - r - arrow - 6} y={cy + 4} fontSize={10} textAnchor="end" className="fill-current">
        {`+${n(shown.far_m_s2)}`}
      </text>
      <text x={cx + 6} y={cy - r - 22} fontSize={10} className="fill-current">
        {n(shown.side_m_s2)}
      </text>
      <text x={TRICK.width - 6} y={TRICK.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tides.trick.unit")}
      </text>
    </svg>
  );
}

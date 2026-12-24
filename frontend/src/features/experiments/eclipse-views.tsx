/**
 * The drawings of the page of the eclipse that does not come every month:
 * `SceneView`, `GammaChart`, `SideView`, `BarsView`.
 *
 * Apart from `eclipse-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `eclipse-sections.tsx`
 * the text below it, and this file the drawings. Every length drawn is the
 * port's (`simulate/eclipse.ts`), in earth radii; only the umbra, some 50 km of
 * radius on 6378, is drawn as a dot, and the captions say so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BIN,
  EARTH_RADIUS_KM,
  FIRST_MOON,
  LAST_MOON,
  MOON_KM,
  MOON_RADIUS_KM,
  OFFSET_RADII,
  PENUMBRA_OVER,
  SIDE_BINS,
  TOUCH,
  UMBRA_KM,
  bars,
  calendar,
  passing,
  type EclipseFigures,
  type Passing,
} from "./simulate/eclipse";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the earth, red for an eclipse, purple for the shadow's way, as on the phases' page. */
const EARTH_HUE = 2;
const HIT_HUE = 4;
const WAY_HUE = 1;

/** A new moon's date as the reader's language writes it, long. */
export function dateText(jde: number, locale: string): string {
  const [year, month, day] = calendar(jde);
  const at = Date.UTC(year, month - 1, day);
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(at);
}

/** The scene in its own units: the earth's middle, units per earth radius, how far the shadow goes to either
 *  side, earth radii: past the frame, so that it enters and leaves; and how far its way is drawn, for a frame
 *  wider than the drawing (the preview card's). */
const SCENE = { width: 360, height: 320, cx: 180, cy: 168, k: 20, reach: 9.7, drawn: 20 };
/** How many past new moons leave their way in the drawing. */
const TRAIL = 12;

/** A place on the shadow's way, `along` it from the point nearest the earth's middle, both in earth radii. */
function onWay({ gamma, slope }: Passing, along: number): [number, number] {
  const x = along * Math.cos(slope) - gamma * Math.sin(slope);
  const y = along * Math.sin(slope) + gamma * Math.cos(slope);
  return [SCENE.cx + SCENE.k * x, SCENE.cy - SCENE.k * y];
}

function Way({ p, stroke, opacity, width }: { p: Passing; stroke: string; opacity: number; width: number }) {
  const [x1, y1] = onWay(p, -SCENE.drawn);
  const [x2, y2] = onWay(p, SCENE.drawn);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeOpacity={opacity} strokeWidth={width} />;
}

/**
 * The earth as seen from the sun, its path's plane level, and the moon's
 * shadow going past it at one new moon, `at` from 0 to 1 of its way: the
 * penumbra to scale, in it the umbra as a dot, or as a ring where its tip ends
 * short; the ways of the twelve new moons before, fading; the dashed circle
 * the shadow's axis must cross for the penumbra to touch the earth.
 */
export function SceneView({ shown, tilt, at }: { shown: EclipseFigures; tilt: number; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = shown.passing;
  const past = Array.from({ length: TRAIL }, (_, i) => p.moon - 1 - i).filter((k) => k >= FIRST_MOON);
  const [x, y] = onWay(p, (2 * at - 1) * SCENE.reach);
  const ink = p.kind ? hue(HIT_HUE) : "currentColor";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.eclipse.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={SCENE.cx} cy={SCENE.cy} r={SCENE.k} fill={hue(EARTH_HUE)} fillOpacity={0.75} stroke="currentColor" />
      <circle
        cx={SCENE.cx}
        cy={SCENE.cy}
        r={(TOUCH + p.u) * SCENE.k}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      {past.map((k, i) => {
        const old = passing(k, tilt);
        const opacity = 0.4 * (1 - i / TRAIL);
        return <Way key={k} p={old} stroke={old.kind ? hue(HIT_HUE) : "currentColor"} opacity={opacity} width={1} />;
      })}
      <Way p={p} stroke={hue(WAY_HUE)} opacity={0.9} width={1.5} />
      <circle
        cx={x}
        cy={y}
        r={(PENUMBRA_OVER + p.u) * SCENE.k}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
      />
      <circle cx={x} cy={y} r={2.4} fill={p.u < 0 ? ink : "none"} stroke={ink} strokeWidth={1.4} />
      <text x={8} y={16} fontSize={12} className="fill-current">
        {dateText(p.jde, locale)}
      </text>
      {p.kind && (
        <text x={SCENE.width - 8} y={16} fontSize={12} fontWeight={600} textAnchor="end" className="fill-current">
          {t(`experiments.eclipse.play.kind.${p.kind}`)}
        </text>
      )}
    </svg>
  );
}

/** The chart's frame, in its own units, and how many new moons it shows and how many of them lie behind. */
const CHART = { width: 320, height: 190, left: 26, right: 312, top: 20, base: 168, moons: 26, back: 6 };
/** The Julian day of 1 January, 0 h, of a year. */
const newYear = (year: number) => Date.UTC(year, 0, 1) / 86_400_000 + 2_440_587.5;

/**
 * Where the shadow passes at 26 new moons in a row, some two years: a dot
 * each, north of the earth's middle upwards, large and red where it brings an
 * eclipse; the band is the shadow's reach (where the penumbra still touches
 * the earth), the ring the new moon in the drawing above.
 */
export function GammaChart({ moon, tilt }: { moon: number; tilt: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const first = Math.min(Math.max(FIRST_MOON, moon - CHART.back), LAST_MOON - CHART.moons + 1);
  const row = Array.from({ length: CHART.moons }, (_, i) => passing(first + i, tilt));
  const from = row[0].jde - 15;
  const to = row[row.length - 1].jde + 15;
  const most = 7;
  const x = (jde: number) => CHART.left + ((jde - from) / (to - from)) * (CHART.right - CHART.left);
  const y = (gamma: number) => CHART.top + ((most - gamma) / (2 * most)) * (CHART.base - CHART.top);
  const years = [0, 1, 2, 3]
    .map((i) => calendar(from)[0] + i)
    .filter((year) => newYear(year) > from && newYear(year) < to);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eclipse.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <rect
        x={CHART.left}
        y={y(TOUCH)}
        width={CHART.right - CHART.left}
        height={y(-TOUCH) - y(TOUCH)}
        fill={hue(HIT_HUE)}
        fillOpacity={0.18}
      />
      {[-6, -4, -2, 0, 2, 4, 6].map((gamma) => (
        <g key={gamma}>
          <line
            x1={CHART.left}
            y1={y(gamma)}
            x2={CHART.right}
            y2={y(gamma)}
            stroke="currentColor"
            strokeOpacity={gamma === 0 ? 0.6 : 0.15}
          />
          <text x={CHART.left - 4} y={y(gamma) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(Math.abs(gamma), 0, locale)}
          </text>
        </g>
      ))}
      {years.map((year) => (
        <g key={year}>
          <line
            x1={x(newYear(year))}
            y1={CHART.top}
            x2={x(newYear(year))}
            y2={CHART.base + 14}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray="2 3"
          />
          {/* Left of the line where the year has no room to its right. */}
          <text
            x={x(newYear(year)) + (x(newYear(year)) > CHART.right - 28 ? -3 : 3)}
            y={CHART.base + 13}
            fontSize={9}
            textAnchor={x(newYear(year)) > CHART.right - 28 ? "end" : "start"}
            className="fill-current"
          >
            {String(year)}
          </text>
        </g>
      ))}
      <polyline
        points={row.map((p) => `${x(p.jde).toFixed(1)},${y(p.gamma).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeOpacity={0.5}
      />
      {row.map((p) => (
        <circle
          key={p.moon}
          cx={x(p.jde)}
          cy={y(p.gamma)}
          r={p.kind ? 4.5 : 2.8}
          fill={p.kind ? hue(HIT_HUE) : "currentColor"}
        />
      ))}
      <circle
        cx={x(passing(moon, tilt).jde)}
        cy={y(passing(moon, tilt).gamma)}
        r={7.5}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.eclipse.chart.axis")}
      </text>
    </svg>
  );
}

/** The moon's distance and the earth from the side, to scale: the earth's middle and units per earth radius. */
const SIDE_ON = { width: 360, height: 102, ex: 330, ey: 54, k: 5 };

/** The moon at `y` with its shadow: the penumbra widening to the right, the umbra running out where it ends at
 *  the mean distance, just short of the earth (drawn to the earth's middle it belied the page's own figure). */
function MoonShadow({ x, y }: { x: number; y: number }) {
  const { ex, k, width } = SIDE_ON;
  const r = (MOON_RADIUS_KM / EARTH_RADIUS_KM) * k;
  const atEarth = PENUMBRA_OVER * k;
  const widens = (atEarth - r) / (ex - x);
  const end = r + widens * (width - x);
  const tip = x + (UMBRA_KM / EARTH_RADIUS_KM) * k;
  return (
    <g>
      <path
        d={`M${x},${y - r} L${width},${y - end} L${width},${y + end} L${x},${y + r} Z`}
        fill="currentColor"
        fillOpacity={0.25}
      />
      <path d={`M${x},${y - r} L${tip},${y} L${x},${y + r} Z`} fill="currentColor" fillOpacity={0.6} />
      <circle cx={x} cy={y} r={r} fill="currentColor" />
    </g>
  );
}

/**
 * The trick, to scale and from the side: the earth on the right, the moon 60
 * earth radii to its left, the sun's light from the left. Once the new moon
 * stands in the earth's plane, and its penumbra meets the earth; once as far
 * above it as the tilted path takes it, and the shadow passes by.
 */
export function SideView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string, o?: Record<string, string>) => t(`experiments.eclipse.trick.${key}`, o);
  const { ex, ey, k: unit } = SIDE_ON;
  const away = MOON_KM / EARTH_RADIUS_KM;
  const mx = ex - away * unit;
  const up = ey - OFFSET_RADII * unit;
  const text = { fontSize: 10, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${SIDE_ON.width} ${SIDE_ON.height}`}
      role="img"
      aria-label={t("experiments.eclipse.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={mx} y1={ey} x2={SIDE_ON.width} y2={ey} stroke="currentColor" strokeOpacity={0.3} />
      <line x1={mx} y1={up} x2={ex} y2={ey} stroke={hue(WAY_HUE)} strokeDasharray="4 3" />
      <circle cx={ex} cy={ey} r={unit} fill={hue(EARTH_HUE)} stroke="currentColor" />
      <MoonShadow x={mx} y={up} />
      <MoonShadow x={mx} y={ey} />
      <line x1={mx - 8} y1={up} x2={mx - 8} y2={ey} stroke="currentColor" strokeWidth={1.5} />
      <text x={mx} y={up - 8} {...text}>
        {k("far")}
      </text>
      <text x={mx + 2} y={ey - 6} {...text}>
        {k("radii", { n: formatNumber(OFFSET_RADII, 1, locale) })}
      </text>
      <text x={mx} y={ey + 14} {...text}>
        {k("near")}
      </text>
      <text x={ex} y={ey + 18} {...text} textAnchor="middle">
        {k("earth")}
      </text>
      <line x1={mx} y1={ey + 26} x2={ex} y2={ey + 26} stroke="currentColor" strokeWidth={1.5} />
      <text x={(mx + ex) / 2} y={ey + 40} {...text} textAnchor="middle">
        {k("radii", { n: formatNumber(away, 1, locale) })}
      </text>
    </svg>
  );
}

/** The bars' frame, in its own units; the count its top stands for. */
const BARS = { width: 320, height: 176, left: 30, right: 312, top: 20, base: 146, most: 120 };
const BARS_MIDDLE = (BARS.left + BARS.right) / 2;

/**
 * All 1237 new moons of the century by where their shadow passes the earth: a
 * bar half an earth radius wide each, the eclipses in red; the tall bars stand
 * at the edges, where the moon turns back.
 */
export function BarsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = bars();
  const reach = SIDE_BINS * BIN;
  const x = (gamma: number) => BARS_MIDDLE + (gamma / reach) * ((BARS.right - BARS.left) / 2);
  const y = (count: number) => BARS.base - (count / BARS.most) * (BARS.base - BARS.top);
  const width = x(BIN) - x(0) - 1;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.eclipse.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 50, 100].map((count) => (
        <g key={count}>
          <line
            x1={BARS.left}
            y1={y(count)}
            x2={BARS.right}
            y2={y(count)}
            stroke="currentColor"
            strokeOpacity={count === 0 ? 0.6 : 0.15}
          />
          <text x={BARS.left - 4} y={y(count) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(count, 0, locale)}
          </text>
        </g>
      ))}
      {rows.map(([all, hits], i) => {
        const left = x((i - SIDE_BINS) * BIN) + 0.5;
        return (
          <g key={i}>
            <rect x={left} y={y(all)} width={width} height={y(hits) - y(all)} fill="currentColor" fillOpacity={0.45} />
            <rect x={left} y={y(hits)} width={width} height={y(0) - y(hits)} fill={hue(HIT_HUE)} />
          </g>
        );
      })}
      {[-6, -4, -2, 0, 2, 4, 6].map((gamma) => (
        <text key={gamma} x={x(gamma)} y={BARS.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(Math.abs(gamma), 0, locale)}
        </text>
      ))}
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.eclipse.trick.moons")}
      </text>
      <text x={BARS_MIDDLE} y={BARS.height - 6} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.eclipse.trick.axis")}
      </text>
    </svg>
  );
}

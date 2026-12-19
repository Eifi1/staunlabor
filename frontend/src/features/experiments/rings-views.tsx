/**
 * The drawings of the rings under the lens: `RingsView` (the rings as seen from
 * above or below), `ProfileView` (the gap along the middle, the light under it),
 * `ContrastChart` (how far the rings reach) and `TrickView` (the light over the
 * gap, a dark and a bright middle).
 *
 * Apart from `rings-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `rings-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/rings.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, onScreen, type Rgb } from "./simulate/colour";
import {
  centreDark,
  colour,
  darkGapM,
  extremes,
  gapIndex,
  gapM,
  HOLLOW_AT_M,
  hollowM,
  meanNm,
  share,
  spanM,
  visibility,
  washoutPathM,
  type Rings,
  type RingsFigures,
} from "./simulate/rings";
import { STAGE, VIEW_FRAME } from "./stage";

/** The picture's pixels a side. */
const PICTURE = 360;
/** Table entries a fringe of the shortest wavelength, and the most the table holds. */
const PER_FRINGE = 16;
const MOST_ENTRIES = 80_000;
/** Past this gap daylight is white (its contrast under a thousandth): the table stops there. */
const WHITE_TOP_M = 40e-6;
const AXIS_HUE = 0;
const YOUNG_HUE = 3;

/** The light at a gap, averaged over the gaps a pixel spans: `(t, width) → linear colour`. */
type LightAt = (t: number, width: number) => Rgb;

/**
 * The port's colour on a fine table of gaps, from the contact to `maxGap`, and
 * its running sums, so a pixel whose gaps span many fringes shows their mean
 * (grey, as an eye that cannot part them sees it) rather than one of them.
 */
function lightTable(r: Rings, maxGap: number): LightAt {
  const shortest = r.light === "white" ? 380 : (meanNm(r) ?? 589);
  const top = Math.max(r.light === "white" ? Math.min(maxGap, WHITE_TOP_M) : maxGap, 1e-9);
  let step = (shortest * 1e-9) / (2 * gapIndex(r)) / PER_FRINGE;
  if (top / step > MOST_ENTRIES - 2) step = top / (MOST_ENTRIES - 2);
  const n = Math.ceil(top / step) + 2;
  const values = Array.from({ length: n }, (_, k) => colour(r, k * step));
  const sums = [0, 1, 2].map((ch) => {
    const out = new Float64Array(n + 1);
    for (let k = 0; k < n; k += 1) out[k + 1] = out[k] + values[k][ch];
    return out;
  });
  const last = values[n - 1];
  /** ∫₀^u of the table, u in steps, straight between entries and flat past the end. */
  const cumulative = (ch: number, u: number) => {
    if (u >= n - 1) return sums[ch][n - 1] + (u - (n - 1)) * last[ch];
    const k = Math.floor(u);
    const f = u - k;
    return sums[ch][k] + f * values[k][ch] + (f * f * (values[k + 1][ch] - values[k][ch])) / 2;
  };
  return (t, width) => {
    const u = t / step;
    if (width <= step) {
      if (u >= n - 1) return last;
      const k = Math.floor(u);
      const f = u - k;
      return [0, 1, 2].map((ch) => values[k][ch] + f * (values[k + 1][ch] - values[k][ch])) as Rgb;
    }
    const lo = Math.max(0, u - width / step / 2);
    const hi = lo + width / step;
    return [0, 1, 2].map((ch) => (cumulative(ch, hi) - cumulative(ch, lo)) / (hi - lo)) as Rgb;
  };
}

/** The greatest gap in the view: its corners' (the lens's or the flat's) and the hollow's depth on top. */
function maxGapM(r: Rings): number {
  const field = r.field_mm * 1e-3;
  const corner = r.glass === "lens" ? (field * field) / r.radius_m : spanM(r)[1];
  return corner + r.hollow_um * 1e-6;
}

/** The light table for `r`, built again only when the light, the glasses or the view change. */
function useLight(r: Rings): LightAt {
  return useMemo(() => lightTable(r, maxGapM(r)), [r]);
}

/** The gap at `(x, y)` and the gaps a pixel `px` wide around it span. */
function gapAndSpan(r: Rings, x: number, y: number, px: number): [number, number] {
  const gx = gapM(r, x + px / 2, y) - gapM(r, x - px / 2, y);
  const gy = gapM(r, x, y + px / 2) - gapM(r, x, y - px / 2);
  return [gapM(r, x, y), Math.hypot(gx, gy)];
}

/**
 * The rings as seen: the view's square around the contact, every pixel the
 * light the gap under it sends back up (or lets through), its colour the
 * light's, averaged over the gaps the pixel spans.
 */
export function RingsView({ rings, label }: { rings: Rings; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useLight(rings);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext?.("2d");
    if (!el || !ctx) return;
    const image = ctx.createImageData(PICTURE, PICTURE);
    const field = rings.field_mm * 1e-3;
    const px = (2 * field) / PICTURE;
    for (let j = 0; j < PICTURE; j += 1) {
      const y = field - (j + 0.5) * px;
      for (let i = 0; i < PICTURE; i += 1) {
        const [t, width] = gapAndSpan(rings, -field + (i + 0.5) * px, y, px);
        const [r, g, b] = onScreen(light(t, width));
        const at = 4 * (j * PICTURE + i);
        image.data[at] = Math.round(r * 255);
        image.data[at + 1] = Math.round(g * 255);
        image.data[at + 2] = Math.round(b * 255);
        image.data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [rings, light]);
  return (
    <canvas
      ref={canvas}
      width={PICTURE}
      height={PICTURE}
      role="img"
      aria-label={label}
      className={`aspect-square object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

/** The view's scale under the picture: its edges and its middle, in millimetres. */
export function RingsScale({ rings }: { rings: Rings }) {
  const locale = useLocale();
  const mm = formatNumber(rings.field_mm, rings.field_mm < 10 ? 1 : 0, locale);
  return (
    <div className="flex justify-between text-caption text-muted" aria-hidden>
      <span>{`−${mm} mm`}</span>
      <span>0</span>
      <span>{`${mm} mm`}</span>
    </div>
  );
}

/** The profile's frame, in its own units: the drawing, the strip of light under it. */
const PROFILE = { width: 560, height: 220, left: 56, right: 548, top: 22, base: 152, strip: 170, stripH: 20 };
const SAMPLES = 280;

/** Where along the middle the gap passes each dark ring's gap: the dark rings' places, m. */
function darkPlaces(r: Rings, xs: number[], gaps: number[]): number[] {
  if (r.light === "white") return [];
  const out: number[] = [];
  const most = Math.max(...gaps);
  const first = centreDark(r) ? 0 : 1;
  for (let m = first; m < first + 400; m += 1) {
    const level = darkGapM(r, m);
    if (level > most) break;
    for (let k = 1; k < xs.length; k += 1) {
      const [a, b] = [gaps[k - 1] - level, gaps[k] - level];
      // A gap that touches the level at a sample point crosses it once, not on both sides of it.
      if ((a < 0 && b >= 0) || (a >= 0 && b < 0) || (a === 0 && k === 1)) {
        out.push(a === b ? xs[k - 1] : xs[k - 1] + ((xs[k] - xs[k - 1]) * a) / (a - b));
      }
    }
    if (out.length > 120) break;
  }
  return out;
}

/**
 * The gap along the line through the middle (and the hollow), its heights
 * stretched: the plate below, the lens or the flat above, the dark rings where
 * the gap is a whole number of half waves (ticks), and under it the light
 * along that line as the picture shows it.
 */
export function ProfileView({ rings, shown }: { rings: Rings; shown: RingsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const light = useLight(rings);
  const field = rings.field_mm * 1e-3;
  const px = (2 * field) / SAMPLES;
  const xs = Array.from({ length: SAMPLES + 1 }, (_, k) => -field + k * px);
  const plate = xs.map((x) => -hollowM(rings, x, 0));
  const gaps = xs.map((x) => gapM(rings, x, 0));
  const upper = gaps.map((g, k) => g + plate[k]);
  const low = Math.min(...plate);
  const high = Math.max(...upper, low + 1e-9);
  const sx = (x: number) => PROFILE.left + ((x + field) / (2 * field)) * (PROFILE.right - PROFILE.left);
  const sy = (z: number) => PROFILE.base - ((z - low) / (high - low)) * (PROFILE.base - PROFILE.top);
  const line = (zs: number[]) => zs.map((z, k) => `${sx(xs[k]).toFixed(1)},${sy(z).toFixed(1)}`).join(" ");
  const um = (z: number) => `${formatNumber(z * 1e6, 2, locale)} µm`;
  const p = (key: string) => t(`experiments.rings.profile.${key}`);
  return (
    <svg
      viewBox={`0 0 ${PROFILE.width} ${PROFILE.height}`}
      role="img"
      aria-label={t("experiments.rings.view_profile")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${sx(-field)},${PROFILE.base} ${line(plate)} ${sx(field)},${PROFILE.base}`}
        className="fill-current"
        fillOpacity={0.25}
      />
      <polygon
        points={`${sx(-field)},${PROFILE.top} ${line(upper)} ${sx(field)},${PROFILE.top}`}
        className="fill-current"
        fillOpacity={0.12}
      />
      <polyline points={line(plate)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <polyline points={line(upper)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {darkPlaces(rings, xs, gaps).map((x, k) => (
        <line key={k} x1={sx(x)} y1={PROFILE.base - 4} x2={sx(x)} y2={PROFILE.base + 4} stroke="currentColor" />
      ))}
      {xs.slice(1).map((x, k) => (
        <rect
          key={x}
          x={sx(xs[k])}
          y={PROFILE.strip}
          width={sx(x) - sx(xs[k]) + 0.4}
          height={PROFILE.stripH}
          fill={css(onScreen(light(gaps[k], Math.abs(gaps[k + 1] - gaps[k]))))}
        />
      ))}
      <text x={PROFILE.left - 4} y={PROFILE.top + 4} fontSize={13} textAnchor="end" className="fill-current">
        {um(high - Math.max(0, low))}
      </text>
      <text x={PROFILE.left - 4} y={PROFILE.base} fontSize={13} textAnchor="end" className="fill-current">
        0
      </text>
      <text
        x={(PROFILE.left + PROFILE.right) / 2}
        y={PROFILE.top + 12}
        fontSize={15}
        textAnchor="middle"
        className="fill-current"
      >
        {p(rings.glass)}
      </text>
      <text x={PROFILE.left} y={PROFILE.height - 4} fontSize={13} className="fill-current">
        {`${p("edge")} ${um(shown.edge_gap_um * 1e-6)}`}
      </text>
      {rings.hollow_um > 0 && Math.abs(HOLLOW_AT_M) < field && (
        <text x={sx(HOLLOW_AT_M)} y={PROFILE.base + 13} fontSize={13} textAnchor="middle" className="fill-current">
          {p("hollow")}
        </text>
      )}
      <text x={PROFILE.right} y={PROFILE.height - 4} fontSize={13} textAnchor="end" className="fill-current">
        {p("strip")}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units; its gaps from 0.05 µm to 500 µm, on a log scale. */
const CHART = { width: 320, height: 180, left: 34, right: 308, base: 146, top: 22 };
const GAP_FROM = 0.05e-6;
const GAP_TO = 500e-6;

/**
 * How far the rings reach: the fringes' contrast over the gap, from the
 * contact out, for the light chosen. One colour keeps it; the sodium lamp's two
 * lines wash it out to a third and back; daylight's loses it after a few rings.
 * The view's edge dashed, the wash-out a dot.
 */
export function ContrastChart({ rings }: { rings: Rings }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = gapIndex(rings);
  const span = Math.log(GAP_TO / GAP_FROM);
  const x = (gap: number) => CHART.left + (Math.log(gap / GAP_FROM) / span) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - v * (CHART.base - CHART.top);
  const gaps = Array.from({ length: 241 }, (_, k) => GAP_FROM * Math.exp((k / 240) * span));
  const points = gaps.map((g) => `${x(g).toFixed(1)},${y(visibility(rings, 2 * n * g)).toFixed(1)}`).join(" ");
  const edge = Math.min(Math.max(spanM(rings)[1], GAP_FROM), GAP_TO);
  const washout = washoutPathM() / (2 * n);
  const c = (key: string) => t(`experiments.rings.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rings.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={points} fill="none" stroke={hue(AXIS_HUE)} strokeWidth={2} />
      <line x1={x(edge)} y1={CHART.top} x2={x(edge)} y2={CHART.base} stroke="currentColor" strokeDasharray="4 3" />
      <text x={x(edge) + 3} y={CHART.top + 9} fontSize={9} className="fill-current">
        {c("edge")}
      </text>
      {rings.light === "sodium" && (
        <circle cx={x(washout)} cy={y(visibility(rings, 2 * n * washout))} r={4} fill={hue(AXIS_HUE)} />
      )}
      {[1e-6, 10e-6, 100e-6].map((g) => (
        <text key={g} x={x(g)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(g * 1e6, 0, locale)}
        </text>
      ))}
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        1
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_gap")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_contrast")}
      </text>
    </svg>
  );
}

/** The trick's chart, in its own units: the gap from naught to four half waves. */
const TRICK = { width: 320, height: 184, left: 30, right: 308, base: 148, top: 30, halves: 4 };

/**
 * Why the middle is dark: the light sent back over the gap, in half waves of
 * the light in the gap, for a lens on a plate of the same glass with air
 * between (naught at the contact) and with Young's oil between crown and flint
 * (the most at the contact), each against its own brightest.
 */
export function TrickView({ air, young }: { air: Rings; young: Rings }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curve = (r: Rings) => {
    const step = (589.3e-9 / (2 * gapIndex(r))) * TRICK.halves;
    const [, top] = extremes(r);
    return Array.from({ length: 161 }, (_, k) => {
      const share01 = share(r, (k / 160) * step, 589.3) / top;
      const px = TRICK.left + (k / 160) * (TRICK.right - TRICK.left);
      return `${px.toFixed(1)},${(TRICK.base - share01 * (TRICK.base - TRICK.top)).toFixed(1)}`;
    }).join(" ");
  };
  const k = (key: string) => t(`experiments.rings.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.rings.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <polyline points={curve(air)} fill="none" stroke={hue(AXIS_HUE)} strokeWidth={2} />
      <polyline points={curve(young)} fill="none" stroke={hue(YOUNG_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      {Array.from({ length: TRICK.halves + 1 }, (_, h) => (
        <text
          key={h}
          x={TRICK.left + (h / TRICK.halves) * (TRICK.right - TRICK.left)}
          y={TRICK.base + 12}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {h}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {k("axis_gap")}
      </text>
      <text x={4} y={TRICK.top - 4} fontSize={9} className="fill-current">
        {k("axis_light")}
      </text>
      {/* The legend above the plot, where neither curve runs. */}
      <text x={TRICK.left + 40} y={12} fontSize={9} fill={hue(AXIS_HUE)}>
        {`— ${k("air")}`}
      </text>
      <text x={TRICK.right} y={12} fontSize={9} textAnchor="end" fill={hue(YOUNG_HUE)}>
        {`- - ${k("young")}`}
      </text>
    </svg>
  );
}

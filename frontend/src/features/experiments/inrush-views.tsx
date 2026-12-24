/**
 * The drawings of the bulb at switching on: `BulbView` (the lamp, and its wire's thin
 * place under a lens), `CurveChart` (the current, and how hot wire and thin place are,
 * over time) and `LimitChart` (how hot places ever thinner become).
 *
 * Apart from `inrush-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `inrush-sections.tsx` the text
 * below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/inrush.ts`), every glow's colour the glowing body's (`simulate/glow.ts`);
 * how bright the picture is, is the picture's, since no screen spans a filament's range.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css } from "./simulate/colour";
import { DRAPER_K, screen } from "./simulate/glow";
import { currentA, lightShare, MELTS_K, spanS, type InrushFigures, type Run, type Setup } from "./simulate/inrush";
import { STAGE, VIEW_FRAME } from "./stage";

const CURRENT_HUE = 2;
const WIRE_HUE = 1;
const SPOT_HUE = 3;
/** The scene is a dark room in the light appearance too: a glow is seen in the dark. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
/** Cold tungsten under the lens. */
const METAL = "rgb(96 98 112)";
/** Letters over a line: a rim in the frame's own colour. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

/** What is seen at one moment. */
interface Moment {
  t_s: number;
  wire_k: number;
  spot_k: number;
  /** The current, none once the wire has parted. */
  amps: number;
  parted: boolean;
}

/** The moment `tS` of a run, on a straight line between its two nearest points. */
export function momentAt(setup: Setup, run: Run, tS: number): Moment {
  const { points, melts_s } = run;
  let [low, high] = [0, points.length - 1];
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (points[mid][0] <= tS) low = mid;
    else high = mid;
  }
  const [a, b] = [points[low], points[high]];
  const part = b[0] > a[0] ? Math.min(1, Math.max(0, (tS - a[0]) / (b[0] - a[0]))) : 1;
  const wire = a[1] + part * (b[1] - a[1]);
  const parted = melts_s !== null && tS >= melts_s;
  return {
    t_s: tS,
    wire_k: wire,
    spot_k: a[2] + part * (b[2] - a[2]),
    amps: parted ? 0 : currentA(setup, tS, wire),
    parted,
  };
}

/** Milliseconds, with a decimal where there are few. */
export function inMs(s: number, locale: string): string {
  return formatNumber(s * 1000, s < 0.01 ? 1 : 0, locale);
}

// ── the lamp ─────────────────────────────────────────────────────────────────

/** The scene in its own units: the lamp, the lens, the wire under it, the words' lines. */
const SCENE = { width: 480, height: 290 };
const BULB = { x: 118, y: 112, r: 74, coil: 108, half: 34 };
const LENS = { x: 344, y: 120, r: 92, wire: 60, spot: 44 };

const COIL = Array.from({ length: 49 }, (_, k) => {
  const x = BULB.x - BULB.half + (k / 48) * 2 * BULB.half;
  return `${x.toFixed(1)},${(BULB.coil - 7 * Math.sin((k / 48) * 12 * Math.PI)).toFixed(1)}`;
});

const colourAt = (tK: number) => css(screen({ temperature_k: tK, law: "planck" }));

/** How strongly the picture shows a glow, 0 to 1: a fifth at Draper's point, where glowing
 *  begins, a fifth more for every tenfold of light. */
function shownAt(powerW: number, tK: number): number {
  if (tK < DRAPER_K) return 0;
  return Math.min(1, 0.2 + 0.2 * Math.log10(lightShare(powerW, tK) / lightShare(powerW, DRAPER_K)));
}

/** The lamp: glass, cap, leads and the coiled wire, its light round it. */
function Bulb({ light, glow, colour, parted }: { light: number; glow: number; colour: string; parted: boolean }) {
  const { x, y, r, coil, half } = BULB;
  const middle = Math.floor(COIL.length / 2);
  const parts = parted ? [COIL.slice(0, middle - 1), COIL.slice(middle + 2)] : [COIL];
  return (
    <g>
      <circle cx={x} cy={coil} r={108} fill="url(#inrush-halo)" opacity={light} />
      <path
        d={`M${x - 20},${y + 94} v-14 C${x - 24},${y + 62} ${x - r},${y + 48} ${x - r},${y} A${r},${r} 0 0 1 ${x + r},${y} C${x + r},${y + 48} ${x + 24},${y + 62} ${x + 20},${y + 80} v14 z`}
        fill={PALE}
        fillOpacity={0.06}
        stroke={PALE}
        strokeOpacity={0.6}
      />
      <path
        d={`M${x - 8},${y + 94} L${x - half},${coil} M${x + 8},${y + 94} L${x + half},${coil}`}
        stroke={PALE}
        strokeOpacity={0.6}
      />
      <rect x={x - 20} y={y + 94} width={40} height={26} rx={4} fill={METAL} />
      <path d={`M${x - 20},${y + 103} h40 M${x - 20},${y + 112} h40`} stroke={DARK} strokeWidth={2} />
      {parts.map((part) => (
        <g key={part[0]} fill="none" strokeLinejoin="round" strokeLinecap="round">
          <polyline points={part.join(" ")} stroke={METAL} strokeWidth={2.5} />
          <polyline points={part.join(" ")} stroke={colour} strokeWidth={2.5} strokeOpacity={glow} />
        </g>
      ))}
    </g>
  );
}

/** The wire under the lens, its thickness and the thin place's to scale; parted, two drops. */
function Lens({ setup, now }: { setup: Setup; now: Moment }) {
  const { x, y, r, wire, spot } = LENS;
  const [half, thin] = [wire / 2, (wire / 2) * (1 - setup.thinner)];
  const slope = 12;
  const side = (sign: number) =>
    `M${x + sign * r},${y - half} H${x + sign * (spot + slope)} L${x + sign * spot},${y - thin} V${y + thin} L${x + sign * (spot + slope)},${y + half} H${x + sign * r} z`;
  // Parted, the thin place has drawn back to both sides, a round end on each.
  const gap = 14;
  const rest = (sign: number) =>
    `M${x + sign * spot},${y - thin} H${x + sign * (gap + thin)} A${thin},${thin} 0 0 ${sign > 0 ? 0 : 1} ${x + sign * (gap + thin)},${y + thin} H${x + sign * spot} z`;
  const whole = `M${x - spot},${y - thin} H${x + spot} V${y + thin} H${x - spot} z`;
  const glowing = (d: string, tK: number, key: string) => (
    <g key={key}>
      <path d={d} fill={METAL} />
      <path d={d} fill={colourAt(tK)} fillOpacity={shownAt(setup.power_w, tK)} />
    </g>
  );
  // Parted, the drops cool with the wire they hang on.
  const spots = now.parted
    ? [-1, 1].map((sign) => glowing(rest(sign), now.wire_k, `rest${sign}`))
    : [glowing(whole, now.spot_k, "whole")];
  return (
    <g>
      <g clipPath="url(#inrush-lens)">
        {[-1, 1].map((sign) => glowing(side(sign), now.wire_k, `side${sign}`))}
        {spots}
      </g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={PALE} strokeOpacity={0.7} strokeWidth={3} />
      <path
        d={`M${BULB.x + 5},${BULB.coil - 6} L${x - r * 0.72},${y - r * 0.7} M${BULB.x + 5},${BULB.coil + 6} L${x - r * 0.72},${y + r * 0.7}`}
        stroke={PALE}
        strokeOpacity={0.4}
        strokeDasharray="3 4"
      />
      <circle cx={BULB.x} cy={BULB.coil} r={9} fill="none" stroke={PALE} strokeOpacity={0.7} />
    </g>
  );
}

/**
 * The lamp in a dark room and, under a lens, the thin place of its wire, each in the
 * colour of its own heat; the time, the current and both temperatures in words.
 */
export function BulbView({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.inrush.scene.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const colour = colourAt(now.wire_k);
  const glow = shownAt(setup.power_w, now.wire_k);
  const light = 0.9 * Math.min(1, lightShare(setup.power_w, now.wire_k)) ** 0.5;
  const word = (x: number, y: number, text: string) => (
    <text x={x} y={y} textAnchor="middle" fontSize={13} fill={PALE}>
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.inrush.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <radialGradient id="inrush-halo">
          <stop offset="0%" stopColor={colour} stopOpacity={0.9} />
          <stop offset="100%" stopColor={colour} stopOpacity={0} />
        </radialGradient>
        <clipPath id="inrush-lens">
          <circle cx={LENS.x} cy={LENS.y} r={LENS.r} />
        </clipPath>
      </defs>
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={DARK} />
      <Bulb light={light} glow={glow} colour={colour} parted={now.parted} />
      <Lens setup={setup} now={now} />
      {word(BULB.x, 254, `${inMs(now.t_s, locale)} ms`)}
      {word(BULB.x, 274, `${s("current")} ${n(now.amps, 2)} A`)}
      {word(LENS.x, 254, `${s("wire")} ${n(now.wire_k, 0)} K`)}
      {word(LENS.x, 274, now.parted ? s("parted") : `${s("spot")} ${n(now.spot_k, 0)} K`)}
    </svg>
  );
}

// ── over time ────────────────────────────────────────────────────────────────

/** The chart in its own units: the current's field above, the temperatures' below. */
const CURVES = { width: 480, height: 330, left: 46, right: 468, amps: [24, 112], kelvin: [146, 304] } as const;
const MOST_CURVE_K = 4000;
/** The most points a curve is drawn through. */
const DRAWN = 300;

type Drawn = readonly (readonly [number, number])[];

const line = (points: Drawn) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/**
 * The current, and under it how hot the wire and its thin place are, from switching on to
 * the moment shown; dashed the current in steady light, the thin place's temperature
 * there and the melting point.
 */
export function CurveChart({ setup, run, shown, now }: { setup: Setup; run: Run; shown: InrushFigures; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.inrush.chart.${key}`);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { left, right, amps, kelvin } = CURVES;
  const span = spanS(setup);
  const topA = shown.peak_a * 1.08;
  const x = (s: number) => left + (s / span) * (right - left);
  const yA = (a: number) => amps[1] - (a / topA) * (amps[1] - amps[0]);
  const yK = (k: number) => kelvin[1] - (Math.min(k, MOST_CURVE_K) / MOST_CURVE_K) * (kelvin[1] - kelvin[0]);

  const every = Math.max(1, Math.floor(run.points.length / DRAWN));
  const past = run.points.filter(([s], k) => s <= now.t_s && (k % every === 0 || s === run.melts_s));
  const live = past.filter(([s]) => run.melts_s === null || s <= run.melts_s);
  const current: Drawn = [
    ...live.map(([s, wire]) => [x(s), yA(currentA(setup, s, wire))] as const),
    // Parted, the current is gone at once.
    ...(now.parted && run.melts_s !== null
      ? ([
          [x(run.melts_s), yA(0)],
          [x(now.t_s), yA(0)],
        ] as const)
      : []),
  ];
  const wire: Drawn = past.map(([s, k]) => [x(s), yK(k)] as const);
  const spot: Drawn = live.map(([s, , k]) => [x(s), yK(k)] as const);
  const dashed = (y: number, colour: string) => (
    <line x1={left} x2={right} y1={y} y2={y} stroke={colour} strokeDasharray="5 4" strokeOpacity={0.8} />
  );
  const axis = (y0: number, y1: number) => (
    <path d={`M${left},${y0} V${y1} H${right}`} fill="none" stroke="currentColor" strokeOpacity={0.6} />
  );
  const word = (at: readonly [number, number], text: string, anchor: "start" | "end", fill = "currentColor") => (
    <text x={at[0]} y={at[1]} fontSize={13} textAnchor={anchor} fill={fill} {...RIM}>
      {text}
    </text>
  );
  const melt = yK(MELTS_K);
  return (
    <svg
      viewBox={`0 0 ${CURVES.width} ${CURVES.height}`}
      role="img"
      aria-label={t("experiments.inrush.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {axis(amps[0], amps[1])}
      {axis(kelvin[0], kelvin[1])}
      {dashed(yA(shown.steady_a), hue(CURRENT_HUE))}
      {dashed(melt, "currentColor")}
      {shown.spot_steady_k < MELTS_K && dashed(yK(shown.spot_steady_k), hue(SPOT_HUE))}
      <polyline points={line(current)} fill="none" stroke={hue(CURRENT_HUE)} strokeWidth={2.2} />
      <polyline points={line(wire)} fill="none" stroke={hue(WIRE_HUE)} strokeWidth={2.2} />
      <polyline points={line(spot)} fill="none" stroke={hue(SPOT_HUE)} strokeWidth={2.2} />
      {now.parted && run.melts_s !== null && <circle cx={x(run.melts_s)} cy={melt} r={4.5} fill={hue(SPOT_HUE)} />}
      {word([left - 6, 15], `${c("current")} (A)`, "start")}
      {word([left - 6, 137], `${c("heat")} (K)`, "start")}
      {word([left - 5, amps[0] + 8], n(topA, topA < 10 ? 1 : 0), "end")}
      {word([left - 5, amps[1]], "0", "end")}
      {word([left - 5, kelvin[0] + 8], n(MOST_CURVE_K, 0), "end")}
      {word([left - 5, kelvin[1]], "0", "end")}
      {word([right, melt - 4], `${c("melts")} ${n(MELTS_K, 0)} K`, "end")}
      {word([right, kelvin[1] - 43], c("spot"), "end", hue(SPOT_HUE))}
      {word([right, kelvin[1] - 27], c("wire"), "end", hue(WIRE_HUE))}
      {/* Beside the first heading: lower down a slow wire runs through it. */}
      {word([right, 15], c("dashed"), "end")}
      {word([left, kelvin[1] + 16], "0", "start")}
      {word([right, kelvin[1] + 16], `${c("time")} ${inMs(span, locale)} ms`, "end")}
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

/** The trick's chart in its own units; its temperatures from 2000 to 3900 K. */
const LIMIT = { width: 480, height: 270, left: 46, right: 462, top: 30, base: 228, lowest: 2000, highest: 3900 };

/**
 * How hot a place becomes that has lost ever more of its diameter: at switching on and in
 * steady light, up to the melting point, and where each line meets it.
 */
export function LimitChart({ points, shown }: { points: readonly (readonly number[])[]; shown: InrushFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.inrush.limit.${key}`);
  const percent = (share: number, digits: number) => `${formatNumber(100 * share, digits, locale)} %`;
  const { left, right, top, base, lowest, highest } = LIMIT;
  const widest = points[points.length - 1][0];
  const x = (thinner: number) => left + (thinner / widest) * (right - left);
  const y = (k: number) => base - ((k - lowest) / (highest - lowest)) * (base - top);
  const curve = (column: 1 | 2, limit: number): Drawn => [
    ...points.filter(([thinner]) => thinner < limit).map((p) => [x(p[0]), y(p[column])] as const),
    [x(limit), y(MELTS_K)] as const,
  ];
  const both = [
    { key: "start", hue: hue(SPOT_HUE), limit: shown.limit, points: curve(1, shown.limit), row: 44 },
    { key: "steady", hue: hue(WIRE_HUE), limit: shown.steady_limit, points: curve(2, shown.steady_limit), row: 26 },
  ];
  return (
    <svg
      viewBox={`0 0 ${LIMIT.width} ${LIMIT.height}`}
      role="img"
      aria-label={t("experiments.inrush.view_limit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <line x1={left} x2={right} y1={y(MELTS_K)} y2={y(MELTS_K)} stroke="currentColor" strokeDasharray="5 4" />
      {both.map((one) => (
        <g key={one.key}>
          <line
            x1={x(one.limit)}
            x2={x(one.limit)}
            y1={y(MELTS_K)}
            y2={base}
            stroke={one.hue}
            strokeOpacity={0.5}
            strokeDasharray="2 4"
          />
          <polyline points={line(one.points)} fill="none" stroke={one.hue} strokeWidth={2.4} />
          <circle cx={x(one.limit)} cy={y(MELTS_K)} r={4.5} fill={one.hue} />
          <text x={x(one.limit)} y={base + 15} textAnchor="middle" fontSize={13} fill={one.hue}>
            {percent(one.limit, 0)}
          </text>
          <text x={right} y={base - one.row} textAnchor="end" fontSize={13} fill={one.hue} {...RIM}>
            {c(one.key)}
          </text>
        </g>
      ))}
      <g fontSize={13} className="fill-current">
        <text x={left - 6} y={16}>{`${c("heat")} (K)`}</text>
        <text x={right} y={y(MELTS_K) - 6} textAnchor="end">
          {c("melts")}
        </text>
        <text x={left - 5} y={y(MELTS_K) + 4} textAnchor="end">
          {formatNumber(MELTS_K, 0, locale)}
        </text>
        <text x={left - 5} y={base} textAnchor="end">
          {formatNumber(lowest, 0, locale)}
        </text>
        <text x={left} y={base + 15} textAnchor="middle">
          0
        </text>
        <text x={right} y={LIMIT.height - 8} textAnchor="end">
          {c("thinner")}
        </text>
        <text x={right} y={base + 15} textAnchor="end">
          {percent(widest, 0)}
        </text>
      </g>
    </svg>
  );
}

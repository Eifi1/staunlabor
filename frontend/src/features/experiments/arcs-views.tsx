/**
 * The drawings of the jumping water arcs' page: `SceneView`, `BreakupChart`, `TrickView`.
 *
 * Apart from `arcs-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `arcs-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/arcs.ts`); the jet is
 * drawn thicker than to scale, its changes in thickness the port's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  breakupS,
  centre,
  NOZZLE_HIGHEST_M,
  NOZZLE_LOWEST_M,
  position,
  radiusAt,
  speedAt,
  type ArcsFigures,
  type Jet,
} from "./simulate/arcs";
import { STAGE, VIEW_FRAME } from "./stage";

export type Valve = "steady" | "pieces";

/** The scene in its own units; the room left of the nozzle and below its level, in shares of the farthest arc. */
const SCENE = { width: 560, height: 300, left: 0.12, right: 0.12, above: 1.14, below: 0.2 };
const WATER_HUE = 0;
const PATH_HUE = 2;
const CENTRE_HUE = 4;
/** The most drops drawn at once: a thin jet from a high head breaks into thousands. */
const MOST_DROPS = 300;
/** How long the valve stays shut between two pieces, s: the page's rhythm. */
const GAP_S = 0.5;

/** Pixels a metre and the nozzle's place: the farthest arc at this head and the head itself fit. */
function frameOf(head: number, best: number) {
  const k = Math.min(
    SCENE.width / (best * (1 + SCENE.left + SCENE.right)),
    SCENE.height / (head * (SCENE.above + SCENE.below)),
  );
  return { k, x0: SCENE.left * best * k + 8, y0: SCENE.height - SCENE.below * head * k };
}

/** The jet's drawn width at the nozzle, px: thicker than to scale, wider for a wider nozzle. */
const widthOf = (jet: Jet) => 1.2 + 0.55 * jet.nozzle_m * 1000;

/** The launch times whose water is in the air at `clock`: one stretch for an open valve, one per piece. */
function flying(valve: Valve, clock: number, jet: Jet, flight: number): [number, number][] {
  const out: [number, number][] = [];
  if (valve === "steady") {
    out.push([Math.max(0, clock - flight), clock]);
    return out;
  }
  const period = jet.open_s + GAP_S;
  for (let k = Math.max(0, Math.floor((clock - flight - jet.open_s) / period)); k * period <= clock; k++) {
    const lo = Math.max(k * period, clock - flight);
    const hi = Math.min(k * period + jet.open_s, clock);
    if (hi > lo) out.push([lo, hi]);
  }
  return out;
}

/** The newest piece all out of the nozzle and still flying: its front's age, or null. */
function newestPieceAge(clock: number, jet: Jet, flight: number): number | null {
  const period = jet.open_s + GAP_S;
  const k = Math.floor((clock - jet.open_s) / period);
  if (k < 0) return null;
  const age = clock - k * period;
  return age <= flight ? age : null;
}

type Place = (x: number, y: number) => [number, number];

/** A stretch of the jet, ages `from` to `to`, as a band whose width follows the port's radius. */
function band(jet: Jet, from: number, to: number, place: Place, width: number): string {
  const n = Math.max(2, Math.ceil((to - from) * 120));
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const age = from + ((to - from) * i) / n;
    return { at: place(...position(jet, age)), half: (width * radiusAt(jet, age)) / jet.nozzle_m };
  });
  const sides = points.map((p, i) => {
    const [ax, ay] = points[Math.max(0, i - 1)].at;
    const [bx, by] = points[Math.min(n, i + 1)].at;
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const [nx, ny] = [-(by - ay) / length, (bx - ax) / length];
    return [
      [p.at[0] + nx * p.half, p.at[1] + ny * p.half],
      [p.at[0] - nx * p.half, p.at[1] - ny * p.half],
    ];
  });
  const ring = [...sides.map((s) => s[0]), ...sides.reverse().map((s) => s[1])];
  return ring.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

/** The drops of a stretch past its breakup: one a wavelength's water, at fixed launch times so they ride the flow. */
function drops(shown: ArcsFigures, clock: number, [lo, hi]: [number, number]): number[] {
  const every = shown.wavelength_m / shown.speed_m_s;
  const first = Math.ceil(Math.max(lo, clock - shown.flight_s) / every);
  const last = Math.floor(Math.min(hi, clock - shown.breakup_s) / every);
  const stride = Math.max(1, Math.ceil((last - first + 1) / MOST_DROPS));
  const out: number[] = [];
  for (let k = first; k <= last; k += stride) out.push(clock - k * every);
  return out;
}

/** The water in the air: each stretch whole up to the breakup age, drops after it. */
function Water({ jet, shown, clock, valve, place }: SceneProps & { place: Place }) {
  const hue = useChartHue();
  const width = widthOf(jet);
  return (
    <g fill={hue(WATER_HUE)}>
      {flying(valve, clock, jet, shown.flight_s).map(([lo, hi]) => {
        const young = clock - hi;
        const whole = Math.min(clock - lo, shown.breakup_s);
        return (
          <g key={lo}>
            {whole > young && <polygon points={band(jet, young, whole, place, width)} />}
            {drops(shown, clock, [lo, hi]).map((age) => {
              const [x, y] = place(...position(jet, age));
              return <circle key={age} cx={x} cy={y} r={(width * shown.drop_m) / jet.nozzle_m / 2} />;
            })}
          </g>
        );
      })}
    </g>
  );
}

interface SceneProps {
  jet: Jet;
  shown: ArcsFigures;
  clock: number;
  valve: Valve;
}

/**
 * The fountain from the side: the nozzle in its basin, aimed at the next one
 * where the jet lands; the head as a dashed line over it (every arc's
 * directrix); the whole jet's path dashed; the water in the air, whole as far
 * as it stays whole and drops after that; in pieces, the newest piece's
 * centre of mass as a ring.
 */
export function SceneView({ jet, shown, clock, valve }: SceneProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { k, x0, y0 } = frameOf(jet.head_m, shown.best_range_m);
  const place: Place = (x, y) => [x0 + x * k, y0 - y * k];
  const path = Array.from({ length: 49 }, (_, i) => place(...position(jet, (shown.flight_s * i) / 48)))
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const land = x0 + shown.range_m * k;
  const head = y0 - jet.head_m * k;
  const theta = (jet.angle_deg * Math.PI) / 180;
  const piece = valve === "pieces" ? newestPieceAge(clock, jet, shown.flight_s) : null;
  const mark = piece === null ? null : place(...centre(jet, piece));
  const m = (v: number) => `${formatNumber(v, 2, locale)} m`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.arcs.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={head} x2={SCENE.width} y2={head} stroke="currentColor" strokeDasharray="5 4" opacity={0.6} />
      <text x={6} y={head - 5} fontSize={11} className="fill-current">
        {`${t("experiments.arcs.play.head_line")} ${m(jet.head_m)}`}
      </text>
      <polyline points={path} fill="none" stroke={hue(PATH_HUE)} strokeDasharray="3 4" strokeWidth={1.2} />
      {[x0, land].map((x) => (
        <rect key={x} x={x - 26} y={y0} width={52} height={14} rx={2} fill={hue(WATER_HUE)} opacity={0.3} />
      ))}
      <line
        x1={x0 - 14 * Math.cos(theta)}
        y1={y0 + 14 * Math.sin(theta)}
        x2={x0}
        y2={y0}
        stroke="currentColor"
        strokeWidth={widthOf(jet) + 4}
        strokeLinecap="round"
      />
      <Water jet={jet} shown={shown} clock={clock} valve={valve} place={place} />
      {mark && <circle cx={mark[0]} cy={mark[1]} r={4.5} fill="none" stroke={hue(CENTRE_HUE)} strokeWidth={2} />}
      <text x={land} y={y0 + 28} fontSize={12} textAnchor="middle" className="fill-current">
        {`${t("experiments.arcs.play.lands")} ${m(shown.range_m)}`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 146, top: 26 };

/**
 * How long a jet stays whole, over the nozzle's bore from 1 to 20 mm (the
 * curve, cut at the chart's top), against how long this jet flies (the line):
 * where the curve is above the line, the jet lands whole. The nozzle now as a
 * dot, the narrowest whole one dashed.
 */
export function BreakupChart({ jet, shown }: { jet: Jet; shown: ArcsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = Math.max(2.5 * shown.flight_s, 1.25 * shown.breakup_s);
  const x = (d: number) =>
    CHART.left + ((d - NOZZLE_LOWEST_M) / (NOZZLE_HIGHEST_M - NOZZLE_LOWEST_M)) * (CHART.right - CHART.left);
  const y = (s: number) => CHART.base - (Math.min(s, top) / top) * (CHART.base - CHART.top);
  const points = Array.from({ length: 96 }, (_, i) => NOZZLE_LOWEST_M + (i / 95) * (NOZZLE_HIGHEST_M - NOZZLE_LOWEST_M))
    .map((d) => `${x(d).toFixed(1)},${y(breakupS(d)).toFixed(1)}`)
    .join(" ");
  const s = (v: number) => `${formatNumber(v, 2, locale)} s`;
  const mm = (v: number) => `${formatNumber(v * 1000, 1, locale)} mm`;
  const flight = y(shown.flight_s);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.arcs.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={x(shown.whole_from_m)}
        y1={CHART.top}
        x2={x(shown.whole_from_m)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="4 3"
        opacity={0.7}
      />
      <polyline points={points} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <line x1={CHART.left} y1={flight} x2={CHART.right} y2={flight} stroke={hue(PATH_HUE)} strokeWidth={2} />
      <circle cx={x(jet.nozzle_m)} cy={y(shown.breakup_s)} r={4.5} fill={hue(WATER_HUE)} />
      <text x={CHART.right} y={flight - 4} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.arcs.chart.flight")} ${s(shown.flight_s)}`}
      </text>
      <text x={x(shown.whole_from_m) + 4} y={CHART.base - 6} fontSize={9} className="fill-current">
        {`${t("experiments.arcs.chart.whole_from")} ${mm(shown.whole_from_m)}`}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 1, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.arcs.chart.axis_nozzle")} ${mm(NOZZLE_HIGHEST_M)}`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.arcs.chart.axis_time")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: its width and tallest height, its margins (the top one
 *  holds a line of words), and the parcels shown. */
const TRICK = { width: 320, tallest: 190, pad: 26, top: 22, parcels: 16, piece: [6, 9] as const };

/**
 * Every parcel a thrown stone: water that left the nozzle at equal moments,
 * each a dot on its own parabola, all on the one arc. They crowd at the top,
 * where they are slow, and the jet is thicker there (each dot's size follows
 * the port's radius there); a run of them in another colour is a piece.
 */
export function TrickView({ jet, shown }: { jet: Jet; shown: ArcsFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = Math.min(
    (TRICK.width - 2 * TRICK.pad) / shown.range_m,
    (TRICK.tallest - TRICK.pad - TRICK.top) / shown.apex_m,
  );
  // As tall as the arc needs: a flat arc left the upper half of a fixed frame empty.
  const height = shown.apex_m * k + TRICK.pad + TRICK.top + 4;
  const x0 = (TRICK.width - shown.range_m * k) / 2;
  const y0 = height - TRICK.pad;
  const ages = Array.from({ length: TRICK.parcels + 1 }, (_, i) => (shown.flight_s * i) / TRICK.parcels);
  const speed = (v: number) => `${formatNumber(v, 2, locale)} m/s`;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${height.toFixed(1)}`}
      role="img"
      aria-label={t("experiments.arcs.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={8} y1={y0} x2={TRICK.width - 8} y2={y0} stroke="currentColor" opacity={0.5} />
      {ages.map((age, i) => {
        const [x, y] = position(jet, age);
        const inPiece = i >= TRICK.piece[0] && i <= TRICK.piece[1];
        return (
          <circle
            key={age}
            cx={x0 + x * k}
            cy={y0 - y * k}
            r={4 * (radiusAt(jet, age) / (jet.nozzle_m / 2))}
            fill={hue(inPiece ? CENTRE_HUE : WATER_HUE)}
          />
        );
      })}
      <text x={x0} y={y0 + 16} fontSize={10} className="fill-current">
        {`${t("experiments.arcs.trick.fast")} ${speed(shown.speed_m_s)}`}
      </text>
      <text
        x={TRICK.width / 2}
        y={y0 - shown.apex_m * k - 12}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.arcs.trick.slow", {
          speed: speed(speedAt(jet, shown.flight_s / 2)),
          times: formatNumber(shown.thicker, 2, locale),
        })}
      </text>
    </svg>
  );
}

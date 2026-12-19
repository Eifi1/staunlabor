/**
 * The drawings of the jump in the sink: `SceneView` (the jet and the water on
 * the plate, from the side and from above) and `TrickView` (the film's push and
 * the deep water's over the distance from the jet).
 *
 * Apart from `jump-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `jump-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/jump.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SINK_M, film, pushM3S2, travelWorkedS, worked, type JumpFigures, type Sink } from "./simulate/jump";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the side view's floor and middle, the top view's middle and radius. */
const SCENE = { width: 400, height: 372, cx: 200, floor: 150, tapTop: 22, plateCx: 200, plateCy: 270, plateR: 92 };
/** Pixels a metre across, in the side view: the plate's 30 cm over 376 px. */
const PX_M = 188 / SINK_M;
/** How much higher the water is drawn than it is wide, so a tenth of a millimetre shows. */
export const TALLER = 5;
/** How much slower the dots move than the water. */
export const SLOWER = 20;
/** The dots: rays, a new one on each every so many seconds of the drawing's clock, and how long one is shown. */
const DOTS = { rays: 12, every: 0.3, life: 5 } as const;
const WATER_HUE = 0;
const RING_HUE = 3;
/** Points along the film for the side view's outline. */
const FILM_POINTS = 48;

/** Where the water ends and what stands where: the ring when there is one in the sink. */
const ringOf = (shown: JumpFigures) => (shown.outcome === "jump" ? shown.radius_m : null);

/** The water's top over the floor, from the jet's edge to the plate's: the film to the ring, the deep water beyond. */
function surfacePoints(sink: Sink, shown: JumpFigures): [number, number][] {
  const a = shown.jet_m;
  if (shown.outcome === "drowned")
    return [
      [a, shown.depth_m],
      [SINK_M, shown.depth_m],
    ];
  const ring = ringOf(shown);
  const end = ring ?? SINK_M;
  const points: [number, number][] = [];
  for (let i = 0; i <= FILM_POINTS; i++) {
    const r = a * (end / a) ** (i / FILM_POINTS);
    points.push([r, film(sink, r).depth_m]);
  }
  if (ring !== null) points.push([ring, shown.depth_m], [SINK_M, shown.depth_m]);
  return points;
}

/** The radii a dot has reached after a time, from the travel times along the plate. */
export interface Tracks {
  radii: number[];
  times: number[];
}

/** The travel time from the jet's edge to radii out to the plate's edge, for the dots. */
export function tracksOf(sink: Sink): Tracks {
  const w = worked(sink);
  const a = w.bed.a;
  const radii = Array.from({ length: 160 }, (_, i) => a * (SINK_M / a) ** (i / 159));
  return { radii, times: radii.map((r) => travelWorkedS(w, r)) };
}

/** Where a dot is after `t` seconds of the water's, null once past the plate's edge. */
function radiusAfter(tracks: Tracks, t: number): number | null {
  const { radii, times } = tracks;
  if (t >= times[times.length - 1]) return null;
  let lo = 0;
  let hi = times.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= t) lo = mid;
    else hi = mid;
  }
  const share = (t - times[lo]) / (times[hi] - times[lo] || 1);
  return radii[lo] + share * (radii[hi] - radii[lo]);
}

/** The side view: the tap and the jet, the water on the plate drawn {@link TALLER} times higher, the wall. */
function SideView({ sink, shown }: { sink: Sink; shown: JumpFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, floor } = SCENE;
  const yOf = (h: number) => floor - TALLER * h * PX_M;
  const right = surfacePoints(sink, shown).map(([r, h]) => [cx + r * PX_M, yOf(h)] as const);
  const left = [...right].reverse().map(([x, y]) => [2 * cx - x, y] as const);
  const line = [...left, ...right].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const edge = SINK_M * PX_M;
  const tapY = floor - 24 - (sink.fall_m / 0.4) * 96;
  const nozzle = sink.nozzle_m * PX_M;
  const foot = shown.jet_m * PX_M;
  const ring = ringOf(shown);
  return (
    <g>
      <polygon points={`${cx - edge},${floor} ${line} ${cx + edge},${floor}`} fill={hue(WATER_HUE)} opacity={0.35} />
      <polyline points={line} fill="none" stroke={hue(WATER_HUE)} strokeWidth={1.5} />
      <polygon
        points={`${cx - nozzle},${tapY} ${cx + nozzle},${tapY} ${cx + foot},${floor} ${cx - foot},${floor}`}
        fill={hue(WATER_HUE)}
        opacity={0.55}
      />
      <rect x={cx - nozzle - 5} y={tapY - 12} width={2 * nozzle + 10} height={12} rx={2} className="fill-current" />
      <text x={cx + nozzle + 10} y={tapY - 2} fontSize={10} className="fill-current">
        {`${formatNumber(100 * sink.fall_m, 0, locale)} cm`}
      </text>
      <line x1={cx - edge - 4} y1={floor} x2={cx + edge + 4} y2={floor} stroke="currentColor" strokeWidth={2} />
      {sink.edge === "wall" &&
        [-1, 1].map((side) => (
          <rect
            key={side}
            x={cx + side * edge - (side < 0 ? 4 : 0)}
            y={yOf(sink.depth_m)}
            width={4}
            height={floor - yOf(sink.depth_m)}
            className="fill-current"
          />
        ))}
      {ring !== null && (
        <g fill={hue(RING_HUE)}>
          <line x1={cx} y1={floor + 10} x2={cx + ring * PX_M} y2={floor + 10} stroke={hue(RING_HUE)} />
          <line x1={cx + ring * PX_M} y1={floor + 4} x2={cx + ring * PX_M} y2={floor + 14} stroke={hue(RING_HUE)} />
          <text x={cx + (ring * PX_M) / 2} y={floor + 22} fontSize={10} textAnchor="middle">
            {`${formatNumber(100 * ring, 1, locale)} cm`}
          </text>
        </g>
      )}
      <text x={8} y={14} fontSize={10} className="fill-current">
        {t("experiments.jump.scene.side")}
      </text>
    </g>
  );
}

/** The top view: the plate, the thin film inside the ring, the deep water outside, the dots riding on it. */
function TopView({ shown, tracks, clock }: { shown: JumpFigures; tracks: Tracks; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { plateCx, plateCy, plateR } = SCENE;
  const k = plateR / SINK_M;
  const ring = ringOf(shown);
  const thin = shown.outcome === "drowned" ? 0 : (ring ?? SINK_M);
  const deep = (r: number) => `M${plateCx - r},${plateCy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;
  const dots: [number, number, number][] = [];
  const newest = Math.floor(clock / DOTS.every);
  for (let n = Math.max(0, newest - Math.ceil(DOTS.life / DOTS.every)); n <= newest; n++) {
    for (let ray = 0; ray < DOTS.rays; ray++) {
      const born = n * DOTS.every + (ray * DOTS.every) / DOTS.rays;
      const age = clock - born;
      if (age < 0 || age > DOTS.life) continue;
      const r = radiusAfter(tracks, age / SLOWER);
      if (r === null) continue;
      const angle = (2 * Math.PI * (ray + 0.5 * (n % 2))) / DOTS.rays;
      dots.push([plateCx + r * k * Math.cos(angle), plateCy + r * k * Math.sin(angle), n * DOTS.rays + ray]);
    }
  }
  return (
    <g>
      <path
        d={`${deep(plateR)} ${thin > 0 ? deep(thin * k) : ""}`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.35}
        fillRule="evenodd"
      />
      <circle cx={plateCx} cy={plateCy} r={plateR} fill="none" stroke="currentColor" />
      {thin > 0 && <circle cx={plateCx} cy={plateCy} r={thin * k} fill={hue(WATER_HUE)} fillOpacity={0.1} />}
      {ring !== null && (
        <circle cx={plateCx} cy={plateCy} r={ring * k} fill="none" stroke={hue(RING_HUE)} strokeWidth={2.5} />
      )}
      <circle cx={plateCx} cy={plateCy} r={Math.max(2, shown.jet_m * k)} fill={hue(WATER_HUE)} />
      {dots.map(([x, y, key]) => (
        <circle key={key} cx={x} cy={y} r={1.4} className="fill-current" />
      ))}
      <text x={8} y={plateCy - plateR + 4} fontSize={10} className="fill-current">
        {t("experiments.jump.scene.top")}
      </text>
    </g>
  );
}

/**
 * The jet and the water on the plate: from the side, the plate's 30 cm across
 * to scale and the water {@link TALLER} times higher (the tap's height not to
 * scale, written beside it), the ring's radius under the floor; from above, the
 * film inside the ring and the deep water outside, with dots that ride on the
 * water {@link SLOWER} times slower than it flows.
 */
export function SceneView({
  sink,
  shown,
  tracks,
  clock,
}: {
  sink: Sink;
  shown: JumpFigures;
  tracks: Tracks;
  clock: number;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.jump.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SideView sink={sink} shown={shown} />
      <TopView shown={shown} tracks={tracks} clock={clock} />
    </svg>
  );
}

/** The trick's frame in its own units. */
const CHART = { width: 320, height: 200, left: 40, right: 304, top: 20, base: 168 };
const CHART_POINTS = 80;

/**
 * The trick: per centimetre of the ring, the push the film brings over the
 * distance from the jet (its momentum, falling steeply with friction), the same
 * without friction (dashed, falling only as 1/r), and the deep water's push
 * back (its weight, the momentum it carries away and the step's pull), out to
 * the plate's edge; where the film's curve comes down to the push, the ring.
 */
export function TrickView({ sink, shown }: { sink: Sink; shown: JumpFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const a = shown.jet_m;
  const ring = ringOf(shown);
  // mN on a centimetre of ring: the momentum per unit length and density times ρ, in N/m, over a hundred, in mN.
  const toMn = (m3s2: number) => (shown.density_kg_m3 * m3s2 * 1000) / 100;
  const radii = Array.from({ length: CHART_POINTS + 1 }, (_, i) => a + ((SINK_M - a) * i) / CHART_POINTS);
  const pushes = radii.map((r) => toMn(pushM3S2(sink, r)));
  const top = 4 * Math.max(...pushes.slice(-1), toMn(pushM3S2(sink, ring ?? SINK_M)));
  const xOf = (r: number) => CHART.left + (r / SINK_M) * (CHART.right - CHART.left);
  const yOf = (v: number) => CHART.base - (Math.min(v, top) / top) * (CHART.base - CHART.top);
  const curve = (values: number[]) =>
    radii.map((r, i) => `${xOf(r).toFixed(1)},${yOf(values[i]).toFixed(1)}`).join(" ");
  const flowing = radii.map((r) => toMn(film(sink, r).momentum_m3_s2));
  const frictionless = radii.map((r) => toMn((shown.jet_m_s ** 2 * a * a) / (2 * r)));
  // The film's name over its tail, three quarters of the way out, clear of the push above it.
  const label = Math.round(0.75 * CHART_POINTS);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.jump.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 5, 10, 15].map((cm) => (
        <text key={cm} x={xOf(cm / 100)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {cm}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.jump.trick.axis_r")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.jump.trick.axis_f")}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, top < 10 ? 1 : 0, locale)}
      </text>
      <polyline points={curve(frictionless)} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={curve(pushes)} fill="none" stroke={hue(RING_HUE)} strokeWidth={2} />
      <polyline points={curve(flowing)} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <text x={xOf(0.105)} y={yOf(pushes[pushes.length - 1]) - 6} fontSize={9} fill={hue(RING_HUE)}>
        {t("experiments.jump.trick.push")}
      </text>
      <text
        x={xOf(0.1)}
        y={yOf(frictionless[Math.round(0.66 * CHART_POINTS)]) - 6}
        fontSize={9}
        className="fill-current"
      >
        {t("experiments.jump.trick.frictionless")}
      </text>
      {ring !== null && (
        <g>
          <line
            x1={xOf(ring)}
            y1={CHART.base}
            x2={xOf(ring)}
            y2={yOf(toMn(pushM3S2(sink, ring)))}
            stroke={hue(RING_HUE)}
            strokeDasharray="1 2"
          />
          <circle cx={xOf(ring)} cy={yOf(toMn(pushM3S2(sink, ring)))} r={4} fill={hue(RING_HUE)} />
          <text x={xOf(ring) + 6} y={yOf(toMn(pushM3S2(sink, ring))) - 8} fontSize={10} fill={hue(RING_HUE)}>
            {t("experiments.jump.trick.ring", { r: formatNumber(100 * ring, 1, locale) })}
          </text>
        </g>
      )}
      <text x={xOf(radii[label])} y={yOf(flowing[label]) - 6} fontSize={9} textAnchor="middle" fill={hue(WATER_HUE)}>
        {t("experiments.jump.trick.film")}
      </text>
    </svg>
  );
}
